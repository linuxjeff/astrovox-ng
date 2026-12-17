import { ChatMessage, PlanetId, PlayfieldType, RemotePlayerInfo, SharedShipInfo, ShipClass, ShipVoxel } from './types';

export interface ShipMoveUpdatePayload {
  shipId: string;
  planetId: PlanetId;
  playfield: PlayfieldType;
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  thrusting: boolean;
}

export interface ShipUpsertPayload {
  shipClass: ShipClass;
  planetId: PlanetId;
  playfield: PlayfieldType;
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  thrusting: boolean;
  isPiloting: boolean;
  blocks: ShipVoxel[];
  hasCraftingBench: boolean;
  hasO2Gen: boolean;
  hasHydroponics: boolean;
  hasDoor: boolean;
  reactorCount: number;
  fusionCount: number;
  interiorWalkableCount: number;
}

export interface NetworkCallbacks {
  onStatusChange: (connected: boolean, roomCode: string) => void;
  onWelcome: (data: {
    selfId: string;
    roomCode: string;
    epochMs: number;
    serverOffsetMs: number;
    players: RemotePlayerInfo[];
    ships: SharedShipInfo[];
    planetId: PlanetId;
    blocks: Array<[string, number]>;
    chat: ChatMessage[];
  }) => void;
  onPlanetBlocks: (planetId: PlanetId, blocks: Array<[string, number]>) => void;
  onPlayerJoined: (player: RemotePlayerInfo) => void;
  onPlayerMoved: (player: Omit<RemotePlayerInfo, 'name' | 'color'>) => void;
  onPlayerLeft: (id: string) => void;
  onBlockUpdated: (planetId: PlanetId, x: number, y: number, z: number, blockId: number) => void;
  onChatMessage: (entry: ChatMessage) => void;
  onShipUpserted: (ship: SharedShipInfo) => void;
  onShipUpdated: (update: ShipMoveUpdatePayload) => void;
  onShipRemoved: (shipId: string) => void;
  onShipPilotChanged: (shipId: string, pilotId: string | null, pilotName: string | null) => void;
  onShipPilotDenied: (shipId: string, pilotName: string) => void;
}

export class CoopClient {
  private ws: WebSocket | null = null;
  private callbacks: NetworkCallbacks;
  private roomCode = 'ALPHA-01';
  private playerName = 'Explorador';
  private planetId: PlanetId = 'kepler';
  private selfId: string | null = null;
  private shouldReconnect = false;
  private reconnectTimer: number | null = null;
  private pendingBlocks: Array<{ planetId: PlanetId; x: number; y: number; z: number; blockId: number }> = [];
  private lastMoveSent = 0;
  private lastShipUpdateSent = 0;

  constructor(callbacks: NetworkCallbacks) {
    this.callbacks = callbacks;
  }

  public getSelfId(): string | null {
    return this.selfId;
  }

  public connect(roomCode: string, playerName: string, planetId: PlanetId) {
    this.roomCode = roomCode.trim().toUpperCase() || 'ALPHA-01';
    this.playerName = playerName.trim() || 'Explorador';
    this.planetId = planetId;
    this.shouldReconnect = true;
    this.openSocket();
  }

  private openSocket() {
    this.clearReconnect();
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }

    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
      this.shouldReconnect = false;
      this.callbacks.onStatusChange(false, this.roomCode);
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'join',
            roomCode: this.roomCode,
            name: this.playerName,
            planetId: this.planetId,
          }),
        );
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }

        const type = String(msg.type || '');
        if (type === 'welcome') {
          this.selfId = String(msg.id);
          const serverNow = Number(msg.serverNow) || Date.now();
          const serverOffsetMs = serverNow - Date.now();
          this.callbacks.onStatusChange(true, String(msg.roomCode || this.roomCode));
          this.callbacks.onWelcome({
            selfId: this.selfId,
            roomCode: String(msg.roomCode || this.roomCode),
            epochMs: Number(msg.epochMs) || Date.now(),
            serverOffsetMs,
            players: (msg.players as RemotePlayerInfo[]) || [],
            ships: (msg.ships as SharedShipInfo[]) || [],
            planetId: (msg.planetId as PlanetId) || this.planetId,
            blocks: (msg.blocks as Array<[string, number]>) || [],
            chat: (msg.chat as ChatMessage[]) || [],
          });

          // Flush queued offline edits
          if (this.pendingBlocks.length > 0) {
            for (const b of this.pendingBlocks) {
              this.sendBlockSet(b.planetId, b.x, b.y, b.z, b.blockId);
            }
            this.pendingBlocks = [];
          }
          return;
        }

        if (type === 'planet:blocks') {
          this.callbacks.onPlanetBlocks(
            msg.planetId as PlanetId,
            (msg.blocks as Array<[string, number]>) || [],
          );
          return;
        }

        if (type === 'player:joined' && msg.player) {
          const p = msg.player as RemotePlayerInfo;
          if (p.id !== this.selfId) this.callbacks.onPlayerJoined(p);
          return;
        }

        if (type === 'player:moved') {
          const id = String(msg.id);
          if (id !== this.selfId) {
            this.callbacks.onPlayerMoved({
              id,
              planetId: msg.planetId as PlanetId,
              playfield: msg.playfield === 'orbit' ? 'orbit' : 'planet',
              x: Number(msg.x) || 0,
              y: Number(msg.y) || 14,
              z: Number(msg.z) || 0,
              yaw: Number(msg.yaw) || 0,
              pitch: Number(msg.pitch) || 0,
              jetpack: Boolean(msg.jetpack),
              inShip: Boolean(msg.inShip),
              holdingBlock: Number(msg.holdingBlock) || 1,
              aboardShipId: typeof msg.aboardShipId === 'string' ? msg.aboardShipId : null,
              shipLocalX: Number(msg.shipLocalX) || 0,
              shipLocalY: Number(msg.shipLocalY) || 0,
              shipLocalZ: Number(msg.shipLocalZ) || 0,
              shipLocalYaw: Number(msg.shipLocalYaw) || 0,
            });
          }
          return;
        }

        if (type === 'player:left') {
          this.callbacks.onPlayerLeft(String(msg.id));
          return;
        }

        if (type === 'block:updated') {
          this.callbacks.onBlockUpdated(
            msg.planetId as PlanetId,
            Number(msg.x),
            Number(msg.y),
            Number(msg.z),
            Number(msg.blockId),
          );
          return;
        }

        if (type === 'ship:upserted' && msg.ship) {
          this.callbacks.onShipUpserted(msg.ship as SharedShipInfo);
          return;
        }

        if (type === 'ship:updated') {
          this.callbacks.onShipUpdated({
            shipId: String(msg.shipId || ''),
            planetId: msg.planetId as PlanetId,
            playfield: msg.playfield === 'orbit' ? 'orbit' : 'planet',
            x: Number(msg.x) || 0,
            y: Number(msg.y) || 14,
            z: Number(msg.z) || 0,
            yaw: Number(msg.yaw) || 0,
            vx: Number(msg.vx) || 0,
            vy: Number(msg.vy) || 0,
            vz: Number(msg.vz) || 0,
            thrusting: Boolean(msg.thrusting),
          });
          return;
        }

        if (type === 'ship:removed') {
          this.callbacks.onShipRemoved(String(msg.shipId || ''));
          return;
        }

        if (type === 'ship:pilotChanged') {
          this.callbacks.onShipPilotChanged(
            String(msg.shipId || ''),
            typeof msg.pilotId === 'string' ? msg.pilotId : null,
            typeof msg.pilotName === 'string' ? msg.pilotName : null,
          );
          return;
        }

        if (type === 'ship:pilotDenied') {
          this.callbacks.onShipPilotDenied(
            String(msg.shipId || ''),
            String(msg.pilotName || 'outro jogador'),
          );
          return;
        }

        if (type === 'chat:msg' && msg.entry) {
          this.callbacks.onChatMessage(msg.entry as ChatMessage);
        }
      };

      ws.onclose = () => {
        this.callbacks.onStatusChange(false, this.roomCode);
        if (this.shouldReconnect) {
          this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
        }
      };

      ws.onerror = () => {
        // Handled by onclose reconnect flow
      };
    } catch {
      this.callbacks.onStatusChange(false, this.roomCode);
    }
  }

  public sendMove(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    jetpack: boolean,
    inShip: boolean,
    holdingBlock: number,
    playfield: PlayfieldType = 'planet',
    aboardShipId: string | null = null,
    shipLocalX = 0,
    shipLocalY = 0,
    shipLocalZ = 0,
    shipLocalYaw = 0,
  ) {
    const now = performance.now();
    if (now - this.lastMoveSent < 60) return; // ~16Hz lightweight sync
    this.lastMoveSent = now;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    this.ws.send(
      JSON.stringify({
        type: 'player:move',
        playfield,
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        z: Math.round(z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        pitch: Math.round(pitch * 1000) / 1000,
        jetpack,
        inShip,
        holdingBlock,
        aboardShipId,
        shipLocalX: Math.round(shipLocalX * 100) / 100,
        shipLocalY: Math.round(shipLocalY * 100) / 100,
        shipLocalZ: Math.round(shipLocalZ * 100) / 100,
        shipLocalYaw: Math.round(shipLocalYaw * 1000) / 1000,
      }),
    );
  }

  public sendShipUpsert(payload: ShipUpsertPayload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: 'ship:upsert',
        ...payload,
        x: Math.round(payload.x * 100) / 100,
        y: Math.round(payload.y * 100) / 100,
        z: Math.round(payload.z * 100) / 100,
        yaw: Math.round(payload.yaw * 1000) / 1000,
        vx: Math.round(payload.vx * 100) / 100,
        vy: Math.round(payload.vy * 100) / 100,
        vz: Math.round(payload.vz * 100) / 100,
      }),
    );
  }

  public sendShipUpdate(payload: ShipMoveUpdatePayload, force = false) {
    const now = performance.now();
    if (!force && now - this.lastShipUpdateSent < 55) return; // ~18Hz smooth flight sync
    this.lastShipUpdateSent = now;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: 'ship:update',
        shipId: payload.shipId,
        planetId: payload.planetId,
        playfield: payload.playfield,
        x: Math.round(payload.x * 100) / 100,
        y: Math.round(payload.y * 100) / 100,
        z: Math.round(payload.z * 100) / 100,
        yaw: Math.round(payload.yaw * 1000) / 1000,
        vx: Math.round(payload.vx * 100) / 100,
        vy: Math.round(payload.vy * 100) / 100,
        vz: Math.round(payload.vz * 100) / 100,
        thrusting: payload.thrusting,
      }),
    );
  }

  public sendShipPilot(shipId: string, action: 'claim' | 'release') {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'ship:pilot', shipId, action }));
  }

  public sendShipRemove(shipId: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'ship:remove', shipId }));
  }

  public sendBlockSet(planetId: PlanetId, x: number, y: number, z: number, blockId: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      if (this.pendingBlocks.length < 200) {
        this.pendingBlocks.push({ planetId, x, y, z, blockId });
      }
      return;
    }
    this.ws.send(
      JSON.stringify({
        type: 'block:set',
        planetId,
        x,
        y,
        z,
        blockId,
      }),
    );
  }

  public sendPlanetSwitch(planetId: PlanetId, x: number, y: number, z: number) {
    this.planetId = planetId;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: 'planet:switch',
        planetId,
        x,
        y,
        z,
      }),
    );
  }

  public sendChat(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat:send', text }));
  }

  private clearReconnect() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public disconnect() {
    this.shouldReconnect = false;
    this.clearReconnect();
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
}

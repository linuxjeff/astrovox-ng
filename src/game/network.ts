import { ChatMessage, PlanetId, RemotePlayerInfo } from './types';

export interface NetworkCallbacks {
  onStatusChange: (connected: boolean, roomCode: string) => void;
  onWelcome: (data: {
    selfId: string;
    roomCode: string;
    epochMs: number;
    serverOffsetMs: number;
    players: RemotePlayerInfo[];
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

  constructor(callbacks: NetworkCallbacks) {
    this.callbacks = callbacks;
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
              x: Number(msg.x) || 0,
              y: Number(msg.y) || 14,
              z: Number(msg.z) || 0,
              yaw: Number(msg.yaw) || 0,
              pitch: Number(msg.pitch) || 0,
              jetpack: Boolean(msg.jetpack),
              inShip: Boolean(msg.inShip),
              holdingBlock: Number(msg.holdingBlock) || 1,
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
  ) {
    const now = performance.now();
    if (now - this.lastMoveSent < 65) return; // ~15Hz lightweight sync
    this.lastMoveSent = now;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    this.ws.send(
      JSON.stringify({
        type: 'player:move',
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        z: Math.round(z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        pitch: Math.round(pitch * 1000) / 1000,
        jetpack,
        inShip,
        holdingBlock,
      }),
    );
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

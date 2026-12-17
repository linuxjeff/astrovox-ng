import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

interface PlayerState {
  id: string;
  name: string;
  color: string;
  planetId: string;
  playfield: 'planet' | 'orbit';
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  jetpack: boolean;
  inShip: boolean;
  holdingBlock: number;
  aboardShipId: string | null;
  shipLocalX: number;
  shipLocalY: number;
  shipLocalZ: number;
  shipLocalYaw: number;
}

interface SharedShipVoxel {
  dx: number;
  dy: number;
  dz: number;
  block: number;
}

interface SharedShipState {
  id: string;
  ownerId: string;
  ownerName: string;
  pilotId: string | null;
  pilotName: string | null;
  shipClass: 'hover' | 'small' | 'large';
  planetId: string;
  playfield: 'planet' | 'orbit';
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  thrusting: boolean;
  blocks: SharedShipVoxel[];
  hasCraftingBench: boolean;
  hasO2Gen: boolean;
  hasHydroponics: boolean;
  hasDoor: boolean;
  reactorCount: number;
  fusionCount: number;
  interiorWalkableCount: number;
}

interface ChatEntry {
  id: string;
  sender: string;
  color: string;
  text: string;
  timestamp: number;
}

interface RoomState {
  code: string;
  createdAt: number;
  /** planetId -> Map<"x,y,z", blockId> */
  blocks: Map<string, Map<string, number>>;
  players: Map<string, { ws: WebSocket; state: PlayerState }>;
  ships: Map<string, SharedShipState>;
  chat: ChatEntry[];
  /** Epoch ms used to derive synced planetary time of day */
  epochMs: number;
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const MAX_BLOCKS_PER_PLANET = 12000;
const MAX_PLANET_MAPS_PER_ROOM = 32;
const MAX_SHIPS_PER_ROOM = 16;
const MAX_SHIP_VOXELS = 340;
const GALAXY_STAR_COUNT = 1024;
const MAX_PLANETS_PER_STAR = 6;
const SUIT_COLORS = ['#38bdf8', '#f59e0b', '#34d399', '#fb7185', '#a78bfa', '#f97316', '#22d3ee', '#eab308'];

const rooms = new Map<string, RoomState>();

function sanitizeRoomCode(raw: unknown): string {
  const cleaned = String(raw ?? 'ALPHA-01')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 14);
  return cleaned.length >= 2 ? cleaned : 'ALPHA-01';
}

function sanitizeName(raw: unknown): string {
  const cleaned = String(raw ?? 'Explorador')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned || 'Explorador';
}

function sanitizePlanetId(raw: unknown): string {
  const id = String(raw ?? 'kepler');
  if (
    id === 'kepler' ||
    id === 'gliese' ||
    id === 'vespera' ||
    id === 'aether' ||
    id === 'kronos' ||
    id === 'nyx' ||
    id === 'verdantia' ||
    id === 'solaris' ||
    id === 'thalassa'
  ) {
    return id;
  }
  const m = /^g_(\d{1,4})_(\d)$/.exec(id);
  if (m) {
    const starIdx = Number(m[1]);
    const planetIdx = Number(m[2]);
    if (
      Number.isInteger(starIdx) &&
      starIdx >= 3 &&
      starIdx < GALAXY_STAR_COUNT &&
      Number.isInteger(planetIdx) &&
      planetIdx >= 0 &&
      planetIdx < MAX_PLANETS_PER_STAR
    ) {
      return `g_${starIdx}_${planetIdx}`;
    }
  }
  return 'kepler';
}

function sanitizePlayfield(raw: unknown): 'planet' | 'orbit' {
  return raw === 'orbit' ? 'orbit' : 'planet';
}

function sanitizeShipClass(raw: unknown): 'hover' | 'small' | 'large' {
  if (raw === 'hover' || raw === 'large') return raw;
  return 'small';
}

function clampFinite(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeShipVoxels(raw: unknown): SharedShipVoxel[] {
  if (!Array.isArray(raw)) return [];
  const out: SharedShipVoxel[] = [];
  const limit = Math.min(raw.length, MAX_SHIP_VOXELS);
  for (let i = 0; i < limit; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const dx = Math.trunc(Number(item.dx));
    const dy = Math.trunc(Number(item.dy));
    const dz = Math.trunc(Number(item.dz));
    const block = Math.trunc(Number(item.block));
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dz) || !Number.isFinite(block)) {
      continue;
    }
    if (Math.abs(dx) > 16 || Math.abs(dy) > 16 || Math.abs(dz) > 16) continue;
    if (block < 1 || block > 32) continue;
    out.push({ dx, dy, dz, block });
  }
  return out;
}

function getOrCreateRoom(code: string): RoomState {
  let room = rooms.get(code);
  if (!room) {
    room = {
      code,
      createdAt: Date.now(),
      blocks: new Map(),
      players: new Map(),
      ships: new Map(),
      chat: [],
      epochMs: Date.now() - 35_000, // Start near bright morning
    };
    rooms.set(code, room);
  }
  return room;
}

function getPlanetBlockMap(room: RoomState, planetId: string): Map<string, number> {
  let map = room.blocks.get(planetId);
  if (!map) {
    if (room.blocks.size >= MAX_PLANET_MAPS_PER_ROOM) {
      // Evict the oldest unoccupied planet block map to keep server memory bounded across 1,024 stars
      const activePlanets = new Set<string>();
      for (const p of room.players.values()) activePlanets.add(p.state.planetId);
      for (const s of room.ships.values()) activePlanets.add(s.planetId);
      for (const existingKey of room.blocks.keys()) {
        if (!activePlanets.has(existingKey)) {
          room.blocks.delete(existingKey);
          break;
        }
      }
    }
    map = new Map();
    if (room.blocks.size < MAX_PLANET_MAPS_PER_ROOM) {
      room.blocks.set(planetId, map);
    }
  }
  return map;
}

function broadcast(room: RoomState, payload: unknown, excludeId?: string) {
  const data = JSON.stringify(payload);
  for (const [id, entry] of room.players) {
    if (excludeId && id === excludeId) continue;
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(data);
    }
  }
}

function cleanupPlayerFromRoom(room: RoomState, playerId: string) {
  room.players.delete(playerId);
  for (const [shipId, ship] of room.ships) {
    if (ship.pilotId === playerId) {
      ship.pilotId = null;
      ship.pilotName = null;
      ship.thrusting = false;
      ship.vx = 0;
      ship.vy = 0;
      ship.vz = 0;
      broadcast(room, {
        type: 'ship:pilotChanged',
        shipId,
        pilotId: null,
        pilotName: null,
      });
    }
    if (ship.ownerId === playerId) {
      let anyCrew = false;
      for (const p of room.players.values()) {
        if (p.state.aboardShipId === shipId) {
          anyCrew = true;
          break;
        }
      }
      if (!anyCrew && !ship.pilotId) {
        room.ships.delete(shipId);
        broadcast(room, { type: 'ship:removed', shipId });
      }
    }
  }
  broadcast(room, { type: 'player:left', id: playerId });
}

function serializeBlocksForPlanet(room: RoomState, planetId: string): Array<[string, number]> {
  const map = room.blocks.get(planetId);
  if (!map) return [];
  return Array.from(map.entries());
}

function cleanupEmptyRooms() {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.players.size === 0 && now - room.createdAt > 1000 * 60 * 30 && code !== 'ALPHA-01') {
      rooms.delete(code);
    }
  }
}

setInterval(cleanupEmptyRooms, 60_000).unref();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => r.players.size > 0 || r.code === 'ALPHA-01')
      .map((r) => ({
        code: r.code,
        players: r.players.size,
      }))
      .sort((a, b) => b.players - a.players)
      .slice(0, 12);
    res.json({ rooms: list });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    const pathname = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`).pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws) => {
    const playerId = `p_${Math.random().toString(36).slice(2, 10)}`;
    let activeRoom: RoomState | null = null;
    let isAlive = true;

    ws.on('pong', () => {
      isAlive = true;
    });

    const pingTimer = setInterval(() => {
      if (!isAlive) {
        ws.terminate();
        return;
      }
      isAlive = false;
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 25_000);

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'join') {
        const roomCode = sanitizeRoomCode(msg.roomCode);
        const name = sanitizeName(msg.name);
        const planetId = sanitizePlanetId(msg.planetId);

        if (activeRoom) {
          cleanupPlayerFromRoom(activeRoom, playerId);
        }

        const room = getOrCreateRoom(roomCode);
        activeRoom = room;

        const color =
          typeof msg.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(msg.color)
            ? msg.color
            : SUIT_COLORS[room.players.size % SUIT_COLORS.length];

        const playerState: PlayerState = {
          id: playerId,
          name,
          color,
          planetId,
          playfield: 'planet',
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 14,
          z: Number(msg.z) || 0,
          yaw: Number(msg.yaw) || 0,
          pitch: Number(msg.pitch) || 0,
          jetpack: false,
          inShip: false,
          holdingBlock: 1,
          aboardShipId: null,
          shipLocalX: 0,
          shipLocalY: 0,
          shipLocalZ: 0,
          shipLocalYaw: 0,
        };

        room.players.set(playerId, { ws, state: playerState });

        const playersList = Array.from(room.players.values()).map((p) => p.state);
        const shipsList = Array.from(room.ships.values());
        ws.send(
          JSON.stringify({
            type: 'welcome',
            id: playerId,
            roomCode: room.code,
            color,
            epochMs: room.epochMs,
            serverNow: Date.now(),
            players: playersList,
            ships: shipsList,
            planetId,
            blocks: serializeBlocksForPlanet(room, planetId),
            chat: room.chat.slice(-20),
          }),
        );

        broadcast(
          room,
          {
            type: 'player:joined',
            player: playerState,
          },
          playerId,
        );
        return;
      }

      if (!activeRoom) return;
      const selfEntry = activeRoom.players.get(playerId);
      if (!selfEntry) return;

      if (type === 'player:move') {
        const s = selfEntry.state;
        const x = Number(msg.x);
        const y = Number(msg.y);
        const z = Number(msg.z);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
        s.playfield = sanitizePlayfield(msg.playfield ?? s.playfield);
        s.x = Math.max(-600, Math.min(600, x));
        s.y = Math.max(-32, Math.min(260, y));
        s.z = Math.max(-600, Math.min(600, z));
        s.yaw = Number.isFinite(Number(msg.yaw)) ? Number(msg.yaw) : s.yaw;
        s.pitch = Number.isFinite(Number(msg.pitch)) ? Number(msg.pitch) : s.pitch;
        s.jetpack = Boolean(msg.jetpack);
        s.inShip = Boolean(msg.inShip);
        if (Number.isInteger(Number(msg.holdingBlock))) {
          s.holdingBlock = Number(msg.holdingBlock);
        }
        const rawAboard = typeof msg.aboardShipId === 'string' && msg.aboardShipId.length > 0 ? msg.aboardShipId : null;
        s.aboardShipId = rawAboard && activeRoom.ships.has(rawAboard) ? rawAboard : null;
        s.shipLocalX = clampFinite(msg.shipLocalX, -24, 24, 0);
        s.shipLocalY = clampFinite(msg.shipLocalY, -16, 24, 0);
        s.shipLocalZ = clampFinite(msg.shipLocalZ, -24, 24, 0);
        s.shipLocalYaw = clampFinite(msg.shipLocalYaw, -Math.PI * 4, Math.PI * 4, 0);

        broadcast(
          activeRoom,
          {
            type: 'player:moved',
            id: playerId,
            planetId: s.planetId,
            playfield: s.playfield,
            x: s.x,
            y: s.y,
            z: s.z,
            yaw: s.yaw,
            pitch: s.pitch,
            jetpack: s.jetpack,
            inShip: s.inShip,
            holdingBlock: s.holdingBlock,
            aboardShipId: s.aboardShipId,
            shipLocalX: s.shipLocalX,
            shipLocalY: s.shipLocalY,
            shipLocalZ: s.shipLocalZ,
            shipLocalYaw: s.shipLocalYaw,
          },
          playerId,
        );
        return;
      }

      if (type === 'ship:upsert') {
        const blocks = sanitizeShipVoxels(msg.blocks);
        if (blocks.length === 0) return;
        const shipId = `ship_${playerId}`;
        if (!activeRoom.ships.has(shipId) && activeRoom.ships.size >= MAX_SHIPS_PER_ROOM) {
          return;
        }
        const existing = activeRoom.ships.get(shipId);
        const wantPilot = Boolean(msg.isPiloting);
        const pilotId = wantPilot ? playerId : existing?.pilotId && existing.pilotId !== playerId ? existing.pilotId : null;
        const pilotName = pilotId ? activeRoom.players.get(pilotId)?.state.name ?? selfEntry.state.name : null;

        const shipState: SharedShipState = {
          id: shipId,
          ownerId: playerId,
          ownerName: selfEntry.state.name,
          pilotId,
          pilotName,
          shipClass: sanitizeShipClass(msg.shipClass),
          planetId: sanitizePlanetId(msg.planetId ?? selfEntry.state.planetId),
          playfield: sanitizePlayfield(msg.playfield ?? selfEntry.state.playfield),
          x: clampFinite(msg.x, -600, 600, selfEntry.state.x),
          y: clampFinite(msg.y, -24, 260, selfEntry.state.y),
          z: clampFinite(msg.z, -600, 600, selfEntry.state.z),
          yaw: clampFinite(msg.yaw, -Math.PI * 4, Math.PI * 4, 0),
          vx: clampFinite(msg.vx, -80, 80, 0),
          vy: clampFinite(msg.vy, -80, 80, 0),
          vz: clampFinite(msg.vz, -80, 80, 0),
          thrusting: Boolean(msg.thrusting),
          blocks,
          hasCraftingBench: Boolean(msg.hasCraftingBench),
          hasO2Gen: Boolean(msg.hasO2Gen),
          hasHydroponics: Boolean(msg.hasHydroponics),
          hasDoor: Boolean(msg.hasDoor),
          reactorCount: Math.max(0, Math.min(20, Math.trunc(Number(msg.reactorCount) || 0))),
          fusionCount: Math.max(0, Math.min(20, Math.trunc(Number(msg.fusionCount) || 0))),
          interiorWalkableCount: Math.max(0, Math.min(340, Math.trunc(Number(msg.interiorWalkableCount) || 0))),
        };
        activeRoom.ships.set(shipId, shipState);
        broadcast(activeRoom, { type: 'ship:upserted', ship: shipState });
        return;
      }

      if (type === 'ship:update') {
        const shipId = typeof msg.shipId === 'string' ? msg.shipId : `ship_${playerId}`;
        const ship = activeRoom.ships.get(shipId);
        if (!ship) return;
        // Server-authoritative flight control: only active pilot (or unpiloted owner) can move the ship
        if (ship.pilotId !== playerId && !(ship.pilotId === null && ship.ownerId === playerId)) {
          return;
        }
        ship.planetId = sanitizePlanetId(msg.planetId ?? ship.planetId);
        ship.playfield = sanitizePlayfield(msg.playfield ?? ship.playfield);
        ship.x = clampFinite(msg.x, -600, 600, ship.x);
        ship.y = clampFinite(msg.y, -24, 260, ship.y);
        ship.z = clampFinite(msg.z, -600, 600, ship.z);
        ship.yaw = clampFinite(msg.yaw, -Math.PI * 4, Math.PI * 4, ship.yaw);
        ship.vx = clampFinite(msg.vx, -80, 80, 0);
        ship.vy = clampFinite(msg.vy, -80, 80, 0);
        ship.vz = clampFinite(msg.vz, -80, 80, 0);
        ship.thrusting = Boolean(msg.thrusting);

        broadcast(
          activeRoom,
          {
            type: 'ship:updated',
            shipId: ship.id,
            planetId: ship.planetId,
            playfield: ship.playfield,
            x: ship.x,
            y: ship.y,
            z: ship.z,
            yaw: ship.yaw,
            vx: ship.vx,
            vy: ship.vy,
            vz: ship.vz,
            thrusting: ship.thrusting,
          },
          playerId,
        );
        return;
      }

      if (type === 'ship:pilot') {
        const shipId = typeof msg.shipId === 'string' ? msg.shipId : '';
        const action = msg.action === 'release' ? 'release' : 'claim';
        const ship = activeRoom.ships.get(shipId);
        if (!ship) return;

        if (action === 'claim') {
          if (ship.pilotId !== null && ship.pilotId !== playerId) {
            ws.send(
              JSON.stringify({
                type: 'ship:pilotDenied',
                shipId: ship.id,
                pilotId: ship.pilotId,
                pilotName: ship.pilotName || 'Piloto',
              }),
            );
            return;
          }
          ship.pilotId = playerId;
          ship.pilotName = selfEntry.state.name;
          broadcast(activeRoom, {
            type: 'ship:pilotChanged',
            shipId: ship.id,
            pilotId: ship.pilotId,
            pilotName: ship.pilotName,
          });
        } else {
          if (ship.pilotId === playerId) {
            ship.pilotId = null;
            ship.pilotName = null;
            ship.thrusting = false;
            ship.vx = 0;
            ship.vy = 0;
            ship.vz = 0;
            broadcast(activeRoom, {
              type: 'ship:pilotChanged',
              shipId: ship.id,
              pilotId: null,
              pilotName: null,
            });
          }
        }
        return;
      }

      if (type === 'ship:remove') {
        const shipId = typeof msg.shipId === 'string' ? msg.shipId : `ship_${playerId}`;
        const ship = activeRoom.ships.get(shipId);
        if (!ship || ship.ownerId !== playerId) return;
        activeRoom.ships.delete(shipId);
        for (const entry of activeRoom.players.values()) {
          if (entry.state.aboardShipId === shipId) {
            entry.state.aboardShipId = null;
          }
        }
        broadcast(activeRoom, { type: 'ship:removed', shipId });
        return;
      }

      if (type === 'planet:switch') {
        const planetId = sanitizePlanetId(msg.planetId);
        selfEntry.state.planetId = planetId;
        selfEntry.state.x = clampFinite(msg.x, -600, 600, 0);
        selfEntry.state.y = clampFinite(msg.y, -32, 260, 14);
        selfEntry.state.z = clampFinite(msg.z, -600, 600, 0);
        ws.send(
          JSON.stringify({
            type: 'planet:blocks',
            planetId,
            blocks: serializeBlocksForPlanet(activeRoom, planetId),
          }),
        );
        broadcast(
          activeRoom,
          {
            type: 'player:moved',
            id: playerId,
            planetId,
            playfield: selfEntry.state.playfield,
            x: selfEntry.state.x,
            y: selfEntry.state.y,
            z: selfEntry.state.z,
            yaw: selfEntry.state.yaw,
            pitch: selfEntry.state.pitch,
            jetpack: selfEntry.state.jetpack,
            inShip: selfEntry.state.inShip,
            holdingBlock: selfEntry.state.holdingBlock,
            aboardShipId: selfEntry.state.aboardShipId,
            shipLocalX: selfEntry.state.shipLocalX,
            shipLocalY: selfEntry.state.shipLocalY,
            shipLocalZ: selfEntry.state.shipLocalZ,
            shipLocalYaw: selfEntry.state.shipLocalYaw,
          },
          playerId,
        );
        return;
      }

      if (type === 'block:set') {
        const planetId = sanitizePlanetId(msg.planetId ?? selfEntry.state.planetId);
        const x = Math.floor(Number(msg.x));
        const y = Math.floor(Number(msg.y));
        const z = Math.floor(Number(msg.z));
        const blockId = Math.floor(Number(msg.blockId));

        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
        if (Math.abs(x) > 96 || y < 0 || y > 96 || Math.abs(z) > 96) return;
        if (blockId < 0 || blockId > 32) return;

        const planetMap = getPlanetBlockMap(activeRoom, planetId);
        const key = `${x},${y},${z}`;
        if (planetMap.size < MAX_BLOCKS_PER_PLANET || planetMap.has(key)) {
          planetMap.set(key, blockId);
        }

        broadcast(
          activeRoom,
          {
            type: 'block:updated',
            planetId,
            x,
            y,
            z,
            blockId,
            by: playerId,
          },
          playerId,
        );
        return;
      }

      if (type === 'chat:send') {
        const text = String(msg.text ?? '')
          .replace(/[<>]/g, '')
          .trim()
          .slice(0, 140);
        if (!text) return;
        const entry: ChatEntry = {
          id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sender: selfEntry.state.name,
          color: selfEntry.state.color,
          text,
          timestamp: Date.now(),
        };
        activeRoom.chat.push(entry);
        if (activeRoom.chat.length > 40) {
          activeRoom.chat.splice(0, activeRoom.chat.length - 40);
        }
        broadcast(activeRoom, { type: 'chat:msg', entry });
      }
    });

    ws.on('close', () => {
      clearInterval(pingTimer);
      if (activeRoom) {
        cleanupPlayerFromRoom(activeRoom, playerId);
      }
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
        ws: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ASTROVOX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ASTROVOX server:', err);
  process.exit(1);
});

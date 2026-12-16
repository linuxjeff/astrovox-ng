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
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  jetpack: boolean;
  inShip: boolean;
  holdingBlock: number;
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
  chat: ChatEntry[];
  /** Epoch ms used to derive synced planetary time of day */
  epochMs: number;
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const MAX_BLOCKS_PER_PLANET = 12000;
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
  return 'kepler';
}

function getOrCreateRoom(code: string): RoomState {
  let room = rooms.get(code);
  if (!room) {
    room = {
      code,
      createdAt: Date.now(),
      blocks: new Map(),
      players: new Map(),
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
    map = new Map();
    room.blocks.set(planetId, map);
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
  const wss = new WebSocketServer({ noServer: true });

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
          activeRoom.players.delete(playerId);
          broadcast(activeRoom, { type: 'player:left', id: playerId });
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
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 14,
          z: Number(msg.z) || 0,
          yaw: Number(msg.yaw) || 0,
          pitch: Number(msg.pitch) || 0,
          jetpack: false,
          inShip: false,
          holdingBlock: 1,
        };

        room.players.set(playerId, { ws, state: playerState });

        const playersList = Array.from(room.players.values()).map((p) => p.state);
        ws.send(
          JSON.stringify({
            type: 'welcome',
            id: playerId,
            roomCode: room.code,
            color,
            epochMs: room.epochMs,
            serverNow: Date.now(),
            players: playersList,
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
        s.x = Math.max(-256, Math.min(256, x));
        s.y = Math.max(-32, Math.min(220, y));
        s.z = Math.max(-256, Math.min(256, z));
        s.yaw = Number.isFinite(Number(msg.yaw)) ? Number(msg.yaw) : s.yaw;
        s.pitch = Number.isFinite(Number(msg.pitch)) ? Number(msg.pitch) : s.pitch;
        s.jetpack = Boolean(msg.jetpack);
        s.inShip = Boolean(msg.inShip);
        if (Number.isInteger(Number(msg.holdingBlock))) {
          s.holdingBlock = Number(msg.holdingBlock);
        }

        broadcast(
          activeRoom,
          {
            type: 'player:moved',
            id: playerId,
            planetId: s.planetId,
            x: s.x,
            y: s.y,
            z: s.z,
            yaw: s.yaw,
            pitch: s.pitch,
            jetpack: s.jetpack,
            inShip: s.inShip,
            holdingBlock: s.holdingBlock,
          },
          playerId,
        );
        return;
      }

      if (type === 'planet:switch') {
        const planetId = sanitizePlanetId(msg.planetId);
        selfEntry.state.planetId = planetId;
        selfEntry.state.x = Number(msg.x) || 0;
        selfEntry.state.y = Number(msg.y) || 14;
        selfEntry.state.z = Number(msg.z) || 0;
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
            x: selfEntry.state.x,
            y: selfEntry.state.y,
            z: selfEntry.state.z,
            yaw: selfEntry.state.yaw,
            pitch: selfEntry.state.pitch,
            jetpack: false,
            inShip: false,
            holdingBlock: selfEntry.state.holdingBlock,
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
        activeRoom.players.delete(playerId);
        broadcast(activeRoom, { type: 'player:left', id: playerId });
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

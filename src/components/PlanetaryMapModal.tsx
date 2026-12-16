import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  Home,
  Lock,
  Map as MapIcon,
  MapPin,
  Pickaxe,
  Plus,
  Rocket,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  X,
  ArchiveRestore,
  Store,
  Orbit,
  Swords,
} from 'lucide-react';
import {
  BIOMES,
  DungeonStatusInfo,
  GameMode,
  getPlanetDungeonsAround,
  getPlanetVillagesAround,
  HudSnapshot,
  MapMarker,
  MarkerIconType,
  ORBITAL_STATION_POS,
  OrbitalSiteStatusInfo,
  PLANETS,
  PlanetId,
  PlayfieldType,
  PoiStatusInfo,
  RemotePlayerInfo,
  SHIP_CLASS_SPECS,
  ShipSummaryHud,
  STAR_SYSTEM_ORDER,
  STAR_SYSTEMS,
  TechTombHud,
  VillageStatusInfo,
} from '../game/types';

interface PlanetaryMapModalProps {
  gameMode: GameMode;
  playfield: PlayfieldType;
  orbitalWaypoints: HudSnapshot['orbitalWaypoints'];
  orbitalSites: OrbitalSiteStatusInfo[];
  currentPlanet: PlanetId;
  playerCoords: [number, number, number];
  playerYaw: number;
  hasBuiltShip: boolean;
  activeShip: ShipSummaryHud | null;
  shipCoords: [number, number] | null;
  tombs: TechTombHud[];
  villageCoords: [number, number];
  villages: VillageStatusInfo[];
  orbitalStationCoords: [number, number, number];
  pois: PoiStatusInfo[];
  dungeons: DungeonStatusInfo[];
  markers: MapMarker[];
  trackedMarkerId: string | null;
  remotePlayers: RemotePlayerInfo[];
  sampleTerrainHeight: (wx: number, wz: number) => number;
  sampleBiomeTint?: (wx: number, wz: number) => [number, number, number];
  onAddMarker: (label: string, x: number, z: number, color: string, icon: MarkerIconType) => void;
  onRemoveMarker: (id: string) => void;
  onTrackMarker: (id: string | null) => void;
  onTravelPlanet: (planetId: PlanetId) => void;
  onReenterPlanet?: () => void;
  onOpenCraft: () => void;
  onOpenShipPanel: () => void;
  onClose: () => void;
}

function formatRemainingMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSec % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

const MAP_SIZE = 380;
const ZOOM_SCALES = [
  { half: 120, label: '240m', grid: 40 },
  { half: 320, label: '640m', grid: 100 },
  { half: 800, label: '1.6km', grid: 250 },
] as const;

const MARKER_COLORS = [
  { hex: '#38bdf8', label: 'Ciano' },
  { hex: '#f59e0b', label: 'Âmbar' },
  { hex: '#22c55e', label: 'Esmeralda' },
  { hex: '#f43f5e', label: 'Rosa' },
  { hex: '#a855f7', label: 'Roxo' },
];

const MARKER_ICONS: Array<{ id: MarkerIconType; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'pin', label: 'Ponto', Icon: MapPin },
  { id: 'base', label: 'Base', Icon: Home },
  { id: 'ore', label: 'Minério', Icon: Pickaxe },
  { id: 'danger', label: 'Perigo', Icon: ShieldAlert },
];

export const PlanetaryMapModal: React.FC<PlanetaryMapModalProps> = ({
  gameMode,
  playfield,
  orbitalWaypoints,
  orbitalSites,
  currentPlanet,
  playerCoords,
  playerYaw,
  hasBuiltShip,
  activeShip,
  shipCoords,
  tombs,
  villageCoords,
  villages,
  orbitalStationCoords,
  pois,
  dungeons,
  markers,
  trackedMarkerId,
  remotePlayers,
  sampleTerrainHeight,
  sampleBiomeTint,
  onAddMarker,
  onRemoveMarker,
  onTrackMarker,
  onTravelPlanet,
  onReenterPlanet,
  onOpenCraft,
  onOpenShipPanel,
  onClose,
}) => {
  const isCreative = gameMode === 'creative';
  const isOrbit = playfield === 'orbit';
  const [tab, setTab] = useState<'surface' | 'galaxy'>('surface');
  const [zoomIdx, setZoomIdx] = useState<number>(0);
  const [mapCenter, setMapCenter] = useState<[number, number]>([playerCoords[0], playerCoords[2]]);
  const [selectedCoords, setSelectedCoords] = useState<[number, number]>([
    playerCoords[0],
    playerCoords[2],
  ]);
  const [label, setLabel] = useState('');
  const [color, setColor] = useState('#38bdf8');
  const [icon, setIcon] = useState<MarkerIconType>('base');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const planet = PLANETS[currentPlanet];
  const zoomCfg = ZOOM_SCALES[zoomIdx];
  const halfExtent = zoomCfg.half;

  // Dynamically compute procedural cities & dungeons across whatever infinite sector the map is viewing
  const mapVillages = useMemo<VillageStatusInfo[]>(() => {
    const sectorRadius = zoomIdx === 2 ? 4 : zoomIdx === 1 ? 3 : 2;
    const defs = getPlanetVillagesAround(currentPlanet, mapCenter[0], mapCenter[1], sectorRadius);
    const merged = new Map<string, VillageStatusInfo>();
    for (const v of villages) merged.set(v.id, v);
    for (const def of defs) {
      merged.set(def.id, {
        id: def.id,
        name: def.name,
        subtitle: def.subtitle,
        x: def.x,
        z: def.z,
        distance: Math.round(Math.hypot(def.x - playerCoords[0], def.z - playerCoords[2])),
        isStarter: def.isStarter,
      });
    }
    return Array.from(merged.values()).sort((a, b) => a.distance - b.distance);
  }, [currentPlanet, mapCenter, zoomIdx, villages, playerCoords]);

  const mapDungeons = useMemo<DungeonStatusInfo[]>(() => {
    const sectorRadius = zoomIdx === 2 ? 5 : zoomIdx === 1 ? 3 : 2;
    const clearedSet = new Set<string>();
    for (const d of dungeons) {
      if (d.cleared) clearedSet.add(d.id);
    }
    try {
      const raw = localStorage.getItem('astrovox_cleared_dungeons_v1');
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          for (const id of arr) if (typeof id === 'string') clearedSet.add(id);
        }
      }
    } catch {
      // ignore storage read error
    }
    const defs = getPlanetDungeonsAround(currentPlanet, mapCenter[0], mapCenter[1], sectorRadius);
    const merged = new Map<string, DungeonStatusInfo>();
    for (const d of dungeons) merged.set(d.id, d);
    for (const def of defs) {
      merged.set(def.id, {
        id: def.id,
        name: def.name,
        subtitle: def.subtitle,
        tier: def.tier,
        x: def.x,
        z: def.z,
        accentColor: def.accentColor,
        cleared: clearedSet.has(def.id),
        distance: Math.round(Math.hypot(def.x - playerCoords[0], def.z - playerCoords[2])),
      });
    }
    return Array.from(merged.values()).sort((a, b) => a.distance - b.distance);
  }, [currentPlanet, mapCenter, zoomIdx, dungeons, playerCoords]);

  const worldToCanvas = (wx: number, wz: number): [number, number] => {
    const cx = ((wx - mapCenter[0] + halfExtent) / (halfExtent * 2)) * MAP_SIZE;
    const cy = ((wz - mapCenter[1] + halfExtent) / (halfExtent * 2)) * MAP_SIZE;
    return [cx, cy];
  };

  const canvasToWorld = (cx: number, cy: number): [number, number] => {
    const wx = Math.round((cx / MAP_SIZE) * (halfExtent * 2) - halfExtent + mapCenter[0]);
    const wz = Math.round((cy / MAP_SIZE) * (halfExtent * 2) - halfExtent + mapCenter[1]);
    return [wx, wz];
  };

  // Render dynamic topographic sector centered on mapCenter for immense procedural worlds
  const terrainImage = useMemo(() => {
    const off = document.createElement('canvas');
    off.width = MAP_SIZE;
    off.height = MAP_SIZE;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const step = 4;
    const cX = mapCenter[0];
    const cZ = mapCenter[1];

    for (let py = 0; py < MAP_SIZE; py += step) {
      for (let px = 0; px < MAP_SIZE; px += step) {
        const wx = Math.round(((px + step * 0.5) / MAP_SIZE) * (halfExtent * 2) - halfExtent + cX);
        const wz = Math.round(((py + step * 0.5) / MAP_SIZE) * (halfExtent * 2) - halfExtent + cZ);
        const h = sampleTerrainHeight(wx, wz);
        const tint = sampleBiomeTint ? sampleBiomeTint(wx, wz) : planet.surfaceTint;
        const elev = Math.max(0, Math.min(1, (h - 3) / 36));
        const contourBoost = h % 4 === 0 ? 1.11 : 1.0;
        const r = Math.min(255, Math.round((20 + elev * 102 * tint[0]) * contourBoost));
        const g = Math.min(255, Math.round((26 + elev * 102 * tint[1]) * contourBoost));
        const b = Math.min(255, Math.round((38 + elev * 102 * tint[2]) * contourBoost));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(px, py, step, step);
      }
    }

    // Dynamic world-aligned coordinate grid
    const grid = zoomCfg.grid;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.17)';
    ctx.lineWidth = 1;
    const startX = Math.floor((cX - halfExtent) / grid) * grid;
    for (let wx = startX; wx <= cX + halfExtent; wx += grid) {
      const gx = ((wx - cX + halfExtent) / (halfExtent * 2)) * MAP_SIZE;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, MAP_SIZE);
      ctx.stroke();
    }
    const startZ = Math.floor((cZ - halfExtent) / grid) * grid;
    for (let wz = startZ; wz <= cZ + halfExtent; wz += grid) {
      const gy = ((wz - cZ + halfExtent) / (halfExtent * 2)) * MAP_SIZE;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(MAP_SIZE, gy);
      ctx.stroke();
    }

    // Cardinal direction labels
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.textAlign = 'center';
    ctx.fillText('N', MAP_SIZE / 2, 14);
    ctx.fillText('S', MAP_SIZE / 2, MAP_SIZE - 6);
    ctx.textAlign = 'left';
    ctx.fillText('O', 7, MAP_SIZE / 2 + 4);
    ctx.textAlign = 'right';
    ctx.fillText('L', MAP_SIZE - 7, MAP_SIZE / 2 + 4);

    return off;
  }, [currentPlanet, planet.surfaceTint, sampleTerrainHeight, mapCenter, halfExtent, zoomCfg.grid]);

  // Draw live overlay (POIs, custom markers, tracked guide line, co-op teammates, player arrow)
  useEffect(() => {
    if (tab !== 'surface') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, MAP_SIZE, MAP_SIZE);

    // True Orbital Space Radar View when player is in space orbit!
    if (isOrbit) {
      ctx.fillStyle = '#020510';
      ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

      const cx0 = MAP_SIZE / 2;
      const cy0 = MAP_SIZE / 2;
      const orbScale = MAP_SIZE / 340; // covers [-170, 170] orbital sector

      // Radar rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 1;
      for (const r of [55, 110, 165]) {
        ctx.beginPath();
        ctx.arc(cx0, cy0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx0, 0);
      ctx.lineTo(cx0, MAP_SIZE);
      ctx.moveTo(0, cy0);
      ctx.lineTo(MAP_SIZE, cy0);
      ctx.stroke();

      // Planet silhouette below center
      const pGrad = ctx.createRadialGradient(cx0 - 8, cy0 - 8, 6, cx0, cy0, 38);
      pGrad.addColorStop(0, `#${planet.ringColor.toString(16).padStart(6, '0')}`);
      pGrad.addColorStop(1, `#${planet.ringPlanetColor.toString(16).padStart(6, '0')}`);
      ctx.fillStyle = pGrad;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(cx0, cy0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Orbital waypoints (Polaris Station, Explorable Orbital Sites & Space Asteroids)
      for (const wp of orbitalWaypoints) {
        if (wp.kind === 'planet') continue;
        const wx = cx0 + wp.x * orbScale;
        const wy = cy0 + wp.z * orbScale;
        if (wp.kind === 'station') {
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(wx, wy, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(wx, wy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#67e8f9';
          ctx.textAlign = 'center';
          ctx.fillText('Estação Polaris', wx, wy - 13);
        } else if (wp.kind === 'orbital_site') {
          ctx.save();
          ctx.translate(wx, wy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = wp.explored ? '#334155' : wp.color;
          ctx.strokeStyle = wp.explored ? '#94a3b8' : '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.fillRect(-5.5, -5.5, 11, 11);
          ctx.strokeRect(-5.5, -5.5, 11, 11);
          ctx.restore();
          ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = wp.explored ? '#94a3b8' : '#fef08a';
          ctx.textAlign = 'center';
          const shortLabel = wp.label.split(' ').slice(0, 2).join(' ');
          ctx.fillText(shortLabel, wx, wy - 11);
        } else {
          ctx.fillStyle = wp.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '9px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.fillText(wp.label.replace('Asteroide de ', ''), wx, wy + 13);
        }
      }

      // Ship / Astronaut arrow in orbit
      const ox = cx0 + playerCoords[0] * orbScale;
      const oy = cy0 + playerCoords[2] * orbScale;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-playerYaw);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(6, 7);
      ctx.lineTo(0, 4);
      ctx.lineTo(-6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.drawImage(terrainImage, 0, 0);

    const [px, py] = worldToCanvas(playerCoords[0], playerCoords[2]);

    // Crash site wreckage indicator on Akua-442 (Kepler)
    if (currentPlanet === 'kepler') {
      const [wx, wy] = worldToCanvas(4, 4);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(wx - 5, wy - 5);
      ctx.lineTo(wx + 5, wy + 5);
      ctx.moveTo(wx + 5, wy - 5);
      ctx.lineTo(wx - 5, wy + 5);
      ctx.stroke();
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText('Queda', wx, wy + 15);
    }

    // Built Spaceship / HV marker
    if (hasBuiltShip && shipCoords) {
      const [sx, sy] = worldToCanvas(shipCoords[0], shipCoords[1]);
      ctx.fillStyle =
        activeShip?.shipClass === 'large'
          ? '#f59e0b'
          : activeShip?.shipClass === 'hover'
            ? '#10b981'
            : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 5, sy + 5);
      ctx.lineTo(sx - 5, sy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(
        activeShip?.shipClass === 'large'
          ? 'Nave CV'
          : activeShip?.shipClass === 'hover'
            ? 'Planador HV'
            : 'Nave SV',
        sx,
        sy - 9,
      );
    }

    // Procedural Planetary Cities & Outposts (Unlimited across sectors)
    for (const v of mapVillages) {
      const [vx, vy] = worldToCanvas(v.x, v.z);
      if (vx < -20 || vx > MAP_SIZE + 20 || vy < -20 || vy > MAP_SIZE + 20) continue;
      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.6;
      ctx.fillRect(vx - 6, vy - 6, 12, 12);
      ctx.strokeRect(vx - 6, vy - 6, 12, 12);
      ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#6ee7b7';
      ctx.textAlign = 'center';
      const shortCity = v.name.split(' ').slice(0, 2).join(' ');
      ctx.fillText(shortCity, vx, vy - 10);
    }

    // Exploration POIs (diamond beacons)
    for (const poi of pois) {
      const [ox, oy] = worldToCanvas(poi.x, poi.z);
      if (ox < -20 || ox > MAP_SIZE + 20 || oy < -20 || oy > MAP_SIZE + 20) continue;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = poi.looted ? '#475569' : poi.accentColor;
      ctx.strokeStyle = poi.looted ? '#94a3b8' : '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();

      ctx.font = '10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = poi.looted ? '#94a3b8' : '#f8fafc';
      ctx.textAlign = 'center';
      const shortName = poi.name.split(' ').slice(0, 2).join(' ');
      ctx.fillText(shortName, ox, oy + 16);
    }

    // Procedural Underground Dungeons (Unlimited across sectors)
    for (const d of mapDungeons) {
      const [dx, dy] = worldToCanvas(d.x, d.z);
      if (dx < -20 || dx > MAP_SIZE + 20 || dy < -20 || dy > MAP_SIZE + 20) continue;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 6;
        const rx = Math.cos(ang) * 7.5;
        const ry = Math.sin(ang) * 7.5;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fillStyle = d.cleared ? '#334155' : '#1e1033';
      ctx.fill();
      ctx.strokeStyle = d.cleared ? '#94a3b8' : d.accentColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = d.cleared ? '#94a3b8' : d.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = d.cleared ? '#94a3b8' : '#e9d5ff';
      ctx.textAlign = 'center';
      ctx.fillText(`Masmorra Nv.${d.tier}`, dx, dy - 11);
    }

    // Tech Tombs (recovery beacons)
    for (const tomb of tombs) {
      const [tx, ty] = worldToCanvas(tomb.x, tomb.z);
      const isTimed = tomb.remainingMs !== null;
      const tombColor = isTimed ? '#f43f5e' : '#38bdf8';

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = tombColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = tombColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillStyle = isTimed ? '#fda4af' : '#bae6fd';
      ctx.textAlign = 'center';
      const timerLabel = isTimed ? formatRemainingMs(tomb.remainingMs!) : '∞';
      ctx.fillText(`Túmulo (${timerLabel})`, tx, ty - 11);
    }

    // Custom User Markers
    for (const m of markers) {
      const [mx, my] = worldToCanvas(m.x, m.z);
      const isTracked = m.id === trackedMarkerId;

      if (isTracked) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(mx, my, isTracked ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isTracked ? 2 : 1.3;
      ctx.stroke();

      ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(m.label, mx, my - 10);
    }

    // Selected map click target reticle
    const [selX, selY] = worldToCanvas(selectedCoords[0], selectedCoords[1]);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(selX, selY, 8, 0, Math.PI * 2);
    ctx.stroke();

    // Co-op teammates on this planet
    for (const rp of remotePlayers) {
      if (rp.planetId !== currentPlanet) continue;
      const [rx, ry] = worldToCanvas(rp.x, rp.z);
      ctx.beginPath();
      ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = rp.color || '#34d399';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Player live directional arrow (forward = (-sin(yaw), -cos(yaw)))
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [
    tab,
    isOrbit,
    orbitalWaypoints,
    planet.ringColor,
    planet.ringPlanetColor,
    terrainImage,
    playerCoords,
    playerYaw,
    currentPlanet,
    hasBuiltShip,
    activeShip?.shipClass,
    shipCoords,
    tombs,
    villageCoords,
    mapVillages,
    orbitalStationCoords,
    pois,
    mapDungeons,
    markers,
    trackedMarkerId,
    remotePlayers,
    selectedCoords,
    mapCenter,
    halfExtent,
  ]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = MAP_SIZE / rect.width;
    const scaleY = MAP_SIZE / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    const [wx, wz] = canvasToWorld(cx, cy);
    setSelectedCoords([wx, wz]);
  };

  const handleCreateMarker = (e: React.FormEvent) => {
    e.preventDefault();
    onAddMarker(label || 'Marcador', selectedCoords[0], selectedCoords[1], color, icon);
    setLabel('');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/75">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <MapIcon className="w-5 h-5 text-sky-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              {isOrbit
                ? `Radar do Setor Orbital — ${planet.name}`
                : `Mapa Planetário e Navegação — ${planet.name}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center justify-between gap-2 px-5 pt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('surface')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'surface'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              {isOrbit ? <Orbit className="w-3.5 h-3.5" /> : <Compass className="w-3.5 h-3.5" />}
              {isOrbit ? 'Radar Orbital' : 'Mapa do Planeta'}
            </button>
            <button
              type="button"
              onClick={() => setTab('galaxy')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'galaxy'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Rocket className="w-3.5 h-3.5" />
              Mapa Estelar (Planetas)
            </button>
          </div>
          <div className="text-xs font-mono-num text-slate-400 hidden sm:block">
            Posição: X {playerCoords[0]} · Z {playerCoords[2]}
          </div>
        </div>

        {tab === 'surface' ? (
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5">
            {/* Left: Infinite Pan/Zoom Topographic Planetary Map */}
            <div className="flex flex-col items-center">
              <div className="mb-2 w-full max-w-[380px] flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  {ZOOM_SCALES.map((z, idx) => (
                    <button
                      key={z.label}
                      type="button"
                      onClick={() => setZoomIdx(idx)}
                      className={`px-2 py-1 rounded text-[11px] font-mono-num font-semibold cursor-pointer ${
                        zoomIdx === idx
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {z.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    title="Mover Norte"
                    onClick={() => setMapCenter(([x, z]) => [x, z - Math.round(halfExtent * 0.55)])}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    N
                  </button>
                  <button
                    type="button"
                    title="Mover Sul"
                    onClick={() => setMapCenter(([x, z]) => [x, z + Math.round(halfExtent * 0.55)])}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    S
                  </button>
                  <button
                    type="button"
                    title="Mover Oeste"
                    onClick={() => setMapCenter(([x, z]) => [x - Math.round(halfExtent * 0.55), z])}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    O
                  </button>
                  <button
                    type="button"
                    title="Mover Leste"
                    onClick={() => setMapCenter(([x, z]) => [x + Math.round(halfExtent * 0.55), z])}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    L
                  </button>
                  <button
                    type="button"
                    title="Centralizar no jogador"
                    onClick={() => setMapCenter([playerCoords[0], playerCoords[2]])}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative w-full max-w-[380px] aspect-square rounded-xl overflow-hidden border border-slate-700 bg-[#050811]">
                <canvas
                  ref={canvasRef}
                  width={MAP_SIZE}
                  height={MAP_SIZE}
                  onClick={handleCanvasClick}
                  className="w-full h-full cursor-crosshair block"
                />
              </div>
              <div className="mt-2.5 w-full max-w-[380px] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Mapa procedural infinito · Clique para marcar</span>
                <span className="font-mono-num text-sky-300">
                  Alvo: X {selectedCoords[0]} · Z {selectedCoords[1]}
                </span>
              </div>
            </div>

            {/* Right: Create Custom Marker + Marker List + Exploration POIs */}
            <div className="space-y-4 min-w-0">
              {/* Create Marker Form */}
              <form
                onSubmit={handleCreateMarker}
                className="p-3.5 rounded-lg bg-[#0f172a] border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-100">
                    Criar Marcador no Mapa
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCoords([playerCoords[0], playerCoords[2]])}
                    className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    Usar Posição Atual
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Nome (ex: Minha Base, Titânio...)"
                    className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-[#060a14] border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Criar
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {MARKER_ICONS.map(({ id, label: iconLabel, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setIcon(id)}
                        title={iconLabel}
                        className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 cursor-pointer ${
                          icon === id
                            ? 'bg-slate-200 text-slate-950 font-semibold'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span className="hidden sm:inline">{iconLabel}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {MARKER_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        aria-label={c.label}
                        onClick={() => setColor(c.hex)}
                        className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                          color === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </form>

              {/* Tech Tombs & Commercial Hubs */}
              {tombs.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-rose-300 mb-2 flex items-center gap-1.5">
                    <ArchiveRestore className="w-3.5 h-3.5 text-rose-400" />
                    Túmulos Tecnológicos Ativos ({tombs.length})
                  </div>
                  <div className="space-y-1.5">
                    {tombs.map((tomb) => {
                      const isTimed = tomb.remainingMs !== null;
                      return (
                        <button
                          key={tomb.id}
                          type="button"
                          onClick={() => {
                            setSelectedCoords([tomb.x, tomb.z]);
                            setMapCenter([tomb.x, tomb.z]);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs text-left cursor-pointer ${
                            isTimed
                              ? 'bg-rose-950/40 hover:bg-rose-950/65 border-rose-500/55'
                              : 'bg-sky-950/35 hover:bg-sky-950/60 border-sky-500/55'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-100 truncate">
                              Túmulo Tecnológico · {tomb.totalItems} itens
                              {tomb.angelitas > 0 && (
                                <span className="text-fuchsia-300"> · {tomb.angelitas} Ang.</span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-num text-slate-400">
                              ({tomb.x}, {tomb.z}) · Alt {tomb.y}m
                            </div>
                          </div>
                          <div className="text-right shrink-0 font-mono-num">
                            <div className={isTimed ? 'text-rose-300 font-bold' : 'text-sky-300 font-bold'}>
                              {isTimed ? formatRemainingMs(tomb.remainingMs!) : 'Permanente'}
                            </div>
                            <div className="text-[10px] text-slate-400">{tomb.distance}m</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isOrbit ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-sky-950/35 border border-sky-500/45 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-sky-200 flex items-center gap-1.5">
                          <Orbit className="w-4 h-4 text-sky-400" />
                          Espaço Orbital de {planet.name}
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Explore locais orbitais à deriva, atraque na{' '}
                          <strong>{ORBITAL_STATION_POS.name}</strong> ou minere asteroides ricos em
                          minérios raros.
                        </p>
                      </div>
                    </div>
                    {onReenterPlanet && (
                      <button
                        type="button"
                        onClick={() => {
                          onReenterPlanet();
                          onClose();
                        }}
                        className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Iniciar Reentrada Atmosférica em {planet.name} (O)
                      </button>
                    )}
                  </div>

                  {/* Explorable Orbital Sites */}
                  {orbitalSites.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-amber-300 mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        Locais Exploráveis em Órbita (
                        {orbitalSites.filter((s) => !s.explored).length}/{orbitalSites.length} disponíveis)
                      </div>
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {orbitalSites.map((site) => (
                          <div
                            key={site.id}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                              site.explored
                                ? 'bg-[#0f172a] border-slate-800 opacity-70'
                                : 'bg-amber-950/20 border-amber-500/40'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rotate-45 shrink-0"
                                  style={{ backgroundColor: site.explored ? '#475569' : site.accentColor }}
                                />
                                <span
                                  className={`font-semibold truncate ${
                                    site.explored ? 'text-slate-500 line-through' : 'text-slate-100'
                                  }`}
                                >
                                  {site.name}
                                </span>
                              </div>
                              <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                                {site.subtitle}
                              </div>
                            </div>
                            <div className="text-right shrink-0 font-mono-num">
                              <div className={site.explored ? 'text-slate-500' : 'text-sky-300 font-bold'}>
                                {site.distance}m
                              </div>
                              <div
                                className={`text-[10px] ${
                                  site.explored
                                    ? 'text-slate-500'
                                    : site.guardiansAlive > 0
                                      ? 'text-rose-300'
                                      : 'text-emerald-300'
                                }`}
                              >
                                {site.explored
                                  ? 'Explorado'
                                  : site.guardiansAlive > 0
                                    ? `${site.guardiansAlive} Guarda(s)`
                                    : 'Livre'}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="text-xs font-semibold text-sky-300 mb-2">
                      Estação e Cinturão de Asteroides ({orbitalWaypoints.filter((w) => w.kind !== 'orbital_site').length})
                    </div>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {orbitalWaypoints
                        .filter((wp) => wp.kind !== 'orbital_site')
                        .map((wp, idx) => (
                          <div
                            key={`${wp.label}_${idx}`}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-800 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: wp.color }}
                              />
                              <span className="font-semibold text-slate-100 truncate">{wp.label}</span>
                            </div>
                            <span className="font-mono-num text-sky-300 shrink-0">{wp.distance}m</span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-emerald-300 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-emerald-400" />
                      Cidades e Entrepostos no Setor ({mapVillages.length})
                    </span>
                    <span className="text-[10px] font-normal text-slate-400">
                      Geração procedural infinita
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {mapVillages.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedCoords([v.x, v.z]);
                          setMapCenter([v.x, v.z]);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-950/30 hover:bg-emerald-950/55 border border-emerald-500/40 text-xs text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-emerald-200 truncate">{v.name}</div>
                          <div className="text-[10px] font-mono-num text-slate-400 truncate">
                            {v.subtitle} · ({v.x}, {v.z})
                          </div>
                        </div>
                        <span className="font-mono-num text-[11px] text-emerald-300 shrink-0">
                          {v.distance}m
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-sky-950/25 border border-sky-500/35 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-sky-200 truncate flex items-center gap-1">
                        <Orbit className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        {ORBITAL_STATION_POS.name} + 5 Locais Orbitais
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Decole acima de 78m com SV ou CV para explorar o espaço orbital
                      </div>
                    </div>
                    <span className="font-mono-num text-[10px] text-sky-300 shrink-0">
                      ÓRBITA
                    </span>
                  </div>
                </div>
              )}

              {/* Saved Custom Markers */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  Seus Marcadores ({markers.length})
                </div>
                {markers.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Nenhum marcador neste planeta. Clique no mapa acima para marcar bases ou jazidas.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {markers.map((m) => {
                      const dist = Math.round(Math.hypot(m.x - playerCoords[0], m.z - playerCoords[2]));
                      const tracked = trackedMarkerId === m.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                            tracked
                              ? 'bg-sky-950/35 border-sky-500/60'
                              : 'bg-[#0f172a] border-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: m.color }}
                            />
                            <span className="font-semibold text-slate-100 truncate">{m.label}</span>
                            <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                              ({m.x}, {m.z}) · {dist}m
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onTrackMarker(tracked ? null : m.id)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                                tracked
                                  ? 'bg-sky-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-300 hover:text-white'
                              }`}
                            >
                              <Target className="w-3 h-3" />
                              {tracked ? 'Rastreando' : 'Rastrear'}
                            </button>
                            <button
                              type="button"
                              aria-label="Remover marcador"
                              onClick={() => onRemoveMarker(m.id)}
                              className="p-1.5 rounded bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Procedural Underground Dungeons */}
              {!isOrbit && mapDungeons.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-purple-300 mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 text-purple-400" />
                      Masmorras no Setor ({mapDungeons.filter((d) => !d.cleared).length}/{mapDungeons.length} disponíveis)
                    </span>
                    <span className="text-[10px] font-normal text-slate-400">Sem limite</span>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {mapDungeons.map((d) => (
                      <div
                        key={d.id}
                        onClick={() => {
                          setSelectedCoords([d.x, d.z]);
                          setMapCenter([d.x, d.z]);
                        }}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                          d.cleared
                            ? 'bg-[#0f172a] border-slate-800 hover:bg-slate-800/70'
                            : 'bg-purple-950/30 border-purple-500/45 hover:bg-purple-950/55'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: d.cleared ? '#475569' : d.accentColor }}
                            />
                            <span
                              className={`font-semibold truncate ${
                                d.cleared ? 'text-slate-500 line-through' : 'text-purple-100'
                              }`}
                            >
                              {d.name}
                            </span>
                            <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-purple-300 shrink-0">
                              Nv.{d.tier}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">{d.subtitle}</div>
                        </div>
                        <div className="text-right shrink-0 font-mono-num">
                          <div className={d.cleared ? 'text-slate-500' : 'text-purple-300 font-bold'}>
                            {d.distance}m
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {d.cleared ? 'Concluída' : `(${d.x}, ${d.z})`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Exploration Locations / POIs */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  Localidades com Recompensas ({pois.filter((p) => !p.looted).length}/{pois.length} disponíveis)
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {pois.map((poi) => (
                    <div
                      key={poi.id}
                      onClick={() => setSelectedCoords([poi.x, poi.z])}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0f172a] hover:bg-slate-800/80 border border-slate-800 text-xs cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rotate-45 shrink-0"
                            style={{ backgroundColor: poi.looted ? '#475569' : poi.accentColor }}
                          />
                          <span
                            className={`font-semibold truncate ${
                              poi.looted ? 'text-slate-500 line-through' : 'text-slate-100'
                            }`}
                          >
                            {poi.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{poi.subtitle}</div>
                      </div>
                      <div className="text-right shrink-0 font-mono-num">
                        <div className={poi.looted ? 'text-slate-500' : 'text-amber-300'}>
                          {poi.distance}m
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {poi.looted ? 'Coletado' : `(${poi.x}, ${poi.z})`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Galaxy Tab: Multi-Star-System Warp Map */
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {!activeShip ? (
              <div className="p-3.5 rounded-lg bg-amber-950/40 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-100">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Você ainda não tem uma nave montada. Construa uma <strong>Nave Pequena</strong>{' '}
                    (saltos no mesmo sistema) ou <strong>Nave Grande</strong> (saltos entre sistemas)
                    com <strong>Motor de Salto</strong> e <strong>Combustível de Salto</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenCraft}
                  className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Abrir Bancada
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-[#0f172a] border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded font-bold ${
                      activeShip.shipClass === 'large'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    }`}
                  >
                    {SHIP_CLASS_SPECS[activeShip.shipClass].name}
                  </span>
                  <span className={activeShip.canJumpLocal ? 'text-purple-300' : 'text-rose-400'}>
                    Motor de Salto: {activeShip.canJumpLocal ? 'Instalado' : 'Ausente'}
                  </span>
                  <span className="font-mono-num text-purple-200 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    Comb. Salto: {activeShip.jumpFuel}/{activeShip.maxJumpFuel}
                  </span>
                  <span className="text-slate-400">
                    {activeShip.canJumpInterstellar
                      ? 'Salto Interestelar liberado'
                      : 'Somente saltos no sistema atual'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenShipPanel}
                  className="px-3 py-1.5 rounded-md bg-purple-500 hover:bg-purple-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Abastecer / Editar Nave (B)
                </button>
              </div>
            )}

            {STAR_SYSTEM_ORDER.map((sysId) => {
              const sys = STAR_SYSTEMS[sysId];
              const isCurrentSystem = planet.systemId === sysId;
              const jumpCost = isCurrentSystem ? 1 : 3;

              return (
                <div key={sysId} className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: sys.starColor }}
                      />
                      <h3 className="font-display font-bold text-sm text-slate-100">{sys.name}</h3>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        · {sys.distanceLabel}
                      </span>
                      {isCurrentSystem && (
                        <span className="px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-500/40 text-[10px] font-bold">
                          Sistema Atual
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {isCurrentSystem
                        ? 'Salto local: 1 Comb. Salto (Nave Pequena ou Grande)'
                        : 'Salto interestelar: 3 Comb. Salto (Exige Nave Grande)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {sys.planets.map((id) => {
                      const p = PLANETS[id];
                      const isHere = id === currentPlanet;
                      let lockReason: string | null = null;
                      if (!isHere && !isCreative) {
                        if (!activeShip) lockReason = 'Requer Nave SV ou CV';
                        else if (!SHIP_CLASS_SPECS[activeShip.shipClass].canExitAtmosphere)
                          lockReason = 'HV não salta (use SV/CV)';
                        else if (!activeShip.canJumpLocal) lockReason = 'Instale Motor de Salto';
                        else if (!isCurrentSystem && !activeShip.canJumpInterstellar)
                          lockReason = 'Exige Nave Capital (CV)';
                        else if (activeShip.jumpFuel < jumpCost)
                          lockReason = `Falta Comb. Salto (${activeShip.jumpFuel}/${jumpCost})`;
                      }

                      return (
                        <div
                          key={id}
                          className={`flex flex-col justify-between p-4 rounded-xl border ${
                            isHere
                              ? 'bg-sky-950/40 border-sky-500/80'
                              : !isCurrentSystem
                                ? 'bg-[#0e1224] border-purple-900/60'
                                : 'bg-[#0f172a] border-slate-800'
                          }`}
                        >
                          <div>
                            <div
                              className="w-9 h-9 rounded-full mb-2.5 border border-white/20"
                              style={{
                                background: `radial-gradient(circle at 30% 30%, #${p.ringColor.toString(16).padStart(6, '0')}, #${p.ringPlanetColor.toString(16).padStart(6, '0')})`,
                              }}
                            />
                            <h4 className="font-display font-bold text-sm text-slate-100">{p.name}</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">{p.subtitle}</p>
                            <div className="mt-2.5 space-y-0.5 text-[11px] text-slate-300">
                              <div>
                                Gravidade:{' '}
                                <span className="font-mono-num text-sky-300">{p.gravityLabel}</span>
                              </div>
                              <div>Atmosfera: {p.atmosphere}</div>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1">
                              {p.biomes.map((bId) => {
                                const bCfg = BIOMES[bId];
                                return (
                                  <span
                                    key={bId}
                                    className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700/75 text-[10px] text-slate-200 flex items-center gap-1"
                                  >
                                    <span
                                      className="w-1.5 h-1.5 rounded-full shrink-0"
                                      style={{ backgroundColor: bCfg.accentColor }}
                                    />
                                    {bCfg.name}
                                  </span>
                                );
                              })}
                            </div>
                            <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">
                              {p.hazardNote}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isHere || Boolean(lockReason)}
                            onClick={() => {
                              onTravelPlanet(id);
                              onClose();
                            }}
                            className={`mt-3.5 w-full py-2 px-3 rounded-lg text-xs font-bold whitespace-nowrap ${
                              isHere
                                ? 'bg-slate-800 text-slate-400 cursor-default'
                                : lockReason
                                  ? 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                                  : isCurrentSystem
                                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                            }`}
                          >
                            {isHere
                              ? 'Órbita Atual'
                              : lockReason
                                ? lockReason
                                : isCreative
                                  ? 'Viajar (Criativo Grátis)'
                                  : `Saltar (-${jumpCost} Comb. Salto)`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

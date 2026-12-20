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
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DungeonStatusInfo,
  GALAXY_TOTAL_STARS,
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
  ShipSummaryHud,
  StarSystemId,
  TechTombHud,
  VillageStatusInfo,
} from '../game/types';
import { GalaxyMapView } from './GalaxyMapView';
import { StarSystemMapView } from './StarSystemMapView';

interface PlanetaryMapModalProps {
  gameMode: GameMode;
  playfield: PlayfieldType;
  orbitalWaypoints: HudSnapshot['orbitalWaypoints'];
  orbitalSites: OrbitalSiteStatusInfo[];
  galaxySeed: string;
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

const MAP_SIZE = 600;
const MIN_HALF_EXTENT = 50;
const MAX_HALF_EXTENT = 1200;
const ZOOM_SCALES = [
  { half: 120, label: '240m' },
  { half: 320, label: '640m' },
  { half: 800, label: '1.6km' },
] as const;

function getGridStepForHalfExtent(half: number): number {
  if (half <= 90) return 25;
  if (half <= 190) return 40;
  if (half <= 440) return 100;
  if (half <= 900) return 250;
  return 400;
}

function formatMapSpan(half: number): string {
  const span = Math.round(half * 2);
  if (span >= 1000) return `${(span / 1000).toFixed(1)}km`;
  return `${span}m`;
}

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
  galaxySeed,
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
  const planet = PLANETS[currentPlanet];
  const [tab, setTab] = useState<'surface' | 'system' | 'galaxy'>('surface');
  const [inspectedSystemId, setInspectedSystemId] = useState<StarSystemId>(planet.systemId);
  const [halfExtent, setHalfExtent] = useState<number>(120);
  const [mapCenter, setMapCenter] = useState<[number, number]>([playerCoords[0], playerCoords[2]]);
  const [orbitCenter, setOrbitCenter] = useState<[number, number]>([0, 0]);
  const [orbitZoom, setOrbitZoom] = useState<number>(1);
  const [dragOffsetPx, setDragOffsetPx] = useState<[number, number]>([0, 0]);
  const [isDraggingMap, setIsDraggingMap] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<[number, number]>([
    playerCoords[0],
    playerCoords[2],
  ]);
  const [label, setLabel] = useState('');
  const [color, setColor] = useState('#38bdf8');
  const [icon, setIcon] = useState<MarkerIconType>('base');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewStateRef = useRef({
    isOrbit,
    halfExtent,
    mapCenter,
    orbitCenter,
    orbitZoom,
  });
  viewStateRef.current = {
    isOrbit,
    halfExtent,
    mapCenter,
    orbitCenter,
    orbitZoom,
  };

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    scaleX: number;
    scaleY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    scaleX: 1,
    scaleY: 1,
  });

  useEffect(() => {
    setInspectedSystemId(planet.systemId);
  }, [planet.systemId]);

  const gridStep = getGridStepForHalfExtent(halfExtent);

  // Dynamically compute procedural cities & dungeons across whatever infinite sector the map is viewing
  const mapVillages = useMemo<VillageStatusInfo[]>(() => {
    const sectorRadius = halfExtent >= 600 ? 4 : halfExtent >= 240 ? 3 : 2;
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
  }, [currentPlanet, mapCenter, halfExtent, villages, playerCoords]);

  const mapDungeons = useMemo<DungeonStatusInfo[]>(() => {
    const sectorRadius = halfExtent >= 600 ? 5 : halfExtent >= 240 ? 3 : 2;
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
  }, [currentPlanet, mapCenter, halfExtent, dungeons, playerCoords]);

  const worldToCanvas = (wx: number, wz: number): [number, number] => {
    const cx = ((wx - mapCenter[0] + halfExtent) / (halfExtent * 2)) * MAP_SIZE + dragOffsetPx[0];
    const cy = ((wz - mapCenter[1] + halfExtent) / (halfExtent * 2)) * MAP_SIZE + dragOffsetPx[1];
    return [cx, cy];
  };

  const canvasToWorld = (cx: number, cy: number): [number, number] => {
    const wx = Math.round(((cx - dragOffsetPx[0]) / MAP_SIZE) * (halfExtent * 2) - halfExtent + mapCenter[0]);
    const wz = Math.round(((cy - dragOffsetPx[1]) / MAP_SIZE) * (halfExtent * 2) - halfExtent + mapCenter[1]);
    return [wx, wz];
  };

  // Native non-passive scroll-wheel zoom centered on mouse cursor (surface & orbital radar)
  useEffect(() => {
    if (tab !== 'surface') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * MAP_SIZE;
      const cy = ((e.clientY - rect.top) / rect.height) * MAP_SIZE;
      const st = viewStateRef.current;

      if (st.isOrbit) {
        const oldScale = (MAP_SIZE / 340) * st.orbitZoom;
        const worldX = st.orbitCenter[0] + (cx - MAP_SIZE * 0.5) / oldScale;
        const worldZ = st.orbitCenter[1] + (cy - MAP_SIZE * 0.5) / oldScale;
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        const nextZoom = Math.max(0.5, Math.min(4.5, Number((st.orbitZoom * factor).toFixed(3))));
        const newScale = (MAP_SIZE / 340) * nextZoom;
        const nextCX = Math.max(-220, Math.min(220, worldX - (cx - MAP_SIZE * 0.5) / newScale));
        const nextCZ = Math.max(-220, Math.min(220, worldZ - (cy - MAP_SIZE * 0.5) / newScale));
        setOrbitZoom(nextZoom);
        setOrbitCenter([nextCX, nextCZ]);
        return;
      }

      const oldHalf = st.halfExtent;
      const worldX = st.mapCenter[0] + ((cx - MAP_SIZE * 0.5) / MAP_SIZE) * (oldHalf * 2);
      const worldZ = st.mapCenter[1] + ((cy - MAP_SIZE * 0.5) / MAP_SIZE) * (oldHalf * 2);

      // Scroll up = zoom in (smaller halfExtent), scroll down = zoom out (larger halfExtent)
      const factor = e.deltaY < 0 ? 0.84 : 1.19;
      const nextHalf = Math.max(
        MIN_HALF_EXTENT,
        Math.min(MAX_HALF_EXTENT, Math.round(oldHalf * factor)),
      );
      if (nextHalf === oldHalf) return;

      const nextCX = Math.round(worldX - ((cx - MAP_SIZE * 0.5) / MAP_SIZE) * (nextHalf * 2));
      const nextCZ = Math.round(worldZ - ((cy - MAP_SIZE * 0.5) / MAP_SIZE) * (nextHalf * 2));
      setHalfExtent(nextHalf);
      setMapCenter([nextCX, nextCZ]);
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [tab]);

  // Render dynamic topographic sector centered on mapCenter for immense procedural worlds
  const terrainImage = useMemo(() => {
    const off = document.createElement('canvas');
    off.width = MAP_SIZE;
    off.height = MAP_SIZE;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const step = 5;
    const cX = mapCenter[0];
    const cZ = mapCenter[1];

    const seaLevel = planet.seaLevel;
    const wt = planet.waterTint;

    for (let py = 0; py < MAP_SIZE; py += step) {
      for (let px = 0; px < MAP_SIZE; px += step) {
        const wx = Math.round(((px + step * 0.5) / MAP_SIZE) * (halfExtent * 2) - halfExtent + cX);
        const wz = Math.round(((py + step * 0.5) / MAP_SIZE) * (halfExtent * 2) - halfExtent + cZ);
        const h = sampleTerrainHeight(wx, wz);
        if (seaLevel > 0 && h < seaLevel) {
          const depth = Math.min(8, seaLevel - h);
          const shallowBoost = depth <= 1 ? 1.18 : Math.max(0.42, 1.0 - depth * 0.085);
          const r = Math.min(255, Math.round((14 + wt[0] * 112) * shallowBoost));
          const g = Math.min(255, Math.round((28 + wt[1] * 135) * shallowBoost));
          const b = Math.min(255, Math.round((48 + wt[2] * 165) * shallowBoost));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(px, py, step, step);
          continue;
        }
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
    const grid = gridStep;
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

    return off;
  }, [currentPlanet, planet.surfaceTint, planet.seaLevel, planet.waterTint, sampleTerrainHeight, sampleBiomeTint, mapCenter, halfExtent, gridStep]);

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

      const orbScale = (MAP_SIZE / 340) * orbitZoom; // covers [-170, 170] orbital sector at 1x
      const toOrbScreen = (ox: number, oz: number): [number, number] => [
        MAP_SIZE / 2 + (ox - orbitCenter[0]) * orbScale + dragOffsetPx[0],
        MAP_SIZE / 2 + (oz - orbitCenter[1]) * orbScale + dragOffsetPx[1],
      ];
      const [cx0, cy0] = toOrbScreen(0, 0);

      // Radar rings
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 1;
      for (const r of [50, 100, 150]) {
        ctx.beginPath();
        ctx.arc(cx0, cy0, r * orbScale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx0, 0);
      ctx.lineTo(cx0, MAP_SIZE);
      ctx.moveTo(0, cy0);
      ctx.lineTo(MAP_SIZE, cy0);
      ctx.stroke();

      // Planet silhouette below center
      const pR = 34 * orbScale;
      const pGrad = ctx.createRadialGradient(cx0 - pR * 0.2, cy0 - pR * 0.2, pR * 0.15, cx0, cy0, pR);
      pGrad.addColorStop(0, `#${planet.ringColor.toString(16).padStart(6, '0')}`);
      pGrad.addColorStop(1, `#${planet.ringPlanetColor.toString(16).padStart(6, '0')}`);
      ctx.fillStyle = pGrad;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(cx0, cy0, pR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Orbital waypoints (Polaris Station, Explorable Orbital Sites & Space Asteroids)
      for (const wp of orbitalWaypoints) {
        if (wp.kind === 'planet') continue;
        const [wx, wy] = toOrbScreen(wp.x, wp.z);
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
      const [ox, oy] = toOrbScreen(playerCoords[0], playerCoords[2]);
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

    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    ctx.drawImage(terrainImage, dragOffsetPx[0], dragOffsetPx[1]);

    // Helper for crisp readable labels over terrain & water
    const drawMapLabel = (text: string, x: number, y: number, fillStyle: string, font: string) => {
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fillStyle;
      ctx.fillText(text, x, y);
    };

    const [px, py] = worldToCanvas(playerCoords[0], playerCoords[2]);

    // Crash site wreckage indicator on Akua-442 (Kepler)
    if (currentPlanet === 'kepler') {
      const [wx, wy] = worldToCanvas(4, 4);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - 6, wy - 6);
      ctx.lineTo(wx + 6, wy + 6);
      ctx.moveTo(wx + 6, wy - 6);
      ctx.lineTo(wx - 6, wy + 6);
      ctx.stroke();
      drawMapLabel('Queda', wx, wy + 17, '#fde68a', 'bold 11px "Plus Jakarta Sans", sans-serif');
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
      ctx.moveTo(sx, sy - 7);
      ctx.lineTo(sx + 6, sy + 6);
      ctx.lineTo(sx - 6, sy + 6);
      ctx.closePath();
      ctx.fill();
      drawMapLabel(
        activeShip?.shipClass === 'large'
          ? 'Nave CV'
          : activeShip?.shipClass === 'hover'
            ? 'Planador HV'
            : 'Nave SV',
        sx,
        sy - 10,
        '#fef08a',
        'bold 11px "Plus Jakarta Sans", sans-serif',
      );
    }

    // Procedural Planetary Cities & Outposts (Unlimited across sectors)
    for (const v of mapVillages) {
      const [vx, vy] = worldToCanvas(v.x, v.z);
      if (vx < -20 || vx > MAP_SIZE + 20 || vy < -20 || vy > MAP_SIZE + 20) continue;
      ctx.fillStyle = '#10b981';
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.8;
      ctx.fillRect(vx - 6.5, vy - 6.5, 13, 13);
      ctx.strokeRect(vx - 6.5, vy - 6.5, 13, 13);
      const shortCity = v.name.split(' ').slice(0, 2).join(' ');
      drawMapLabel(shortCity, vx, vy - 11, '#6ee7b7', 'bold 11px "Plus Jakarta Sans", sans-serif');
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
      ctx.lineWidth = 1.5;
      ctx.fillRect(-5.5, -5.5, 11, 11);
      ctx.strokeRect(-5.5, -5.5, 11, 11);
      ctx.restore();

      const shortName = poi.name.split(' ').slice(0, 2).join(' ');
      drawMapLabel(
        shortName,
        ox,
        oy + 18,
        poi.looted ? '#94a3b8' : '#f8fafc',
        '10.5px "Plus Jakarta Sans", sans-serif',
      );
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
        const rx = Math.cos(ang) * 8;
        const ry = Math.sin(ang) * 8;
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
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawMapLabel(
        `Masmorra Nv.${d.tier}`,
        dx,
        dy - 12,
        d.cleared ? '#94a3b8' : '#e9d5ff',
        'bold 10.5px "Plus Jakarta Sans", sans-serif',
      );
    }

    // Tech Tombs (recovery beacons)
    for (const tomb of tombs) {
      const [tx, ty] = worldToCanvas(tomb.x, tomb.z);
      const isTimed = tomb.remainingMs !== null;
      const tombColor = isTimed ? '#f43f5e' : '#38bdf8';

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = tombColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(tx, ty);
      ctx.fillStyle = tombColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7.5, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-7.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const timerLabel = isTimed ? formatRemainingMs(tomb.remainingMs!) : '∞';
      drawMapLabel(
        `Túmulo (${timerLabel})`,
        tx,
        ty - 12,
        isTimed ? '#fda4af' : '#bae6fd',
        'bold 11px "JetBrains Mono", monospace',
      );
    }

    // Custom User Markers
    for (const m of markers) {
      const [mx, my] = worldToCanvas(m.x, m.z);
      const isTracked = m.id === trackedMarkerId;

      if (isTracked) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(mx, my, isTracked ? 7.5 : 6, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isTracked ? 2 : 1.4;
      ctx.stroke();

      drawMapLabel(m.label, mx, my - 11, '#f8fafc', 'bold 11px "Plus Jakarta Sans", sans-serif');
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

    // Cardinal direction labels pinned to viewport edges
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.textAlign = 'center';
    ctx.fillText('N', MAP_SIZE / 2, 14);
    ctx.fillText('S', MAP_SIZE / 2, MAP_SIZE - 6);
    ctx.textAlign = 'left';
    ctx.fillText('O', 7, MAP_SIZE / 2 + 4);
    ctx.textAlign = 'right';
    ctx.fillText('L', MAP_SIZE - 7, MAP_SIZE / 2 + 4);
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
    orbitCenter,
    orbitZoom,
    dragOffsetPx,
  ]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      scaleX: MAP_SIZE / rect.width,
      scaleY: MAP_SIZE / rect.height,
    };
    setDragOffsetPx([0, 0]);
    setIsDraggingMap(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dxClient = e.clientX - dragRef.current.startClientX;
    const dyClient = e.clientY - dragRef.current.startClientY;
    if (Math.hypot(dxClient, dyClient) > 4) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.moved) {
      setDragOffsetPx([dxClient * dragRef.current.scaleX, dyClient * dragRef.current.scaleY]);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    const dxPx = (e.clientX - dragRef.current.startClientX) * dragRef.current.scaleX;
    const dyPx = (e.clientY - dragRef.current.startClientY) * dragRef.current.scaleY;
    dragRef.current.active = false;
    setIsDraggingMap(false);
    setDragOffsetPx([0, 0]);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }

    if (wasMoved) {
      if (isOrbit) {
        const orbScale = (MAP_SIZE / 340) * orbitZoom;
        setOrbitCenter(([cx, cz]) => [
          Math.max(-220, Math.min(220, cx - dxPx / orbScale)),
          Math.max(-220, Math.min(220, cz - dyPx / orbScale)),
        ]);
      } else {
        const worldPerPx = (halfExtent * 2) / MAP_SIZE;
        setMapCenter(([cx, cz]) => [
          Math.round(cx - dxPx * worldPerPx),
          Math.round(cz - dyPx * worldPerPx),
        ]);
      }
      return;
    }

    if (!isOrbit) {
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (MAP_SIZE / rect.width);
      const cy = (e.clientY - rect.top) * (MAP_SIZE / rect.height);
      const [wx, wz] = canvasToWorld(cx, cy);
      setSelectedCoords([wx, wz]);
    }
  };

  const handleCreateMarker = (e: React.FormEvent) => {
    e.preventDefault();
    onAddMarker(label || 'Marcador', selectedCoords[0], selectedCoords[1], color, icon);
    setLabel('');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 bg-black/75">
      <div className="w-full max-w-6xl xl:max-w-[1320px] max-h-[92vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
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
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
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
              onClick={() => setTab('system')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'system'
                  ? 'bg-indigo-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              Mapa do Sistema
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
              Mapa Galáctico ({GALAXY_TOTAL_STARS.toLocaleString('pt-BR')} Estrelas)
            </button>
          </div>
          <div className="text-xs font-mono-num text-slate-400 hidden sm:block">
            Posição: X {playerCoords[0]} · Z {playerCoords[2]}
          </div>
        </div>

        {tab === 'surface' ? (
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-[minmax(440px,1.2fr)_minmax(340px,0.85fr)] gap-5 items-start">
            {/* Left: Infinite Pan/Zoom Topographic Planetary Map */}
            <div className="flex flex-col items-center w-full">
              <div className="mb-2 w-full max-w-[640px] flex flex-wrap items-center justify-between gap-1.5">
                {isOrbit ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Aumentar zoom"
                      onClick={() => setOrbitZoom((z) => Math.min(4.5, Number((z * 1.25).toFixed(3))))}
                      className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Diminuir zoom"
                      onClick={() => setOrbitZoom((z) => Math.max(0.5, Number((z / 1.25).toFixed(3))))}
                      className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono-num text-sky-300">
                      {orbitZoom.toFixed(1)}x
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    {ZOOM_SCALES.map((z) => {
                      const active = Math.abs(halfExtent - z.half) <= Math.max(10, z.half * 0.12);
                      return (
                        <button
                          key={z.label}
                          type="button"
                          onClick={() => setHalfExtent(z.half)}
                          className={`px-2 py-1 rounded text-[11px] font-mono-num font-semibold cursor-pointer ${
                            active
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-900 text-slate-400 hover:text-white'
                          }`}
                        >
                          {z.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      title="Aproximar (Scroll para cima)"
                      onClick={() => setHalfExtent((h) => Math.max(MIN_HALF_EXTENT, Math.round(h * 0.78)))}
                      className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Afastar (Scroll para baixo)"
                      onClick={() => setHalfExtent((h) => Math.min(MAX_HALF_EXTENT, Math.round(h * 1.28)))}
                      className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    title="Mover Norte"
                    onClick={() =>
                      isOrbit
                        ? setOrbitCenter(([x, z]) => [x, Math.max(-220, z - 40 / orbitZoom)])
                        : setMapCenter(([x, z]) => [x, z - Math.round(halfExtent * 0.55)])
                    }
                    className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    N
                  </button>
                  <button
                    type="button"
                    title="Mover Sul"
                    onClick={() =>
                      isOrbit
                        ? setOrbitCenter(([x, z]) => [x, Math.min(220, z + 40 / orbitZoom)])
                        : setMapCenter(([x, z]) => [x, z + Math.round(halfExtent * 0.55)])
                    }
                    className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    S
                  </button>
                  <button
                    type="button"
                    title="Mover Oeste"
                    onClick={() =>
                      isOrbit
                        ? setOrbitCenter(([x, z]) => [Math.max(-220, x - 40 / orbitZoom), z])
                        : setMapCenter(([x, z]) => [x - Math.round(halfExtent * 0.55), z])
                    }
                    className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    O
                  </button>
                  <button
                    type="button"
                    title="Mover Leste"
                    onClick={() =>
                      isOrbit
                        ? setOrbitCenter(([x, z]) => [Math.min(220, x + 40 / orbitZoom), z])
                        : setMapCenter(([x, z]) => [x + Math.round(halfExtent * 0.55), z])
                    }
                    className="px-1.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    L
                  </button>
                  <button
                    type="button"
                    title={isOrbit ? 'Centralizar radar orbital' : 'Centralizar no jogador'}
                    onClick={() => {
                      if (isOrbit) {
                        setOrbitCenter([0, 0]);
                        setOrbitZoom(1);
                      } else {
                        setMapCenter([playerCoords[0], playerCoords[2]]);
                      }
                    }}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="relative w-full max-w-[640px] aspect-square rounded-xl overflow-hidden border border-slate-700 bg-[#050811]">
                <canvas
                  ref={canvasRef}
                  width={MAP_SIZE}
                  height={MAP_SIZE}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  className={`w-full h-full block touch-none select-none ${
                    isDraggingMap ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                />
                {!isOrbit && (
                  <div className="pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded bg-slate-950/88 border border-slate-700/80 text-[11px] font-mono-num text-slate-300">
                    Área: {formatMapSpan(halfExtent)}
                  </div>
                )}
              </div>
              <div className="mt-2.5 w-full max-w-[640px] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  {isOrbit
                    ? 'Arraste para mover · Scroll para zoom'
                    : 'Arraste para mover · Scroll zoom · Clique marca'}
                </span>
                {!isOrbit && (
                  <span className="font-mono-num text-sky-300">
                    Alvo: X {selectedCoords[0]} · Z {selectedCoords[1]}
                  </span>
                )}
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
        ) : tab === 'system' ? (
          /* Star System Tab: Interactive Orbital Map of the Inspected Star System */
          <div className="flex-1 overflow-y-auto p-5">
            <StarSystemMapView
              systemId={inspectedSystemId}
              currentPlanet={currentPlanet}
              playfield={playfield}
              gameMode={gameMode}
              activeShip={activeShip}
              onTravelPlanet={onTravelPlanet}
              onSelectSystemId={(sysId) => setInspectedSystemId(sysId)}
              onOpenGalaxyMap={() => setTab('galaxy')}
              onOpenShipPanel={onOpenShipPanel}
              onOpenCraft={onOpenCraft}
              onClose={onClose}
            />
          </div>
        ) : (
          /* Galaxy Tab: Interactive 1,024-Star Spiral Galaxy Map */
          <div className="flex-1 overflow-y-auto p-5">
            <GalaxyMapView
              galaxySeed={galaxySeed}
              currentPlanet={currentPlanet}
              gameMode={gameMode}
              activeShip={activeShip}
              onTravelPlanet={onTravelPlanet}
              onOpenSystemMap={(sysId) => {
                setInspectedSystemId(sysId);
                setTab('system');
              }}
              onOpenShipPanel={onOpenShipPanel}
              onOpenCraft={onOpenCraft}
              onClose={onClose}
            />
          </div>
        )}
      </div>
    </div>
  );
};

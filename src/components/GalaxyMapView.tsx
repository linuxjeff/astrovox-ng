import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  Copy,
  Crosshair,
  Droplets,
  LocateFixed,
  Orbit,
  Search,
  Shuffle,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ALL_STAR_SYSTEMS,
  BIOMES,
  computeStarDistanceLy,
  GALAXY_SECTORS,
  GALAXY_TOTAL_BLACK_HOLES,
  GALAXY_TOTAL_PLANETS,
  GALAXY_TOTAL_STARS,
  GameMode,
  PLANETS,
  PlanetId,
  SHIP_CLASS_SPECS,
  ShipSummaryHud,
  SPECTRAL_CLASSES,
  SpectralClass,
  STAR_SYSTEMS,
  StarSystemConfig,
  StarSystemId,
} from '../game/types';
import {
  getEconomyTierLabel,
  STAR_ECONOMIES,
  STAR_ECONOMY_IDS,
  StarEconomyId,
} from '../game/economy';
import { HUMAN_FACTIONS } from '../game/factions';

interface GalaxyMapViewProps {
  galaxySeed: string;
  currentPlanet: PlanetId;
  gameMode: GameMode;
  activeShip: ShipSummaryHud | null;
  onTravelPlanet: (planetId: PlanetId) => void;
  onOpenSystemMap?: (systemId: StarSystemId) => void;
  onOpenShipPanel: () => void;
  onOpenCraft: () => void;
  onClose: () => void;
}

const SPECTRAL_ORDER: SpectralClass[] = ['O', 'B', 'A', 'F', 'G', 'K', 'M', 'BH'];

export const GalaxyMapView: React.FC<GalaxyMapViewProps> = ({
  galaxySeed,
  currentPlanet,
  gameMode,
  activeShip,
  onTravelPlanet,
  onOpenSystemMap,
  onOpenShipPanel,
  onOpenCraft,
  onClose,
}) => {
  const [copiedSeed, setCopiedSeed] = useState(false);
  const isCreative = gameMode === 'creative';
  const currentPlanetCfg = PLANETS[currentPlanet];
  const currentSystemId: StarSystemId = currentPlanetCfg.systemId;
  const currentSystem = STAR_SYSTEMS[currentSystemId];

  const [selectedSystemId, setSelectedSystemId] = useState<StarSystemId>(currentSystemId);
  const [hoveredSystemId, setHoveredSystemId] = useState<StarSystemId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [economyFilter, setEconomyFilter] = useState<StarEconomyId | 'all'>('all');
  const [spectralFilter, setSpectralFilter] = useState<SpectralClass | 'all'>('all');

  // Camera state in galactic light-years (center of viewport) + zoom scale
  const [camX, setCamX] = useState<number>(currentSystem.gx);
  const [camY, setCamY] = useState<number>(currentSystem.gy);
  const [zoom, setZoom] = useState<number>(1.15);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const camRef = useRef({ camX, camY, zoom });
  camRef.current = { camX, camY, zoom };
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startCamX: number;
    startCamY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startCamX: 0,
    startCamY: 0,
  });

  const selectedSystem: StarSystemConfig = STAR_SYSTEMS[selectedSystemId] ?? currentSystem;
  const hoveredSystem: StarSystemConfig | null = hoveredSystemId ? STAR_SYSTEMS[hoveredSystemId] ?? null : null;

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const matchingSystems = useMemo(() => {
    const out: StarSystemConfig[] = [];
    for (let i = 0; i < ALL_STAR_SYSTEMS.length; i++) {
      const sys = ALL_STAR_SYSTEMS[i];
      if (sectorFilter !== 'all' && sys.sector !== sectorFilter) continue;
      if (economyFilter !== 'all' && sys.economyId !== economyFilter) continue;
      if (spectralFilter !== 'all' && sys.spectralClass !== spectralFilter) continue;
      if (trimmedQuery) {
        const econName = STAR_ECONOMIES[sys.economyId].name.toLowerCase();
        const facName = HUMAN_FACTIONS[sys.controllingFaction].name.toLowerCase();
        const hitStar =
          sys.name.toLowerCase().includes(trimmedQuery) ||
          sys.catalogCode.toLowerCase().includes(trimmedQuery) ||
          sys.sector.toLowerCase().includes(trimmedQuery) ||
          econName.includes(trimmedQuery) ||
          facName.includes(trimmedQuery);
        if (!hitStar) {
          let hitPlanet = false;
          for (let p = 0; p < sys.planets.length; p++) {
            const pCfg = PLANETS[sys.planets[p]];
            if (pCfg && pCfg.name.toLowerCase().includes(trimmedQuery)) {
              hitPlanet = true;
              break;
            }
          }
          if (!hitPlanet) continue;
        }
      }
      out.push(sys);
    }
    return out;
  }, [galaxySeed, sectorFilter, economyFilter, spectralFilter, trimmedQuery]);

  const matchingIdSet = useMemo(() => {
    const s = new Set<string>();
    for (let i = 0; i < matchingSystems.length; i++) {
      s.add(matchingSystems[i].id);
    }
    return s;
  }, [matchingSystems]);

  const isFiltered =
    sectorFilter !== 'all' ||
    economyFilter !== 'all' ||
    spectralFilter !== 'all' ||
    trimmedQuery.length > 0;

  const focusSystem = useCallback((sys: StarSystemConfig, targetZoom?: number) => {
    setSelectedSystemId(sys.id);
    setCamX(sys.gx);
    setCamY(sys.gy);
    if (typeof targetZoom === 'number') {
      setZoom(targetZoom);
    }
  }, []);

  const blackHoleSystems = useMemo(
    () => ALL_STAR_SYSTEMS.filter((s) => Boolean(s.isBlackHole)),
    [galaxySeed],
  );

  const centralBlackHole = useMemo(
    () => blackHoleSystems[0] ?? null,
    [blackHoleSystems],
  );

  const handleSelectRandomStar = useCallback(() => {
    const pool = matchingSystems.length > 0 ? matchingSystems : ALL_STAR_SYSTEMS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      focusSystem(pick, Math.max(zoom, 2.2));
    }
  }, [focusSystem, matchingSystems, zoom]);

  const handleFocusBlackHoles = useCallback(() => {
    setSpectralFilter('BH');
    if (blackHoleSystems.length === 0) return;
    const curIdx = blackHoleSystems.findIndex((s) => s.id === selectedSystem.id);
    const nextBh = curIdx >= 0 ? blackHoleSystems[(curIdx + 1) % blackHoleSystems.length] : blackHoleSystems[0];
    if (nextBh) {
      focusSystem(nextBh, Math.max(zoom, 1.8));
    }
  }, [blackHoleSystems, focusSystem, selectedSystem.id, zoom]);

  const projectToScreen = useCallback(
    (gx: number, gy: number, width: number, height: number) => {
      const baseScale = Math.min(width, height) / 620;
      const pxPerLy = baseScale * zoom;
      return {
        sx: width * 0.5 + (gx - camX) * pxPerLy,
        sy: height * 0.5 + (gy - camY) * pxPerLy,
        pxPerLy,
      };
    },
    [camX, camY, zoom],
  );

  // Track container resize (including fullscreen F11 toggles) so canvas always fills its box crisply
  useEffect(() => {
    const wrap = canvasWrapRef.current;
    if (!wrap) return;
    const syncSize = () => {
      const r = wrap.getBoundingClientRect();
      const w = Math.max(300, Math.floor(r.width));
      const h = Math.max(300, Math.floor(r.height));
      setCanvasSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);
    window.addEventListener('resize', syncSize);
    document.addEventListener('fullscreenchange', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncSize);
      document.removeEventListener('fullscreenchange', syncSize);
    };
  }, []);

  // Render the 1,024-star spiral galaxy canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(300, Math.floor(rect.width || canvasSize.w));
    const cssH = Math.max(300, Math.floor(rect.height || canvasSize.h));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Deep space background
    const bgGrad = ctx.createRadialGradient(
      cssW * 0.5,
      cssH * 0.5,
      10,
      cssW * 0.5,
      cssH * 0.5,
      Math.max(cssW, cssH) * 0.72,
    );
    bgGrad.addColorStop(0, '#091126');
    bgGrad.addColorStop(0.55, '#050915');
    bgGrad.addColorStop(1, '#02040a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    const origin = projectToScreen(0, 0, cssW, cssH);
    const pxPerLy = origin.pxPerLy;

    // Luminous galactic core haze & subtle arm aura
    const coreRadius = Math.max(22, 68 * pxPerLy);
    const coreGlow = ctx.createRadialGradient(origin.sx, origin.sy, 0, origin.sx, origin.sy, coreRadius * 3.4);
    coreGlow.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    coreGlow.addColorStop(0.24, 'rgba(56, 189, 248, 0.12)');
    coreGlow.addColorStop(0.55, 'rgba(139, 92, 246, 0.06)');
    coreGlow.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(origin.sx, origin.sy, coreRadius * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Galactic Distance Rings (50, 125, 200, 275 AL)
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
    ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.38)';
    for (const rLy of [50, 125, 200, 275]) {
      const rPx = rLy * pxPerLy;
      if (rPx < 14 || rPx > 2600) continue;
      ctx.beginPath();
      ctx.arc(origin.sx, origin.sy, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(`${rLy} AL`, origin.sx + 4, origin.sy - rPx + 12);
    }
    // Crosshair axes through Galactic Center
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.beginPath();
    ctx.moveTo(origin.sx - 290 * pxPerLy, origin.sy);
    ctx.lineTo(origin.sx + 290 * pxPerLy, origin.sy);
    ctx.moveTo(origin.sx, origin.sy - 290 * pxPerLy);
    ctx.lineTo(origin.sx, origin.sy + 290 * pxPerLy);
    ctx.stroke();
    ctx.restore();

    // Hyperspace trajectory line from Current Star to Selected Star
    const curScreen = projectToScreen(currentSystem.gx, currentSystem.gy, cssW, cssH);
    const selScreen = projectToScreen(selectedSystem.gx, selectedSystem.gy, cssW, cssH);
    if (selectedSystem.id !== currentSystem.id) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(curScreen.sx, curScreen.sy);
      ctx.lineTo(selScreen.sx, selScreen.sy);
      ctx.stroke();

      const midX = (curScreen.sx + selScreen.sx) * 0.5;
      const midY = (curScreen.sy + selScreen.sy) * 0.5;
      const lyDist = computeStarDistanceLy(currentSystem, selectedSystem);
      const distLabel = `${lyDist.toFixed(1).replace('.', ',')} AL`;
      ctx.setLineDash([]);
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
      const tw = ctx.measureText(distLabel).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(midX - tw * 0.5 - 5, midY - 8, tw + 10, 16);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.strokeRect(midX - tw * 0.5 - 5, midY - 8, tw + 10, 16);
      ctx.fillStyle = '#7dd3fc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(distLabel, midX, midY);
      ctx.restore();
    }

    // Gravitational Wormhole Tunnel Arc for Selected or Current Black Hole
    const wormholeSource =
      selectedSystem.isBlackHole && selectedSystem.wormholeTargetSystemId
        ? selectedSystem
        : currentSystem.isBlackHole && currentSystem.wormholeTargetSystemId
          ? currentSystem
          : null;
    if (wormholeSource && wormholeSource.wormholeTargetSystemId) {
      const targetSys = STAR_SYSTEMS[wormholeSource.wormholeTargetSystemId];
      if (targetSys) {
        const srcPt = projectToScreen(wormholeSource.gx, wormholeSource.gy, cssW, cssH);
        const dstPt = projectToScreen(targetSys.gx, targetSys.gy, cssW, cssH);
        const dx = dstPt.sx - srcPt.sx;
        const dy = dstPt.sy - srcPt.sy;
        const distPx = Math.max(1, Math.hypot(dx, dy));
        const archOffset = Math.min(72, distPx * 0.22);
        const ctrlX = (srcPt.sx + dstPt.sx) * 0.5 - (dy / distPx) * archOffset;
        const ctrlY = (srcPt.sy + dstPt.sy) * 0.5 + (dx / distPx) * archOffset;

        ctx.save();
        ctx.setLineDash([7, 5]);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(srcPt.sx, srcPt.sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, dstPt.sx, dstPt.sy);
        ctx.stroke();

        // Highlight destination ring
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(dstPt.sx, dstPt.sy, 10, 0, Math.PI * 2);
        ctx.stroke();

        // Curve midpoint badge
        const midX = 0.25 * srcPt.sx + 0.5 * ctrlX + 0.25 * dstPt.sx;
        const midY = 0.25 * srcPt.sy + 0.5 * ctrlY + 0.25 * dstPt.sy;
        const whDist = computeStarDistanceLy(wormholeSource, targetSys);
        const whLabel = `Minhoca · ${whDist.toFixed(0)} AL (1 Comb.)`;
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        const tw = ctx.measureText(whLabel).width;
        ctx.fillStyle = 'rgba(24, 9, 44, 0.92)';
        ctx.fillRect(midX - tw * 0.5 - 6, midY - 9, tw + 12, 18);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
        ctx.lineWidth = 1;
        ctx.strokeRect(midX - tw * 0.5 - 6, midY - 9, tw + 12, 18);
        ctx.fillStyle = '#e9d5ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(whLabel, midX, midY);
        ctx.restore();
      }
    }

    // Draw all 1,024 stars (and Black Holes)
    const labelCandidates: Array<{ sys: StarSystemConfig; sx: number; sy: number }> = [];
    for (let i = 0; i < ALL_STAR_SYSTEMS.length; i++) {
      const sys = ALL_STAR_SYSTEMS[i];
      const sx = cssW * 0.5 + (sys.gx - camX) * pxPerLy;
      const sy = cssH * 0.5 + (sys.gy - camY) * pxPerLy;
      if (sx < -22 || sx > cssW + 22 || sy < -22 || sy > cssH + 22) continue;

      const spec = SPECTRAL_CLASSES[sys.spectralClass];
      const isMatch = !isFiltered || matchingIdSet.has(sys.id);
      const isCur = sys.id === currentSystem.id;
      const isSel = sys.id === selectedSystem.id;
      const isHov = sys.id === hoveredSystemId;
      const isClassic = sys.index < 3;
      const isBH = Boolean(sys.isBlackHole);

      const baseR = spec.radiusPx * Math.min(1.65, Math.max(0.75, Math.sqrt(zoom) * 0.82));
      const r = isCur || isSel ? baseR + 1.6 : isClassic || isBH ? baseR + 0.9 : baseR;

      if (!isMatch && !isCur && !isSel) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.1, r * 0.55), 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      if (isBH) {
        // Gravitational lensing violet aura
        const haloR = r * (isSel || isCur ? 4.8 : 3.2);
        const bhHalo = ctx.createRadialGradient(sx, sy, r * 0.6, sx, sy, haloR);
        bhHalo.addColorStop(0, 'rgba(249, 115, 22, 0.72)');
        bhHalo.addColorStop(0.42, 'rgba(168, 85, 247, 0.44)');
        bhHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bhHalo;
        ctx.beginPath();
        ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Angled fiery accretion ellipse
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.92)';
        ctx.lineWidth = Math.max(1.2, r * 0.28);
        ctx.beginPath();
        ctx.ellipse(sx, sy, r * 2.15, r * 0.62, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Event horizon pitch-black core
        ctx.fillStyle = '#02040a';
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.96, 0, Math.PI * 2);
        ctx.fill();

        // Incandescent photon ring
        ctx.strokeStyle = '#fdba74';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.98, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Soft outer halo for bright / active stars
        if (isCur || isSel || isHov || isClassic || zoom > 1.8 || sys.spectralClass === 'O' || sys.spectralClass === 'B') {
          const haloR = r * (isSel || isCur ? 4.4 : 2.7);
          const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
          halo.addColorStop(0, spec.glowColor);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Star core
        ctx.fillStyle = sys.starColor;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();

        // White-hot center dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.75, r * 0.42), 0, Math.PI * 2);
        ctx.fill();
      }

      // Current star cyan indicator ring
      if (isCur) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selected star amber target brackets
      if (isSel) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 8.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isHov) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy, r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (
        isCur ||
        isSel ||
        isHov ||
        isClassic ||
        sys.index === 3 ||
        (isBH && (spectralFilter === 'BH' || zoom >= 1.6)) ||
        (zoom >= 3.2 && labelCandidates.length < 32)
      ) {
        labelCandidates.push({ sys, sx, sy });
      }
    }

    // Draw star labels cleanly (avoid overlap)
    const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // Prioritize selected, hovered, current, central BH, classic first
    labelCandidates.sort((a, b) => {
      const score = (s: StarSystemConfig) =>
        s.id === selectedSystem.id
          ? 100
          : s.id === hoveredSystemId
            ? 90
            : s.id === currentSystem.id
              ? 80
              : s.index === 3
                ? 76
                : s.index < 3
                  ? 70
                  : s.isBlackHole
                    ? 60
                    : 10;
      return score(b.sys) - score(a.sys);
    });

    for (const item of labelCandidates) {
      const text = item.sys.name;
      const tw = ctx.measureText(text).width;
      const lx = item.sx + 10;
      const ly = item.sy - 8;
      const box = { x1: lx - 2, y1: ly - 7, x2: lx + tw + 4, y2: ly + 7 };
      const collides = placedBoxes.some(
        (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2),
      );
      if (collides && item.sys.id !== selectedSystem.id && item.sys.id !== hoveredSystemId) continue;
      placedBoxes.push(box);

      ctx.fillStyle =
        item.sys.id === selectedSystem.id
          ? '#fde68a'
          : item.sys.id === currentSystem.id
            ? '#7dd3fc'
            : item.sys.isBlackHole
              ? '#e9d5ff'
              : 'rgba(226, 232, 240, 0.85)';
      ctx.fillText(text, lx, ly);
    }
  }, [
    camX,
    camY,
    canvasSize,
    currentSystem,
    hoveredSystemId,
    isFiltered,
    matchingIdSet,
    projectToScreen,
    selectedSystem,
    spectralFilter,
    zoom,
  ]);

  const findStarAtCanvasPos = useCallback(
    (clientX: number, clientY: number): StarSystemConfig | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const baseScale = Math.min(rect.width, rect.height) / 620;
      const pxPerLy = baseScale * zoom;

      let best: StarSystemConfig | null = null;
      let bestDistSq = 15 * 15; // 15px pick radius
      for (let i = 0; i < ALL_STAR_SYSTEMS.length; i++) {
        const sys = ALL_STAR_SYSTEMS[i];
        if (isFiltered && !matchingIdSet.has(sys.id) && sys.id !== currentSystem.id && sys.id !== selectedSystem.id) {
          continue;
        }
        const sx = rect.width * 0.5 + (sys.gx - camX) * pxPerLy;
        const sy = rect.height * 0.5 + (sys.gy - camY) * pxPerLy;
        const dx = mx - sx;
        const dy = my - sy;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = sys;
        }
      }
      return best;
    },
    [camX, camY, currentSystem.id, isFiltered, matchingIdSet, selectedSystem.id, zoom],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCamX: camX,
      startCamY: camY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startClientX;
      const dy = e.clientY - dragRef.current.startClientY;
      if (Math.hypot(dx, dy) > 4) {
        dragRef.current.moved = true;
      }
      const rect = canvas.getBoundingClientRect();
      const baseScale = Math.min(rect.width, rect.height) / 620;
      const pxPerLy = baseScale * zoom;
      const nextX = Math.max(-340, Math.min(340, dragRef.current.startCamX - dx / pxPerLy));
      const nextY = Math.max(-340, Math.min(340, dragRef.current.startCamY - dy / pxPerLy));
      setCamX(nextX);
      setCamY(nextY);
      return;
    }

    const hit = findStarAtCanvasPos(e.clientX, e.clientY);
    setHoveredSystemId(hit ? hit.id : null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if pointer already released
    }
    if (!wasMoved) {
      const hit = findStarAtCanvasPos(e.clientX, e.clientY);
      if (hit) {
        setSelectedSystemId(hit.id);
      }
    }
  };

  // Native non-passive scroll-wheel zoom centered on mouse cursor (never scrolls outer modal)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const { camX: curX, camY: curY, zoom: curZoom } = camRef.current;

      const baseScale = Math.min(rect.width, rect.height) / 620;
      const oldPxPerLy = baseScale * curZoom;
      const worldX = curX + (mx - rect.width * 0.5) / oldPxPerLy;
      const worldY = curY + (my - rect.height * 0.5) / oldPxPerLy;

      const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
      const nextZoom = Math.max(0.65, Math.min(14, Number((curZoom * factor).toFixed(3))));
      const newPxPerLy = baseScale * nextZoom;

      const nextCamX = Math.max(-340, Math.min(340, worldX - (mx - rect.width * 0.5) / newPxPerLy));
      const nextCamY = Math.max(-340, Math.min(340, worldY - (my - rect.height * 0.5) / newPxPerLy));

      setCamX(nextCamX);
      setCamY(nextCamY);
      setZoom(nextZoom);
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findStarAtCanvasPos(e.clientX, e.clientY);
    if (hit) {
      setSelectedSystemId(hit.id);
      if (onOpenSystemMap) {
        onOpenSystemMap(hit.id);
      } else {
        focusSystem(hit, Math.max(zoom, 3.0));
      }
    }
  };

  const isSelectedCurrentSystem = selectedSystem.id === currentSystem.id;
  const isWormholeDestination = Boolean(
    currentSystem.isBlackHole && currentSystem.wormholeTargetSystemId === selectedSystem.id,
  );
  const selectedWormholeTarget: StarSystemConfig | null =
    selectedSystem.isBlackHole && selectedSystem.wormholeTargetSystemId
      ? STAR_SYSTEMS[selectedSystem.wormholeTargetSystemId] ?? null
      : null;
  const distFromCurrentLy = computeStarDistanceLy(currentSystem, selectedSystem);
  const jumpCost = isSelectedCurrentSystem || isWormholeDestination ? 1 : 3;
  const selectedSpec = SPECTRAL_CLASSES[selectedSystem.spectralClass];
  const selectedEcon = STAR_ECONOMIES[selectedSystem.economyId];
  const selectedSellsTo = STAR_ECONOMIES[selectedEcon.sellsTo];
  const selectedFaction = HUMAN_FACTIONS[selectedSystem.controllingFaction];

  const wormholeJumpLockReason = useMemo(() => {
    if (isCreative) return null;
    if (!activeShip) return 'Requer Nave SV ou CV';
    if (!SHIP_CLASS_SPECS[activeShip.shipClass].canExitAtmosphere) return 'HV não salta (use SV/CV)';
    if (!activeShip.canJumpLocal) return 'Instale Motor de Salto';
    if (activeShip.jumpFuel < 1) return 'Falta Comb. Salto (0/1)';
    return null;
  }, [activeShip, isCreative]);

  return (
    <div className="space-y-4">
      {/* Ship Warp Readiness Banner */}
      {isCreative ? (
        <div className="p-3 rounded-lg bg-emerald-950/35 border border-emerald-500/40 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Modo Criativo:</strong> Salto galáctico instantâneo e gratuito para qualquer uma das{' '}
            <strong className="font-mono-num">{GALAXY_TOTAL_STARS.toLocaleString('pt-BR')}</strong> estrelas e{' '}
            <strong className="font-mono-num">{GALAXY_TOTAL_PLANETS.toLocaleString('pt-BR')}</strong> planetas!
          </span>
          <span className="font-mono-num text-[11px] text-emerald-300/90">
            Atual: {currentSystem.catalogCode} · {currentSystem.name}
          </span>
        </div>
      ) : !activeShip ? (
        <div className="p-3 rounded-lg bg-amber-950/35 border border-amber-500/50 text-xs text-amber-200 flex items-center justify-between gap-3">
          <span>
            <strong>Sem Nave Espacial:</strong> Monte uma Nave Pequena (SV) ou Nave Capital (CV) com Motor de Salto
            para explorar as {GALAXY_TOTAL_STARS.toLocaleString('pt-BR')} estrelas da galáxia.
          </span>
          <button
            type="button"
            onClick={onOpenCraft}
            className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
          >
            Abrir Bancada
          </button>
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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
                ? 'Salto Interestelar liberado (CV)'
                : 'Saltos locais apenas (CV necessária para outras estrelas)'}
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

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 bg-[#0d1426] border border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar estrela, AV-0412 ou planeta..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700/80 text-xs text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            <option value="all">Todos os Setores ({GALAXY_TOTAL_STARS})</option>
            {GALAXY_SECTORS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <select
            value={economyFilter}
            onChange={(e) => setEconomyFilter(e.target.value as StarEconomyId | 'all')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-700/80 text-xs text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="all">Todas Economias (NMS)</option>
            {STAR_ECONOMY_IDS.map((eId) => (
              <option key={eId} value={eId}>
                {STAR_ECONOMIES[eId].name} → {STAR_ECONOMIES[STAR_ECONOMIES[eId].sellsTo].shortName}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setSpectralFilter('all')}
              className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                spectralFilter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Todas
            </button>
            {SPECTRAL_ORDER.map((cls) => (
              <button
                key={cls}
                type="button"
                title={SPECTRAL_CLASSES[cls].label}
                onClick={() => setSpectralFilter((prev) => (prev === cls ? 'all' : cls))}
                className={`px-1.5 py-1 rounded text-[11px] font-mono-num font-bold flex items-center gap-1 cursor-pointer ${
                  spectralFilter === cls
                    ? cls === 'BH'
                      ? 'bg-purple-600/40 text-purple-100 ring-1 ring-orange-400/70'
                      : 'bg-slate-700 text-white ring-1 ring-white/30'
                    : cls === 'BH'
                      ? 'text-purple-300 hover:text-purple-100'
                      : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${cls === 'BH' ? 'ring-1 ring-orange-400' : ''}`}
                  style={{ backgroundColor: cls === 'BH' ? '#02040a' : SPECTRAL_CLASSES[cls].color }}
                />
                {cls}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleFocusBlackHoles}
            title="Filtrar e navegar pelos Buracos Negros da galáxia"
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
              spectralFilter === 'BH'
                ? 'bg-purple-500/30 border-orange-400/80 text-orange-100'
                : 'bg-purple-950/50 hover:bg-purple-900/50 border-purple-500/50 text-purple-200'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#02040a] ring-1 ring-orange-400 shrink-0" />
            Buracos Negros ({GALAXY_TOTAL_BLACK_HOLES})
          </button>
          <button
            type="button"
            onClick={() => focusSystem(currentSystem, 1.8)}
            className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            Minha Estrela
          </button>
          <button
            type="button"
            onClick={handleSelectRandomStar}
            className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Aleatória
          </button>
        </div>
      </div>

      {/* Main Split: Interactive 1,024-Star Spiral Canvas + Selected System Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive Canvas Starmap */}
        <div
          ref={canvasWrapRef}
          className="lg:col-span-8 relative min-h-[420px] sm:min-h-[500px] lg:min-h-[560px] rounded-xl overflow-hidden border border-slate-700/80 bg-[#02040a]"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              if (!dragRef.current.active) {
                setHoveredSystemId(null);
              }
            }}
            onDoubleClick={handleDoubleClick}
            className="absolute inset-0 w-full h-full block cursor-grab active:cursor-grabbing touch-none select-none"
          />

          {/* Top HUD Row (flex-wrap prevents any left/right collision across all widths) */}
          <div className="pointer-events-none absolute top-2.5 inset-x-2.5 flex flex-wrap items-start justify-between gap-2">
            {/* Left Info Badges */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="px-2.5 py-1 rounded-md bg-slate-950/88 border border-slate-700/80 text-[11px] font-mono-num text-slate-200 flex items-center gap-1.5">
                <Orbit className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  {isFiltered
                    ? `${matchingSystems.length} / ${GALAXY_TOTAL_STARS} estrelas`
                    : `${GALAXY_TOTAL_STARS.toLocaleString('pt-BR')} estrelas · ${GALAXY_TOTAL_BLACK_HOLES} BH`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(galaxySeed).catch(() => {});
                  setCopiedSeed(true);
                  window.setTimeout(() => setCopiedSeed(false), 1800);
                }}
                title="Copiar seed da galáxia"
                className="pointer-events-auto px-2 py-1 rounded-md bg-slate-950/88 hover:bg-slate-900 border border-sky-500/40 text-[10px] font-mono-num text-sky-200 flex items-center gap-1.5 cursor-pointer"
              >
                <span>Seed: {galaxySeed}</span>
                {copiedSeed ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 text-sky-400" />
                )}
              </button>
              <div className="px-2 py-1 rounded-md bg-slate-950/85 border border-slate-800 text-[10px] font-mono-num text-slate-400">
                {zoom.toFixed(1)}x · Arraste / Scroll
              </div>
            </div>

            {/* Right Quick Classic Core + Supermassive Black Hole Jump */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1">
              {(['kepler_sys', 'cygnus_sys', 'helios_sys'] as const).map((cid) => {
                const cSys = STAR_SYSTEMS[cid];
                const active = selectedSystem.id === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => focusSystem(cSys, 2.2)}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer flex items-center gap-1 ${
                      active
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-950/88 border-slate-700/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cSys.starColor }} />
                    {cSys.name.replace('Sistema ', '')}
                  </button>
                );
              })}
              {centralBlackHole && (
                <button
                  type="button"
                  onClick={() => focusSystem(centralBlackHole, 2.4)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer flex items-center gap-1 ${
                    selectedSystem.id === centralBlackHole.id
                      ? 'bg-purple-600/35 border-orange-400 text-orange-100'
                      : 'bg-slate-950/88 border-purple-500/60 text-purple-200 hover:border-orange-400/80'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#02040a] ring-1 ring-orange-400" />
                  {centralBlackHole.name}
                </button>
              )}
            </div>
          </div>

          {/* Bottom-Left Hovered Star Tooltip */}
          {hoveredSystem && (
            <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-2 rounded-lg bg-slate-950/92 border border-sky-500/50 text-xs shadow-lg max-w-[270px]">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${hoveredSystem.isBlackHole ? 'ring-1 ring-orange-400' : ''}`}
                  style={{ backgroundColor: hoveredSystem.isBlackHole ? '#02040a' : hoveredSystem.starColor }}
                />
                <span className="font-display font-bold text-slate-100 truncate">{hoveredSystem.name}</span>
                <span className="font-mono-num text-[10px] text-slate-400">{hoveredSystem.catalogCode}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-300 flex items-center gap-2">
                <span className={hoveredSystem.isBlackHole ? 'text-purple-300 font-semibold' : ''}>
                  {hoveredSystem.isBlackHole ? 'Buraco Negro' : `Classe ${hoveredSystem.spectralClass}`}
                </span>
                <span>·</span>
                <span>{hoveredSystem.planets.length} planetas</span>
                <span>·</span>
                <span className="font-mono-num text-sky-300">
                  {computeStarDistanceLy(currentSystem, hoveredSystem).toFixed(1).replace('.', ',')} AL
                </span>
              </div>
            </div>
          )}

          {/* Bottom-Right Zoom Controls */}
          <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-slate-950/90 border border-slate-700/80 rounded-lg p-1">
            <button
              type="button"
              title="Aumentar zoom"
              onClick={() => setZoom((z) => Math.min(14, Number((z * 1.35).toFixed(3))))}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Diminuir zoom"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z * 0.74).toFixed(3))))}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Ver toda a galáxia"
              onClick={() => {
                setCamX(0);
                setCamY(0);
                setZoom(0.95);
              }}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column: Selected Star Telemetry + Quick Search Results */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              selectedSystem.isBlackHole
                ? 'bg-[#120b24] border-purple-500/60'
                : 'bg-[#0e162a] border-slate-700/80'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-full shrink-0 border ${
                    selectedSystem.isBlackHole ? 'border-orange-400/80' : 'border-white/25'
                  }`}
                  style={
                    selectedSystem.isBlackHole
                      ? {
                          background:
                            'radial-gradient(circle, #02040a 0%, #02040a 44%, #f97316 58%, #a855f7 80%, #020617 100%)',
                          boxShadow: '0 0 24px rgba(249, 115, 22, 0.72), 0 0 12px rgba(168, 85, 247, 0.8)',
                        }
                      : {
                          background: `radial-gradient(circle at 35% 35%, #ffffff, ${selectedSystem.starColor} 58%, #020617 100%)`,
                          boxShadow: `0 0 22px ${selectedSpec.glowColor}`,
                        }
                  }
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                      {selectedSystem.catalogCode}
                    </span>
                    {selectedSystem.isBlackHole && (
                      <span className="px-1.5 py-0.5 rounded bg-purple-950 text-orange-300 border border-orange-500/50 text-[10px] font-bold">
                        Singularidade
                      </span>
                    )}
                    {isSelectedCurrentSystem && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-500/40 text-[10px] font-bold">
                        Atual
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-100 truncate mt-0.5">
                    {selectedSystem.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                title="Centralizar nesta estrela"
                onClick={() => focusSystem(selectedSystem, Math.max(zoom, 2.5))}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Classe Espectral</div>
                <div className="font-semibold text-slate-200 mt-0.5">{selectedSpec.label}</div>
                <div className="font-mono-num text-[10px] text-slate-400">{selectedSpec.tempLabel}</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Setor Galáctico</div>
                <div className="font-semibold text-slate-200 mt-0.5 truncate">{selectedSystem.sector}</div>
                <div className="font-mono-num text-[10px] text-slate-400">
                  X {selectedSystem.gx.toFixed(1)} · Y {selectedSystem.gy.toFixed(1)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Distância Atual</div>
                <div className="font-mono-num font-bold text-sky-300 mt-0.5">
                  {isSelectedCurrentSystem
                    ? '0,0 Anos-Luz'
                    : `${distFromCurrentLy.toFixed(1).replace('.', ',')} Anos-Luz`}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Custo de Salto</div>
                <div
                  className={`font-mono-num font-bold mt-0.5 ${
                    isWormholeDestination ? 'text-purple-300' : 'text-amber-300'
                  }`}
                >
                  {isCreative
                    ? 'Grátis (Criativo)'
                    : isWormholeDestination
                      ? '1 Comb. (Minhoca!)'
                      : `${jumpCost} Comb. Salto`}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Economia (NMS)</div>
                <div className="font-bold mt-0.5 truncate" style={{ color: selectedEcon.color }}>
                  {selectedEcon.name}
                </div>
                <div className="font-mono-num text-[10px] text-amber-300">
                  {getEconomyTierLabel(selectedSystem.economyTier)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Facção Controladora</div>
                <div className="font-bold mt-0.5 truncate" style={{ color: selectedFaction.color }}>
                  {selectedFaction.shortName}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  Exporta → <span style={{ color: selectedSellsTo.color }}>{selectedSellsTo.shortName}</span>
                </div>
              </div>
            </div>

            {selectedSystem.isBlackHole && selectedWormholeTarget && (
              <div className="p-2.5 rounded-lg bg-purple-950/45 border border-purple-500/50 space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-orange-300">Túnel de Minhoca Gravitacional</span>
                  <span className="font-mono-num text-[10px] text-purple-200">
                    {computeStarDistanceLy(selectedSystem, selectedWormholeTarget).toFixed(0)} AL · 1 Comb.
                  </span>
                </div>
                <div className="text-slate-300 leading-snug">
                  Conecta diretamente a{' '}
                  <strong className="text-purple-200">{selectedWormholeTarget.name}</strong> (
                  {selectedWormholeTarget.sector}).
                </div>
                <div className="flex flex-wrap gap-1 text-[10px] font-mono-num">
                  <span className="px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-200">
                    Solar 45%
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-200">
                    Fissão/Fusão +35%
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-200">
                    Saque +25%
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => focusSystem(selectedWormholeTarget, Math.max(zoom, 2.2))}
                    className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-purple-500/50 text-purple-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    Ver Destino
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  {isSelectedCurrentSystem && selectedWormholeTarget.planets[0] && (
                    <button
                      type="button"
                      disabled={Boolean(wormholeJumpLockReason)}
                      onClick={() => {
                        onTravelPlanet(selectedWormholeTarget.planets[0]);
                        onClose();
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 ${
                        wormholeJumpLockReason
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-purple-500 hover:bg-purple-400 text-slate-950 cursor-pointer'
                      }`}
                    >
                      {wormholeJumpLockReason
                        ? wormholeJumpLockReason
                        : isCreative
                          ? 'Atravessar Minhoca (Grátis)'
                          : 'Atravessar Minhoca (1 Comb.)'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-400 leading-relaxed">{selectedSystem.subtitle}</p>

            {onOpenSystemMap && (
              <button
                type="button"
                onClick={() => onOpenSystemMap(selectedSystem.id)}
                className="w-full py-2 px-3 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/60 text-indigo-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Orbit className="w-3.5 h-3.5" />
                Abrir Mapa do Sistema Estelar
              </button>
            )}
          </div>

          {/* Search / Filtered Star Directory (Compact Scrollable List) */}
          <div className="p-3 rounded-xl bg-[#0b1222] border border-slate-800 flex-1 flex flex-col min-h-[160px] max-h-[215px]">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
              <span className="font-semibold text-slate-300">
                {isFiltered ? `Resultados (${matchingSystems.length})` : 'Estrelas Próximas / Catálogo'}
              </span>
              <span className="font-mono-num text-[10px]">
                Mostrando {Math.min(matchingSystems.length, 30)}
              </span>
            </div>
            <div className="overflow-y-auto space-y-1 pr-1 flex-1">
              {matchingSystems.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center">
                  Nenhuma estrela encontrada para este filtro.
                </div>
              ) : (
                matchingSystems.slice(0, 30).map((sys) => {
                  const isSel = sys.id === selectedSystem.id;
                  const dist = computeStarDistanceLy(currentSystem, sys);
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => focusSystem(sys, Math.max(zoom, 2.4))}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-sky-500/20 border border-sky-500/60 text-sky-100'
                          : 'bg-slate-900/60 hover:bg-slate-800/80 border border-transparent text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${sys.isBlackHole ? 'ring-1 ring-orange-400' : ''}`}
                          style={{ backgroundColor: sys.isBlackHole ? '#02040a' : sys.starColor }}
                        />
                        <span className="truncate font-medium">{sys.name}</span>
                        <span className="font-mono-num text-[10px] text-slate-500 shrink-0">
                          {sys.catalogCode}
                        </span>
                      </div>
                      <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                        {sys.planets.length}p · {dist.toFixed(0)} AL
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Planets Orbiting the Selected Star */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full shrink-0 ${selectedSystem.isBlackHole ? 'ring-1 ring-orange-400' : ''}`}
              style={{ backgroundColor: selectedSystem.isBlackHole ? '#02040a' : selectedSystem.starColor }}
            />
            <h3 className="font-display font-bold text-sm text-slate-100">
              Planetas em Órbita de {selectedSystem.name} ({selectedSystem.planets.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            {isSelectedCurrentSystem
              ? 'Salto local: 1 Comb. Salto (SV ou CV + Motor de Salto)'
              : isWormholeDestination
                ? 'Túnel de Minhoca ativo: 1 Comb. Salto (SV ou CV + Motor de Salto)'
                : 'Salto interestelar: 3 Comb. Salto (Exige Nave Capital CV + Motor de Salto)'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {selectedSystem.planets.map((id, orbitIdx) => {
            const p = PLANETS[id];
            const isHere = id === currentPlanet;
            let lockReason: string | null = null;
            if (!isHere && !isCreative) {
              if (!activeShip) lockReason = 'Requer Nave SV ou CV';
              else if (!SHIP_CLASS_SPECS[activeShip.shipClass].canExitAtmosphere)
                lockReason = 'HV não salta (use SV/CV)';
              else if (!activeShip.canJumpLocal) lockReason = 'Instale Motor de Salto';
              else if (!isSelectedCurrentSystem && !isWormholeDestination && !activeShip.canJumpInterstellar)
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
                    : !isSelectedCurrentSystem
                      ? 'bg-[#0e1224] border-purple-900/60'
                      : 'bg-[#0f172a] border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div
                      className="w-9 h-9 rounded-full border border-white/20 shrink-0"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #${p.ringColor.toString(16).padStart(6, '0')}, #${p.ringPlanetColor.toString(16).padStart(6, '0')})`,
                      }}
                    />
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-[10px] font-mono-num text-slate-400">
                        Órbita #{orbitIdx + 1}
                      </span>
                      {p.seaLevel > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/40 text-[10px] text-cyan-300 flex items-center gap-0.5">
                          <Droplets className="w-2.5 h-2.5" />
                          Água
                        </span>
                      )}
                    </div>
                  </div>
                  <h4 className="font-display font-bold text-sm text-slate-100">{p.name}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{p.subtitle}</p>
                  <div className="mt-2.5 space-y-0.5 text-[11px] text-slate-300">
                    <div>
                      Gravidade: <span className="font-mono-num text-sky-300">{p.gravityLabel}</span>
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
                  <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">{p.hazardNote}</p>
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
                        : isSelectedCurrentSystem
                          ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                          : isWormholeDestination
                            ? 'bg-purple-500 hover:bg-purple-400 text-slate-950 cursor-pointer'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  }`}
                >
                  {isHere
                    ? 'Órbita Atual'
                    : lockReason
                      ? lockReason
                      : isCreative
                        ? isWormholeDestination
                          ? 'Salto de Minhoca (Criativo)'
                          : 'Viajar (Criativo Grátis)'
                        : isSelectedCurrentSystem
                          ? 'Salto Local (1 Comb. Salto)'
                          : isWormholeDestination
                            ? 'Salto de Minhoca (1 Comb. Salto)'
                            : 'Salto Interestelar (3 Comb. Salto)'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

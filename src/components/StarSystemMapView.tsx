import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  Droplets,
  LocateFixed,
  Orbit,
  Rocket,
  Sparkles,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BIOMES,
  computeStarDistanceLy,
  GameMode,
  ORBITAL_STATION_POS,
  PLANETS,
  PlanetConfig,
  PlanetId,
  PlayfieldType,
  SHIP_CLASS_SPECS,
  ShipSummaryHud,
  SPECTRAL_CLASSES,
  STAR_SYSTEMS,
  StarSystemConfig,
  StarSystemId,
} from '../game/types';
import { getEconomyTierLabel, STAR_ECONOMIES } from '../game/economy';
import { HUMAN_FACTIONS } from '../game/factions';

interface StarSystemMapViewProps {
  systemId: StarSystemId;
  currentPlanet: PlanetId;
  playfield: PlayfieldType;
  gameMode: GameMode;
  activeShip: ShipSummaryHud | null;
  onTravelPlanet: (planetId: PlanetId) => void;
  onSelectSystemId: (sysId: StarSystemId) => void;
  onOpenGalaxyMap: () => void;
  onOpenShipPanel: () => void;
  onOpenCraft: () => void;
  onClose: () => void;
}

interface OrbitNode {
  planetId: PlanetId;
  planet: PlanetConfig;
  orbitIdx: number;
  orbitRadius: number;
  auDistance: number;
  baseAngle: number;
  angularSpeed: number;
  planetRadiusPx: number;
  hasRings: boolean;
}

interface ProjectedPlanetHit {
  planetId: PlanetId;
  sx: number;
  sy: number;
  hitRadius: number;
  wx: number;
  wy: number;
}

function hexToCss(hex: number): string {
  return `#${(hex & 0xffffff).toString(16).padStart(6, '0')}`;
}

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export const StarSystemMapView: React.FC<StarSystemMapViewProps> = ({
  systemId,
  currentPlanet,
  playfield,
  gameMode,
  activeShip,
  onTravelPlanet,
  onSelectSystemId,
  onOpenGalaxyMap,
  onOpenShipPanel,
  onOpenCraft,
  onClose,
}) => {
  const isCreative = gameMode === 'creative';
  const currentPlanetCfg = PLANETS[currentPlanet];
  const currentSystemId = currentPlanetCfg.systemId;
  const currentSystem = STAR_SYSTEMS[currentSystemId];
  const system: StarSystemConfig = STAR_SYSTEMS[systemId] ?? currentSystem;
  const isCurrentSystem = system.id === currentSystem.id;
  const isWormholeDestination = Boolean(
    currentSystem.isBlackHole && currentSystem.wormholeTargetSystemId === system.id,
  );
  const spec = SPECTRAL_CLASSES[system.spectralClass];
  const econ = STAR_ECONOMIES[system.economyId];
  const faction = HUMAN_FACTIONS[system.controllingFaction];
  const distLy = computeStarDistanceLy(currentSystem, system);
  const jumpCost = isCurrentSystem || isWormholeDestination ? 1 : 3;

  const [selectedPlanetId, setSelectedPlanetId] = useState<PlanetId>(() =>
    system.planets.includes(currentPlanet) ? currentPlanet : system.planets[0],
  );
  const [hoveredPlanetId, setHoveredPlanetId] = useState<PlanetId | null>(null);

  // Camera state in orbital world units (0,0 = central star) + zoom scale
  const [camX, setCamX] = useState<number>(0);
  const [camY, setCamY] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1.0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef({ camX: 0, camY: 0, zoom: 1.0 });
  camRef.current = { camX, camY, zoom };

  const planetHitsRef = useRef<ProjectedPlanetHit[]>([]);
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

  // Reset camera & selected planet when switching inspected star system
  useEffect(() => {
    const nextPlanet = system.planets.includes(currentPlanet) ? currentPlanet : system.planets[0];
    setSelectedPlanetId(nextPlanet);
    setHoveredPlanetId(null);
    setCamX(0);
    setCamY(0);
    setZoom(1.0);
  }, [system.id, system.planets, currentPlanet]);

  // Build deterministic orbital layout for all planets in this star system
  const orbitNodes = useMemo<OrbitNode[]>(() => {
    const count = Math.max(1, system.planets.length);
    const innerR = 72;
    const stepR = count <= 3 ? 68 : count <= 5 ? 54 : 44;
    return system.planets.map((pid, idx) => {
      const p = PLANETS[pid];
      const rng = seededRand(p.seed ^ (system.index * 2654435761) ^ (idx * 97));
      const orbitRadius = innerR + idx * stepR;
      const auDistance = Number((0.45 + idx * 0.72 + rng() * 0.18).toFixed(2));
      const baseAngle = rng() * Math.PI * 2;
      // Kepler-like slower outer orbits (very gentle visual drift)
      const angularSpeed = (0.045 / Math.pow(idx + 1, 0.75)) * (idx % 2 === 0 ? 1 : 0.85);
      const planetRadiusPx = 9.5 + (p.seed % 5) * 1.15;
      const hasRings =
        pid === 'vespera' || pid === 'kronos' || pid === 'thalassa' || (p.seed % 4 === 0 && idx > 0);
      return {
        planetId: pid,
        planet: p,
        orbitIdx: idx,
        orbitRadius,
        auDistance,
        baseAngle,
        angularSpeed,
        planetRadiusPx,
        hasRings,
      };
    });
  }, [system]);

  const maxOrbitRadius = useMemo(
    () => (orbitNodes.length > 0 ? orbitNodes[orbitNodes.length - 1].orbitRadius + 55 : 220),
    [orbitNodes],
  );

  // Background starfield seeded per system
  const bgStars = useMemo(() => {
    const rng = seededRand((system.index + 17) * 7919);
    const stars: Array<{ x: number; y: number; r: number; alpha: number }> = [];
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: rng(),
        y: rng(),
        r: 0.5 + rng() * 1.35,
        alpha: 0.16 + rng() * 0.52,
      });
    }
    return stars;
  }, [system.index]);

  const getBaseScale = useCallback(
    (width: number, height: number) => (Math.min(width, height) * 0.46) / maxOrbitRadius,
    [maxOrbitRadius],
  );

  // Native non-passive wheel listener for smooth cursor-centered zoom (never scrolls outer modal)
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

      const baseScale = getBaseScale(rect.width, rect.height);
      const oldPxPerUnit = baseScale * curZoom;
      const worldX = curX + (mx - rect.width * 0.5) / oldPxPerUnit;
      const worldY = curY + (my - rect.height * 0.5) / oldPxPerUnit;

      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      const nextZoom = Math.max(0.45, Math.min(5.5, Number((curZoom * factor).toFixed(3))));
      const newPxPerUnit = baseScale * nextZoom;

      const maxPan = maxOrbitRadius * 1.45;
      const nextCamX = Math.max(-maxPan, Math.min(maxPan, worldX - (mx - rect.width * 0.5) / newPxPerUnit));
      const nextCamY = Math.max(-maxPan, Math.min(maxPan, worldY - (my - rect.height * 0.5) / newPxPerUnit));

      setCamX(nextCamX);
      setCamY(nextCamY);
      setZoom(nextZoom);
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [getBaseScale, maxOrbitRadius]);

  // Live animated orbital canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTs = performance.now();

    const draw = (now: number) => {
      const elapsedSec = (now - startTs) / 1000;
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(300, Math.floor(rect.width));
      const cssH = Math.max(280, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const { camX: cX, camY: cY, zoom: cZoom } = camRef.current;
      const pxPerUnit = getBaseScale(cssW, cssH) * cZoom;
      const toScreen = (wx: number, wy: number) => ({
        sx: cssW * 0.5 + (wx - cX) * pxPerUnit,
        sy: cssH * 0.5 + (wy - cY) * pxPerUnit,
      });

      // Deep space radial background
      const bgGrad = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.5,
        12,
        cssW * 0.5,
        cssH * 0.5,
        Math.max(cssW, cssH) * 0.78,
      );
      bgGrad.addColorStop(0, system.isBlackHole ? '#100822' : '#091229');
      bgGrad.addColorStop(0.55, '#050915');
      bgGrad.addColorStop(1, '#02040a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle background stars (with very gentle parallax from camera pan)
      for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const sx = ((s.x * cssW - cX * 0.08) % cssW + cssW) % cssW;
        const sy = ((s.y * cssH - cY * 0.08) % cssH + cssH) % cssH;
        ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const starPt = toScreen(0, 0);

      // Subtle coordinate axes centered on star
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      const axisLen = maxOrbitRadius * 1.15 * pxPerUnit;
      ctx.beginPath();
      ctx.moveTo(starPt.sx - axisLen, starPt.sy);
      ctx.lineTo(starPt.sx + axisLen, starPt.sy);
      ctx.moveTo(starPt.sx, starPt.sy - axisLen);
      ctx.lineTo(starPt.sx, starPt.sy + axisLen);
      ctx.stroke();
      ctx.restore();

      // Precompute live orbital positions
      const hits: ProjectedPlanetHit[] = [];
      let currentPlanetPos: { sx: number; sy: number } | null = null;
      let selectedPlanetPos: { sx: number; sy: number } | null = null;

      // Draw orbital paths first
      for (let i = 0; i < orbitNodes.length; i++) {
        const node = orbitNodes[i];
        const isCur = node.planetId === currentPlanet;
        const isSel = node.planetId === selectedPlanetId;
        const isHov = node.planetId === hoveredPlanetId;
        const rPx = node.orbitRadius * pxPerUnit;

        ctx.save();
        ctx.strokeStyle = isSel
          ? 'rgba(251, 191, 36, 0.55)'
          : isCur
            ? 'rgba(56, 189, 248, 0.48)'
            : isHov
              ? 'rgba(226, 232, 240, 0.36)'
              : 'rgba(148, 163, 184, 0.17)';
        ctx.lineWidth = isSel || isCur ? 1.5 : 1;
        if (!isSel && !isCur) {
          ctx.setLineDash([4, 5]);
        }
        ctx.beginPath();
        ctx.arc(starPt.sx, starPt.sy, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Subtle AU label at top of orbit ring
        if (rPx > 34 && rPx < Math.max(cssW, cssH) * 1.2) {
          ctx.font = '9.5px ui-monospace, SFMono-Regular, monospace';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
          ctx.textAlign = 'center';
          ctx.fillText(`${node.auDistance.toFixed(1).replace('.', ',')} UA`, starPt.sx, starPt.sy - rPx - 4);
        }

        const angle = node.baseAngle + elapsedSec * node.angularSpeed;
        const wx = Math.cos(angle) * node.orbitRadius;
        const wy = Math.sin(angle) * node.orbitRadius;
        const pt = toScreen(wx, wy);
        const scaledR = Math.max(6.5, Math.min(26, node.planetRadiusPx * Math.sqrt(cZoom)));
        hits.push({
          planetId: node.planetId,
          sx: pt.sx,
          sy: pt.sy,
          hitRadius: Math.max(18, scaledR + 9),
          wx,
          wy,
        });
        if (isCur) currentPlanetPos = pt;
        if (isSel) selectedPlanetPos = pt;
      }
      planetHitsRef.current = hits;

      // Dashed travel trajectory arc between current planet and selected planet (when in same system)
      if (currentPlanetPos && selectedPlanetPos && selectedPlanetId !== currentPlanet) {
        const dx = selectedPlanetPos.sx - currentPlanetPos.sx;
        const dy = selectedPlanetPos.sy - currentPlanetPos.sy;
        const distPx = Math.max(1, Math.hypot(dx, dy));
        const ctrlX = (currentPlanetPos.sx + selectedPlanetPos.sx) * 0.5 - (dy / distPx) * Math.min(48, distPx * 0.18);
        const ctrlY = (currentPlanetPos.sy + selectedPlanetPos.sy) * 0.5 + (dx / distPx) * Math.min(48, distPx * 0.18);

        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(currentPlanetPos.sx, currentPlanetPos.sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, selectedPlanetPos.sx, selectedPlanetPos.sy);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Central Star or Black Hole
      const starR = Math.max(14, Math.min(44, 22 * Math.sqrt(cZoom)));
      const pulse = 1 + Math.sin(elapsedSec * 2.1) * 0.04;

      if (system.isBlackHole) {
        const haloR = starR * 3.8 * pulse;
        const bhHalo = ctx.createRadialGradient(starPt.sx, starPt.sy, starR * 0.7, starPt.sx, starPt.sy, haloR);
        bhHalo.addColorStop(0, 'rgba(249, 115, 22, 0.8)');
        bhHalo.addColorStop(0.38, 'rgba(168, 85, 247, 0.42)');
        bhHalo.addColorStop(0.75, 'rgba(88, 28, 135, 0.14)');
        bhHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bhHalo;
        ctx.beginPath();
        ctx.arc(starPt.sx, starPt.sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Tilted accretion disk
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.92)';
        ctx.lineWidth = Math.max(2.4, starR * 0.18);
        ctx.beginPath();
        ctx.ellipse(starPt.sx, starPt.sy, starR * 2.45, starR * 0.68, -0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.6)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(starPt.sx, starPt.sy, starR * 2.95, starR * 0.82, -0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Event horizon core
        ctx.fillStyle = '#02040a';
        ctx.beginPath();
        ctx.arc(starPt.sx, starPt.sy, starR * 0.95, 0, Math.PI * 2);
        ctx.fill();

        // Photon ring
        ctx.strokeStyle = '#fdba74';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(starPt.sx, starPt.sy, starR * 0.98, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const coronaR = starR * 3.6 * pulse;
        const corona = ctx.createRadialGradient(starPt.sx, starPt.sy, starR * 0.25, starPt.sx, starPt.sy, coronaR);
        corona.addColorStop(0, '#ffffff');
        corona.addColorStop(0.26, system.starColor);
        corona.addColorStop(0.55, spec.glowColor);
        corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(starPt.sx, starPt.sy, coronaR, 0, Math.PI * 2);
        ctx.fill();

        const coreGrad = ctx.createRadialGradient(
          starPt.sx - starR * 0.25,
          starPt.sy - starR * 0.25,
          starR * 0.1,
          starPt.sx,
          starPt.sy,
          starR,
        );
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.65, system.starColor);
        coreGrad.addColorStop(1, spec.color);
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(starPt.sx, starPt.sy, starR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Star name badge beneath central star
      ctx.font = 'bold 10.5px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = system.isBlackHole ? '#e9d5ff' : '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText(system.name.replace('Sistema ', ''), starPt.sx, starPt.sy + starR + 15);

      // Draw each orbiting planet
      for (let i = 0; i < orbitNodes.length; i++) {
        const node = orbitNodes[i];
        const hit = hits[i];
        const p = node.planet;
        const isCur = node.planetId === currentPlanet;
        const isSel = node.planetId === selectedPlanetId;
        const isHov = node.planetId === hoveredPlanetId;
        const r = Math.max(6.5, Math.min(26, node.planetRadiusPx * Math.sqrt(cZoom)));

        // Back half of planetary ring
        if (node.hasRings) {
          ctx.save();
          ctx.strokeStyle = `${hexToCss(p.ringColor)}88`;
          ctx.lineWidth = Math.max(2, r * 0.22);
          ctx.beginPath();
          ctx.ellipse(hit.sx, hit.sy, r * 1.95, r * 0.52, -0.34, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Atmospheric glow halo for breathable / ocean worlds
        if (p.breathableAtmosphere || p.seaLevel > 0) {
          const atm = ctx.createRadialGradient(hit.sx, hit.sy, r * 0.85, hit.sx, hit.sy, r * 1.55);
          atm.addColorStop(0, p.breathableAtmosphere ? 'rgba(56, 189, 248, 0.42)' : 'rgba(148, 163, 184, 0.24)');
          atm.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = atm;
          ctx.beginPath();
          ctx.arc(hit.sx, hit.sy, r * 1.55, 0, Math.PI * 2);
          ctx.fill();
        }

        // Planet sphere with light coming from central star direction
        const lightDirX = starPt.sx - hit.sx;
        const lightDirY = starPt.sy - hit.sy;
        const lightLen = Math.max(1, Math.hypot(lightDirX, lightDirY));
        const hlX = hit.sx + (lightDirX / lightLen) * r * 0.38;
        const hlY = hit.sy + (lightDirY / lightLen) * r * 0.38;

        const pGrad = ctx.createRadialGradient(hlX, hlY, r * 0.12, hit.sx, hit.sy, r * 1.12);
        pGrad.addColorStop(0, hexToCss(p.ringColor));
        pGrad.addColorStop(0.68, hexToCss(p.ringPlanetColor));
        pGrad.addColorStop(1, '#040814');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(hit.sx, hit.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Subtle rim border
        ctx.strokeStyle = isSel ? '#fde68a' : isCur ? '#7dd3fc' : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = isSel || isCur ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(hit.sx, hit.sy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Front half of planetary ring
        if (node.hasRings) {
          ctx.save();
          ctx.strokeStyle = `${hexToCss(p.ringColor)}bb`;
          ctx.lineWidth = Math.max(2, r * 0.22);
          ctx.beginPath();
          ctx.ellipse(hit.sx, hit.sy, r * 1.95, r * 0.52, -0.34, 0, Math.PI);
          ctx.stroke();
          ctx.restore();
        }

        // Estação Polaris mini-orbit around player's current planet
        if (isCur) {
          const stOrbitR = r + 10;
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.arc(hit.sx, hit.sy, stOrbitR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          const stAngle = elapsedSec * 0.55;
          const stX = hit.sx + Math.cos(stAngle) * stOrbitR;
          const stY = hit.sy + Math.sin(stAngle) * stOrbitR;
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(stX, stY, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Cyan current-planet ring
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(hit.sx, hit.sy, r + 5.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Selected planet amber target brackets
        if (isSel) {
          const br = r + 10.5;
          const bLen = 6;
          ctx.save();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          // 4 corners
          const corners: Array<[number, number, number, number]> = [
            [-1, -1, 1, 1],
            [1, -1, -1, 1],
            [1, 1, -1, -1],
            [-1, 1, 1, -1],
          ];
          for (const [cxDir, cyDir, ix, iy] of corners) {
            const bx = hit.sx + cxDir * br;
            const by = hit.sy + cyDir * br;
            ctx.beginPath();
            ctx.moveTo(bx + ix * bLen, by);
            ctx.lineTo(bx, by);
            ctx.lineTo(bx, by + iy * bLen);
            ctx.stroke();
          }
          ctx.restore();
        } else if (isHov) {
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(hit.sx, hit.sy, r + 7, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Planet label
        ctx.font = isSel || isCur
          ? 'bold 11px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif'
          : '10.5px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSel ? '#fde68a' : isCur ? '#7dd3fc' : '#e2e8f0';
        ctx.fillText(p.name, hit.sx, hit.sy + r + 15);

        if (isCur) {
          ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(
            playfield === 'orbit' ? 'VOCÊ (ÓRBITA)' : 'VOCÊ (SUPERFÍCIE)',
            hit.sx,
            hit.sy - r - 12,
          );
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    bgStars,
    currentPlanet,
    getBaseScale,
    hoveredPlanetId,
    maxOrbitRadius,
    orbitNodes,
    playfield,
    selectedPlanetId,
    spec.color,
    spec.glowColor,
    system,
  ]);

  const findPlanetAtClientPos = useCallback((clientX: number, clientY: number): ProjectedPlanetHit | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const hits = planetHitsRef.current;
    let best: ProjectedPlanetHit | null = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      const dx = mx - h.sx;
      const dy = my - h.sy;
      const dSq = dx * dx + dy * dy;
      if (dSq <= h.hitRadius * h.hitRadius && dSq < bestDistSq) {
        bestDistSq = dSq;
        best = h;
      }
    }
    return best;
  }, []);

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
      const pxPerUnit = getBaseScale(rect.width, rect.height) * zoom;
      const maxPan = maxOrbitRadius * 1.45;
      setCamX(Math.max(-maxPan, Math.min(maxPan, dragRef.current.startCamX - dx / pxPerUnit)));
      setCamY(Math.max(-maxPan, Math.min(maxPan, dragRef.current.startCamY - dy / pxPerUnit)));
      return;
    }

    const hit = findPlanetAtClientPos(e.clientX, e.clientY);
    setHoveredPlanetId(hit ? hit.planetId : null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    if (!wasMoved) {
      const hit = findPlanetAtClientPos(e.clientX, e.clientY);
      if (hit) {
        setSelectedPlanetId(hit.planetId);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findPlanetAtClientPos(e.clientX, e.clientY);
    if (hit) {
      setSelectedPlanetId(hit.planetId);
      setCamX(hit.wx);
      setCamY(hit.wy);
      setZoom((z) => Math.max(z, 2.0));
    } else {
      setCamX(0);
      setCamY(0);
      setZoom(1.0);
    }
  };

  const focusPlanetById = (planetId: PlanetId) => {
    setSelectedPlanetId(planetId);
    const hit = planetHitsRef.current.find((h) => h.planetId === planetId);
    if (hit) {
      setCamX(hit.wx);
      setCamY(hit.wy);
      setZoom((z) => Math.max(z, 1.55));
    }
  };

  const selectedNode = orbitNodes.find((n) => n.planetId === selectedPlanetId) ?? orbitNodes[0];
  const selectedPlanet = selectedNode?.planet ?? PLANETS[currentPlanet];
  const isSelectedHere = selectedPlanet.id === currentPlanet;

  let warpLockReason: string | null = null;
  if (!isSelectedHere && !isCreative) {
    if (!activeShip) warpLockReason = 'Requer Nave SV ou CV';
    else if (!SHIP_CLASS_SPECS[activeShip.shipClass].canExitAtmosphere)
      warpLockReason = 'HV não salta (use SV/CV)';
    else if (!activeShip.canJumpLocal) warpLockReason = 'Instale Motor de Salto';
    else if (!isCurrentSystem && !isWormholeDestination && !activeShip.canJumpInterstellar)
      warpLockReason = 'Exige Nave Capital (CV)';
    else if (activeShip.jumpFuel < jumpCost)
      warpLockReason = `Falta Comb. Salto (${activeShip.jumpFuel}/${jumpCost})`;
  }

  return (
    <div className="space-y-4">
      {/* System Status & Ship Warp Readiness Banner */}
      <div className="p-3 rounded-xl bg-[#0d1426] border border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span
            className={`w-3.5 h-3.5 rounded-full shrink-0 ${system.isBlackHole ? 'ring-1 ring-orange-400' : ''}`}
            style={{
              backgroundColor: system.isBlackHole ? '#02040a' : system.starColor,
              boxShadow: system.isBlackHole ? '0 0 10px rgba(249,115,22,0.75)' : `0 0 10px ${spec.glowColor}`,
            }}
          />
          <span className="font-display font-bold text-sm text-slate-100">{system.name}</span>
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
            {system.catalogCode}
          </span>
          <span className="text-slate-400 hidden sm:inline">
            {spec.label} · {system.sector}
          </span>
          {!isCurrentSystem && (
            <span className="font-mono-num text-[11px] text-amber-300">
              {distLy.toFixed(1).replace('.', ',')} AL de distância
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isCurrentSystem && (
            <button
              type="button"
              onClick={() => onSelectSystemId(currentSystem.id)}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/45 text-sky-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              Meu Sistema
            </button>
          )}
          <button
            type="button"
            onClick={onOpenGalaxyMap}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" />
            Mapa Galáctico
          </button>
          {!isCreative && !activeShip && (
            <button
              type="button"
              onClick={onOpenCraft}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
            >
              Abrir Bancada
            </button>
          )}
          {!isCreative && activeShip && (
            <button
              type="button"
              onClick={onOpenShipPanel}
              className="px-2.5 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/50 text-purple-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-purple-300" />
              Comb. {activeShip.jumpFuel}/{activeShip.maxJumpFuel}
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Interactive Orbital System Map + Planet Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Interactive Star System Canvas */}
        <div className="lg:col-span-7 xl:col-span-8 relative min-h-[420px] sm:min-h-[500px] lg:min-h-[560px] rounded-xl overflow-hidden border border-slate-700/80 bg-[#02040a]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              if (!dragRef.current.active) {
                setHoveredPlanetId(null);
              }
            }}
            onDoubleClick={handleDoubleClick}
            className="absolute inset-0 w-full h-full block cursor-grab active:cursor-grabbing touch-none select-none"
          />

          {/* Top-Left Compact HUD */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-24px)]">
            <div className="px-2.5 py-1 rounded-md bg-slate-950/85 border border-slate-700/80 text-[11px] font-mono-num text-slate-200 flex items-center gap-1.5">
              <Orbit className="w-3.5 h-3.5 text-sky-400" />
              <span>{system.planets.length} planetas em órbita</span>
            </div>
            <div className="px-2 py-1 rounded-md bg-slate-950/80 border border-slate-800 text-[10px] font-mono-num text-slate-400">
              Zoom {zoom.toFixed(1)}x · Arraste para mover · Scroll para zoom
            </div>
          </div>

          {/* Bottom-Left System Economy & Faction Chip */}
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
            <div className="px-2.5 py-1 rounded-md bg-slate-950/88 border border-slate-800 text-[10.5px] text-slate-300 flex items-center gap-1.5">
              <span style={{ color: econ.color }} className="font-semibold">
                {econ.name}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono-num text-amber-300">{getEconomyTierLabel(system.economyTier)}</span>
              <span className="text-slate-600">·</span>
              <span style={{ color: faction.color }} className="font-semibold">
                {faction.shortName}
              </span>
            </div>
          </div>

          {/* Bottom-Right Zoom & Reset Controls */}
          <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-slate-950/90 border border-slate-700/80 rounded-lg p-1">
            <button
              type="button"
              title="Aumentar zoom"
              onClick={() => setZoom((z) => Math.min(5.5, Number((z * 1.28).toFixed(3))))}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Diminuir zoom"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z / 1.28).toFixed(3))))}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            {isCurrentSystem && (
              <button
                type="button"
                title="Focar no meu planeta"
                onClick={() => focusPlanetById(currentPlanet)}
                className="p-1.5 rounded hover:bg-slate-800 text-sky-300 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              title="Centralizar sistema estelar"
              onClick={() => {
                setCamX(0);
                setCamY(0);
                setZoom(1.0);
              }}
              className="p-1.5 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Selected Planet Telemetry + Orbit Directory */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3">
          {/* Selected Planet Telemetry Card */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              isSelectedHere
                ? 'bg-sky-950/30 border-sky-500/70'
                : 'bg-[#0e162a] border-slate-700/80'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-full border border-white/25 shrink-0"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${hexToCss(selectedPlanet.ringColor)}, ${hexToCss(selectedPlanet.ringPlanetColor)} 70%, #020617 100%)`,
                  }}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                      Órbita #{(selectedNode?.orbitIdx ?? 0) + 1} · {selectedNode?.auDistance.toFixed(2).replace('.', ',')} UA
                    </span>
                    {isSelectedHere && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/50 text-[10px] font-bold">
                        Atual
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-100 truncate mt-0.5">
                    {selectedPlanet.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">{selectedPlanet.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                title="Centralizar neste planeta"
                onClick={() => focusPlanetById(selectedPlanet.id)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Gravidade</div>
                <div className="font-mono-num font-bold text-sky-300 mt-0.5">{selectedPlanet.gravityLabel}</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90">
                <div className="text-slate-500">Clima</div>
                <div className="font-semibold text-slate-200 mt-0.5 truncate">
                  {selectedPlanet.climateLabel ?? 'Padrão'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/90 col-span-2">
                <div className="text-slate-500 flex items-center justify-between">
                  <span>Atmosfera & Hidrosfera</span>
                  <div className="flex items-center gap-1.5">
                    {selectedPlanet.breathableAtmosphere && (
                      <span className="text-[10px] text-emerald-300 flex items-center gap-0.5 font-semibold">
                        <Wind className="w-3 h-3" />
                        Respirável
                      </span>
                    )}
                    {selectedPlanet.seaLevel > 0 && (
                      <span className="text-[10px] text-cyan-300 flex items-center gap-0.5 font-semibold">
                        <Droplets className="w-3 h-3" />
                        Oceanos
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-slate-200 mt-0.5">{selectedPlanet.atmosphere}</div>
              </div>
            </div>

            {/* Biomes */}
            <div className="flex flex-wrap gap-1">
              {selectedPlanet.biomes.map((bId) => {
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

            <p className="text-[11px] text-slate-400 leading-relaxed">{selectedPlanet.hazardNote}</p>

            {isSelectedHere && (
              <div className="px-2.5 py-1.5 rounded-lg bg-sky-950/40 border border-sky-500/40 text-[11px] text-sky-200 flex items-center justify-between gap-2 min-w-0">
                <span className="shrink-0">Estação em órbita:</span>
                <span className="font-semibold text-sky-300 truncate">{ORBITAL_STATION_POS.name}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isSelectedHere || Boolean(warpLockReason)}
              onClick={() => {
                onTravelPlanet(selectedPlanet.id);
                onClose();
              }}
              className={`w-full py-2.5 px-3 rounded-lg text-xs font-bold whitespace-nowrap ${
                isSelectedHere
                  ? 'bg-slate-800 text-slate-400 cursor-default'
                  : warpLockReason
                    ? 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                    : isCurrentSystem
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                      : isWormholeDestination
                        ? 'bg-purple-500 hover:bg-purple-400 text-slate-950 cursor-pointer'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
              }`}
            >
              {isSelectedHere
                ? 'Planeta Atual'
                : warpLockReason
                  ? warpLockReason
                  : isCreative
                    ? isWormholeDestination
                      ? 'Salto de Minhoca (Criativo)'
                      : 'Saltar para Planeta (Criativo Grátis)'
                    : isCurrentSystem
                      ? 'Salto Local (1 Comb. Salto)'
                      : isWormholeDestination
                        ? 'Salto de Minhoca (1 Comb. Salto)'
                        : 'Salto Interestelar (3 Comb. Salto)'}
            </button>
          </div>

          {/* Orbiting Planets Quick Selector */}
          <div className="p-3 rounded-xl bg-[#0b1222] border border-slate-800 flex-1 flex flex-col min-h-[120px] max-h-[190px]">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
              <span className="font-semibold text-slate-300">Corpos Celestes do Sistema</span>
              <span className="font-mono-num text-[10px]">{orbitNodes.length} órbitas</span>
            </div>
            <div className="overflow-y-auto space-y-1 pr-1 flex-1">
              {orbitNodes.map((node) => {
                const isSel = node.planetId === selectedPlanet.id;
                const isCur = node.planetId === currentPlanet;
                return (
                  <button
                    key={node.planetId}
                    type="button"
                    onClick={() => focusPlanetById(node.planetId)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-amber-500/20 border border-amber-400/60 text-amber-100'
                        : isCur
                          ? 'bg-sky-500/15 border border-sky-500/40 text-sky-100'
                          : 'bg-slate-900/60 hover:bg-slate-800/80 border border-transparent text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                        style={{ backgroundColor: hexToCss(node.planet.ringColor) }}
                      />
                      <span className="truncate font-medium">{node.planet.name}</span>
                      {isCur && (
                        <span className="text-[9.5px] px-1 py-0.2 rounded bg-sky-500/25 text-sky-300 font-bold shrink-0">
                          Atual
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">
                      {node.auDistance.toFixed(1).replace('.', ',')} UA
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

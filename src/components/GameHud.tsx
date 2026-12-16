import React, { useRef } from 'react';
import {
  Map as MapIcon,
  Hammer,
  Pause,
  Rocket,
  Users,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Pickaxe,
  Box,
  ArrowUp,
  Droplets,
  Utensils,
  Crosshair,
  BatteryCharging,
  PackageOpen,
  Boxes,
  Flame,
  Sparkles,
  Wrench,
  Layers,
  Feather,
  Award,
  Coins,
  Store,
  ArchiveRestore,
  Backpack,
  Archive,
  Orbit,
  ShieldAlert,
  Save,
  Lock,
  Unlock,
  Swords,
  AlertTriangle,
} from 'lucide-react';
import {
  ActiveToolMode,
  getInventoryItemMeta,
  HOTBAR_SIZE,
  HudSnapshot,
  itemIdToSpecial,
  O2_TANK_TIERS,
  PLANETS,
  SHIP_CLASS_SPECS,
  VendorHubKind,
  WANTED_LEVEL_LABELS,
} from '../game/types';
import { ItemIcon } from './ItemIcon';

interface GameHudProps {
  hud: HudSnapshot;
  tilePreviews: Record<number, string>;
  connected: boolean;
  roomCode: string;
  onlineCount: number;
  muted: boolean;
  showTouchControls: boolean;
  onSelectSlot: (idx: number) => void;
  onSelectTool: (mode: ActiveToolMode) => void;
  onReloadCell: () => void;
  onCollectPoi: () => void;
  onCollectDungeonVault: () => void;
  onCollectOrbitalSite: () => void;
  onRecoverTomb: () => void;
  onOpenTrade: (hub: VendorHubKind) => void;
  onOpenLevelBench: () => void;
  onDrinkWater: () => void;
  onEatFood: () => void;
  onOpenInventory: () => void;
  onOpenCraft: () => void;
  onInteractTarget: () => void;
  onOpenBlueprints: () => void;
  onOpenMap: () => void;
  onOpenShip: () => void;
  onOpenCoop: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleShip: () => void;
  onEnterOrbit: () => void;
  onReenterPlanet: () => void;
  onToggleCreativeFly: () => void;
  onMountNearbyShip: () => void;
  onTouchMove: (x: number, z: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onTouchMine: (held: boolean) => void;
  onTouchPlace: () => void;
  onTouchJump: (held: boolean) => void;
}

function formatRemainingMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSec % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatSaveClock(ts: number): string {
  const d = new Date(ts);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatPlanetClock(timeOfDay: number): string {
  const totalMinutes = Math.floor((timeOfDay % 1) * 24 * 60);
  const hh = Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, '0');
  const mm = (totalMinutes % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function getCardinalLabel(yaw: number): string {
  // Forward vector is (-sin(yaw), -cos(yaw)); north = -Z (yaw=0)
  const deg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
  const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  return dirs[Math.round(deg / 45) % 8];
}

function getRelativeBearingArrow(
  px: number,
  pz: number,
  yaw: number,
  tx: number,
  tz: number,
): string {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  const dx = tx - px;
  const dz = tz - pz;
  const len = Math.hypot(dx, dz) || 1;
  const forwardDot = (dx * fx + dz * fz) / len;
  const rightDot = (dx * rx + dz * rz) / len;
  if (forwardDot > 0.85) return '↑';
  if (forwardDot < -0.75) return '↓';
  if (rightDot > 0.35 && forwardDot > 0.2) return '↗';
  if (rightDot < -0.35 && forwardDot > 0.2) return '↖';
  return rightDot >= 0 ? '→' : '←';
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  tilePreviews,
  connected,
  roomCode,
  onlineCount,
  muted,
  showTouchControls,
  onSelectSlot,
  onSelectTool,
  onReloadCell,
  onCollectPoi,
  onCollectDungeonVault,
  onCollectOrbitalSite,
  onRecoverTomb,
  onOpenTrade,
  onOpenLevelBench,
  onDrinkWater,
  onEatFood,
  onOpenInventory,
  onOpenCraft,
  onInteractTarget,
  onOpenBlueprints,
  onOpenMap,
  onOpenShip,
  onOpenCoop,
  onPause,
  onToggleMute,
  onToggleShip,
  onEnterOrbit,
  onReenterPlanet,
  onToggleCreativeFly,
  onMountNearbyShip,
  onTouchMove,
  onLookDelta,
  onTouchMine,
  onTouchPlace,
  onTouchJump,
}) => {
  const isCreative = hud.gameMode === 'creative';
  const isOrbit = hud.playfield === 'orbit';
  const planet = PLANETS[hud.planetId];
  const hotbarSlots = hud.inventorySlots.slice(0, HOTBAR_SIZE);
  const selectedSlotData = hotbarSlots[hud.selectedSlot] ?? null;
  const selectedMeta = selectedSlotData ? getInventoryItemMeta(selectedSlotData.itemId) : null;
  const selectedSpecial = selectedSlotData ? itemIdToSpecial(selectedSlotData.itemId) : null;
  const healthPct = Math.min(100, Math.round((hud.health / Math.max(1, hud.maxHealth)) * 100));
  const o2Pct = Math.min(100, Math.round((hud.oxygen / Math.max(1, hud.maxOxygen)) * 100));
  const xpPct = Math.min(100, Math.round((hud.playerXp / Math.max(1, hud.xpToNextLevel)) * 100));
  const tankShort = O2_TANK_TIERS[hud.o2TankTier]?.shortLabel || 'Tanque Peq.';

  // Compass guidance priority: in Orbit -> Nearest Unexplored Orbital Site (if closer) or Polaris Station; on Planet -> Tomb > Tracked Marker > Nearest POI
  const stationWp = isOrbit ? hud.orbitalWaypoints.find((w) => w.kind === 'station') || null : null;
  const nearestOrbitalSiteWp = isOrbit
    ? hud.orbitalWaypoints
        .filter((w) => w.kind === 'orbital_site' && !w.explored)
        .sort((a, b) => a.distance - b.distance)[0] || null
    : null;
  const orbitalNavWp =
    nearestOrbitalSiteWp && (!stationWp || nearestOrbitalSiteWp.distance < stationWp.distance)
      ? nearestOrbitalSiteWp
      : stationWp || nearestOrbitalSiteWp;
  const activeTomb =
    !isOrbit && hud.tombs.length > 0
      ? [...hud.tombs].sort((a, b) => a.distance - b.distance)[0]
      : null;
  const trackedMarker = !isOrbit ? hud.markers.find((m) => m.id === hud.trackedMarkerId) || null : null;
  const nearestPoi =
    !isOrbit
      ? hud.pois.filter((p) => !p.looted).sort((a, b) => a.distance - b.distance)[0] || null
      : null;
  const navTarget = orbitalNavWp
    ? {
        label: orbitalNavWp.label,
        x: orbitalNavWp.x,
        z: orbitalNavWp.z,
        color: orbitalNavWp.color,
        dist: orbitalNavWp.distance,
      }
    : activeTomb
      ? {
          label: `Túmulo (${activeTomb.remainingMs !== null ? formatRemainingMs(activeTomb.remainingMs) : '∞'})`,
          x: activeTomb.x,
          z: activeTomb.z,
          color: activeTomb.remainingMs !== null ? '#f43f5e' : '#38bdf8',
          dist: activeTomb.distance,
        }
      : trackedMarker
        ? {
            label: trackedMarker.label,
            x: trackedMarker.x,
            z: trackedMarker.z,
            color: trackedMarker.color,
            dist: Math.round(Math.hypot(trackedMarker.x - hud.coords[0], trackedMarker.z - hud.coords[2])),
          }
        : nearestPoi
          ? {
              label: nearestPoi.name,
              x: nearestPoi.x,
              z: nearestPoi.z,
              color: nearestPoi.accentColor,
              dist: nearestPoi.distance,
            }
          : null;

  const joyOrigin = useRef<{ id: number; x: number; y: number } | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const lookTouch = useRef<{ id: number; x: number; y: number } | null>(null);

  const handleJoyStart = (e: React.TouchEvent) => {
    if (joyOrigin.current) return;
    const t = e.changedTouches[0];
    joyOrigin.current = { id: t.identifier, x: t.clientX, y: t.clientY };
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    const origin = joyOrigin.current;
    if (!origin) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === origin.id) {
        const maxR = 44;
        const dx = t.clientX - origin.x;
        const dy = t.clientY - origin.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(dist, maxR);
        const nx = dist > 0 ? (dx / dist) * (clamped / maxR) : 0;
        const ny = dist > 0 ? (dy / dist) * (clamped / maxR) : 0;
        if (joyKnobRef.current) {
          joyKnobRef.current.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
        }
        onTouchMove(nx, -ny);
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    const origin = joyOrigin.current;
    if (!origin) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === origin.id) {
        joyOrigin.current = null;
        if (joyKnobRef.current) {
          joyKnobRef.current.style.transform = 'translate(0px, 0px)';
        }
        onTouchMove(0, 0);
        break;
      }
    }
  };

  const handleLookStart = (e: React.TouchEvent) => {
    if (lookTouch.current) return;
    const t = e.changedTouches[0];
    lookTouch.current = { id: t.identifier, x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent) => {
    const active = lookTouch.current;
    if (!active) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === active.id) {
        onLookDelta(t.clientX - active.x, t.clientY - active.y);
        active.x = t.clientX;
        active.y = t.clientY;
        break;
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent) => {
    const active = lookTouch.current;
    if (!active) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === active.id) {
        lookTouch.current = null;
        break;
      }
    }
  };

  const targetNeedsUpgrade =
    !isCreative && Boolean(hud.targetBlockName) && hud.targetRequiredTier > hud.miningTier;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {showTouchControls && (
        <div
          className="fixed top-16 right-0 bottom-28 left-1/2 pointer-events-auto z-0"
          onTouchStart={handleLookStart}
          onTouchMove={handleLookMove}
          onTouchEnd={handleLookEnd}
          onTouchCancel={handleLookEnd}
        />
      )}

      {/* TOP BAR */}
      <div className="relative z-10 flex items-start justify-between gap-2.5">
        {/* Top-Left: Survival Vitals + Consumables + Active Tool/Weapon */}
        <div className="pointer-events-auto bg-[#070b16]/88 border border-slate-700/75 rounded-xl px-3 py-2.5 w-60 sm:w-68">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5 gap-1.5">
            <span className="font-display font-semibold text-slate-100 truncate flex items-center gap-1.5">
              {isOrbit && <Orbit className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
              {isOrbit ? `Órbita · ${planet.name}` : planet.name}
            </span>
            <span className="font-mono-num text-slate-300 flex items-center gap-1 shrink-0">
              {isOrbit ? (
                <span className="text-[10px] font-bold text-sky-300">ZERO-G</span>
              ) : (
                <>
                  {hud.isNight ? (
                    <Moon className="w-3.5 h-3.5 text-indigo-300" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  {formatPlanetClock(hud.timeOfDay)}
                </>
              )}
            </span>
          </div>

          {!isOrbit && (
            <div className="flex items-center justify-between gap-1.5 mb-1.5 text-[10px] text-slate-300">
              <span className="flex items-center gap-1.5 truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: hud.currentBiomeColor }}
                />
                <span className="truncate font-medium text-slate-200">{hud.currentBiomeName}</span>
              </span>
              {hud.isUnderground && (
                <span className="px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-400/50 text-indigo-200 font-semibold shrink-0">
                  Caverna
                </span>
              )}
            </div>
          )}

          {isCreative ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-2 py-1 rounded bg-purple-950/75 border border-purple-500/45 text-[11px] font-semibold text-purple-200">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  MODO CRIATIVO
                </span>
                <span className="font-mono-num text-[10px] text-sky-300">Blocos ∞</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleCreativeFly}
                  className={`h-7 px-2 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    hud.creativeFly
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <Feather className="w-3.5 h-3.5" />
                  {hud.creativeFly ? 'Voo ON (H)' : 'Voo OFF (H)'}
                </button>
                <button
                  type="button"
                  onClick={onOpenBlueprints}
                  className="h-7 px-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Blueprints (N)
                </button>
              </div>
              <div className="text-[10px] text-slate-400 font-mono-num flex items-center justify-between gap-1">
                <span className="flex items-center gap-1.5">
                  <span>{hud.fps} FPS</span>
                  {hud.lastAutoSaveAt && (
                    <span className="text-emerald-400/90 flex items-center gap-0.5">
                      <Save className="w-2.5 h-2.5" />
                      {formatSaveClock(hud.lastAutoSaveAt)}
                    </span>
                  )}
                </span>
                <span>X {hud.coords[0]} Z {hud.coords[2]}</span>
              </div>
            </div>
          ) : (
            <>
              {/* Compact Level, Angelitas & Credits Bar */}
              <button
                type="button"
                onClick={onOpenLevelBench}
                title="Abrir Bancada de Leveis (L)"
                className="w-full mb-2 px-2 py-1 rounded-md bg-slate-900/90 hover:bg-slate-800/90 border border-slate-700/80 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span className="text-sky-300 flex items-center gap-1">
                    <Award className="w-3 h-3 text-sky-400" />
                    Nv.{hud.playerLevel}
                  </span>
                  <span className="font-mono-num text-purple-300">
                    {hud.angelitas} Ang.
                  </span>
                  <span className="font-mono-num text-amber-300 flex items-center gap-0.5">
                    <Coins className="w-3 h-3 text-amber-400" />
                    {hud.credits} CR
                  </span>
                </div>
                <div className="mt-1 h-1 bg-slate-950 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-purple-400 transition-[width] duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </button>

              <div className="space-y-1">
                {/* Health */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-rose-400 w-9 shrink-0">Vida</span>
                  <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-150"
                      style={{ width: `${healthPct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] text-slate-200 w-12 text-right">
                    {hud.health}/{hud.maxHealth}
                  </span>
                </div>

                {/* Oxygen (Small / Medium / Large Tank capacity) */}
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-semibold w-9 shrink-0 flex items-center gap-0.5 ${
                      hud.vitalAlerts.oxygen === 'critical'
                        ? 'text-rose-400'
                        : hud.vitalAlerts.oxygen === 'low'
                          ? 'text-amber-300'
                          : 'text-sky-400'
                    }`}
                  >
                    O₂
                  </span>
                  <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        hud.vitalAlerts.oxygen === 'critical'
                          ? 'bg-rose-500'
                          : hud.vitalAlerts.oxygen === 'low'
                            ? 'bg-amber-400'
                            : 'bg-sky-400'
                      }`}
                      style={{ width: `${o2Pct}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono-num text-[10px] w-12 text-right ${
                      hud.vitalAlerts.oxygen === 'critical'
                        ? 'text-rose-300 font-bold'
                        : hud.vitalAlerts.oxygen === 'low'
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-200'
                    }`}
                  >
                    {hud.oxygen}/{hud.maxOxygen}
                  </span>
                </div>

                {/* Thirst */}
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-semibold w-9 shrink-0 ${
                      hud.vitalAlerts.thirst === 'critical'
                        ? 'text-rose-400'
                        : hud.vitalAlerts.thirst === 'low'
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                    }`}
                  >
                    Sede
                  </span>
                  <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        hud.vitalAlerts.thirst === 'critical'
                          ? 'bg-rose-500'
                          : hud.vitalAlerts.thirst === 'low'
                            ? 'bg-amber-400'
                            : 'bg-cyan-400'
                      }`}
                      style={{ width: `${hud.thirst}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono-num text-[11px] w-12 text-right ${
                      hud.vitalAlerts.thirst === 'critical'
                        ? 'text-rose-300 font-bold'
                        : hud.vitalAlerts.thirst === 'low'
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-200'
                    }`}
                  >
                    {hud.thirst}%
                  </span>
                </div>

                {/* Hunger */}
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-semibold w-9 shrink-0 ${
                      hud.vitalAlerts.hunger === 'critical'
                        ? 'text-rose-400'
                        : hud.vitalAlerts.hunger === 'low'
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                    }`}
                  >
                    Fome
                  </span>
                  <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        hud.vitalAlerts.hunger === 'critical'
                          ? 'bg-rose-500'
                          : hud.vitalAlerts.hunger === 'low'
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                      }`}
                      style={{ width: `${hud.hunger}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono-num text-[11px] w-12 text-right ${
                      hud.vitalAlerts.hunger === 'critical'
                        ? 'text-rose-300 font-bold'
                        : hud.vitalAlerts.hunger === 'low'
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-200'
                    }`}
                  >
                    {hud.hunger}%
                  </span>
                </div>

                {(hud.vitalAlerts.oxygen !== 'ok' ||
                  hud.vitalAlerts.thirst !== 'ok' ||
                  hud.vitalAlerts.hunger !== 'ok') && (
                  <div className="pt-0.5 flex flex-wrap items-center gap-1">
                    {hud.vitalAlerts.oxygen !== 'ok' && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase flex items-center gap-0.5 ${
                          hud.vitalAlerts.oxygen === 'critical'
                            ? 'bg-rose-950 border border-rose-500/70 text-rose-200'
                            : 'bg-amber-950 border border-amber-500/60 text-amber-200'
                        }`}
                      >
                        <AlertTriangle className="w-2.5 h-2.5" />
                        O₂ {hud.vitalAlerts.oxygen === 'critical' ? 'CRÍTICO' : 'BAIXO'}
                      </span>
                    )}
                    {hud.vitalAlerts.thirst !== 'ok' && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase flex items-center gap-0.5 ${
                          hud.vitalAlerts.thirst === 'critical'
                            ? 'bg-rose-950 border border-rose-500/70 text-rose-200'
                            : 'bg-amber-950 border border-amber-500/60 text-amber-200'
                        }`}
                      >
                        <AlertTriangle className="w-2.5 h-2.5" />
                        SEDE {hud.vitalAlerts.thirst === 'critical' ? 'CRÍTICA' : 'BAIXA'}
                      </span>
                    )}
                    {hud.vitalAlerts.hunger !== 'ok' && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase flex items-center gap-0.5 ${
                          hud.vitalAlerts.hunger === 'critical'
                            ? 'bg-rose-950 border border-rose-500/70 text-rose-200'
                            : 'bg-amber-950 border border-amber-500/60 text-amber-200'
                        }`}
                      >
                        <AlertTriangle className="w-2.5 h-2.5" />
                        FOME {hud.vitalAlerts.hunger === 'critical' ? 'CRÍTICA' : 'ALTA'}
                      </span>
                    )}
                  </div>
                )}

                {/* Suit Jetpack Energy */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-amber-400 w-9 shrink-0">Jet</span>
                  <div className="flex-1 h-1.5 bg-slate-900 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-[width] duration-150"
                      style={{ width: `${hud.energy}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-200 w-10 text-right">
                    {hud.energy}%
                  </span>
                </div>
              </div>

              {/* Quick Consumables: Water (Q) & Food (V) */}
              <div className="mt-2 pt-2 border-t border-slate-800 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onDrinkWater}
                  className={`h-7 px-2 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    hud.waterCount > 0
                      ? 'bg-cyan-950/70 hover:bg-cyan-900/80 border-cyan-500/40 text-cyan-200'
                      : 'bg-slate-900/80 border-slate-800 text-slate-500'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Água</span>
                  <span className="font-mono-num">×{hud.waterCount}</span>
                  <span className="text-[9px] text-slate-400 hidden sm:inline">Q</span>
                </button>

                <button
                  type="button"
                  onClick={onEatFood}
                  className={`h-7 px-2 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                    hud.foodCount > 0
                      ? 'bg-emerald-950/70 hover:bg-emerald-900/80 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-900/80 border-slate-800 text-slate-500'
                  }`}
                >
                  <Utensils className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Ração</span>
                  <span className="font-mono-num">×{hud.foodCount}</span>
                  <span className="text-[9px] text-slate-400 hidden sm:inline">V</span>
                </button>
              </div>

              {/* Active Equipment Switcher: Mining Extractor (Cell) vs Plasma Firearm (Ammo) */}
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectTool('miner')}
                  className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-colors ${
                    hud.activeTool === 'miner'
                      ? 'bg-sky-950/80 border-sky-400/80 text-sky-100'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-semibold">
                    <span className="flex items-center gap-1">
                      <Pickaxe className="w-3 h-3 text-sky-400" />
                      Extrator Nv.{hud.miningTier}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between font-mono-num text-[10px]">
                    <span className={hud.miningCharge <= 20 ? 'text-rose-400' : 'text-emerald-300'}>
                      {hud.miningCharge}%
                    </span>
                    <span className="text-slate-400">Cél ×{hud.energyCellCount}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectTool('weapon')}
                  className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-colors ${
                    hud.activeTool === 'weapon'
                      ? 'bg-orange-950/80 border-orange-400/80 text-orange-100'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-semibold">
                    <span className="flex items-center gap-1">
                      <Crosshair className="w-3 h-3 text-orange-400" />
                      Arma Nv.{hud.weaponTier}
                    </span>
                    <span className="text-[9px] text-slate-400 hidden sm:inline">Tab</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between font-mono-num text-[10px]">
                    <span className={hud.ammoCount <= 5 ? 'text-rose-400' : 'text-amber-300'}>
                      {hud.ammoCount} mun.
                    </span>
                    <span className="text-slate-400">G</span>
                  </div>
                </button>
              </div>

              {hud.miningCharge < 75 && hud.energyCellCount > 0 && (
                <button
                  type="button"
                  onClick={onReloadCell}
                  className="mt-1.5 w-full h-6 rounded bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-500/40 text-[10px] font-semibold text-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <BatteryCharging className="w-3 h-3 text-emerald-400" />
                  Recarregar Célula do Extrator (R)
                </button>
              )}

              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-mono-num gap-1">
                <span className="flex items-center gap-1.5 truncate">
                  <span>{tankShort} · {hud.fps} FPS</span>
                  {hud.lastAutoSaveAt && (
                    <span className="text-emerald-400/90 flex items-center gap-0.5 shrink-0">
                      <Save className="w-2.5 h-2.5" />
                      {formatSaveClock(hud.lastAutoSaveAt)}
                    </span>
                  )}
                </span>
                <span className="shrink-0">
                  {hud.inOrbit
                    ? 'EM ÓRBITA'
                    : hud.nearHydroponics
                      ? 'Estufa Ativa'
                      : hud.nearBaseO2
                        ? 'Zona O₂'
                        : hud.nearSolar
                          ? 'Carga Solar'
                          : hud.inShip
                            ? 'Em Voo'
                            : `X ${hud.coords[0]} Z ${hud.coords[2]}`}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Top-Center: Compact Compass + No Man's Sky-style Zirax Wanted Level Strip */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-none">
          <div className="hidden md:flex px-3.5 py-1.5 rounded-lg bg-[#070b16]/85 border border-slate-700/70 items-center gap-3 text-xs text-slate-200">
            <span className="font-mono-num font-bold text-sky-400">
              {getCardinalLabel(hud.yaw)}
            </span>
            {navTarget ? (
              <>
                <span className="text-slate-600">·</span>
                <span className="flex items-center gap-1.5 max-w-[220px] truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: navTarget.color }}
                  />
                  <span className="font-mono-num text-amber-300">
                    {getRelativeBearingArrow(
                      hud.coords[0],
                      hud.coords[2],
                      hud.yaw,
                      navTarget.x,
                      navTarget.z,
                    )}
                  </span>
                  <span className="truncate">{navTarget.label}</span>
                  <span className="font-mono-num text-slate-400 shrink-0">{navTarget.dist}m</span>
                </span>
              </>
            ) : (
              <span className="text-slate-400 text-[11px]">Sem marcadores ativos</span>
            )}
          </div>

          {hud.wantedLevel > 0 && (
            <div
              className={`min-w-[232px] sm:min-w-[290px] px-3 py-1.5 rounded-lg border shadow-lg ${
                hud.wantedState === 'searching'
                  ? 'bg-[#161006]/92 border-amber-400/75 text-amber-100'
                  : 'bg-[#16070c]/92 border-rose-500/80 text-rose-100'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert
                    className={`w-4 h-4 shrink-0 ${
                      hud.wantedState === 'searching' ? 'text-amber-400' : 'text-rose-400'
                    }`}
                  />
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((lvl) => {
                      const active = lvl <= hud.wantedLevel;
                      return (
                        <span
                          key={lvl}
                          className={`w-2.5 h-2.5 rotate-45 border transition-colors ${
                            active
                              ? hud.wantedState === 'searching'
                                ? 'bg-amber-400 border-amber-200'
                                : 'bg-rose-500 border-rose-200'
                              : 'bg-slate-900/90 border-slate-600/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <span
                  className={`font-mono-num text-[10px] font-bold tracking-wide uppercase shrink-0 ${
                    hud.wantedState === 'searching'
                      ? 'text-amber-300'
                      : hud.wantedState === 'reinforcing'
                        ? 'text-orange-300'
                        : 'text-rose-300'
                  }`}
                >
                  {hud.wantedState === 'searching'
                    ? `PROCURANDO ${hud.wantedTimer}s`
                    : hud.wantedState === 'reinforcing'
                      ? `REFORÇOS ${hud.wantedTimer}s`
                      : `EM COMBATE (${hud.wantedHostilesRemaining})`}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                <span className="font-display font-semibold tracking-wide uppercase truncate">
                  Nv. {hud.wantedLevel} · {WANTED_LEVEL_LABELS[hud.wantedLevel] || 'Alerta Zirax'}
                </span>
                <span className="text-slate-300/85 shrink-0 hidden sm:inline">
                  {hud.wantedState === 'searching'
                    ? 'Evite combate para escapar'
                    : hud.wantedState === 'reinforcing'
                      ? 'Esquadrão Zirax em dobra'
                      : isOrbit
                        ? 'Fuja p/ Estação Polaris'
                        : 'Fuja ou derrote a onda'}
                </span>
              </div>
              <div className="mt-1 h-1 bg-slate-950/90 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-200 ${
                    hud.wantedState === 'searching'
                      ? 'bg-amber-400'
                      : hud.wantedState === 'reinforcing'
                        ? 'bg-orange-400'
                        : 'bg-rose-500'
                  }`}
                  style={{
                    width:
                      hud.wantedState === 'engaging'
                        ? '100%'
                        : `${Math.max(
                            0,
                            Math.min(
                              100,
                              Math.round((hud.wantedTimer / Math.max(1, hud.wantedMaxTimer)) * 100),
                            ),
                          )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.activeDungeon && (
            <div className="min-w-[232px] sm:min-w-[290px] px-3 py-1.5 rounded-lg bg-[#0d081a]/92 border border-purple-500/70 text-purple-100 shadow-lg">
              <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold">
                <span className="flex items-center gap-1.5 truncate">
                  <Swords className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">{hud.activeDungeon.name}</span>
                </span>
                <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500/50 text-purple-200 shrink-0">
                  Nv.{hud.activeDungeon.tier}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                <span className="font-mono-num text-slate-300">
                  Guardiões: {hud.activeDungeon.guardiansAlive}/{hud.activeDungeon.guardiansTotal}
                </span>
                <span
                  className={`font-semibold flex items-center gap-1 ${
                    hud.activeDungeon.cleared
                      ? 'text-emerald-300'
                      : hud.activeDungeon.vaultUnlocked
                        ? 'text-amber-300'
                        : 'text-rose-300'
                  }`}
                >
                  {hud.activeDungeon.cleared ? (
                    'Masmorra Concluída'
                  ) : hud.activeDungeon.vaultUnlocked ? (
                    <>
                      <Unlock className="w-3 h-3" />
                      Cofre Destravado! Colete com E
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      Cofre Selado
                    </>
                  )}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Functional Action Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {hud.canReenterPlanet && !hud.inShip && (
              <button
                type="button"
                onClick={onReenterPlanet}
                className="h-10 px-3 rounded-lg border bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Orbit className="w-4 h-4" />
                Reentrar Planeta (O)
              </button>
            )}

            {hud.hasBuiltShip && (hud.nearShip || hud.inShip) && (
              <button
                type="button"
                onClick={onToggleShip}
                className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  hud.inShip
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-[#070b16]/88 text-amber-300 border-amber-500/60 hover:bg-amber-500/20'
                }`}
              >
                <Rocket className="w-4 h-4" />
                {hud.inShip ? 'Sair Nave (F)' : 'Pilotar (F)'}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenShip}
              className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hud.activeShip
                  ? 'bg-[#070b16]/88 hover:bg-slate-800 border-purple-500/60 text-slate-100'
                  : 'bg-[#070b16]/88 hover:bg-slate-800 border-slate-700/80 text-slate-200'
              }`}
            >
              <Boxes className="w-4 h-4 text-purple-400" />
              <span className="hidden sm:inline">Nave</span>
              <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">B</span>
            </button>

            <button
              type="button"
              onClick={onOpenBlueprints}
              className="h-10 px-3 rounded-lg bg-[#070b16]/88 hover:bg-slate-800 border border-sky-500/50 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Blueprints</span>
              <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">N</span>
            </button>

            <button
              type="button"
              onClick={onOpenInventory}
              className="h-10 px-3 rounded-lg bg-[#070b16]/88 hover:bg-slate-800 border border-slate-700/80 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Backpack className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Inventário</span>
              <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">I</span>
            </button>

            <button
              type="button"
              onClick={onOpenCraft}
              className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hud.nearCraftingBench && !isCreative
                  ? 'bg-amber-950/75 hover:bg-amber-900/80 border-amber-400/70 text-amber-100'
                  : 'bg-[#070b16]/88 hover:bg-slate-800 border-slate-700/80 text-slate-100'
              }`}
            >
              <Hammer className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">
                {isCreative ? 'Blocos' : hud.nearCraftingBench ? 'Bancada ✓' : 'Fabricar'}
              </span>
              <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">C</span>
            </button>

            <button
              type="button"
              onClick={onOpenLevelBench}
              className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                hud.skillPointsAvailable > 0
                  ? 'bg-emerald-950/85 hover:bg-emerald-900/90 border-emerald-400/75 text-emerald-100'
                  : hud.angelitas > 0
                    ? 'bg-purple-950/85 hover:bg-purple-900/90 border-purple-400/70 text-purple-100'
                    : 'bg-[#070b16]/88 hover:bg-slate-800 border-slate-700/80 text-slate-100'
              }`}
            >
              <Award
                className={`w-4 h-4 ${
                  hud.skillPointsAvailable > 0 ? 'text-emerald-400' : 'text-purple-400'
                }`}
              />
              <span className="hidden sm:inline">Habilidades</span>
              {hud.skillPointsAvailable > 0 && (
                <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-100 font-bold">
                  +{hud.skillPointsAvailable} pt
                </span>
              )}
              {hud.angelitas > 0 && (
                <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-200">
                  {hud.angelitas}
                </span>
              )}
              {hud.skillPointsAvailable === 0 && hud.angelitas === 0 && (
                <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">L</span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenMap}
              className="h-10 px-3 rounded-lg bg-[#070b16]/88 hover:bg-slate-800 border border-slate-700/80 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Mapa</span>
              <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">M</span>
            </button>

            <button
              type="button"
              onClick={onOpenCoop}
              className="h-10 px-3 rounded-lg bg-[#070b16]/88 hover:bg-slate-800 border border-slate-700/80 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Users className={`w-4 h-4 ${connected ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className="font-mono-num">
                {connected ? `${roomCode} · ${onlineCount}` : 'Solo'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
              className="h-10 w-10 rounded-lg bg-[#070b16]/88 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar jogo"
              className="h-10 w-10 rounded-lg bg-[#070b16]/88 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Compact Mission Objective Progression Line */}
          <div className="pointer-events-none hidden sm:block max-w-sm px-3 py-1.5 rounded-lg bg-[#070b16]/82 border border-slate-800 text-[11px] text-slate-200 text-right">
            {hud.missionObjective}
          </div>
        </div>
      </div>

      {/* CENTER CROSSHAIR, ORBITAL TRANSITION, ENEMY TARGET & STATUS TOAST */}
      <div className="fixed inset-0 pointer-events-none flex flex-col items-center justify-center">
        {hud.orbitalTransitionText && (
          <div className="absolute top-16 px-5 py-2 rounded-lg bg-[#040814]/95 border border-sky-400/75 text-xs sm:text-sm font-display font-bold tracking-wider text-sky-200 shadow-2xl text-center">
            {hud.orbitalTransitionText}
          </div>
        )}

        {hud.statusBanner && (
          <div className="absolute top-28 px-4 py-1.5 rounded-lg bg-[#070b16]/92 border border-sky-500/45 text-xs sm:text-sm font-medium text-sky-100 shadow-lg max-w-md text-center">
            {hud.statusBanner}
          </div>
        )}

        {hud.targetedEnemy && (
          <div className="absolute top-40 px-3 py-1.5 rounded-lg bg-[#070b16]/90 border border-slate-700/80 min-w-[200px]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className={hud.targetedEnemy.provoked ? 'text-rose-300' : 'text-sky-200'}>
                {hud.targetedEnemy.name}
              </span>
              <span
                className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                  hud.targetedEnemy.provoked
                    ? 'bg-rose-950 text-rose-300 border border-rose-500/50'
                    : 'bg-sky-950 text-sky-300 border border-sky-500/40'
                }`}
              >
                {hud.targetedEnemy.provoked ? 'HOSTIL' : 'NEUTRO'}
              </span>
            </div>
            <div className="mt-1 h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={hud.targetedEnemy.provoked ? 'h-full bg-rose-500' : 'h-full bg-sky-400'}
                style={{
                  width: `${Math.min(100, Math.round((hud.targetedEnemy.hp / Math.max(1, hud.targetedEnemy.maxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {!hud.inShip && (
          <div className="relative flex flex-col items-center">
            <svg width="26" height="26" viewBox="0 0 26 26" className="opacity-90">
              {hud.activeTool === 'weapon' ? (
                <>
                  <circle cx="13" cy="13" r="6.5" fill="none" stroke="#f97316" strokeWidth="1.5" />
                  <line x1="13" y1="2" x2="13" y2="7" stroke="#fde047" strokeWidth="1.6" />
                  <line x1="13" y1="19" x2="13" y2="24" stroke="#fde047" strokeWidth="1.6" />
                  <line x1="2" y1="13" x2="7" y2="13" stroke="#fde047" strokeWidth="1.6" />
                  <line x1="19" y1="13" x2="24" y2="13" stroke="#fde047" strokeWidth="1.6" />
                  <circle cx="13" cy="13" r="1.4" fill="#f97316" />
                </>
              ) : (
                <>
                  <line x1="13" y1="5" x2="13" y2="10" stroke="#f8fafc" strokeWidth="1.8" />
                  <line x1="13" y1="16" x2="13" y2="21" stroke="#f8fafc" strokeWidth="1.8" />
                  <line x1="5" y1="13" x2="10" y2="13" stroke="#f8fafc" strokeWidth="1.8" />
                  <line x1="16" y1="13" x2="21" y2="13" stroke="#f8fafc" strokeWidth="1.8" />
                  <circle cx="13" cy="13" r="1.4" fill={targetNeedsUpgrade ? '#f43f5e' : '#38bdf8'} />
                </>
              )}
            </svg>

            {hud.miningProgress > 0 && (
              <div className="mt-1.5 w-16 h-1.5 bg-slate-900/90 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-cyan-400"
                  style={{ width: `${Math.round(hud.miningProgress * 100)}%` }}
                />
              </div>
            )}

            {hud.targetBlockName && hud.activeTool === 'miner' && (
              <span
                className={`mt-2 px-2.5 py-0.5 rounded bg-[#070b16]/85 text-[11px] font-medium ${
                  targetNeedsUpgrade ? 'text-rose-300 border border-rose-500/40' : 'text-slate-200'
                }`}
              >
                {hud.targetBlockName}
                {targetNeedsUpgrade ? ` · Requer Extrator Nv. ${hud.targetRequiredTier}` : ''}
              </span>
            )}

            {hud.nearTomb && (
              <button
                type="button"
                onClick={onRecoverTomb}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <ArchiveRestore className="w-4 h-4" />
                Recuperar Túmulo ({hud.nearTomb.totalItems} itens
                {hud.nearTomb.angelitas > 0 ? ` · ${hud.nearTomb.angelitas} Ang.` : ''}
                {hud.nearTomb.remainingMs !== null
                  ? ` · ${formatRemainingMs(hud.nearTomb.remainingMs)}`
                  : ''}
                {' · E)'}
              </button>
            )}

            {!hud.nearTomb && hud.nearDungeonVault && (
              <button
                type="button"
                onClick={onCollectDungeonVault}
                className={`pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
                  hud.nearDungeonVault.locked
                    ? 'bg-[#17091e]/92 border border-rose-500/70 text-rose-200'
                    : 'bg-purple-400 hover:bg-purple-300 text-slate-950'
                }`}
              >
                {hud.nearDungeonVault.locked ? (
                  <>
                    <Lock className="w-4 h-4 text-rose-400" />
                    Cofre Selado — Derrote {hud.nearDungeonVault.guardiansAlive} Guardião(ões)
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    Abrir Cofre da Masmorra: {hud.nearDungeonVault.name} (E)
                  </>
                )}
              </button>
            )}

            {!hud.nearTomb && !hud.nearDungeonVault && hud.targetInteractable === 'storage_crate' && (
              <button
                type="button"
                onClick={onInteractTarget}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Archive className="w-4 h-4" />
                Abrir Baú de Armazenamento (E / Botão Dir.)
              </button>
            )}

            {!hud.nearTomb && !hud.nearDungeonVault && hud.targetInteractable === 'crafting_bench' && (
              <button
                type="button"
                onClick={onInteractTarget}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Hammer className="w-4 h-4" />
                Usar Bancada de Fabricação (E / Botão Dir.)
              </button>
            )}

            {!hud.nearTomb && !hud.nearDungeonVault && !hud.targetInteractable && hud.nearVendor && (
              <button
                type="button"
                onClick={() => onOpenTrade(hud.nearVendor!.kind)}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Store className="w-4 h-4" />
                Comerciar: {hud.nearVendor.vendorTitle} (E)
              </button>
            )}

            {!hud.nearTomb && !hud.nearDungeonVault && !hud.targetInteractable && !hud.nearVendor && hud.nearLevelBench && (
              <button
                type="button"
                onClick={onOpenLevelBench}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Award className="w-4 h-4" />
                Bancada de Leveis (E / L)
              </button>
            )}

            {!hud.nearTomb &&
              !hud.nearDungeonVault &&
              !hud.targetInteractable &&
              !hud.nearVendor &&
              !hud.nearLevelBench &&
              hud.nearLootPoi && (
                <button
                  type="button"
                  onClick={onCollectPoi}
                  className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <PackageOpen className="w-4 h-4" />
                  Coletar {hud.nearLootPoi.name} (E)
                </button>
              )}

            {!hud.nearTomb &&
              !hud.nearDungeonVault &&
              !hud.targetInteractable &&
              !hud.nearVendor &&
              !hud.nearLevelBench &&
              !hud.nearLootPoi &&
              hud.nearbyBuildableShip && (
                <button
                  type="button"
                  onClick={onMountNearbyShip}
                  className={`pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
                    hud.nearbyBuildableShip.readyToMount
                      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      : 'bg-[#070b16]/90 border border-amber-500/50 text-amber-200'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  {hud.nearbyBuildableShip.readyToMount
                    ? `Montar ${SHIP_CLASS_SPECS[hud.nearbyBuildableShip.shipClass].name} (${hud.nearbyBuildableShip.blockCount} bl. · F)`
                    : `${SHIP_CLASS_SPECS[hud.nearbyBuildableShip.shipClass].name}: faltam ${Math.max(0, hud.nearbyBuildableShip.minThrusters - hud.nearbyBuildableShip.thrusterCount)} Motor(es)`}
                </button>
              )}
          </div>
        )}

        {hud.inShip && hud.nearVendor && (
          <button
            type="button"
            onClick={() => onOpenTrade(hud.nearVendor!.kind)}
            className="pointer-events-auto mt-20 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
          >
            <Store className="w-4 h-4" />
            Comerciar: {hud.nearVendor.name} (E)
          </button>
        )}

        {hud.nearOrbitalSite && (
          <button
            type="button"
            onClick={onCollectOrbitalSite}
            className={`pointer-events-auto ${
              hud.inShip ? 'mt-20' : 'mt-4'
            } px-4 py-2 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
              hud.nearOrbitalSite.locked
                ? 'bg-[#17091e]/92 border border-rose-500/70 text-rose-200'
                : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
            }`}
          >
            {hud.nearOrbitalSite.locked ? (
              <>
                <Lock className="w-4 h-4 text-rose-400" />
                {hud.nearOrbitalSite.name} — Derrote {hud.nearOrbitalSite.guardiansAlive} Guarda(s) Zirax
              </>
            ) : (
              <>
                <Orbit className="w-4 h-4" />
                Explorar {hud.nearOrbitalSite.name} (E)
              </>
            )}
          </button>
        )}
      </div>

      {/* BOTTOM AREA: Touch Controls + Classic 9-Slot Voxel Hotbar */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        {showTouchControls && (
          <div className="w-full flex items-end justify-between px-1 sm:px-4 mb-1">
            <div
              className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#070b16]/65 border border-slate-600/80 flex items-center justify-center"
              onTouchStart={handleJoyStart}
              onTouchMove={handleJoyMove}
              onTouchEnd={handleJoyEnd}
              onTouchCancel={handleJoyEnd}
            >
              <div
                ref={joyKnobRef}
                className="w-12 h-12 rounded-full bg-sky-400/80 border-2 border-white shadow-md"
              />
            </div>

            <div className="pointer-events-auto grid grid-cols-2 gap-2">
              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  onTouchMine(true);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  onTouchMine(false);
                }}
                onTouchCancel={() => onTouchMine(false)}
                className={`w-14 h-14 rounded-xl border text-white flex flex-col items-center justify-center text-[10px] font-semibold ${
                  hud.activeTool === 'weapon'
                    ? 'bg-orange-600/90 active:bg-orange-500 border-orange-300/60'
                    : 'bg-rose-600/85 active:bg-rose-500 border-rose-300/60'
                }`}
              >
                {hud.activeTool === 'weapon' ? (
                  <>
                    <Crosshair className="w-5 h-5 mb-0.5" />
                    Atirar
                  </>
                ) : (
                  <>
                    <Pickaxe className="w-5 h-5 mb-0.5" />
                    Minerar
                  </>
                )}
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  onTouchPlace();
                }}
                className="w-14 h-14 rounded-xl bg-sky-600/85 active:bg-sky-500 border border-sky-300/60 text-white flex flex-col items-center justify-center text-[10px] font-semibold"
              >
                {hud.targetInteractable === 'storage_crate' ? (
                  <>
                    <Archive className="w-5 h-5 mb-0.5" />
                    Baú
                  </>
                ) : hud.targetInteractable === 'crafting_bench' ? (
                  <>
                    <Hammer className="w-5 h-5 mb-0.5" />
                    Bancada
                  </>
                ) : hud.nearTomb ? (
                  <>
                    <ArchiveRestore className="w-5 h-5 mb-0.5" />
                    Túmulo
                  </>
                ) : hud.nearVendor ? (
                  <>
                    <Store className="w-5 h-5 mb-0.5" />
                    Loja
                  </>
                ) : hud.nearLevelBench ? (
                  <>
                    <Award className="w-5 h-5 mb-0.5" />
                    Leveis
                  </>
                ) : hud.nearOrbitalSite ? (
                  <>
                    <Orbit className="w-5 h-5 mb-0.5" />
                    Explorar
                  </>
                ) : hud.nearLootPoi ? (
                  <>
                    <PackageOpen className="w-5 h-5 mb-0.5" />
                    Coletar
                  </>
                ) : (
                  <>
                    <Box className="w-5 h-5 mb-0.5" />
                    Usar
                  </>
                )}
              </button>
              <button
                type="button"
                onTouchStart={(e) => {
                  e.preventDefault();
                  onTouchJump(true);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  onTouchJump(false);
                }}
                onTouchCancel={() => onTouchJump(false)}
                className="col-span-2 h-12 rounded-xl bg-amber-500/90 active:bg-amber-400 border border-amber-200/70 text-slate-950 flex items-center justify-center gap-1.5 text-xs font-bold"
              >
                <ArrowUp className="w-4 h-4" />
                Pular / Jetpack
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center">
          {hud.inShip && hud.activeShip ? (
            <div className="pointer-events-auto mb-1.5 px-3.5 py-2 rounded-xl bg-[#070b16]/92 border border-slate-700/80 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs">
              <span
                className={`font-display font-bold ${
                  hud.activeShip.shipClass === 'large'
                    ? 'text-amber-300'
                    : hud.activeShip.shipClass === 'hover'
                      ? 'text-emerald-300'
                      : 'text-sky-300'
                }`}
              >
                {SHIP_CLASS_SPECS[hud.activeShip.shipClass].name}
              </span>
              <span className="font-mono-num text-slate-200">
                {isOrbit ? (
                  <span className="px-1.5 py-0.5 rounded bg-indigo-950 text-sky-200 border border-sky-400/50 text-[10px] font-bold">
                    ÓRBITA REAL
                  </span>
                ) : (
                  `Alt ${hud.altitude}m`
                )}
              </span>
              <span
                className={`font-mono-num flex items-center gap-1 ${
                  hud.activeShip.orbitalFuel < 20 ? 'text-rose-400' : 'text-sky-300'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Orbital {hud.activeShip.orbitalFuel}/{hud.activeShip.maxOrbitalFuel}
              </span>
              {hud.activeShip.shipClass !== 'hover' && (
                <span
                  className={`font-mono-num flex items-center gap-1 ${
                    hud.activeShip.canJumpLocal ? 'text-purple-300' : 'text-slate-500'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {hud.activeShip.canJumpLocal
                    ? `Salto ${hud.activeShip.jumpFuel}/${hud.activeShip.maxJumpFuel}`
                    : 'Sem M. Salto'}
                </span>
              )}
              <span className="font-mono-num text-orange-300 flex items-center gap-1">
                <Boxes className="w-3.5 h-3.5" />
                Carga {hud.activeShip.cargoUsed}/{hud.activeShip.cargoCapacity}
              </span>
              <span className="text-[10px] text-cyan-300 hidden sm:inline">
                Clique Esq: Canhões
              </span>
              {hud.canExitAtmosphere && (
                <button
                  type="button"
                  onClick={onEnterOrbit}
                  className="px-2.5 py-0.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Orbit className="w-3 h-3" />
                  Sair p/ Órbita (O)
                </button>
              )}
              {hud.canReenterPlanet && (
                <button
                  type="button"
                  onClick={onReenterPlanet}
                  className="px-2.5 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Orbit className="w-3 h-3" />
                  Reentrar Planeta (O)
                </button>
              )}
              <button
                type="button"
                onClick={onOpenShip}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
              >
                Painel (B)
              </button>
            </div>
          ) : (
            <div className="mb-1 text-[11px] text-slate-200 font-medium px-2.5 py-0.5 rounded bg-[#070b16]/85 flex items-center gap-2">
              {selectedMeta && selectedSlotData ? (
                <>
                  <span>
                    {selectedMeta.name} ({isCreative && selectedMeta.blockId !== null ? '∞' : selectedSlotData.count})
                  </span>
                  {(selectedSpecial === 'water' ||
                    selectedSpecial === 'food' ||
                    selectedSpecial === 'energy_cell') && (
                    <span className="text-[10px] text-emerald-300">· Botão Dir. para usar</span>
                  )}
                </>
              ) : (
                <span className="text-slate-400">Slot Vazio · Pressione I para abrir Inventário</span>
              )}
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-xl bg-[#070b16]/90 border border-slate-700/80 max-w-[96vw] overflow-x-auto">
            {Array.from({ length: HOTBAR_SIZE }, (_, idx) => {
              const slot = hotbarSlots[idx] ?? null;
              const active = idx === hud.selectedSlot;
              const meta = slot ? getInventoryItemMeta(slot.itemId) : null;
              const isBlockInfinite = isCreative && meta?.blockId !== null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot(idx)}
                  title={meta ? `${meta.name} (${slot?.count ?? 0})` : `Slot ${idx + 1} (Vazio)`}
                  className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg flex flex-col items-center justify-center shrink-0 transition-transform cursor-pointer ${
                    active
                      ? 'bg-slate-800 border-2 border-sky-400 -translate-y-0.5'
                      : slot
                        ? 'bg-slate-900/90 border border-slate-700/80 hover:border-slate-500'
                        : 'bg-[#050811]/85 border border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 font-mono-num text-[9px] text-slate-500">
                    {idx + 1}
                  </span>
                  {slot && (
                    <>
                      <ItemIcon itemId={slot.itemId} tilePreviews={tilePreviews} size="md" />
                      <span
                        className={`absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] ${
                          isBlockInfinite ? 'text-purple-300' : 'text-slate-100'
                        }`}
                      >
                        {isBlockInfinite ? '∞' : slot.count}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

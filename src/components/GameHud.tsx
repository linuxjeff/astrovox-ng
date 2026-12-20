import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  Zap,
  Footprints,
  DoorOpen,
  Flag,
  Heart,
  Music,
  Package,
  Shield,
  Sprout,
  Wind,
  Wine,
  BookOpen,
  Gift,
  Check,
  Gamepad2,
  PanelRightOpen,
  Pin,
  X,
} from 'lucide-react';
import { ARMOR_DEFS, ARMOR_SETS } from '../game/armor';
import { DAYS_PER_SEASON, FARM_SEASONS, isSeedSpecialId } from '../game/farming';
import { ALL_FACTIONS, MISSION_TEMPLATE_BY_ID } from '../game/factions';
import { BUBBLE_DEFS } from '../game/synergies';
import {
  ActiveToolMode,
  BLOCK_DEFS,
  BlockId,
  getInventoryItemMeta,
  HOTBAR_SIZE,
  HudSnapshot,
  itemIdToArmor,
  itemIdToSpecial,
  itemIdToWeapon,
  MINING_TIERS,
  O2_TANK_TIERS,
  PLANETS,
  SHIP_CLASS_SPECS,
  STAR_SYSTEMS,
  VendorHubKind,
  WANTED_LEVEL_LABELS,
} from '../game/types';
import { getWeaponDurabilityPct, WEAPON_RARITY_META } from '../game/weapons';
import { ItemIcon } from './ItemIcon';

interface GameHudProps {
  hud: HudSnapshot;
  tilePreviews: Record<number, string>;
  connected: boolean;
  roomCode: string;
  onlineCount: number;
  muted: boolean;
  musicEnabled: boolean;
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
  onCollectWater: () => void;
  onEatFood: () => void;
  onUseO2Tank: () => void;
  onInteractCrop: () => void;
  onInteractAnimal: () => void;
  onOpenInventory: () => void;
  onOpenArsenal: () => void;
  onOpenFactions: () => void;
  onOpenFarm: () => void;
  onOpenEcosystem: () => void;
  onOpenTutorials: () => void;
  onClaimTutorialQuest: (questId: string) => void;
  onOpenCraft: () => void;
  onInteractTarget: () => void;
  onOpenBlueprints: () => void;
  onOpenPowerGrid: () => void;
  onOpenMap: () => void;
  onOpenShip: () => void;
  onOpenCoop: () => void;
  onPause: () => void;
  onOpenVolumeMenu: () => void;
  onToggleMusic: () => void;
  onToggleShip: () => void;
  onEnterShipInterior: () => void;
  onExitShipInterior: () => void;
  onShipInteriorInteract: () => void;
  onEnterOrbit: () => void;
  onReenterPlanet: () => void;
  onToggleCreativeFly: () => void;
  onMountNearbyShip: () => void;
  onToggleInvertShipPitchY: () => void;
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
  musicEnabled,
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
  onCollectWater,
  onEatFood,
  onUseO2Tank,
  onInteractCrop,
  onInteractAnimal,
  onOpenInventory,
  onOpenArsenal,
  onOpenFactions,
  onOpenFarm,
  onOpenEcosystem,
  onOpenTutorials,
  onClaimTutorialQuest,
  onOpenCraft,
  onInteractTarget,
  onOpenBlueprints,
  onOpenPowerGrid,
  onOpenMap,
  onOpenShip,
  onOpenCoop,
  onPause,
  onOpenVolumeMenu,
  onToggleMusic,
  onToggleShip,
  onEnterShipInterior,
  onExitShipInterior,
  onShipInteriorInteract,
  onEnterOrbit,
  onReenterPlanet,
  onToggleCreativeFly,
  onMountNearbyShip,
  onToggleInvertShipPitchY,
  onTouchMove,
  onLookDelta,
  onTouchMine,
  onTouchPlace,
  onTouchJump,
}) => {
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [questPinned, setQuestPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem('astrovox_quest_hud_pinned') === '1';
    } catch {
      return false;
    }
  });
  const [questPhase, setQuestPhase] = useState<'visible' | 'fading' | 'hidden'>('visible');
  const [questHovering, setQuestHovering] = useState(false);
  const [questRevealToken, setQuestRevealToken] = useState(0);

  const revealQuestHud = useCallback(() => {
    setQuestPhase('visible');
    setQuestRevealToken((t) => t + 1);
  }, []);

  const toggleQuestPinned = useCallback(() => {
    setQuestPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('astrovox_quest_hud_pinned', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      setQuestPhase('visible');
      if (!next) {
        setQuestRevealToken((t) => t + 1);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (questPinned || questHovering) {
      setQuestPhase('visible');
      return;
    }
    setQuestPhase('visible');
    const fadeTimer = window.setTimeout(() => {
      setQuestPhase('fading');
    }, 15_000);
    const hideTimer = window.setTimeout(() => {
      setQuestPhase('hidden');
    }, 18_000);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [questPinned, questHovering, questRevealToken]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'F2') {
        e.preventDefault();
        revealQuestHud();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [revealQuestHud]);

  const activeTutorialQuest = hud.tutorials.activeQuest;
  const questProgressSignature = [
    activeTutorialQuest
      ? `${activeTutorialQuest.def.id}:${activeTutorialQuest.progressPct}:${activeTutorialQuest.claimable ? 1 : 0}:${activeTutorialQuest.subSteps.map((s) => s.current).join(',')}`
      : 'none',
    hud.activeMissions.map((m) => `${m.instanceId}:${m.progress}`).join('|'),
  ].join('#');
  const prevQuestSigRef = useRef<string>(questProgressSignature);
  useEffect(() => {
    if (prevQuestSigRef.current !== questProgressSignature) {
      prevQuestSigRef.current = questProgressSignature;
      revealQuestHud();
    }
  }, [questProgressSignature, revealQuestHud]);

  const isCreative = hud.gameMode === 'creative';
  const isOrbit = hud.playfield === 'orbit';
  const planet = PLANETS[hud.planetId];
  const currentSystem = STAR_SYSTEMS[planet.systemId];
  const isInBlackHole = Boolean(currentSystem?.isBlackHole);
  const readyFactionCount = hud.activeMissions.filter((m) => m.progress >= m.targetCount).length;
  const questAlertCount = hud.tutorials.claimableCount + readyFactionCount;
  const sideMenuAlertCount =
    hud.tutorials.claimableCount +
    readyFactionCount +
    hud.farm.readyCount +
    hud.skillPointsAvailable;
  const openFromSideMenu = (fn: () => void) => {
    setSideMenuOpen(false);
    fn();
  };
  const hotbarSlots = hud.inventorySlots.slice(0, HOTBAR_SIZE);
  const selectedSlotData = hotbarSlots[hud.selectedSlot] ?? null;
  const selectedMeta = selectedSlotData
    ? getInventoryItemMeta(selectedSlotData.itemId, hud.weaponsArsenal)
    : null;
  const selectedSpecial = selectedSlotData ? itemIdToSpecial(selectedSlotData.itemId) : null;
  const selectedArmorId = selectedSlotData ? itemIdToArmor(selectedSlotData.itemId) : null;
  const selectedWeaponId = selectedSlotData ? itemIdToWeapon(selectedSlotData.itemId) : null;
  const selectedHotbarWeapon = selectedWeaponId
    ? hud.weaponsArsenal.find((w) => w.id === selectedWeaponId) ?? null
    : null;
  const healthPct = Math.min(100, Math.round((hud.health / Math.max(1, hud.maxHealth)) * 100));
  const o2Pct = Math.min(100, Math.round((hud.oxygen / Math.max(1, hud.maxOxygen)) * 100));
  const xpPct = Math.min(100, Math.round((hud.playerXp / Math.max(1, hud.xpToNextLevel)) * 100));
  const tankShort = O2_TANK_TIERS[hud.o2TankTier]?.shortLabel || 'Tanque Peq.';
  const equippedWeapon =
    hud.weaponsArsenal.find((w) => w.id === hud.equippedWeaponId) ?? hud.weaponsArsenal[0] ?? null;
  const weaponDurPct = equippedWeapon ? getWeaponDurabilityPct(equippedWeapon) : 100;
  const weaponRepairsLeft = equippedWeapon
    ? Math.max(0, equippedWeapon.maxRepairs - equippedWeapon.repairsUsed)
    : 3;
  const weaponBroken = Boolean(equippedWeapon && equippedWeapon.durability <= 0);
  const weaponRarityColor = equippedWeapon
    ? WEAPON_RARITY_META[equippedWeapon.rarity].color
    : '#fb923c';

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
      {hud.isUnderwater && (
        <div className="fixed inset-0 pointer-events-none z-0 bg-cyan-950/35 border-[6px] border-cyan-400/20" />
      )}
      {/* DAMAGE ALERT OVERLAY: peripheral vignette + directional edge flares */}
      {(hud.damageFlash > 0.01 || hud.damageIndicators.length > 0) && (
        <div className="fixed inset-0 pointer-events-none z-[5] overflow-hidden">
          {hud.damageFlash > 0.01 && (
            <div
              className="absolute inset-0"
              style={{
                opacity: Math.min(0.82, hud.damageFlash * 0.78),
                background:
                  'radial-gradient(ellipse at center, rgba(220,38,38,0) 46%, rgba(185,28,28,0.42) 82%, rgba(127,29,29,0.78) 100%)',
              }}
            />
          )}
          {hud.damageIndicators.map((ind) => {
            if (ind.angleDeg === null) {
              if (ind.kind === 'hazard' || ind.kind === 'fall') {
                return (
                  <div
                    key={`edge-${ind.id}`}
                    className="absolute inset-x-0 bottom-0 h-44"
                    style={{
                      opacity: Math.min(0.85, ind.intensity * 0.75),
                      background:
                        ind.kind === 'hazard'
                          ? 'linear-gradient(to top, rgba(234,88,12,0.72), rgba(220,38,38,0.28) 55%, rgba(220,38,38,0))'
                          : 'linear-gradient(to top, rgba(220,38,38,0.68), rgba(220,38,38,0.22) 55%, rgba(220,38,38,0))',
                    }}
                  />
                );
              }
              return null;
            }
            const rad = (ind.angleDeg * Math.PI) / 180;
            const xPct = 50 + Math.sin(rad) * 50;
            const yPct = 50 - Math.cos(rad) * 50;
            return (
              <div
                key={`edge-${ind.id}`}
                className="absolute inset-0"
                style={{
                  opacity: Math.min(0.92, ind.intensity * 0.88),
                  background: `radial-gradient(circle 42vmax at ${xPct.toFixed(1)}% ${yPct.toFixed(1)}%, rgba(239,68,68,0.58) 0%, rgba(220,38,38,0.22) 38%, rgba(220,38,38,0) 72%)`,
                }}
              />
            );
          })}
        </div>
      )}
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
        {/* Top-Left: Compact Planetary, Atmosphere & Progression Header */}
        <div className="pointer-events-auto bg-[#070b16]/90 border border-slate-700/75 rounded-xl px-3.5 py-2.5 w-64 sm:w-[272px] shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-300 gap-2">
            <span className="font-display font-semibold text-slate-100 truncate flex items-center gap-1.5">
              {isInBlackHole ? (
                <span className="w-2.5 h-2.5 rounded-full bg-[#02040a] ring-1 ring-orange-400 shrink-0" />
              ) : (
                isOrbit && <Orbit className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              )}
              <span className="truncate">{isOrbit ? `Órbita · ${planet.name}` : planet.name}</span>
            </span>
            <span className="font-mono-num text-slate-200 flex items-center gap-1 shrink-0">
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

          {isInBlackHole && (
            <button
              type="button"
              onClick={onOpenMap}
              title="Abrir Mapa Galáctico (M) para usar o Túnel de Minhoca (1 Comb. Salto)"
              className="w-full mt-1.5 px-2.5 py-1.5 rounded-lg bg-purple-950/65 hover:bg-purple-900/65 border border-purple-500/50 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="font-bold text-orange-300 truncate">
                  Buraco Negro · {currentSystem.name}
                </span>
                <span className="font-mono-num text-purple-200 shrink-0">Minhoca [M]</span>
              </div>
              <div className="text-[9.5px] font-mono-num text-purple-200/90 mt-0.5">
                Solar 45% · Fusão +35% · Saque +25%
              </div>
            </button>
          )}

          {!isOrbit && (
            <div className="mt-1.5 space-y-0.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: hud.currentBiomeColor }}
                  />
                  <span className="truncate font-medium text-slate-200">{hud.currentBiomeName}</span>
                </span>
                {(hud.inWater || hud.isUnderground) && (
                  <span className="text-[10px] font-semibold shrink-0 flex items-center gap-1.5">
                    {hud.inWater && (
                      <span className="text-cyan-300">
                        {hud.isUnderwater ? 'Submerso' : 'Nadando'}
                      </span>
                    )}
                    {hud.isUnderground && <span className="text-indigo-300">Caverna</span>}
                  </span>
                )}
              </div>
              {(hud.breathableAtmosphere || hud.climateLabel) && (
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-slate-400 truncate">{hud.climateLabel}</span>
                  {hud.breathableAtmosphere && (
                    <span className="text-emerald-400 font-semibold shrink-0 whitespace-nowrap">
                      Ar Respirável
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {isCreative ? (
            <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-purple-200">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  Modo Criativo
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
              <div className="text-[10px] text-slate-400 font-mono-num flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <span>{hud.fps} FPS</span>
                  {hud.lastAutoSaveAt && (
                    <span className="text-emerald-400/90 flex items-center gap-0.5">
                      <Save className="w-2.5 h-2.5" />
                      {formatSaveClock(hud.lastAutoSaveAt)}
                    </span>
                  )}
                </span>
                <span>
                  X {hud.coords[0]} Z {hud.coords[2]}
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-1.5">
              {/* Clickable Level, Angelitas & Credits Progression Strip */}
              <button
                type="button"
                onClick={onOpenLevelBench}
                title="Abrir Bancada de Leveis e Habilidades (L)"
                className="w-full text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-sky-300 group-hover:text-sky-200 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-sky-400" />
                    Nv.{hud.playerLevel}
                  </span>
                  <span className="font-mono-num text-purple-300">{hud.angelitas} Ang.</span>
                  <span className="font-mono-num text-amber-300 flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-400" />
                    {hud.credits} CR
                  </span>
                </div>
                <div className="mt-1 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-purple-400 transition-[width] duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </button>

              {hud.plantedCropCount > 0 && !isOrbit && (
                <button
                  type="button"
                  onClick={onOpenFarm}
                  className="w-full flex items-center justify-between text-[10.5px] font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer pt-0.5"
                >
                  <span className="flex items-center gap-1">
                    <Sprout className="w-3 h-3 text-emerald-400" />
                    Plantações ({hud.plantedCropCount})
                  </span>
                  <span className="font-mono-num">
                    {hud.matureCropCount > 0 ? `${hud.matureCropCount} pronta(s)` : 'Crescendo'}
                  </span>
                </button>
              )}

              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-num gap-2 pt-0.5">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0">{hud.fps} FPS</span>
                  {hud.lastAutoSaveAt && (
                    <span className="text-emerald-400/90 flex items-center gap-1 shrink-0">
                      <Save className="w-2.5 h-2.5" />
                      {formatSaveClock(hud.lastAutoSaveAt)}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-slate-300">
                  {hud.inOrbit
                    ? 'Em Órbita'
                    : hud.nearHydroponics
                      ? 'Estufa Ativa'
                      : hud.nearBaseO2
                        ? 'Zona O₂'
                        : hud.nearSolar
                          ? 'Carga Solar'
                          : hud.inShip
                            ? 'Em Voo'
                            : `X ${hud.coords[0]} · Z ${hud.coords[2]}`}
                </span>
              </div>
            </div>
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
                  Nv. {hud.wantedLevel} ·{' '}
                  {hud.wantedFactionId ? `${ALL_FACTIONS[hud.wantedFactionId].shortName} · ` : ''}
                  {WANTED_LEVEL_LABELS[hud.wantedLevel] || 'Alerta Tático'}
                </span>
                <span className="text-slate-300/85 shrink-0 hidden sm:inline">
                  {hud.wantedState === 'searching'
                    ? 'Evite combate para escapar'
                    : hud.wantedState === 'reinforcing'
                      ? 'Esquadrão em dobra'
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

        {/* Top-Right: Compact Utility Bar + Collapsible Side Menu Trigger */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {hud.canReenterPlanet && !hud.inShip && (
              <button
                type="button"
                onClick={onReenterPlanet}
                className="h-9 px-3 rounded-lg border bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Orbit className="w-4 h-4" />
                Reentrar Planeta (O)
              </button>
            )}

            {(hud.hasBuiltShip || hud.nearRemoteShipName || hud.boardedShip) &&
              (hud.nearShip || hud.inShip || hud.inShipInterior) && (
                <button
                  type="button"
                  onClick={onToggleShip}
                  className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    hud.inShip
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-[#070b16]/90 text-amber-300 border-amber-500/60 hover:bg-amber-500/20'
                  }`}
                >
                  <Rocket className="w-4 h-4" />
                  {hud.inShip ? 'Sair Piloto (F)' : 'Pilotar (F)'}
                </button>
              )}

            {(hud.hasBuiltShip || hud.nearRemoteShipName || hud.boardedShip) &&
              (hud.nearShip || hud.inShip || hud.inShipInterior) && (
                <button
                  type="button"
                  onClick={hud.inShipInterior ? onExitShipInterior : onEnterShipInterior}
                  className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    hud.inShipInterior
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-[#070b16]/90 text-cyan-300 border-cyan-500/55 hover:bg-cyan-500/20'
                  }`}
                >
                  {hud.inShipInterior ? (
                    <>
                      <DoorOpen className="w-4 h-4" />
                      Sair Nave (X)
                    </>
                  ) : (
                    <>
                      <Footprints className="w-4 h-4" />
                      Andar Dentro (X)
                    </>
                  )}
                </button>
              )}

            <button
              type="button"
              onClick={revealQuestHud}
              title={
                questPinned
                  ? 'Missão fixada na tela — clique para destacar (F2)'
                  : 'Mostrar missão ativa por 15 segundos (F2)'
              }
              className={`h-9 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                questAlertCount > 0
                  ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/75 text-emerald-100'
                  : questPinned
                    ? 'bg-[#070b16]/90 hover:bg-slate-800 border-amber-400/65 text-amber-100'
                    : questPhase === 'hidden'
                      ? 'bg-[#070b16]/90 hover:bg-slate-800 border-slate-700/80 text-slate-300'
                      : 'bg-[#070b16]/90 hover:bg-slate-800 border-amber-400/45 text-amber-100'
              }`}
            >
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Missão</span>
              {questAlertCount > 0 ? (
                <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-bold leading-none">
                  {questAlertCount}!
                </span>
              ) : questPinned ? (
                <Pin className="w-3 h-3 text-amber-300 shrink-0" />
              ) : (
                <span className="font-mono-num text-[10px] text-slate-400 hidden md:inline">
                  F2
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSideMenuOpen((prev) => !prev)}
              aria-expanded={sideMenuOpen}
              title="Abrir Menu Lateral de Sistemas (Inventário, Mapa, Nave, Missões, Fazenda...)"
              className={`h-9 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                sideMenuOpen
                  ? 'bg-sky-500/20 border-sky-400/80 text-sky-100'
                  : sideMenuAlertCount > 0
                    ? 'bg-emerald-950/90 hover:bg-emerald-900 border-emerald-400/75 text-emerald-100'
                    : 'bg-[#070b16]/90 hover:bg-slate-800 border-slate-700/80 text-slate-100'
              }`}
            >
              {sideMenuOpen ? (
                <X className="w-4 h-4 text-sky-300" />
              ) : (
                <PanelRightOpen className="w-4 h-4 text-sky-400" />
              )}
              <span>Menu</span>
              {sideMenuAlertCount > 0 && !sideMenuOpen && (
                <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-bold leading-none">
                  {sideMenuAlertCount}!
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              title={
                !musicEnabled || muted
                  ? 'Ativar Trilha Sonora Sinfônica'
                  : hud.inDangerMusic
                    ? 'Música de Perigo Ativa — Clique para silenciar trilha'
                    : 'Trilha Sonora Sinfônica Ativa — Clique para silenciar'
              }
              aria-label={musicEnabled ? 'Desativar música' : 'Ativar música'}
              className={`h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                !musicEnabled || muted
                  ? 'bg-[#070b16]/90 hover:bg-slate-800 border-slate-700/80 text-slate-500'
                  : hud.inDangerMusic
                    ? 'bg-rose-950/90 hover:bg-rose-900 border-rose-500/80 text-rose-300'
                    : 'bg-[#070b16]/90 hover:bg-slate-800 border-amber-500/50 text-amber-300'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenVolumeMenu}
              title="Menu de Volume (Geral, Música e Efeitos)"
              aria-label="Abrir controle de volume"
              className={`h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                muted
                  ? 'bg-[#070b16]/90 hover:bg-slate-800 border-rose-500/50 text-rose-300'
                  : 'bg-[#070b16]/90 hover:bg-slate-800 border-slate-700/80 text-slate-200'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar jogo"
              className="h-9 w-9 rounded-lg bg-[#070b16]/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Collapsible Right-Side Systems Drawer */}
          {sideMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-20 pointer-events-auto"
                onClick={() => setSideMenuOpen(false)}
              />
              <aside
                aria-label="Menu lateral de sistemas"
                className="fixed top-[58px] right-3 sm:right-4 z-30 pointer-events-auto w-[264px] max-h-[calc(100vh-84px)] overflow-y-auto bg-[#070b16]/96 border border-slate-700/85 rounded-xl shadow-2xl p-2.5 space-y-2.5"
              >
                <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-800/90">
                  <span className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-200">
                    Menu de Sistemas
                  </span>
                  <button
                    type="button"
                    onClick={() => setSideMenuOpen(false)}
                    aria-label="Fechar menu lateral"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Group 1: Exploração & Personagem */}
                <div className="space-y-1">
                  <div className="px-1.5 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                    Exploração & Personagem
                  </div>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenInventory)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-100 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Backpack className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="truncate">Inventário</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">I</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenCraft)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.nearCraftingBench && !isCreative
                        ? 'bg-amber-950/70 hover:bg-amber-900/75 border-amber-400/65 text-amber-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Hammer className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate">
                        {isCreative ? 'Blocos' : hud.nearCraftingBench ? 'Bancada ✓' : 'Fabricar'}
                      </span>
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">C</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenLevelBench)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.skillPointsAvailable > 0
                        ? 'bg-emerald-950/75 hover:bg-emerald-900/80 border-emerald-400/65 text-emerald-100'
                        : hud.angelitas > 0
                          ? 'bg-purple-950/75 hover:bg-purple-900/80 border-purple-400/60 text-purple-100'
                          : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Award
                        className={`w-4 h-4 shrink-0 ${
                          hud.skillPointsAvailable > 0 ? 'text-emerald-400' : 'text-purple-400'
                        }`}
                      />
                      <span className="truncate">Habilidades</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {hud.skillPointsAvailable > 0 && (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-100 font-bold leading-none">
                          +{hud.skillPointsAvailable} pt
                        </span>
                      )}
                      {hud.angelitas > 0 && (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-200 leading-none">
                          {hud.angelitas}
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] text-slate-400">L</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenMap)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-100 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <MapIcon className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="truncate">Mapa Galáctico</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">M</span>
                  </button>
                </div>

                {/* Group 2: Base, Frota & Fazenda */}
                <div className="space-y-1 pt-1.5 border-t border-slate-800/80">
                  <div className="px-1.5 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                    Base, Frota & Fazenda
                  </div>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenShip)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.activeShip
                        ? 'bg-slate-900/80 hover:bg-slate-800 border-purple-500/50 text-slate-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Boxes className="w-4 h-4 text-purple-400 shrink-0" />
                      <span className="truncate">Nave</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">B</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenBlueprints)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-sky-500/35 hover:border-sky-400/60 text-xs font-medium text-slate-100 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="truncate">Blueprints</span>
                    </span>
                    <span className="font-mono-num text-[10px] text-slate-400 shrink-0">N</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenPowerGrid)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.powerGrid.totalGenerationKw > 0
                        ? 'bg-slate-900/80 hover:bg-slate-800 border-amber-400/50 text-amber-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate">Energia</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {hud.powerGrid.totalGenerationKw > 0 && (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 leading-none">
                          +{hud.powerGrid.totalGenerationKw}kW
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] text-slate-400">P</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenFarm)}
                    title={`Fazendinha Estelar (U) · ${FARM_SEASONS[hud.farm.calendar.season].name} Dia ${hud.farm.calendar.day}/${DAYS_PER_SEASON}`}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.farm.readyCount > 0
                        ? 'bg-emerald-950/75 hover:bg-emerald-900/80 border-emerald-400/70 text-emerald-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Sprout
                        className="w-4 h-4 shrink-0"
                        style={{ color: FARM_SEASONS[hud.farm.calendar.season].accentColor }}
                      />
                      <span className="truncate">Fazenda</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {hud.farm.readyCount > 0 ? (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-bold leading-none">
                          {hud.farm.readyCount}!
                        </span>
                      ) : (
                        <span className="font-mono-num text-[10px] text-slate-400">
                          D{hud.farm.calendar.day}
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] text-slate-400">U</span>
                    </span>
                  </button>
                </div>

                {/* Group 3: Missões, Mundo & Co-op */}
                <div className="space-y-1 pt-1.5 border-t border-slate-800/80">
                  <div className="px-1.5 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                    Missões, Mundo & Co-op
                  </div>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenTutorials)}
                    title={`Jornada do Pioneiro · Tutoriais em Missões (${hud.tutorials.claimedCount}/${hud.tutorials.totalCount}) · Tecla F1`}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.tutorials.claimableCount > 0
                        ? 'bg-emerald-950/75 hover:bg-emerald-900/80 border-emerald-400/70 text-emerald-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-amber-400/40 text-amber-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="truncate">Guia de Missões</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {hud.tutorials.claimableCount > 0 ? (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-bold leading-none">
                          {hud.tutorials.claimableCount}!
                        </span>
                      ) : (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 leading-none">
                          {hud.tutorials.claimedCount}/{hud.tutorials.totalCount}
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] text-slate-400">F1</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenFactions)}
                    title="Diplomacia de Facções & 80 Missões (J)"
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      readyFactionCount > 0
                        ? 'bg-emerald-950/75 hover:bg-emerald-900/80 border-emerald-400/70 text-emerald-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Flag className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="truncate">Facções</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {readyFactionCount > 0 ? (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold leading-none">
                          Pronta!
                        </span>
                      ) : hud.activeMissions.length > 0 ? (
                        <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200 leading-none">
                          {hud.activeMissions.length}
                        </span>
                      ) : null}
                      <span className="font-mono-num text-[10px] text-slate-400">J</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenEcosystem)}
                    title={`Ecossistema das 5 Bolhas & Sinergias (Y) · Harmonia ${hud.ecosystem.overallHarmonyPct}%`}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      hud.ecosystem.activeLinksCount > 0
                        ? 'bg-cyan-950/70 hover:bg-cyan-900/75 border-cyan-400/55 text-cyan-100'
                        : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span className="truncate">Bolhas & Sinergias</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 leading-none">
                        {hud.ecosystem.activeLinksCount}/{hud.ecosystem.totalLinksCount}
                      </span>
                      <span className="font-mono-num text-[10px] text-slate-400">Y</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openFromSideMenu(onOpenCoop)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-100 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Users
                        className={`w-4 h-4 shrink-0 ${connected ? 'text-emerald-400' : 'text-slate-400'}`}
                      />
                      <span className="truncate">Multijogador</span>
                    </span>
                    <span
                      className={`font-mono-num text-[10px] shrink-0 ${
                        connected ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {connected ? `${roomCode} · ${onlineCount}` : 'Solo'}
                    </span>
                  </button>
                </div>
              </aside>
            </>
          )}

          {/* Auto-fading (15s) + Pinnable Mission Tracker Stack */}
          <div
            onMouseEnter={() => setQuestHovering(true)}
            onMouseLeave={() => setQuestHovering(false)}
            aria-hidden={questPhase === 'hidden'}
            className={`flex flex-col items-end gap-1.5 origin-top-right ${
              questPhase === 'visible'
                ? 'transition-all duration-300 ease-out opacity-100 translate-x-0 pointer-events-auto'
                : questPhase === 'fading'
                  ? 'transition-all duration-[3000ms] ease-out opacity-0 translate-x-2 pointer-events-auto'
                  : 'transition-none opacity-0 translate-x-2 pointer-events-none select-none'
            }`}
          >
            {/* Interactive Live Tutorial Quest Tracker (falls back to missionObjective once all 15 are claimed) */}
            {hud.tutorials.activeQuest ? (
              (() => {
                const activeQ = hud.tutorials.activeQuest;
                const bDef = BUBBLE_DEFS[activeQ.def.bubbleId];
                return (
                  <div
                    className={`flex flex-col gap-1.5 w-[272px] sm:w-76 max-w-sm px-3 py-2 rounded-xl border shadow-lg transition-colors ${
                      activeQ.claimable
                        ? 'bg-emerald-950/92 border-emerald-400/80'
                        : 'bg-[#070b16]/92 border-amber-400/45 hover:border-amber-300/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={onOpenTutorials}
                        className="flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                        title="Abrir Passo a Passo completo das Missões Tutoriais (F1)"
                      >
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0"
                          style={{
                            color: bDef.color,
                            backgroundColor: bDef.bgTint,
                            border: `1px solid ${bDef.color}55`,
                          }}
                        >
                          B{bDef.order}
                        </span>
                        <span className="text-[11px] font-bold text-white truncate">
                          #{activeQ.def.guidedOrder} · {activeQ.def.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {activeQ.claimable ? (
                          <button
                            type="button"
                            onClick={() => onClaimTutorialQuest(activeQ.def.id)}
                            className="px-2 py-0.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Gift className="w-3 h-3" />
                            Resgatar!
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenTutorials}
                            className="text-[10px] font-mono-num text-amber-300 hover:text-amber-200 shrink-0 cursor-pointer"
                          >
                            F1 · {hud.tutorials.claimedCount}/{hud.tutorials.totalCount}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleQuestPinned();
                          }}
                          aria-pressed={questPinned}
                          aria-label={questPinned ? 'Desafixar missão' : 'Fixar missão sempre'}
                          title={
                            questPinned
                              ? 'Fixada na tela — clique para voltar a desaparecer após 15s'
                              : 'Fixar missão sempre na tela'
                          }
                          className={`p-1 rounded border transition-colors shrink-0 cursor-pointer ${
                            questPinned
                              ? 'bg-amber-400/20 border-amber-400/70 text-amber-300'
                              : 'bg-slate-900/70 border-slate-700/80 text-slate-400 hover:text-slate-100 hover:border-slate-500'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onOpenTutorials}
                      className="text-left space-y-1.5 cursor-pointer"
                    >
                      <p className="text-[10.5px] text-slate-300 leading-snug">
                        {activeQ.def.shortObjective}
                      </p>

                      {activeQ.subSteps.length > 0 && (
                        <div className="space-y-1 pt-0.5 border-t border-slate-800/90">
                          {activeQ.subSteps.map((step) => (
                            <div
                              key={step.id}
                              className="flex items-center justify-between gap-2 text-[10.5px]"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 border ${
                                    step.done
                                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                                      : step.current > 0
                                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                                        : 'bg-slate-900 border-slate-700 text-slate-500'
                                  }`}
                                >
                                  {step.done ? (
                                    <Check className="w-2.5 h-2.5" />
                                  ) : (
                                    <span className="w-1 h-1 rounded-full bg-current" />
                                  )}
                                </span>
                                <span
                                  className={`truncate ${
                                    step.done
                                      ? 'text-emerald-300 line-through opacity-85'
                                      : 'text-slate-200'
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </span>
                              <span
                                className={`font-mono-num font-bold shrink-0 ${
                                  step.done
                                    ? 'text-emerald-300'
                                    : step.current > 0
                                      ? 'text-amber-300'
                                      : 'text-slate-400'
                                }`}
                              >
                                {step.current}/{step.target}
                                {step.unit ?? ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-0.5">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-700/80">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${activeQ.progressPct}%`,
                              backgroundColor: activeQ.completed ? '#4ade80' : bDef.color,
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-mono-num font-semibold text-slate-300 shrink-0">
                          {activeQ.progressPct}%
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })()
            ) : (
              <div className="flex items-center gap-2 max-w-sm px-3 py-1.5 rounded-lg bg-[#070b16]/88 border border-slate-800 text-[11px] text-slate-200">
                <span className="text-right">{hud.missionObjective}</span>
                <button
                  type="button"
                  onClick={toggleQuestPinned}
                  aria-pressed={questPinned}
                  aria-label={questPinned ? 'Desafixar objetivo' : 'Fixar objetivo sempre'}
                  title={
                    questPinned
                      ? 'Fixado na tela — clique para voltar a desaparecer após 15s'
                      : 'Fixar objetivo sempre na tela'
                  }
                  className={`p-1 rounded border transition-colors shrink-0 cursor-pointer ${
                    questPinned
                      ? 'bg-amber-400/20 border-amber-400/70 text-amber-300'
                      : 'bg-slate-900/70 border-slate-700/80 text-slate-400 hover:text-slate-100 hover:border-slate-500'
                  }`}
                >
                  <Pin className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Live Active Faction Contracts Tracker */}
            {hud.activeMissions.length > 0 && (
              <button
                type="button"
                onClick={onOpenFactions}
                className="flex flex-col gap-1 w-[272px] sm:w-76 max-w-sm px-3 py-2 rounded-xl bg-[#070b16]/90 border border-indigo-400/40 hover:border-indigo-300/70 text-left shadow-lg cursor-pointer"
                title="Abrir Contratos de Facções (J)"
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  <span className="inline-flex items-center gap-1">
                    <Flag className="w-3 h-3" />
                    Contratos Ativos ({hud.activeMissions.length})
                  </span>
                  <span className="font-mono-num text-slate-400">Tecla J</span>
                </div>
                <div className="space-y-1.5">
                  {hud.activeMissions.slice(0, 3).map((m) => {
                    const done = m.progress >= m.targetCount;
                    const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.targetCount)) * 100));
                    const fac = ALL_FACTIONS[m.factionId];
                    const tpl = MISSION_TEMPLATE_BY_ID[m.templateId];
                    return (
                      <div key={m.instanceId} className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2 text-[10.5px]">
                          <span className="truncate text-slate-200 flex items-center gap-1 min-w-0">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: fac?.color || '#818cf8' }}
                            />
                            <span className="truncate">{tpl?.title || 'Contrato de Facção'}</span>
                          </span>
                          <span
                            className={`font-mono-num font-bold shrink-0 ${
                              done ? 'text-emerald-300' : 'text-indigo-200'
                            }`}
                          >
                            {done ? 'Pronta!' : `${m.progress}/${m.targetCount}`}
                          </span>
                        </div>
                        <div className="h-1 rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: done ? '#4ade80' : fac?.color || '#818cf8',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </button>
            )}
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
          <div className="absolute top-40 px-3 py-1.5 rounded-lg bg-[#070b16]/90 border border-slate-700/80 min-w-[220px]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: hud.targetedEnemy.factionColor }}
                />
                <span className="truncate" style={{ color: hud.targetedEnemy.factionColor }}>
                  {hud.targetedEnemy.name}
                </span>
              </div>
              <span
                className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded shrink-0 ${
                  hud.targetedEnemy.factionId === 'piratas' || hud.targetedEnemy.provoked
                    ? 'bg-rose-950 text-rose-300 border border-rose-500/50'
                    : 'bg-sky-950 text-sky-300 border border-sky-500/40'
                }`}
              >
                {hud.targetedEnemy.factionId === 'piratas'
                  ? 'PIRATA'
                  : hud.targetedEnemy.provoked
                    ? 'HOSTIL'
                    : 'NEUTRO'}
              </span>
            </div>
            <div className="mt-1 h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={
                  hud.targetedEnemy.factionId === 'piratas' || hud.targetedEnemy.provoked
                    ? 'h-full bg-rose-500'
                    : 'h-full bg-sky-400'
                }
                style={{
                  width: `${Math.min(100, Math.round((hud.targetedEnemy.hp / Math.max(1, hud.targetedEnemy.maxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* DIRECTIONAL DAMAGE INDICATOR ARCS AROUND CROSSHAIR */}
        {hud.damageIndicators.some((d) => d.angleDeg !== null) && (
          <svg
            width="280"
            height="280"
            viewBox="0 0 280 280"
            className="absolute pointer-events-none select-none"
            aria-hidden="true"
          >
            <defs>
              <filter id="dmg-arc-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {hud.damageIndicators
              .filter((ind): ind is typeof ind & { angleDeg: number } => ind.angleDeg !== null)
              .map((ind) => {
                const alpha = Math.max(0.05, Math.min(1, ind.intensity));
                const scalePulse = 1 + (1 - alpha) * 0.04;
                return (
                  <g
                    key={ind.id}
                    transform={`translate(140 140) scale(${scalePulse.toFixed(3)}) rotate(${ind.angleDeg.toFixed(1)}) translate(-140 -140)`}
                    opacity={alpha}
                    filter="url(#dmg-arc-glow)"
                  >
                    {/* Outer crimson tactical arc pointing toward attacker (0 deg = top/front) */}
                    <path
                      d="M 86 54 A 102 102 0 0 1 194 54"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="7.5"
                      strokeLinecap="round"
                    />
                    {/* Bright inner core for instant high-contrast readability */}
                    <path
                      d="M 96 48.5 A 102 102 0 0 1 184 48.5"
                      fill="none"
                      stroke="#fecaca"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    {/* Sharp tactical chevron tip pointing outward toward source */}
                    <polygon points="140,18 128,38 140,33 152,38" fill="#ef4444" />
                    <polygon points="140,22 133,35 140,32 147,35" fill="#fee2e2" />
                  </g>
                );
              })}
          </svg>
        )}

        {hud.inShip && (
          <div className="relative flex flex-col items-center pointer-events-none select-none">
            <svg width="84" height="52" viewBox="0 0 84 52" className="opacity-85">
              <g transform={`rotate(${-hud.shipRollDeg * 0.65} 42 26)`}>
                <line x1="10" y1="26" x2="28" y2="26" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="28" y1="26" x2="28" y2="30" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="56" y1="26" x2="74" y2="26" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="56" y1="26" x2="56" y2="30" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
              </g>
              <circle cx="42" cy="26" r="2.2" fill="none" stroke="#f8fafc" strokeWidth="1.4" />
              <circle cx="42" cy="26" r="0.9" fill="#38bdf8" />
            </svg>
            <div className="-mt-1 px-2 py-0.5 rounded bg-[#070b16]/75 border border-sky-500/30 font-mono-num text-[10px] text-sky-200 flex items-center gap-2">
              <span>{hud.shipSpeed} m/s</span>
              <span className="text-slate-500">·</span>
              <span>
                {hud.shipPitchDeg > 0 ? `+${hud.shipPitchDeg}°` : `${hud.shipPitchDeg}°`}
              </span>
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
                {targetNeedsUpgrade ? ` · Requer Multiferramenta Nv. ${hud.targetRequiredTier}` : ''}
              </span>
            )}

            {hud.farm.targetedAnimal && (
              <button
                type="button"
                onClick={onInteractAnimal}
                className={`pointer-events-auto mt-2.5 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
                  hud.farm.targetedAnimal.produceReady
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : 'bg-rose-500 hover:bg-rose-400 text-white'
                }`}
              >
                <Heart className="w-4 h-4 shrink-0 fill-current" />
                {hud.farm.targetedAnimal.produceReady
                  ? `Coletar ${hud.farm.targetedAnimal.produceName} de ${hud.farm.targetedAnimal.name} (E)`
                  : !hud.farm.targetedAnimal.pettedToday
                    ? `Acariciar ${hud.farm.targetedAnimal.name} · ${'♥'.repeat(hud.farm.targetedAnimal.hearts)} (E)`
                    : !hud.farm.targetedAnimal.fedToday
                      ? `Alimentar ${hud.farm.targetedAnimal.name} (E)`
                      : `${hud.farm.targetedAnimal.name} · ${hud.farm.targetedAnimal.produceName} ${hud.farm.targetedAnimal.producePct}%`}
              </button>
            )}

            {!hud.farm.targetedAnimal && hud.targetedCrop && (
              <button
                type="button"
                onClick={onInteractCrop}
                className={`pointer-events-auto mt-2.5 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
                  hud.targetedCrop.mature
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : !hud.targetedCrop.watered
                      ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                      : 'bg-[#070b16]/90 border border-emerald-500/50 text-emerald-200'
                }`}
              >
                <Sprout className="w-4 h-4 shrink-0" />
                {hud.targetedCrop.mature
                  ? `Colher ${hud.targetedCrop.cropName}${hud.targetedCrop.regrows ? ' (Rebrota!)' : ''} (E)`
                  : !hud.targetedCrop.watered
                    ? `Regar ${hud.targetedCrop.cropName} · ${hud.targetedCrop.progressPct}% (E)`
                    : `${hud.targetedCrop.cropName} · ${hud.targetedCrop.progressPct}% (${
                        hud.targetedCrop.onHydroponics
                          ? 'Estufa'
                          : hud.targetedCrop.onFarmland
                            ? 'Terra Arada'
                            : 'Irrigado'
                      }${hud.targetedCrop.fertilizer === 'speed' ? ' · Rápido' : hud.targetedCrop.fertilizer === 'quality' ? ' · Húmus ★' : ''}${hud.targetedCrop.scarecrowProtected ? ' · Protegida' : ''}${!hud.targetedCrop.inSeason ? ' · Fora Estação' : ''})`}
              </button>
            )}

            {!hud.farm.targetedAnimal &&
              !hud.targetedCrop &&
              selectedMeta &&
              isSeedSpecialId(selectedSpecial) &&
              (hud.targetBlockName === BLOCK_DEFS[BlockId.FARMLAND].name ||
                hud.targetBlockName === BLOCK_DEFS[BlockId.REGOLITH].name ||
                hud.targetBlockName === BLOCK_DEFS[BlockId.HYDROPONICS].name) && (
                <button
                  type="button"
                  onClick={onInteractTarget}
                  className="pointer-events-auto mt-2.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <Sprout className="w-4 h-4 shrink-0" />
                  Plantar {selectedMeta.shortName} (E / Botão Dir.)
                </button>
              )}

            {!hud.farm.targetedAnimal &&
              !hud.targetedCrop &&
              selectedSpecial === 'farm_hoe' &&
              hud.targetBlockName === BLOCK_DEFS[BlockId.REGOLITH].name && (
                <button
                  type="button"
                  onClick={onInteractTarget}
                  className="pointer-events-auto mt-2.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <Sprout className="w-4 h-4 shrink-0" />
                  Arar Solo (+40% crescimento) (Botão Dir.)
                </button>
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

            {!hud.nearTomb && !hud.nearDungeonVault && hud.targetInteractable === 'shipping_bin' && (
              <button
                type="button"
                onClick={onInteractTarget}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Package className="w-4 h-4" />
                Abrir Caixa de Expedição — Vender Colheitas (E)
              </button>
            )}

            {!hud.nearTomb && !hud.nearDungeonVault && hud.targetInteractable === 'artisan_keg' && (
              <button
                type="button"
                onClick={onInteractTarget}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-purple-400 hover:bg-purple-300 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Wine className="w-4 h-4" />
                Abrir Barril Artesanal — Vinho/Queijo/Óleo (E)
              </button>
            )}

            {!hud.nearTomb && !hud.nearDungeonVault && hud.targetInteractable === 'clone_chamber' && (() => {
              const st = hud.targetCloneChamberStatus;
              const state = st?.state ?? 'ready';
              const toneClass =
                state === 'bound_ready'
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                  : state === 'ready'
                    ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                    : state === 'unpowered' || state === 'damaged' || state === 'restricted'
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950';
              const headline =
                state === 'bound_ready'
                  ? 'Câmara de Clonagem — Home Spawn Ativo (E)'
                  : state === 'ready'
                    ? 'Vincular Câmara de Clonagem como Home Spawn (E)'
                    : state === 'unpowered'
                      ? 'Câmara de Clonagem — Sem Energia / Offline (E)'
                      : state === 'obstructed'
                        ? 'Câmara de Clonagem — Saída Obstruída (E)'
                        : state === 'cooldown'
                          ? 'Câmara de Clonagem — Em Recarga (E)'
                          : 'Câmara de Clonagem — Indisponível (E)';
              return (
                <button
                  type="button"
                  onClick={onInteractTarget}
                  className={`pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg font-display font-bold text-xs flex flex-col items-center gap-0.5 shadow-lg cursor-pointer ${toneClass}`}
                >
                  <span className="flex items-center gap-1.5">
                    <Heart className="w-4 h-4" />
                    {headline}
                  </span>
                  {st?.label && (
                    <span className="text-[10px] font-sans font-medium opacity-90">
                      {st.label}
                    </span>
                  )}
                </button>
              );
            })()}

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

            {hud.inShipInterior && hud.shipInteriorPrompt && (
              <button
                type="button"
                onClick={onShipInteriorInteract}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                {hud.shipInteriorPrompt.kind === 'pilot' ? (
                  <Rocket className="w-4 h-4" />
                ) : hud.shipInteriorPrompt.kind === 'craft' ? (
                  <Hammer className="w-4 h-4" />
                ) : hud.shipInteriorPrompt.kind === 'cargo' ? (
                  <Boxes className="w-4 h-4" />
                ) : hud.shipInteriorPrompt.kind === 'power' ? (
                  <Zap className="w-4 h-4" />
                ) : hud.shipInteriorPrompt.kind === 'clone_chamber' ? (
                  <Heart className="w-4 h-4" />
                ) : (
                  <DoorOpen className="w-4 h-4" />
                )}
                {hud.shipInteriorPrompt.label}
              </button>
            )}

            {!hud.inShipInterior && !hud.nearTomb && !hud.nearDungeonVault && hud.targetInteractable === 'power_block' && (
              <button
                type="button"
                onClick={onOpenPowerGrid}
                className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Central de Energia & Água (E / P)
              </button>
            )}

            {!hud.inShipInterior &&
              !hud.nearTomb &&
              !hud.nearDungeonVault &&
              !hud.targetInteractable &&
              !hud.nearVendor &&
              !hud.nearLevelBench &&
              !hud.nearLootPoi &&
              !hud.nearbyBuildableShip &&
              hud.canCollectWater && (
                <button
                  type="button"
                  onClick={onCollectWater}
                  className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <Droplets className="w-4 h-4" />
                  Coletar Água (E)
                </button>
              )}

            {!hud.inShipInterior &&
              !hud.nearTomb &&
              !hud.nearDungeonVault &&
              !hud.targetInteractable &&
              !hud.nearVendor &&
              !hud.nearLevelBench &&
              !hud.nearLootPoi &&
              !hud.nearbyBuildableShip &&
              !hud.canCollectWater &&
              hud.nearShip &&
              (hud.hasBuiltShip || hud.nearRemoteShipName) && (
                <button
                  type="button"
                  onClick={onEnterShipInterior}
                  className="pointer-events-auto mt-3 px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <Footprints className="w-4 h-4" />
                  {hud.nearRemoteShipName
                    ? `Entrar na Nave de ${hud.nearRemoteShipName} (X) · Pilotar (F)`
                    : 'Andar Dentro da Nave (X) · Pilotar (F)'}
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
                {hud.nearOrbitalSite.name} — Derrote {hud.nearOrbitalSite.guardiansAlive} Corsário(s) Pirata(s)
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
                ) : hud.targetInteractable === 'shipping_bin' ? (
                  <>
                    <Package className="w-5 h-5 mb-0.5" />
                    Vender
                  </>
                ) : hud.targetInteractable === 'artisan_keg' ? (
                  <>
                    <Wine className="w-5 h-5 mb-0.5" />
                    Barril
                  </>
                ) : hud.targetInteractable === 'clone_chamber' ? (
                  <>
                    <Heart className="w-5 h-5 mb-0.5" />
                    Clonagem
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
          {hud.inShip && (hud.activeShip || hud.boardedShip) ? (
            <div className="pointer-events-auto mb-1.5 px-3.5 py-2 rounded-xl bg-[#070b16]/92 border border-slate-700/80 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs">
              {(() => {
                const shipClass = hud.boardedShip?.shipClass ?? hud.activeShip!.shipClass;
                const isRemote = Boolean(hud.boardedShip?.isRemote);
                const crewCount = hud.boardedShip?.crewCount ?? 1;
                return (
                  <>
                    <span
                      className={`font-display font-bold ${
                        shipClass === 'large'
                          ? 'text-amber-300'
                          : shipClass === 'hover'
                            ? 'text-emerald-300'
                            : 'text-sky-300'
                      }`}
                    >
                      {isRemote
                        ? `Nave de ${hud.boardedShip!.ownerName}`
                        : SHIP_CLASS_SPECS[shipClass].name}
                    </span>
                    {crewCount > 1 && (
                      <span className="font-mono-num px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/50 text-cyan-200 text-[10px] font-bold flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        Tripulação {crewCount}
                      </span>
                    )}
                    <span className="font-mono-num text-slate-200">
                      {isOrbit ? (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-950 text-sky-200 border border-sky-400/50 text-[10px] font-bold">
                          ÓRBITA REAL
                        </span>
                      ) : (
                        `Alt ${hud.altitude}m`
                      )}
                    </span>
                    {!isRemote && hud.activeShip && (
                      <>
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
                        {hud.activeShip.gridStats && (
                          <>
                            <span
                              className={`font-mono-num px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                                hud.activeShip.gridStats.efficiencyCPU < 0.99
                                  ? 'bg-amber-950/90 border-amber-500/60 text-amber-200'
                                  : 'bg-slate-900/90 border-sky-500/40 text-sky-200'
                              }`}
                            >
                              CPU T{hud.activeShip.gridStats.cpuTier} {Math.round(hud.activeShip.gridStats.efficiencyCPU * 100)}%
                            </span>
                            {!isOrbit && hud.activeShip.gridStats.massVolumeEnabled && (
                              <span
                                className={`font-mono-num px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                                  hud.activeShip.gridStats.thrustToWeightRatio < 1.0
                                    ? 'bg-rose-950/90 border-rose-500/70 text-rose-200'
                                    : hud.activeShip.gridStats.thrustToWeightRatio < 1.25
                                      ? 'bg-amber-950/90 border-amber-500/60 text-amber-200'
                                      : 'bg-slate-900/90 border-emerald-500/40 text-emerald-200'
                                }`}
                              >
                                TWR {hud.activeShip.gridStats.thrustToWeightRatio.toFixed(2)}
                              </span>
                            )}
                            {hud.activeShip.gridStats.primaryBottleneck && (
                              <span className="font-mono-num px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/60 text-amber-200 text-[10px] font-bold">
                                {hud.activeShip.gridStats.primaryBottleneck}
                              </span>
                            )}
                          </>
                        )}
                      </>
                    )}
                    <span className="font-mono-num text-cyan-200 flex items-center gap-1">
                      <span>{hud.shipSpeed} m/s</span>
                      {shipClass !== 'hover' && (
                        <span className="text-slate-400">
                          · Incl. {hud.shipPitchDeg > 0 ? `+${hud.shipPitchDeg}°` : `${hud.shipPitchDeg}°`}
                        </span>
                      )}
                    </span>
                    {hud.gamepadConnected && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/50 text-emerald-200 text-[10px] font-bold flex items-center gap-1">
                        <Gamepad2 className="w-3 h-3 text-emerald-400" />
                        {hud.gamepadName ?? 'Controle'}
                      </span>
                    )}
                    <span className="text-[10px] text-cyan-300 hidden md:inline">
                      {hud.gamepadConnected
                        ? 'Stick Dir: Voo 3D · Stick Esq: Mover · LT: Turbo · RT: Canhões'
                        : 'Mouse: Voo 3D (X/Y/Z) · WASD: Mover · Ctrl: Turbo · Esq: Canhões'}
                    </span>
                    <button
                      type="button"
                      onClick={onToggleInvertShipPitchY}
                      title="Inverter eixo vertical (Y) de subida/descida do nariz da nave"
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                        hud.invertShipPitchY
                          ? 'bg-amber-950/90 border-amber-500/60 text-amber-200'
                          : 'bg-slate-800/90 border-slate-600/70 text-slate-300 hover:text-white'
                      }`}
                    >
                      Eixo Y: {hud.invertShipPitchY ? 'Inv.' : 'Normal'}
                    </button>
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
                      onClick={onEnterShipInterior}
                      className="px-2.5 py-0.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Footprints className="w-3 h-3" />
                      Andar na Nave (X)
                    </button>
                    {!isRemote && (
                      <button
                        type="button"
                        onClick={onOpenShip}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                      >
                        Painel (B)
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          ) : hud.inShipInterior && (hud.boardedShip || hud.activeShip) ? (
            <div className="pointer-events-auto mb-1.5 px-3.5 py-1.5 rounded-xl bg-[#070b16]/92 border border-cyan-500/55 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
              {(() => {
                const bs = hud.boardedShip;
                const shipClass = bs?.shipClass ?? hud.activeShip!.shipClass;
                const isRemote = Boolean(bs?.isRemote);
                const pilotName = bs?.pilotName ?? null;
                const crewCount = bs?.crewCount ?? 1;
                const powerKw = bs?.shipPowerKw ?? hud.activeShip?.shipPowerKw ?? 0;
                return (
                  <>
                    <span className="font-display font-bold text-cyan-300 flex items-center gap-1.5">
                      <Footprints className="w-3.5 h-3.5" />
                      {isRemote
                        ? `A Bordo — Nave de ${bs!.ownerName}`
                        : `A Bordo — ${SHIP_CLASS_SPECS[shipClass].name}`}
                    </span>
                    {pilotName && (
                      <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/50 text-emerald-200 text-[10px] font-bold flex items-center gap-1">
                        <Rocket className="w-3 h-3 text-emerald-400" />
                        Piloto: {pilotName}
                      </span>
                    )}
                    {crewCount > 1 && (
                      <span className="font-mono-num px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-200 text-[10px] font-bold flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {crewCount} a bordo
                      </span>
                    )}
                    {powerKw > 0 && (
                      <span className="font-mono-num text-amber-300 flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5" />+{powerKw} kW
                      </span>
                    )}
                    {!pilotName && (
                      <button
                        type="button"
                        onClick={onToggleShip}
                        className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold cursor-pointer"
                      >
                        Pilotar (F)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenPowerGrid}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 text-[10px] font-bold cursor-pointer"
                    >
                      Energia (P)
                    </button>
                    {!isRemote && (
                      <button
                        type="button"
                        onClick={onOpenShip}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                      >
                        Porão (B)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onExitShipInterior}
                      className="px-2 py-0.5 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-200 text-[10px] font-bold cursor-pointer"
                    >
                      Sair (X)
                    </button>
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="mb-1 text-[11px] text-slate-200 font-medium px-2.5 py-0.5 rounded bg-[#070b16]/85 flex flex-wrap items-center justify-center gap-2">
              {selectedMeta && selectedSlotData ? (
                selectedSpecial === 'multitool' ? (
                  <>
                    <span className="text-sky-300 font-semibold">
                      {MINING_TIERS[Math.max(1, hud.miningTier)]?.name || 'Multiferramenta'}
                    </span>
                    <span className="font-mono-num text-[10px] text-emerald-300">
                      · Bateria {hud.miningCharge}% · Esq. minerar · R recarregar
                    </span>
                  </>
                ) : selectedHotbarWeapon ? (
                  <>
                    <span
                      className="font-semibold"
                      style={{ color: WEAPON_RARITY_META[selectedHotbarWeapon.rarity].color }}
                    >
                      {selectedHotbarWeapon.name}
                    </span>
                    <span className="font-mono-num text-[10px] text-amber-300">
                      · {getWeaponDurabilityPct(selectedHotbarWeapon)}% ·{' '}
                      {Math.max(0, selectedHotbarWeapon.maxRepairs - selectedHotbarWeapon.repairsUsed)}/
                      {selectedHotbarWeapon.maxRepairs} consertos · Esq. atirar
                    </span>
                  </>
                ) : selectedArmorId ? (
                  <>
                    <span style={{ color: selectedMeta.accentColor }} className="font-semibold">
                      {selectedMeta.name}
                    </span>
                    <span className="text-[10px] text-emerald-300">· Botão Dir. para equipar</span>
                  </>
                ) : (
                  <>
                    <span>
                      {selectedMeta.name} (
                      {isCreative && selectedMeta.blockId !== null ? '∞' : selectedSlotData.count})
                    </span>
                    {(selectedSpecial === 'water' ||
                      selectedSpecial === 'food' ||
                      selectedSpecial === 'o2_tank' ||
                      selectedSpecial === 'energy_cell') && (
                      <span className="text-[10px] text-emerald-300">· Botão Dir. para usar</span>
                    )}
                  </>
                )
              ) : (
                <span className="text-slate-400">
                  Slot Vazio · Pressione I para organizar Barra Rápida, Armas e Armadura
                </span>
              )}
            </div>
          )}

          <div className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-xl bg-[#070b16]/90 border border-slate-700/80 max-w-[96vw] overflow-x-auto">
            {Array.from({ length: HOTBAR_SIZE }, (_, idx) => {
              const slot = hotbarSlots[idx] ?? null;
              const active = idx === hud.selectedSlot;
              const meta = slot ? getInventoryItemMeta(slot.itemId, hud.weaponsArsenal) : null;
              const isBlockInfinite = isCreative && meta?.blockId !== null;
              const isMt = Boolean(slot && itemIdToSpecial(slot.itemId) === 'multitool');
              const wId = slot ? itemIdToWeapon(slot.itemId) : null;
              const wObj = wId ? hud.weaponsArsenal.find((w) => w.id === wId) ?? null : null;
              const aId = slot ? itemIdToArmor(slot.itemId) : null;
              const aDef = aId ? ARMOR_DEFS[aId] : null;
              const isUnique = isMt || Boolean(wId) || Boolean(aId);
              const barPct = isMt
                ? hud.miningCharge
                : wObj
                  ? getWeaponDurabilityPct(wObj)
                  : null;
              const barColor =
                barPct === null
                  ? '#38bdf8'
                  : barPct <= 0
                    ? '#f43f5e'
                    : barPct <= 25
                      ? '#f59e0b'
                      : isMt
                        ? '#38bdf8'
                        : '#22c55e';

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot(idx)}
                  title={
                    meta
                      ? isMt
                        ? `${MINING_TIERS[Math.max(1, hud.miningTier)]?.name || meta.name} (${hud.miningCharge}%)`
                        : isUnique
                          ? meta.name
                          : `${meta.name} (${slot?.count ?? 0})`
                      : `Slot ${idx + 1} (Vazio)`
                  }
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
                      <ItemIcon
                        itemId={slot.itemId}
                        tilePreviews={tilePreviews}
                        weaponsArsenal={hud.weaponsArsenal}
                        size="md"
                      />
                      {isMt && (
                        <span className="absolute top-0.5 right-1 font-mono-num text-[8px] font-bold text-sky-300">
                          N{Math.max(1, hud.miningTier)}
                        </span>
                      )}
                      {aDef && (
                        <span
                          className="absolute bottom-0.5 right-1 font-mono-num text-[8px] font-bold"
                          style={{ color: ARMOR_SETS[aDef.tier].color }}
                        >
                          N{aDef.tier}
                        </span>
                      )}
                      {!isUnique && (
                        <span
                          className={`absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] ${
                            isBlockInfinite ? 'text-purple-300' : 'text-slate-100'
                          }`}
                        >
                          {isBlockInfinite ? '∞' : slot.count}
                        </span>
                      )}
                      {barPct !== null && (
                        <div className="absolute bottom-1 left-1.5 right-1.5 h-1 rounded-full bg-slate-950/90 overflow-hidden pointer-events-none">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(0, Math.min(100, barPct))}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM-LEFT: Dedicated Survival Vitals (Vida, O₂, Sede, Fome, Jet) + Quick Consumables (Q/V/Z) */}
      {!isCreative && (
        <div
          className={`fixed left-3 sm:left-4 z-10 pointer-events-auto w-[256px] sm:w-[284px] bg-[#070b16]/90 border border-slate-700/75 rounded-xl px-3.5 py-3 shadow-xl ${
            showTouchControls ? 'bottom-44' : 'bottom-[82px] lg:bottom-4'
          }`}
        >
          {/* Primary Health Gauge + Optional Armor Defense */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="flex items-center gap-1.5 text-xs font-display font-bold text-slate-100">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-500/30 shrink-0" />
                Vida
              </span>
              <div className="flex items-center gap-2">
                {hud.armorBonuses.equippedCount > 0 && (
                  <button
                    type="button"
                    onClick={onOpenInventory}
                    title="Abrir Armadura no Inventário (I)"
                    className="flex items-center gap-1 font-mono-num text-[10px] font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                  >
                    <Shield className="w-3 h-3 text-indigo-400" />
                    {hud.armorBonuses.defensePct}% ({hud.armorBonuses.equippedCount}/4)
                  </button>
                )}
                <span className="font-mono-num text-xs font-bold text-rose-200 tabular-nums">
                  {hud.health}/{hud.maxHealth}
                </span>
              </div>
            </div>
            <div className="h-2.5 bg-slate-900/95 rounded-full overflow-hidden border border-slate-800/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-600 to-rose-400 transition-[width] duration-150"
                style={{ width: `${healthPct}%` }}
              />
            </div>
          </div>

          {/* Core Survival Gauges: O₂, Sede, Fome & Jetpack */}
          <div className="mt-2.5 space-y-2">
            {/* O₂ */}
            <div className="flex items-center gap-2">
              <span
                title={tankShort}
                className={`w-12 shrink-0 flex items-center gap-1 text-[11px] font-semibold ${
                  hud.vitalAlerts.oxygen === 'critical'
                    ? 'text-rose-400'
                    : hud.vitalAlerts.oxygen === 'low'
                      ? 'text-amber-300'
                      : !isOrbit && hud.breathableAtmosphere && !hud.isUnderwater
                        ? 'text-emerald-400'
                        : 'text-sky-400'
                }`}
              >
                <Wind className="w-3.5 h-3.5 shrink-0" />
                O₂
              </span>
              <div className="flex-1 h-2 bg-slate-900/95 rounded-full overflow-hidden border border-slate-800/70">
                <div
                  className={`h-full rounded-full transition-[width] duration-150 ${
                    hud.vitalAlerts.oxygen === 'critical'
                      ? 'bg-rose-500'
                      : hud.vitalAlerts.oxygen === 'low'
                        ? 'bg-amber-400'
                        : !isOrbit && hud.breathableAtmosphere && !hud.isUnderwater
                          ? 'bg-emerald-400'
                          : 'bg-sky-400'
                  }`}
                  style={{ width: `${o2Pct}%` }}
                />
              </div>
              <span
                className={`font-mono-num text-[11px] w-14 text-right tabular-nums ${
                  hud.vitalAlerts.oxygen === 'critical'
                    ? 'text-rose-300 font-bold'
                    : hud.vitalAlerts.oxygen === 'low'
                      ? 'text-amber-300 font-semibold'
                      : !isOrbit && hud.breathableAtmosphere && !hud.isUnderwater
                        ? 'text-emerald-300 font-semibold'
                        : 'text-slate-200'
                }`}
              >
                {!isOrbit && hud.breathableAtmosphere && !hud.isUnderwater && o2Pct >= 99
                  ? 'Ar OK'
                  : `${hud.oxygen}/${hud.maxOxygen}`}
              </span>
            </div>

            {/* Sede */}
            <div className="flex items-center gap-2">
              <span
                className={`w-12 shrink-0 flex items-center gap-1 text-[11px] font-semibold ${
                  hud.vitalAlerts.thirst === 'critical'
                    ? 'text-rose-400'
                    : hud.vitalAlerts.thirst === 'low'
                      ? 'text-amber-300'
                      : 'text-cyan-300'
                }`}
              >
                <Droplets className="w-3.5 h-3.5 shrink-0" />
                Sede
              </span>
              <div className="flex-1 h-2 bg-slate-900/95 rounded-full overflow-hidden border border-slate-800/70">
                <div
                  className={`h-full rounded-full transition-[width] duration-150 ${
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
                className={`font-mono-num text-[11px] w-14 text-right tabular-nums ${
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

            {/* Fome */}
            <div className="flex items-center gap-2">
              <span
                className={`w-12 shrink-0 flex items-center gap-1 text-[11px] font-semibold ${
                  hud.vitalAlerts.hunger === 'critical'
                    ? 'text-rose-400'
                    : hud.vitalAlerts.hunger === 'low'
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                <Utensils className="w-3.5 h-3.5 shrink-0" />
                Fome
              </span>
              <div className="flex-1 h-2 bg-slate-900/95 rounded-full overflow-hidden border border-slate-800/70">
                <div
                  className={`h-full rounded-full transition-[width] duration-150 ${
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
                className={`font-mono-num text-[11px] w-14 text-right tabular-nums ${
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

            {/* Jetpack (Planets: 3s+ duration) / Space EVA Speed Booster (Infinite EVA + Ctrl/LT Turbo) */}
            <div
              className="flex items-center gap-2 pt-0.5"
              title={
                isOrbit
                  ? `Jetpack EVA Infinito no Espaço · Segure Ctrl ou LT para Booster de Velocidade (${hud.jetpackRemainingSec.toFixed(1)}s / ${hud.jetpackMaxDurationSec.toFixed(1)}s)`
                  : `Jetpack: ${hud.jetpackRemainingSec.toFixed(1)}s / ${hud.jetpackMaxDurationSec.toFixed(1)}s (Níveis e Armaduras aumentam a duração)`
              }
            >
              <span
                className={`w-12 shrink-0 flex items-center gap-1 text-[10.5px] font-semibold ${
                  isOrbit
                    ? hud.spaceBoosterActive
                      ? 'text-cyan-300'
                      : 'text-sky-400'
                    : 'text-amber-400'
                }`}
              >
                <Zap className="w-3 h-3 shrink-0" />
                {isOrbit ? 'Boost' : 'Jet'}
              </span>
              <div className="flex-1 h-1.5 bg-slate-900/95 rounded-full overflow-hidden border border-slate-800/70">
                <div
                  className={`h-full rounded-full transition-[width] duration-100 ${
                    isOrbit
                      ? hud.spaceBoosterActive
                        ? 'bg-cyan-300'
                        : 'bg-sky-400'
                      : hud.energy < 20
                        ? 'bg-rose-400'
                        : 'bg-amber-400'
                  }`}
                  style={{ width: `${hud.energy}%` }}
                />
              </div>
              <span
                className={`font-mono-num text-[10.5px] w-16 text-right tabular-nums whitespace-nowrap ${
                  isOrbit
                    ? hud.spaceBoosterActive
                      ? 'text-cyan-200 font-bold'
                      : 'text-sky-200'
                    : hud.energy < 20
                      ? 'text-rose-300 font-semibold'
                      : 'text-slate-300'
                }`}
              >
                {isOrbit
                  ? `∞ ${hud.jetpackRemainingSec.toFixed(1)}s`
                  : `${hud.jetpackRemainingSec.toFixed(1)}/${hud.jetpackMaxDurationSec.toFixed(1)}s`}
              </span>
            </div>
          </div>

          {/* Critical / Low Vital Warnings */}
          {(hud.vitalAlerts.oxygen !== 'ok' ||
            hud.vitalAlerts.thirst !== 'ok' ||
            hud.vitalAlerts.hunger !== 'ok') && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
              {hud.vitalAlerts.oxygen !== 'ok' && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.vitalAlerts.oxygen === 'critical' ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  O₂ {hud.vitalAlerts.oxygen === 'critical' ? 'Crítico' : 'Baixo'}
                </span>
              )}
              {hud.vitalAlerts.thirst !== 'ok' && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.vitalAlerts.thirst === 'critical' ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  Sede {hud.vitalAlerts.thirst === 'critical' ? 'Crítica' : 'Baixa'}
                </span>
              )}
              {hud.vitalAlerts.hunger !== 'ok' && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    hud.vitalAlerts.hunger === 'critical' ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  Fome {hud.vitalAlerts.hunger === 'critical' ? 'Crítica' : 'Alta'}
                </span>
              )}
            </div>
          )}

          {/* Quick Consumables directly beneath Vitals: Water (Q), Food (V), Portable O₂ Tank (Z) */}
          <div className="mt-2.5 pt-2 border-t border-slate-800/90 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onDrinkWater}
              title="Beber Água (Q)"
              className={`h-8 px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                hud.waterCount > 0
                  ? 'bg-cyan-950/70 hover:bg-cyan-900/80 border-cyan-500/45 text-cyan-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-500'
              }`}
            >
              <Droplets className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-mono-num">×{hud.waterCount}</span>
              <span className="text-[9.5px] text-slate-400">Q</span>
            </button>

            <button
              type="button"
              onClick={onEatFood}
              title="Comer Ração (V)"
              className={`h-8 px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                hud.foodCount > 0
                  ? 'bg-emerald-950/70 hover:bg-emerald-900/80 border-emerald-500/45 text-emerald-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-500'
              }`}
            >
              <Utensils className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-mono-num">×{hud.foodCount}</span>
              <span className="text-[9.5px] text-slate-400">V</span>
            </button>

            <button
              type="button"
              onClick={onUseO2Tank}
              title={`Usar Tanque de O₂ Portátil (Z) · ${tankShort}`}
              className={`h-8 px-2 rounded-lg border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                hud.o2TankCount > 0
                  ? 'bg-sky-950/75 hover:bg-sky-900/85 border-sky-400/50 text-sky-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-500'
              }`}
            >
              <Wind className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="font-mono-num">×{hud.o2TankCount}</span>
              <span className="text-[9.5px] text-slate-400">Z</span>
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT: Clean Active Tool, Weapon & Arsenal Cluster (Zero Text Clipping) */}
      {!isCreative && (
        <div
          className={`fixed right-3 sm:right-4 z-10 pointer-events-auto w-[236px] bg-[#070b16]/90 border border-slate-700/75 rounded-xl p-2.5 shadow-xl space-y-1.5 ${
            showTouchControls ? 'hidden lg:block bottom-4' : 'hidden md:block bottom-[82px] lg:bottom-4'
          }`}
        >
          {/* Active Tool / Multitool */}
          <button
            type="button"
            onClick={() => onSelectTool('miner')}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-colors flex items-center justify-between gap-2 ${
              hud.holdingMultitool
                ? 'bg-sky-950/85 border-sky-400/80 text-sky-100'
                : hud.activeTool === 'miner' && hud.miningTier === 0
                  ? 'bg-amber-950/65 border-amber-400/70 text-amber-100'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-semibold min-w-0">
              <Pickaxe
                className={`w-3.5 h-3.5 shrink-0 ${
                  hud.holdingMultitool
                    ? 'text-sky-400'
                    : hud.miningTier === 0
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }`}
              />
              <span className="truncate">
                {hud.miningTier === 0
                  ? 'Mãos (Manual)'
                  : hud.holdingMultitool
                    ? `Multif. Nv.${hud.miningTier}`
                    : `Multif. Nv.${hud.miningTier}`}
              </span>
            </span>
            <span className="font-mono-num text-[10px] shrink-0 whitespace-nowrap">
              {hud.miningTier === 0 ? (
                <span className="text-amber-300 font-semibold">Criar (C)</span>
              ) : (
                <span className={hud.miningCharge <= 20 ? 'text-rose-400 font-bold' : 'text-emerald-300'}>
                  {hud.miningCharge}% · ×{hud.energyCellCount}
                </span>
              )}
            </span>
          </button>

          {/* Active Weapon */}
          <button
            type="button"
            onClick={() => onSelectTool('weapon')}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
              weaponBroken
                ? 'bg-rose-950/80 border-rose-500/80 text-rose-100'
                : hud.activeTool === 'weapon'
                  ? 'bg-orange-950/80 border-orange-400/80 text-orange-100'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span
                className="flex items-center gap-1.5 min-w-0"
                style={{ color: equippedWeapon ? (weaponBroken ? '#fda4af' : weaponRarityColor) : '#cbd5e1' }}
              >
                <Crosshair className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{equippedWeapon ? equippedWeapon.name : 'Sem Arma'}</span>
              </span>
              <span className="font-mono-num text-[10px] text-slate-400 shrink-0 whitespace-nowrap">
                {equippedWeapon ? (
                  <span className={hud.ammoCount <= 5 ? 'text-rose-400 font-bold' : 'text-amber-300'}>
                    {hud.ammoCount} mun. · {weaponBroken ? '0%!' : `${weaponDurPct}%`}
                  </span>
                ) : (
                  'Tab'
                )}
              </span>
            </div>
            {equippedWeapon && (
              <div className="mt-1.5 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${weaponDurPct}%`,
                    backgroundColor: weaponBroken
                      ? '#f43f5e'
                      : weaponDurPct <= 25
                        ? '#f59e0b'
                        : '#22c55e',
                  }}
                />
              </div>
            )}
          </button>

          {/* Reload Cell Prompt (only when needed) */}
          {hud.miningTier >= 1 && hud.miningCharge < 75 && hud.energyCellCount > 0 && (
            <button
              type="button"
              onClick={onReloadCell}
              className="w-full h-7 px-2.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-500/45 text-[10.5px] font-semibold text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Recarregar Célula (R)
            </button>
          )}

          {/* Arsenal Button */}
          <button
            type="button"
            onClick={onOpenArsenal}
            className={`w-full h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors whitespace-nowrap ${
              weaponBroken
                ? 'bg-rose-950/90 hover:bg-rose-900/90 border-rose-500/70 text-rose-100'
                : weaponDurPct <= 25
                  ? 'bg-amber-950/85 hover:bg-amber-900/85 border-amber-500/60 text-amber-100'
                  : 'bg-slate-900/85 hover:bg-slate-800/90 border-slate-700/80 text-slate-200'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              <Crosshair className="w-3 h-3 shrink-0 text-amber-400" />
              {weaponBroken
                ? weaponRepairsLeft > 0
                  ? 'Consertar Arma'
                  : 'Trocar Arma'
                : `Arsenal Procedural (${hud.weaponsArsenal.length})`}
            </span>
            <span className="font-mono-num text-[9.5px] text-slate-400 shrink-0">K</span>
          </button>
        </div>
      )}
    </div>
  );
};

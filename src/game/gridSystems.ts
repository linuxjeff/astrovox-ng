/**
 * Empyrion-inspired Engineering Systems for AstroVox:
 * - Energy (Power Output Capacity vs Fuel Reserves, Capacitors, Redline/Blackout, Signal Groups, Load Shedding)
 * - Weight & Volume (Dynamic Structural + Cargo Mass, Cargo Volume Capacity, Gravity-Based Thrust-to-Weight Ratio)
 * - CPU (Points per Block, Class Tiers T1-T4, Extender Combat Fallback, Soft-Cap Efficiency Curve, Configurable Toggle)
 *
 * Pure, deterministic, data-driven module decoupled from rendering and per-frame loops.
 */

export type StructureClass = 'BA' | 'HV' | 'SV' | 'CV';
export type CpuTier = 1 | 2 | 3 | 4;
export type PowerLoadState = 'normal' | 'redline' | 'blackout';
export type SignalGroupId = 'thrusters' | 'production' | 'lifeSupport' | 'lights' | 'warp';

export type SignalGroupState = Record<SignalGroupId, boolean>;

export const DEFAULT_SIGNAL_GROUPS: SignalGroupState = {
  thrusters: true,
  production: true,
  lifeSupport: true,
  lights: true,
  warp: true,
};

export const SIGNAL_GROUP_META: Record<
  SignalGroupId,
  { label: string; shortLabel: string; description: string; shedPriority: number }
> = {
  lights: {
    label: 'Iluminação & Sensores',
    shortLabel: 'Luzes',
    description: 'Lâmpadas de base/nave e iluminação auxiliar.',
    shedPriority: 1,
  },
  production: {
    label: 'Produção & Bancadas',
    shortLabel: 'Produção',
    description: 'Bancadas de fabricação, hidroponia e processadores.',
    shedPriority: 2,
  },
  warp: {
    label: 'Motor de Salto',
    shortLabel: 'Salto',
    description: 'Bobinas de salto interestelar em prontidão.',
    shedPriority: 3,
  },
  lifeSupport: {
    label: 'Suporte de Vida (O₂)',
    shortLabel: 'O₂ / Vida',
    description: 'Geradores de oxigênio e suporte ambiental.',
    shedPriority: 4,
  },
  thrusters: {
    label: 'Propulsores (Modo Economia)',
    shortLabel: 'Motores',
    description: 'Desligue em pouso ou órbita para zerar o consumo dos motores.',
    shedPriority: 5,
  },
};

export interface BlockEngineeringSpec {
  /** Structural or device mass in kilograms when installed on a grid */
  massKg: number;
  /** Mass in kg per item unit when stored inside cargo containers */
  cargoItemMassKg: number;
  /** Volume in liters (L) per item unit when stored inside cargo containers */
  cargoItemVolumeL: number;
  /** Additional cargo volume capacity (L) granted by this block */
  volumeCapacityL: number;
  /** CPU points consumed when installed */
  cpuCost: number;
  /** If this block is a CPU Extender, which tier it unlocks (2, 3 or 4) */
  cpuTier?: 2 | 3 | 4;
  /** Nominal steady power draw (kW) when active */
  powerDrawKw: number;
  /** Nominal continuous power generation capacity (kW) */
  powerOutputKw: number;
  /** Energy buffer capacity (kWh) added to the structure's capacitor bank */
  capacitorKwh: number;
  /** Propulsive thrust force (Newtons) before class multiplier */
  thrustN: number;
  /** Signal group controlling this block (for power/CPU standby toggling) */
  signalGroup?: SignalGroupId;
  /** Decorative or minimal structural block (zero CPU cost) */
  decorative?: boolean;
}

export interface GridClassRule {
  id: StructureClass;
  label: string;
  /** CPU point caps for T1 (Core), T2, T3, T4 */
  cpuLimits: Record<CpuTier, number>;
  /** Exact intact extenders required to unlock each tier */
  tierRequiredCount: Record<2 | 3 | 4, number>;
  /** Built-in emergency core generator output (kW) */
  corePowerKw: number;
  /** Built-in starter capacitor capacity (kWh) */
  coreCapacitorKwh: number;
  /** Base cargo volume capacity (L) before adding Cargo Pods/Extenders */
  baseVolumeL: number;
  /** Force multiplier applied to each thruster block for this class */
  thrusterForceMult: number;
  /** Whether flight/hover physics apply to this structure class */
  hasFlightPhysics: boolean;
  /** Dynamic thruster power draw (kW) per thruster under full 1g thrust */
  thrusterDynamicKw: number;
}

export const GRID_CLASS_RULES: Record<StructureClass, GridClassRule> = {
  BA: {
    id: 'BA',
    label: 'Base (BA)',
    cpuLimits: { 1: 4000, 2: 12000, 3: 28000, 4: 60000 },
    tierRequiredCount: { 2: 1, 3: 2, 4: 4 },
    corePowerKw: 12,
    coreCapacitorKwh: 30,
    baseVolumeL: 8000,
    thrusterForceMult: 0,
    hasFlightPhysics: false,
    thrusterDynamicKw: 0,
  },
  HV: {
    id: 'HV',
    label: 'Veículo Planador (HV)',
    cpuLimits: { 1: 2200, 2: 6000, 3: 14000, 4: 28000 },
    tierRequiredCount: { 2: 1, 3: 2, 4: 4 },
    corePowerKw: 35,
    coreCapacitorKwh: 14,
    baseVolumeL: 2400,
    thrusterForceMult: 1.0,
    hasFlightPhysics: true,
    thrusterDynamicKw: 8,
  },
  SV: {
    id: 'SV',
    label: 'Nave Pequena (SV)',
    cpuLimits: { 1: 3200, 2: 8500, 3: 18500, 4: 38000 },
    tierRequiredCount: { 2: 1, 3: 2, 4: 4 },
    corePowerKw: 60,
    coreCapacitorKwh: 26,
    baseVolumeL: 4800,
    thrusterForceMult: 1.85,
    hasFlightPhysics: true,
    thrusterDynamicKw: 14,
  },
  CV: {
    id: 'CV',
    label: 'Nave Capital (CV)',
    cpuLimits: { 1: 7800, 2: 22000, 3: 48000, 4: 96000 },
    tierRequiredCount: { 2: 1, 3: 2, 4: 4 },
    corePowerKw: 180,
    coreCapacitorKwh: 95,
    baseVolumeL: 16000,
    thrusterForceMult: 4.9,
    hasFlightPhysics: true,
    thrusterDynamicKw: 26,
  },
};

export interface GridSystemConfig {
  /** Toggle CPU enforcement on/off (casual vs hardcore) */
  cpuEnabled: boolean;
  /** Multiplier applied to CPU tier limits (e.g. 0.75 hardcore, 1.0 normal, 1.5 relaxed) */
  cpuLimitMult: number;
  /** Toggle Mass & Volume limits and gravity physics impact */
  massVolumeEnabled: boolean;
}

export const DEFAULT_GRID_SYSTEM_CONFIG: GridSystemConfig = {
  cpuEnabled: true,
  cpuLimitMult: 1.0,
  massVolumeEnabled: true,
};

/** Default fallback engineering spec for unknown/terrain blocks */
const DEFAULT_BLOCK_SPEC: BlockEngineeringSpec = {
  massKg: 140,
  cargoItemMassKg: 24,
  cargoItemVolumeL: 18,
  volumeCapacityL: 0,
  cpuCost: 8,
  powerDrawKw: 0,
  powerOutputKw: 0,
  capacitorKwh: 0,
  thrustN: 0,
};

/**
 * Data-driven per-block engineering specifications indexed by BlockId numeric value.
 * Matches BlockId enum in types.ts without creating circular imports.
 */
export const BLOCK_ENGINEERING_SPECS: Record<number, Partial<BlockEngineeringSpec>> = {
  // Terrain & raw ores (primarily cargo mass & volume when mined/hauled)
  1: { massKg: 120, cargoItemMassKg: 18, cargoItemVolumeL: 16, cpuCost: 0, decorative: true }, // REGOLITH
  2: { massKg: 220, cargoItemMassKg: 32, cargoItemVolumeL: 18, cpuCost: 0, decorative: true }, // ALIEN_ROCK
  3: { massKg: 340, cargoItemMassKg: 68, cargoItemVolumeL: 20, cpuCost: 0, decorative: true }, // TITANIUM_ORE
  4: { massKg: 210, cargoItemMassKg: 34, cargoItemVolumeL: 16, cpuCost: 0, decorative: true }, // ENERGY_CRYSTAL
  5: { massKg: 150, cargoItemMassKg: 22, cargoItemVolumeL: 22, cpuCost: 0, decorative: true }, // OXYGEN_ICE
  13: { massKg: 310, cargoItemMassKg: 54, cargoItemVolumeL: 20, cpuCost: 0, decorative: true }, // MAGMA_ROCK
  14: { massKg: 290, cargoItemMassKg: 48, cargoItemVolumeL: 20, cpuCost: 0, decorative: true }, // ASTEROID_STONE
  15: { massKg: 420, cargoItemMassKg: 82, cargoItemVolumeL: 20, cpuCost: 0, decorative: true }, // GOLD_ORE
  16: { massKg: 90, cargoItemMassKg: 12, cargoItemVolumeL: 18, cpuCost: 0, decorative: true }, // ALIEN_FLORA
  24: { massKg: 160, cargoItemMassKg: 28, cargoItemVolumeL: 24, cpuCost: 0, decorative: true }, // WATER
  25: { massKg: 190, cargoItemMassKg: 36, cargoItemVolumeL: 20, cpuCost: 0, decorative: true }, // COAL_ORE
  26: { massKg: 460, cargoItemMassKg: 95, cargoItemVolumeL: 22, cpuCost: 0, decorative: true }, // URANIUM_ORE
  33: { massKg: 130, cargoItemMassKg: 20, cargoItemVolumeL: 18, cpuCost: 0, decorative: true }, // FARMLAND

  // Base & Ship Structural Blocks
  6: { massKg: 185, cargoItemMassKg: 34, cargoItemVolumeL: 26, cpuCost: 12 }, // BASE_HULL
  7: { massKg: 110, cargoItemMassKg: 18, cargoItemVolumeL: 24, cpuCost: 0, decorative: true }, // SPACE_GLASS
  32: { massKg: 160, cargoItemMassKg: 28, cargoItemVolumeL: 26, cpuCost: 35 }, // SHIP_DOOR

  // Power Generation & Storage
  8: { massKg: 140, cargoItemMassKg: 26, cargoItemVolumeL: 32, cpuCost: 90, powerOutputKw: 14, capacitorKwh: 4 }, // SOLAR_PANEL
  27: { massKg: 240, cargoItemMassKg: 38, cargoItemVolumeL: 36, cpuCost: 130, powerDrawKw: 4, powerOutputKw: 18, signalGroup: 'production' }, // WATER_PUMP
  28: { massKg: 260, cargoItemMassKg: 42, cargoItemVolumeL: 40, cpuCost: 110, powerOutputKw: 22 }, // WIND_TURBINE
  29: { massKg: 420, cargoItemMassKg: 65, cargoItemVolumeL: 45, cpuCost: 180, powerOutputKw: 52 }, // COAL_GENERATOR
  30: { massKg: 950, cargoItemMassKg: 120, cargoItemVolumeL: 64, cpuCost: 650, powerOutputKw: 140, capacitorKwh: 18 }, // FISSION_REACTOR
  31: { massKg: 1450, cargoItemMassKg: 160, cargoItemVolumeL: 80, cpuCost: 1400, powerOutputKw: 350, capacitorKwh: 45 }, // FUSION_REACTOR
  42: { massKg: 320, cargoItemMassKg: 48, cargoItemVolumeL: 38, cpuCost: 140, powerDrawKw: 1, capacitorKwh: 65 }, // POWER_CAPACITOR

  // Life Support, Lighting, Crafting & Farming
  9: { massKg: 210, cargoItemMassKg: 35, cargoItemVolumeL: 34, cpuCost: 160, powerDrawKw: 6, signalGroup: 'lifeSupport' }, // O2_GENERATOR
  10: { massKg: 45, cargoItemMassKg: 8, cargoItemVolumeL: 12, cpuCost: 0, powerDrawKw: 2, signalGroup: 'lights', decorative: true }, // BASE_LAMP
  17: { massKg: 230, cargoItemMassKg: 36, cargoItemVolumeL: 38, cpuCost: 220, powerDrawKw: 8, signalGroup: 'production' }, // HYDROPONICS
  21: { massKg: 280, cargoItemMassKg: 44, cargoItemVolumeL: 42, cpuCost: 240, powerDrawKw: 5, signalGroup: 'production' }, // CRAFTING_BENCH
  22: { massKg: 180, cargoItemMassKg: 30, cargoItemVolumeL: 34, cpuCost: 90, volumeCapacityL: 2400 }, // STORAGE_CRATE
  34: { massKg: 60, cargoItemMassKg: 12, cargoItemVolumeL: 16, cpuCost: 40, powerDrawKw: 1, signalGroup: 'production' }, // SPRINKLER
  35: { massKg: 90, cargoItemMassKg: 16, cargoItemVolumeL: 18, cpuCost: 75, powerDrawKw: 2, signalGroup: 'production' }, // IRIDIUM_SPRINKLER
  36: { massKg: 55, cargoItemMassKg: 10, cargoItemVolumeL: 16, cpuCost: 0, decorative: true }, // SCARECROW
  37: { massKg: 130, cargoItemMassKg: 22, cargoItemVolumeL: 28, cpuCost: 30 }, // SHIPPING_BIN
  38: { massKg: 120, cargoItemMassKg: 20, cargoItemVolumeL: 24, cpuCost: 60, powerDrawKw: 2, signalGroup: 'production' }, // ARTISAN_KEG

  // Ship Cores, Propulsion, Warp & Cargo
  23: { massKg: 340, cargoItemMassKg: 55, cargoItemVolumeL: 46, cpuCost: 0, capacitorKwh: 8 }, // HOVER_CORE (T1 Core)
  11: { massKg: 480, cargoItemMassKg: 72, cargoItemVolumeL: 56, cpuCost: 0, capacitorKwh: 12 }, // SHIP_COCKPIT (T1 Core)
  18: { massKg: 1200, cargoItemMassKg: 140, cargoItemVolumeL: 85, cpuCost: 0, capacitorKwh: 32 }, // SHIP_CORE_LARGE (T1 Core)
  12: { massKg: 380, cargoItemMassKg: 58, cargoItemVolumeL: 44, cpuCost: 320, powerDrawKw: 4, thrustN: 95000, signalGroup: 'thrusters' }, // SHIP_THRUSTER
  19: { massKg: 980, cargoItemMassKg: 115, cargoItemVolumeL: 72, cpuCost: 1150, powerDrawKw: 24, signalGroup: 'warp' }, // JUMP_DRIVE
  20: { massKg: 260, cargoItemMassKg: 42, cargoItemVolumeL: 40, cpuCost: 140, volumeCapacityL: 3200 }, // CARGO_POD
  43: { massKg: 190, cargoItemMassKg: 32, cargoItemVolumeL: 34, cpuCost: 85, volumeCapacityL: 4500 }, // CARGO_EXTENDER

  // CPU Tier Extenders (T2, T3, T4)
  39: { massKg: 260, cargoItemMassKg: 40, cargoItemVolumeL: 32, cpuCost: 0, cpuTier: 2, powerDrawKw: 4 }, // CPU_EXTENDER_T2
  40: { massKg: 420, cargoItemMassKg: 62, cargoItemVolumeL: 42, cpuCost: 0, cpuTier: 3, powerDrawKw: 10 }, // CPU_EXTENDER_T3
  41: { massKg: 680, cargoItemMassKg: 90, cargoItemVolumeL: 56, cpuCost: 0, cpuTier: 4, powerDrawKw: 22 }, // CPU_EXTENDER_T4

  // Clone Chamber (BA & CV Respawn Point)
  44: { massKg: 320, cargoItemMassKg: 48, cargoItemVolumeL: 42, cpuCost: 260, powerDrawKw: 10, signalGroup: 'lifeSupport' }, // CLONE_CHAMBER
};

export function getBlockEngineeringSpec(blockId: number): BlockEngineeringSpec {
  const partial = BLOCK_ENGINEERING_SPECS[blockId];
  if (!partial) return DEFAULT_BLOCK_SPEC;
  return {
    massKg: partial.massKg ?? DEFAULT_BLOCK_SPEC.massKg,
    cargoItemMassKg: partial.cargoItemMassKg ?? DEFAULT_BLOCK_SPEC.cargoItemMassKg,
    cargoItemVolumeL: partial.cargoItemVolumeL ?? DEFAULT_BLOCK_SPEC.cargoItemVolumeL,
    volumeCapacityL: partial.volumeCapacityL ?? 0,
    cpuCost: partial.cpuCost ?? DEFAULT_BLOCK_SPEC.cpuCost,
    cpuTier: partial.cpuTier,
    powerDrawKw: partial.powerDrawKw ?? 0,
    powerOutputKw: partial.powerOutputKw ?? 0,
    capacitorKwh: partial.capacitorKwh ?? 0,
    thrustN: partial.thrustN ?? 0,
    signalGroup: partial.signalGroup,
    decorative: partial.decorative,
  };
}

export function shipClassToStructureClass(shipClass: 'hover' | 'small' | 'large'): 'HV' | 'SV' | 'CV' {
  if (shipClass === 'hover') return 'HV';
  if (shipClass === 'large') return 'CV';
  return 'SV';
}

/**
 * Convert AstroVox planet.gravity (where 15.0 ≈ 0.66g) into real m/s² (9.81 m/s² at 1.0g).
 * In zero-G orbit, pass isOrbit = true to return 0 m/s².
 */
export function planetGravityToMps2(planetGravity: number, isOrbit = false): number {
  if (isOrbit) return 0;
  const gFactor = Math.max(0, planetGravity / 22.7272727);
  return gFactor * 9.81;
}

export interface CpuTierResolution {
  activeTier: CpuTier;
  installedHighestTier: CpuTier;
  fallbackActive: boolean;
  extendersIntact: Record<2 | 3 | 4, number>;
  extendersRequired: Record<2 | 3 | 4, number>;
  cpuLimit: number;
}

/**
 * Resolves active CPU tier with Empyrion-style combat fallback:
 * - T1 is always unlocked by the Core.
 * - Higher tiers unlock as soon as intact extenders of that tier >= required count,
 *   without requiring lower tiers to be duplicated.
 * - If an active tier loses an extender in combat, it automatically falls back to
 *   the highest still-intact tier (or T1 if none remain complete).
 */
export function resolveCpuTier(
  structureClass: StructureClass,
  extendersIntact: Partial<Record<2 | 3 | 4, number>>,
  cpuLimitMult = 1.0,
): CpuTierResolution {
  const rule = GRID_CLASS_RULES[structureClass];
  const counts: Record<2 | 3 | 4, number> = {
    2: Math.max(0, Math.floor(extendersIntact[2] ?? 0)),
    3: Math.max(0, Math.floor(extendersIntact[3] ?? 0)),
    4: Math.max(0, Math.floor(extendersIntact[4] ?? 0)),
  };

  let installedHighestTier: CpuTier = 1;
  if (counts[4] > 0) installedHighestTier = 4;
  else if (counts[3] > 0) installedHighestTier = 3;
  else if (counts[2] > 0) installedHighestTier = 2;

  let activeTier: CpuTier = 1;
  for (const tier of [4, 3, 2] as const) {
    if (counts[tier] >= rule.tierRequiredCount[tier]) {
      activeTier = tier;
      break;
    }
  }

  const mult = Math.max(0.25, Math.min(4.0, cpuLimitMult));
  const cpuLimit = Math.round(rule.cpuLimits[activeTier] * mult);

  return {
    activeTier,
    installedHighestTier,
    fallbackActive: installedHighestTier > activeTier,
    extendersIntact: counts,
    extendersRequired: { ...rule.tierRequiredCount },
    cpuLimit,
  };
}

/**
 * Soft-cap CPU efficiency curve:
 * - Returns 1.0 when CPU is disabled or cpuUsed <= cpuLimit.
 * - Smoothly degrades down to a 0.25 (25%) operational floor when overloaded,
 *   never instantly bricking the structure.
 */
export function computeCpuEfficiency(
  cpuUsed: number,
  cpuLimit: number,
  cpuEnabled: boolean,
): number {
  if (!cpuEnabled) return 1.0;
  if (cpuUsed <= cpuLimit) return 1.0;
  const safeLimit = Math.max(1, cpuLimit);
  const overloadRatio = (cpuUsed - safeLimit) / safeLimit;
  return Math.max(0.25, Math.min(1.0, 1 / (1 + overloadRatio * 1.15)));
}

export interface PowerEvaluation {
  demandKw: number;
  capacityKw: number;
  loadRatio: number;
  state: PowerLoadState;
  capacitorDischargeKw: number;
  netChargeKw: number;
  thrustPowerMult: number;
  devicePowerMult: number;
  shedGroups: SignalGroupId[];
}

/**
 * Evaluates power load state (Normal / Redline / Blackout), capacitor surge buffering,
 * progressive overload penalties, and automatic priority subsystem shedding.
 */
export function computePowerState(
  demandKw: number,
  capacityKw: number,
  batteryKwh: number,
  maxBatteryKwh: number,
): PowerEvaluation {
  const safeDemand = Math.max(0, demandKw);
  const safeCap = Math.max(0, capacityKw);
  const safeBat = Math.max(0, batteryKwh);
  // Capacitors can discharge up to 3.0 kW per kWh of bank size (short surge support)
  const maxSurgeKw = safeBat > 0.05 ? Math.max(12, maxBatteryKwh * 1.6) : 0;
  const loadRatio = safeCap > 0 ? safeDemand / safeCap : safeDemand > 0 ? 9.99 : 0;

  if (safeDemand <= safeCap) {
    return {
      demandKw: safeDemand,
      capacityKw: safeCap,
      loadRatio,
      state: 'normal',
      capacitorDischargeKw: 0,
      netChargeKw: safeCap - safeDemand,
      thrustPowerMult: 1.0,
      devicePowerMult: 1.0,
      shedGroups: [],
    };
  }

  const deficitKw = safeDemand - safeCap;

  // Complete blackout when no generation and capacitor is depleted (or extreme unbuffered overload)
  if ((safeCap <= 0.01 && safeBat <= 0.05) || (loadRatio >= 2.25 && safeBat <= 0.05)) {
    return {
      demandKw: safeDemand,
      capacityKw: safeCap,
      loadRatio,
      state: 'blackout',
      capacitorDischargeKw: 0,
      netChargeKw: 0,
      thrustPowerMult: 0.14,
      devicePowerMult: 0,
      shedGroups: ['lights', 'production', 'warp', 'lifeSupport'],
    };
  }

  // Redline / Overloaded state: capacitors buffer part of the deficit, progressive degradation applies
  const capacitorAssist = Math.min(deficitKw, maxSurgeKw);
  const unbufferedDeficit = Math.max(0, deficitKw - capacitorAssist);
  const effectiveLoadRatio =
    safeCap + capacitorAssist > 0 ? safeDemand / (safeCap + capacitorAssist) : loadRatio;
  const overload = Math.max(0, loadRatio - 1.0);
  const unbufferedPenalty =
    safeCap > 0 ? unbufferedDeficit / safeCap : unbufferedDeficit > 0 ? 1.5 : 0;

  const thrustPowerMult = Math.max(
    0.28,
    Math.min(1.0, 1 / (1 + overload * 0.65 + unbufferedPenalty * 0.95)),
  );
  const devicePowerMult = Math.max(
    0.22,
    Math.min(1.0, 1 / (1 + overload * 0.8 + unbufferedPenalty * 1.1)),
  );

  const shedGroups: SignalGroupId[] = [];
  if (effectiveLoadRatio > 1.15 || (loadRatio > 1.35 && safeBat <= 0.05)) shedGroups.push('lights');
  if (effectiveLoadRatio > 1.35 || (loadRatio > 1.6 && safeBat <= 0.05)) shedGroups.push('production');
  if (effectiveLoadRatio > 1.55 || (loadRatio > 1.85 && safeBat <= 0.05)) shedGroups.push('warp');

  return {
    demandKw: safeDemand,
    capacityKw: safeCap,
    loadRatio,
    state: 'redline',
    capacitorDischargeKw: capacitorAssist,
    netChargeKw: -capacitorAssist,
    thrustPowerMult,
    devicePowerMult,
    shedGroups,
  };
}

export interface GridComputationInput {
  structureClass: StructureClass;
  /** Map of blockId -> intact count on this grid */
  blockCounts: Record<number, number>;
  /** Optional damaged/destroyed CPU extenders removed in combat (for telemetry display) */
  damagedExtenders?: Partial<Record<2 | 3 | 4, number>>;
  /** Cargo inventory (blockId -> item count) */
  cargo?: Record<number, number>;
  /** Optional extra cargo mass from ammo / fuel cells / consumables (kg) */
  extraCargoMassKg?: number;
  /** Optional extra cargo volume (L) */
  extraCargoVolumeL?: number;
  /** Actual currently generated external power capacity (kW) from reactors/solar/wind/hydro (excluding core) */
  generatedPowerKw: number;
  /** Current capacitor charge (kWh) */
  batteryKwh: number;
  /** Local gravitational acceleration (m/s²; 0 in orbit) */
  gravityMps2: number;
  /** Current normalized thrust throttle [0..1] for dynamic thruster power load */
  thrustActivity?: number;
  /** Signal group switches (default all enabled) */
  signalGroups?: Partial<SignalGroupState>;
  /** Difficulty / server rules config */
  config?: Partial<GridSystemConfig>;
  /** Whether the structure has available thruster fuel */
  hasFuel?: boolean;
}

export interface GridStats {
  structureClass: StructureClass;
  classLabel: string;

  // --- CPU ---
  cpuEnabled: boolean;
  cpuUsed: number;
  cpuLimit: number;
  cpuRatio: number;
  cpuTier: CpuTier;
  installedHighestTier: CpuTier;
  cpuFallbackActive: boolean;
  efficiencyCPU: number;
  extendersIntact: Record<2 | 3 | 4, number>;
  extendersRequired: Record<2 | 3 | 4, number>;

  // --- Energy ---
  powerCapacityKw: number;
  powerDemandKw: number;
  baseDemandKw: number;
  dynamicThrusterKw: number;
  powerLoadRatio: number;
  powerState: PowerLoadState;
  batteryKwh: number;
  maxBatteryKwh: number;
  capacitorDischargeKw: number;
  netChargeKw: number;
  thrustPowerMult: number;
  devicePowerMult: number;
  signalGroups: SignalGroupState;
  shedGroups: SignalGroupId[];
  economyModeActive: boolean;

  // --- Mass & Volume ---
  massVolumeEnabled: boolean;
  structuralMassKg: number;
  cargoMassKg: number;
  totalMassKg: number;
  cargoVolumeUsedL: number;
  cargoVolumeMaxL: number;
  cargoVolumeRatio: number;

  // --- Propulsion & Gravity Physics ---
  gravityMps2: number;
  gravityG: number;
  thrusterCount: number;
  nominalThrustN: number;
  effectiveThrustN: number;
  weightN: number;
  /** Effective vertical Thrust-to-Weight Ratio (Infinity in 0g orbit when thrust > 0) */
  thrustToWeightRatio: number;
  /** Whether vessel can overcome local gravity for vertical lift-off */
  canLiftOff: boolean;
  /** Final multiplier for horizontal acceleration & cruise speed [0.18..1.35] */
  accelMult: number;
  /** Final multiplier for vertical climb speed [0..1.3] */
  climbMult: number;
  /** Final multiplier for braking/damping responsiveness [0.35..1.15] */
  brakingMult: number;
  /** HV-specific hover height & stability multiplier [0.3..1.0] */
  hoverHeightMult: number;
  /** Final production / constructor speed multiplier [0.22..1.0] */
  productionSpeedMult: number;

  // --- Diagnostics / Bottlenecks ---
  bottlenecks: string[];
  primaryBottleneck: string | null;
}

/**
 * Computes complete, deterministic engineering statistics for a BA, HV, SV, or CV structure.
 */
export function computeGridStats(input: GridComputationInput): GridStats {
  const rule = GRID_CLASS_RULES[input.structureClass];
  const cfg: GridSystemConfig = {
    cpuEnabled: input.config?.cpuEnabled ?? DEFAULT_GRID_SYSTEM_CONFIG.cpuEnabled,
    cpuLimitMult: input.config?.cpuLimitMult ?? DEFAULT_GRID_SYSTEM_CONFIG.cpuLimitMult,
    massVolumeEnabled: input.config?.massVolumeEnabled ?? DEFAULT_GRID_SYSTEM_CONFIG.massVolumeEnabled,
  };
  const signals: SignalGroupState = {
    thrusters: input.signalGroups?.thrusters ?? true,
    production: input.signalGroups?.production ?? true,
    lifeSupport: input.signalGroups?.lifeSupport ?? true,
    lights: input.signalGroups?.lights ?? true,
    warp: input.signalGroups?.warp ?? true,
  };

  let structuralMassKg = 0;
  let cpuUsed = 0;
  let baseDemandKw = 0;
  let maxBatteryKwh = rule.coreCapacitorKwh;
  let cargoVolumeMaxL = rule.baseVolumeL;
  let thrusterCount = 0;
  let rawThrustN = 0;

  const extendersIntact: Record<2 | 3 | 4, number> = { 2: 0, 3: 0, 4: 0 };

  for (const [blockIdStr, rawCount] of Object.entries(input.blockCounts)) {
    const count = Math.max(0, Math.floor(rawCount || 0));
    if (count <= 0) continue;
    const blockId = Number(blockIdStr);
    const spec = getBlockEngineeringSpec(blockId);

    structuralMassKg += spec.massKg * count;
    maxBatteryKwh += spec.capacitorKwh * count;
    cargoVolumeMaxL += spec.volumeCapacityL * count;

    if (spec.cpuTier) {
      extendersIntact[spec.cpuTier] += count;
    }

    const groupEnabled = spec.signalGroup ? signals[spec.signalGroup] : true;

    // Turning off a signal group puts devices into standby: saves power AND cuts standby CPU draw by 60%
    if (spec.cpuCost > 0) {
      cpuUsed += spec.cpuCost * count * (groupEnabled ? 1.0 : 0.4);
    }

    if (spec.powerDrawKw > 0 && groupEnabled) {
      baseDemandKw += spec.powerDrawKw * count;
    }

    if (spec.thrustN > 0) {
      thrusterCount += count;
      rawThrustN += spec.thrustN * count;
    }
  }

  cpuUsed = Math.round(cpuUsed);

  // Cargo mass & volume
  let cargoMassKg = Math.max(0, input.extraCargoMassKg ?? 0);
  let cargoVolumeUsedL = Math.max(0, input.extraCargoVolumeL ?? 0);
  if (input.cargo) {
    for (const [blockIdStr, rawQty] of Object.entries(input.cargo)) {
      const qty = Math.max(0, Math.floor(rawQty || 0));
      if (qty <= 0) continue;
      const spec = getBlockEngineeringSpec(Number(blockIdStr));
      cargoMassKg += spec.cargoItemMassKg * qty;
      cargoVolumeUsedL += spec.cargoItemVolumeL * qty;
    }
  }

  const totalMassKg = Math.max(100, structuralMassKg + (cfg.massVolumeEnabled ? cargoMassKg : 0));
  const cargoVolumeRatio = cargoVolumeMaxL > 0 ? cargoVolumeUsedL / cargoVolumeMaxL : 0;

  // CPU Tier Resolution & Efficiency
  const cpuRes = resolveCpuTier(input.structureClass, extendersIntact, cfg.cpuLimitMult);
  const efficiencyCPU = computeCpuEfficiency(cpuUsed, cpuRes.cpuLimit, cfg.cpuEnabled);
  const cpuRatio = cpuRes.cpuLimit > 0 ? cpuUsed / cpuRes.cpuLimit : 0;

  // Dynamic Thruster Energy Demand (higher in high gravity & under thrust; zero in economy mode!)
  const gravityMps2 = Math.max(0, input.gravityMps2);
  const gravityG = gravityMps2 / 9.81;
  const thrustActivity = Math.max(0, Math.min(1.35, input.thrustActivity ?? 0));
  const economyModeActive = rule.hasFlightPhysics && !signals.thrusters;

  let dynamicThrusterKw = 0;
  if (rule.hasFlightPhysics && signals.thrusters && thrusterCount > 0) {
    const gravityLoadFactor = gravityG > 0.02 ? 0.35 + gravityG * 0.65 : 0.25;
    dynamicThrusterKw = Math.round(
      thrusterCount * rule.thrusterDynamicKw * thrustActivity * gravityLoadFactor * (1 / Math.max(0.45, efficiencyCPU)),
    );
  }

  // Power Capacity & Load State
  const powerCapacityKw = Math.max(0, Math.round(rule.corePowerKw + Math.max(0, input.generatedPowerKw)));
  const powerDemandKw = Math.max(0, Math.round(baseDemandKw + dynamicThrusterKw));
  const clampedBattery = Math.max(0, Math.min(maxBatteryKwh, input.batteryKwh));
  const powerEval = computePowerState(powerDemandKw, powerCapacityKw, clampedBattery, maxBatteryKwh);

  // Thrust, Gravity Weight & TWR
  const nominalThrustN = rawThrustN * rule.thrusterForceMult;
  const hasFuel = input.hasFuel ?? true;
  const combinedThrustFactor =
    economyModeActive || !hasFuel
      ? 0
      : efficiencyCPU * powerEval.thrustPowerMult;
  const effectiveThrustN = nominalThrustN * combinedThrustFactor;
  const weightN = totalMassKg * gravityMps2;

  let thrustToWeightRatio = 99;
  if (!rule.hasFlightPhysics) {
    thrustToWeightRatio = 0;
  } else if (gravityMps2 <= 0.01) {
    thrustToWeightRatio = effectiveThrustN > 0 ? 99 : 0;
  } else {
    thrustToWeightRatio = weightN > 0 ? effectiveThrustN / weightN : 99;
  }

  let canLiftOff = !rule.hasFlightPhysics ? false : true;
  let accelMult = 1.0;
  let climbMult = 1.0;
  let brakingMult = 1.0;
  let hoverHeightMult = 1.0;

  if (rule.hasFlightPhysics) {
    if (economyModeActive || !hasFuel) {
      canLiftOff = false;
      accelMult = 0;
      climbMult = 0;
      brakingMult = 0.65;
      hoverHeightMult = 0;
    } else if (!cfg.massVolumeEnabled) {
      // Mass/Volume disabled: only CPU & Power affect ship handling
      canLiftOff = combinedThrustFactor >= 0.25;
      accelMult = Math.max(0.3, combinedThrustFactor);
      climbMult = Math.max(0.25, combinedThrustFactor);
      brakingMult = Math.max(0.45, combinedThrustFactor);
      hoverHeightMult = Math.max(0.4, combinedThrustFactor);
    } else if (gravityMps2 <= 0.01) {
      // Zero-G Orbit: mass affects inertia (acceleration & braking distance), always liftable
      const accelMps2 = effectiveThrustN / totalMassKg; // e.g. 25 m/s² light, 6 m/s² heavy
      const inertiaFactor = Math.max(0.32, Math.min(1.25, accelMps2 / 22));
      canLiftOff = true;
      accelMult = Math.max(0.28, Math.min(1.25, inertiaFactor * 0.7 + combinedThrustFactor * 0.35));
      climbMult = accelMult;
      brakingMult = Math.max(0.35, Math.min(1.15, inertiaFactor));
      hoverHeightMult = 1.0;
    } else {
      // Planetary Gravity Physics
      if (input.structureClass === 'HV') {
        // HV hover pads degrade height, stability & speed smoothly as TWR drops
        canLiftOff = thrustToWeightRatio >= 0.72;
        hoverHeightMult = Math.max(0.25, Math.min(1.0, (thrustToWeightRatio - 0.35) / 0.85));
        accelMult = Math.max(0.25, Math.min(1.22, Math.pow(Math.min(2.2, thrustToWeightRatio) / 1.35, 0.55) * combinedThrustFactor));
        climbMult = hoverHeightMult;
        brakingMult = Math.max(0.38, Math.min(1.12, thrustToWeightRatio / 1.4));
      } else {
        // SV / CV: vertical lift requires TWR >= 1.0; severe control/climb loss if TWR < 1.0
        canLiftOff = thrustToWeightRatio >= 1.0;
        if (thrustToWeightRatio < 1.0) {
          climbMult = 0; // Cannot gain altitude against gravity!
          accelMult = Math.max(0.18, thrustToWeightRatio * 0.45 * combinedThrustFactor);
          brakingMult = Math.max(0.32, thrustToWeightRatio * 0.5);
        } else {
          const excessTwr = thrustToWeightRatio - 1.0; // 0.0 right at limit, 1.0 at TWR 2.0
          climbMult = Math.max(0.22, Math.min(1.25, 0.25 + Math.min(1.0, excessTwr * 0.75)));
          accelMult = Math.max(0.35, Math.min(1.25, (0.45 + Math.min(0.8, excessTwr * 0.45)) * Math.max(0.55, combinedThrustFactor)));
          brakingMult = Math.max(0.42, Math.min(1.15, 0.45 + Math.min(0.7, excessTwr * 0.42)));
        }
      }
    }
  }

  const productionActive = signals.production && !powerEval.shedGroups.includes('production');
  const productionSpeedMult = productionActive
    ? Math.max(0.22, efficiencyCPU * powerEval.devicePowerMult)
    : 0;

  // Build crisp diagnostic bottlenecks for UI Control Panel
  const bottlenecks: string[] = [];
  if (economyModeActive) {
    bottlenecks.push('Motores em Economia (Desligados)');
  }
  if (powerEval.state === 'blackout') {
    bottlenecks.push('Sem Energia (Blackout)');
  } else if (powerEval.state === 'redline') {
    bottlenecks.push(`Energia em Redline (${Math.round(powerEval.loadRatio * 100)}%)`);
  }
  if (cfg.cpuEnabled && efficiencyCPU < 0.995) {
    const fb = cpuRes.fallbackActive ? ` · Fallback T${cpuRes.installedHighestTier}→T${cpuRes.activeTier}` : '';
    bottlenecks.push(`CPU T${cpuRes.activeTier} (${Math.round(efficiencyCPU * 100)}%${fb})`);
  } else if (cfg.cpuEnabled && cpuRes.fallbackActive) {
    bottlenecks.push(`Extensor CPU T${cpuRes.installedHighestTier} incompleto (T${cpuRes.activeTier})`);
  }
  if (rule.hasFlightPhysics && cfg.massVolumeEnabled && !economyModeActive && hasFuel && gravityMps2 > 0.01) {
    if (input.structureClass === 'HV' && thrustToWeightRatio < 1.1) {
      bottlenecks.push(`Empuxo Hover Baixo (TWR ${thrustToWeightRatio.toFixed(2)})`);
    } else if (input.structureClass !== 'HV' && thrustToWeightRatio < 1.0) {
      bottlenecks.push(`Empuxo Vertical Insuficiente (TWR ${thrustToWeightRatio.toFixed(2)})`);
    } else if (input.structureClass !== 'HV' && thrustToWeightRatio < 1.25) {
      bottlenecks.push(`Carga Pesada p/ ${gravityG.toFixed(2)}g (TWR ${thrustToWeightRatio.toFixed(2)})`);
    }
  }
  if (cfg.massVolumeEnabled && cargoVolumeRatio > 1.0) {
    bottlenecks.push(`Volume de Carga Excedido (${Math.round(cargoVolumeRatio * 100)}%)`);
  }

  return {
    structureClass: input.structureClass,
    classLabel: rule.label,
    cpuEnabled: cfg.cpuEnabled,
    cpuUsed,
    cpuLimit: cpuRes.cpuLimit,
    cpuRatio,
    cpuTier: cpuRes.activeTier,
    installedHighestTier: cpuRes.installedHighestTier,
    cpuFallbackActive: cpuRes.fallbackActive,
    efficiencyCPU,
    extendersIntact: cpuRes.extendersIntact,
    extendersRequired: cpuRes.extendersRequired,
    powerCapacityKw,
    powerDemandKw,
    baseDemandKw: Math.round(baseDemandKw),
    dynamicThrusterKw,
    powerLoadRatio: powerEval.loadRatio,
    powerState: powerEval.state,
    batteryKwh: Number(clampedBattery.toFixed(2)),
    maxBatteryKwh: Number(maxBatteryKwh.toFixed(1)),
    capacitorDischargeKw: Math.round(powerEval.capacitorDischargeKw),
    netChargeKw: Math.round(powerEval.netChargeKw),
    thrustPowerMult: powerEval.thrustPowerMult,
    devicePowerMult: powerEval.devicePowerMult,
    signalGroups: signals,
    shedGroups: powerEval.shedGroups,
    economyModeActive,
    massVolumeEnabled: cfg.massVolumeEnabled,
    structuralMassKg: Math.round(structuralMassKg),
    cargoMassKg: Math.round(cargoMassKg),
    totalMassKg: Math.round(totalMassKg),
    cargoVolumeUsedL: Math.round(cargoVolumeUsedL),
    cargoVolumeMaxL: Math.round(cargoVolumeMaxL),
    cargoVolumeRatio,
    gravityMps2: Number(gravityMps2.toFixed(2)),
    gravityG: Number(gravityG.toFixed(2)),
    thrusterCount,
    nominalThrustN: Math.round(nominalThrustN),
    effectiveThrustN: Math.round(effectiveThrustN),
    weightN: Math.round(weightN),
    thrustToWeightRatio: Number(Math.min(99, thrustToWeightRatio).toFixed(2)),
    canLiftOff,
    accelMult: Number(accelMult.toFixed(3)),
    climbMult: Number(climbMult.toFixed(3)),
    brakingMult: Number(brakingMult.toFixed(3)),
    hoverHeightMult: Number(hoverHeightMult.toFixed(3)),
    productionSpeedMult: Number(productionSpeedMult.toFixed(3)),
    bottlenecks,
    primaryBottleneck: bottlenecks.length > 0 ? bottlenecks[0] : null,
  };
}

/**
 * Helper to tally block counts from a voxel array (e.g., ModularShipData.blocks).
 */
export function tallyVoxelBlocks(voxels: ReadonlyArray<{ block: number }>): Record<number, number> {
  const counts: Record<number, number> = {};
  for (let i = 0; i < voxels.length; i++) {
    const b = voxels[i].block;
    counts[b] = (counts[b] || 0) + 1;
  }
  return counts;
}

/**
 * Event-driven incremental cache with cargo debounce so GridStats are never recomputed
 * blindly every frame on large CVs or bases.
 */
export class GridStatsCache {
  private cached: GridStats | null = null;
  private structureDirty = true;
  private cargoDirty = false;
  private cargoDirtySinceMs = 0;
  private lastContextKey = '';
  private readonly cargoDebounceMs: number;

  constructor(cargoDebounceMs = 160) {
    this.cargoDebounceMs = cargoDebounceMs;
  }

  public markStructureDirty() {
    this.structureDirty = true;
  }

  public markCargoDirty(nowMs: number, immediate = false) {
    if (immediate) {
      this.structureDirty = true;
      this.cargoDirty = false;
      return;
    }
    if (!this.cargoDirty) {
      this.cargoDirty = true;
      this.cargoDirtySinceMs = nowMs;
    }
  }

  public invalidate() {
    this.cached = null;
    this.structureDirty = true;
    this.cargoDirty = false;
  }

  public getOrCompute(
    nowMs: number,
    contextKey: string,
    computeFn: () => GridStats,
  ): GridStats {
    const cargoReady = this.cargoDirty && nowMs - this.cargoDirtySinceMs >= this.cargoDebounceMs;
    if (!this.cached || this.structureDirty || cargoReady || contextKey !== this.lastContextKey) {
      this.cached = computeFn();
      this.structureDirty = false;
      if (cargoReady) this.cargoDirty = false;
      this.lastContextKey = contextKey;
    }
    return this.cached;
  }
}

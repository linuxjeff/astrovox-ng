export type StarSystemId = 'kepler_sys' | 'cygnus_sys';
export type PlanetId = 'kepler' | 'gliese' | 'vespera' | 'aether' | 'kronos' | 'nyx';
export type QualityPreset = 'low' | 'medium' | 'high';
export type GamePhase = 'title' | 'intro' | 'playing' | 'paused' | 'gameover';
export type GameMode = 'survival' | 'creative';
export type DifficultyLevel = 'light' | 'balanced' | 'hard';
export type ActiveToolMode = 'miner' | 'weapon';
export type MarkerIconType = 'pin' | 'base' | 'ore' | 'danger';
export type ShipClass = 'hover' | 'small' | 'large';
export type PlayfieldType = 'planet' | 'orbit';
export type EnemyArchetype = 'zirax_drone' | 'zirax_trooper' | 'zirax_mech' | 'zirax_space_drone';
export type VendorHubKind = 'village' | 'orbital';

export const DEFAULT_DAY_CYCLE_MINUTES = 24;
export const DAY_CYCLE_PRESETS = [6, 12, 24, 48] as const;

export const DIFFICULTY_SETTINGS: Record<
  DifficultyLevel,
  {
    id: DifficultyLevel;
    label: string;
    description: string;
    tombDurationMs: number | null; // null = para sempre
    tombLabel: string;
    damageMult: number;
    drainMult: number;
  }
> = {
  light: {
    id: 'light',
    label: 'Leve',
    description: 'Dano e consumo reduzidos. Túmulo Tecnológico fica para sempre.',
    tombDurationMs: null,
    tombLabel: 'Permanente',
    damageMult: 0.72,
    drainMult: 0.75,
  },
  balanced: {
    id: 'balanced',
    label: 'Equilibrado',
    description: 'Experiência padrão de sobrevivência. Túmulo Tecnológico fica para sempre.',
    tombDurationMs: null,
    tombLabel: 'Permanente',
    damageMult: 1.0,
    drainMult: 1.0,
  },
  hard: {
    id: 'hard',
    label: 'Alto',
    description: 'Sobrevivência intensa. Túmulo Tecnológico dura 24 minutos após a morte.',
    tombDurationMs: 24 * 60 * 1000,
    tombLabel: 'Expira em 24 min',
    damageMult: 1.35,
    drainMult: 1.25,
  },
};

export const ANGELITA_XP_VALUE = 35;

export function xpRequiredForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 60;
}

export function getLevelRankTitle(level: number): string {
  if (level >= 12) return 'Arquiteto Estelar';
  if (level >= 9) return 'Comandante de Frota';
  if (level >= 6) return 'Pioneiro Galáctico';
  if (level >= 3) return 'Explorador Orbital';
  return 'Cadete Planetário';
}

export function getLevelBonuses(level: number): {
  maxHealth: number;
  bonusOxygen: number;
  miningSpeedMult: number;
  weaponDamageMult: number;
} {
  const lvl = Math.max(1, level);
  return {
    maxHealth: 100 + (lvl - 1) * 10,
    bonusOxygen: (lvl - 1) * 8,
    miningSpeedMult: 1 + (lvl - 1) * 0.05,
    weaponDamageMult: 1 + (lvl - 1) * 0.08,
  };
}

export interface TechTombData {
  id: string;
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  createdAt: number;
  expiresAt: number | null; // null = permanent (Leve/Equilibrado), timestamp = 24 min (Alto)
  slots?: InventorySlot[]; // Full Minecraft-style slot snapshot (includes blocks, consumables & Angelitas)
  inventory: Record<number, number>;
  waterCount: number;
  foodCount: number;
  ammoCount: number;
  energyCellCount: number;
  orbitalFuelCells: number;
  jumpFuelCells: number;
  angelitas: number;
  credits: number;
}

export interface TechTombHud {
  id: string;
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  totalItems: number;
  angelitas: number;
  expiresAt: number | null;
  remainingMs: number | null;
  distance: number;
}

export const PLANET_VILLAGES: Record<PlanetId, { name: string; x: number; z: number }> = {
  kepler: { name: 'Entreposto Polaris Akua', x: -38, z: -28 },
  gliese: { name: 'Vila Termal Polaris Ningues', x: 34, z: -32 },
  vespera: { name: 'Posto Avançado Talon Masperon', x: -34, z: 36 },
  aether: { name: 'Colônia Comercial Omicron', x: 36, z: 28 },
  kronos: { name: 'Refinaria Polaris Skillon', x: -40, z: -26 },
  nyx: { name: 'Refúgio Orbital Oscutune', x: 32, z: -36 },
};

export const ORBITAL_STATION_POS = {
  x: 0,
  y: 12,
  z: -58,
  name: 'Estação Orbital Polaris',
} as const;

export const BlockId = {
  AIR: 0,
  REGOLITH: 1,
  ALIEN_ROCK: 2,
  TITANIUM_ORE: 3,
  ENERGY_CRYSTAL: 4,
  OXYGEN_ICE: 5,
  BASE_HULL: 6,
  SPACE_GLASS: 7,
  SOLAR_PANEL: 8,
  O2_GENERATOR: 9,
  BASE_LAMP: 10,
  SHIP_COCKPIT: 11, // Cabine de Nave Pequena
  SHIP_THRUSTER: 12, // Motor Comum (voo planetário e orbital)
  MAGMA_ROCK: 13,
  ASTEROID_STONE: 14,
  GOLD_ORE: 15,
  ALIEN_FLORA: 16,
  HYDROPONICS: 17,
  SHIP_CORE_LARGE: 18, // Ponte de Nave Grande
  JUMP_DRIVE: 19, // Motor de Salto (saltos planetários e interestelares)
  CARGO_POD: 20, // Módulo de Carga (expande capacidade da nave)
  CRAFTING_BENCH: 21, // Bancada de Fabricação (obrigatória para itens não-essenciais)
  STORAGE_CRATE: 22, // Baú de Armazenamento de Base (27 slots persistentes)
  HOVER_CORE: 23, // Núcleo de Veículo Planador (HV — exploração planetária de superfície)
} as const;

export type BlockIdValue = (typeof BlockId)[keyof typeof BlockId];

export const HOTBAR_SIZE = 9;
export const INVENTORY_SIZE = 36; // 0..8 = Hotbar, 9..35 = Mochila (3x9)
export const STORAGE_SLOT_COUNT = 27; // 3x9 Base Storage Container
export const MAX_STACK_SIZE = 64;

export type SpecialItemId =
  | 'angelita'
  | 'water'
  | 'food'
  | 'ammo'
  | 'energy_cell'
  | 'orbital_fuel'
  | 'jump_fuel';

export type InventoryItemId = `block:${BlockIdValue}` | `item:${SpecialItemId}`;

export interface InventorySlot {
  itemId: InventoryItemId;
  count: number;
}

export type MaybeInventorySlot = InventorySlot | null;

export interface StorageContainerData {
  key: string; // `${planetId}:${x},${y},${z}`
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  name: string;
  slots: MaybeInventorySlot[];
}

export function blockToItemId(blockId: BlockIdValue): InventoryItemId {
  return `block:${blockId}`;
}

export function specialToItemId(specialId: SpecialItemId): InventoryItemId {
  return `item:${specialId}`;
}

export function itemIdToBlock(itemId: InventoryItemId): BlockIdValue | null {
  if (!itemId.startsWith('block:')) return null;
  const num = Number(itemId.slice(6));
  return Number.isFinite(num) && num > 0 ? (num as BlockIdValue) : null;
}

export function itemIdToSpecial(itemId: InventoryItemId): SpecialItemId | null {
  if (!itemId.startsWith('item:')) return null;
  return itemId.slice(5) as SpecialItemId;
}

export const SPECIAL_ITEM_DEFS: Record<
  SpecialItemId,
  {
    id: SpecialItemId;
    name: string;
    shortName: string;
    accentColor: string;
    maxStack: number;
    description: string;
  }
> = {
  angelita: {
    id: 'angelita',
    name: 'Cristal de Angelita',
    shortName: 'Angelita',
    accentColor: '#e879f9',
    maxStack: 64,
    description:
      'Item raro de evolução. Converta em XP na Bancada de Leveis (L). Fica no Túmulo ao morrer e pode ser guardado em Baús.',
  },
  water: {
    id: 'water',
    name: 'Garrafa de Água Purificada',
    shortName: 'Água',
    accentColor: '#38bdf8',
    maxStack: 64,
    description: 'Restaura +42% Sede e +12 O₂. Use na barra rápida (Botão Dir.) ou pressione Q.',
  },
  food: {
    id: 'food',
    name: 'Ração Espacial',
    shortName: 'Ração',
    accentColor: '#34d399',
    maxStack: 64,
    description: 'Restaura +45% Fome e +12% Vida. Use na barra rápida (Botão Dir.) ou pressione V.',
  },
  ammo: {
    id: 'ammo',
    name: 'Munição de Plasma',
    shortName: 'Munição',
    accentColor: '#f97316',
    maxStack: 64,
    description: 'Cartuchos de energia para Pistola e Rifle de Plasma.',
  },
  energy_cell: {
    id: 'energy_cell',
    name: 'Célula de Energia',
    shortName: 'Célula',
    accentColor: '#22c55e',
    maxStack: 64,
    description: 'Recarrega 100% da bateria do Extrator. Use na barra rápida ou pressione R.',
  },
  orbital_fuel: {
    id: 'orbital_fuel',
    name: 'Combustível Orbital',
    shortName: 'C. Orbital',
    accentColor: '#0ea5e9',
    maxStack: 64,
    description: 'Abastece +50 no tanque do Motor Comum da nave (B).',
  },
  jump_fuel: {
    id: 'jump_fuel',
    name: 'Combustível de Salto',
    shortName: 'C. Salto',
    accentColor: '#a855f7',
    maxStack: 64,
    description: 'Abastece +2 cargas no Motor de Salto da nave (B).',
  },
};

export function getInventoryItemMeta(itemId: InventoryItemId): {
  name: string;
  shortName: string;
  accentColor: string;
  maxStack: number;
  description: string;
  blockId: BlockIdValue | null;
  specialId: SpecialItemId | null;
} {
  const bId = itemIdToBlock(itemId);
  if (bId !== null) {
    const def = BLOCK_DEFS[bId];
    return {
      name: def?.name || 'Bloco',
      shortName: def?.shortName || 'Bloco',
      accentColor: def?.accentColor || '#64748b',
      maxStack: MAX_STACK_SIZE,
      description: def?.description || '',
      blockId: bId,
      specialId: null,
    };
  }
  const sId = itemIdToSpecial(itemId);
  const sDef = sId ? SPECIAL_ITEM_DEFS[sId] : SPECIAL_ITEM_DEFS.angelita;
  return {
    name: sDef.name,
    shortName: sDef.shortName,
    accentColor: sDef.accentColor,
    maxStack: sDef.maxStack,
    description: sDef.description,
    blockId: null,
    specialId: sId,
  };
}

/** Structural & functional blocks that fuse together when assembling a modular voxel ship */
export const SHIP_PART_BLOCKS = new Set<number>([
  BlockId.BASE_HULL,
  BlockId.SPACE_GLASS,
  BlockId.SOLAR_PANEL,
  BlockId.O2_GENERATOR,
  BlockId.BASE_LAMP,
  BlockId.HYDROPONICS,
  BlockId.HOVER_CORE,
  BlockId.SHIP_COCKPIT,
  BlockId.SHIP_CORE_LARGE,
  BlockId.SHIP_THRUSTER,
  BlockId.JUMP_DRIVE,
  BlockId.CARGO_POD,
]);

export interface ShipClassSpec {
  id: ShipClass;
  name: string;
  shortName: string;
  coreBlock: BlockIdValue;
  minThrusters: number;
  maxBlocks: number;
  buildHalfExtent: number;
  baseCargo: number;
  cargoPerPod: number;
  maxOrbitalFuel: number;
  maxJumpFuel: number;
  canExitAtmosphere: boolean;
  canJumpInterstellar: boolean;
  baseSpeed: number;
  orbitalFuelBurn: number;
  rangeLabel: string;
}

export const SHIP_CLASS_SPECS: Record<ShipClass, ShipClassSpec> = {
  hover: {
    id: 'hover',
    name: 'Veículo Planador (HV)',
    shortName: 'HV Planador',
    coreBlock: BlockId.HOVER_CORE,
    minThrusters: 1,
    maxBlocks: 44,
    buildHalfExtent: 4,
    baseCargo: 120,
    cargoPerPod: 50,
    maxOrbitalFuel: 90,
    maxJumpFuel: 0,
    canExitAtmosphere: false,
    canJumpInterstellar: false,
    baseSpeed: 16.8,
    orbitalFuelBurn: 1.15,
    rangeLabel: 'Superfície Planetária (flutua sobre terreno e cânions)',
  },
  small: {
    id: 'small',
    name: 'Nave Pequena (SV)',
    shortName: 'SV Pequena',
    coreBlock: BlockId.SHIP_COCKPIT,
    minThrusters: 1,
    maxBlocks: 58,
    buildHalfExtent: 5,
    baseCargo: 85,
    cargoPerPod: 40,
    maxOrbitalFuel: 110,
    maxJumpFuel: 4,
    canExitAtmosphere: true,
    canJumpInterstellar: false,
    baseSpeed: 19.0,
    orbitalFuelBurn: 2.2,
    rangeLabel: 'Planeta, Espaço Orbital e mesmo Sistema Estelar',
  },
  large: {
    id: 'large',
    name: 'Nave Capital (CV)',
    shortName: 'CV Capital',
    coreBlock: BlockId.SHIP_CORE_LARGE,
    minThrusters: 2,
    maxBlocks: 180,
    buildHalfExtent: 8,
    baseCargo: 320,
    cargoPerPod: 100,
    maxOrbitalFuel: 260,
    maxJumpFuel: 12,
    canExitAtmosphere: true,
    canJumpInterstellar: true,
    baseSpeed: 16.0,
    orbitalFuelBurn: 3.3,
    rangeLabel: 'Planeta, Espaço Orbital, mesmo Sistema e Interestelar',
  },
};

export interface ShipVoxel {
  dx: number;
  dy: number;
  dz: number;
  block: BlockIdValue;
}

export interface ModularShipData {
  shipClass: ShipClass;
  blocks: ShipVoxel[];
  thrusterCount: number;
  jumpDriveCount: number;
  cargoPodCount: number;
  hasO2Gen: boolean;
  hasSolar: boolean;
  cargoCapacity: number;
  orbitalFuel: number;
  maxOrbitalFuel: number;
  jumpFuel: number;
  maxJumpFuel: number;
  cargo: Record<number, number>;
}

export interface ShipSummaryHud {
  shipClass: ShipClass;
  blockCount: number;
  thrusterCount: number;
  jumpDriveCount: number;
  cargoPodCount: number;
  cargoUsed: number;
  cargoCapacity: number;
  orbitalFuel: number;
  maxOrbitalFuel: number;
  jumpFuel: number;
  maxJumpFuel: number;
  canJumpLocal: boolean;
  canJumpInterstellar: boolean;
  cargo: Record<number, number>;
}

export interface NearbyBuildableShip {
  coreX: number;
  coreY: number;
  coreZ: number;
  shipClass: ShipClass;
  blockCount: number;
  thrusterCount: number;
  minThrusters: number;
  jumpDriveCount: number;
  cargoPodCount: number;
  cargoCapacity: number;
  readyToMount: boolean;
}

export interface BlockDefinition {
  id: BlockIdValue;
  name: string;
  shortName: string;
  solid: boolean;
  transparent: boolean;
  emissive?: boolean;
  hardness: number; // base seconds to mine
  minMiningTier: number; // 1 = Extrator Nv.1, 2 = Titânio, 3 = Plasma, 4 = Quântico
  dropId: BlockIdValue;
  dropCount: number;
  category: 'natural' | 'ore' | 'base' | 'ship';
  /** Atlas tile indices [top, side, bottom] */
  tiles: [number, number, number];
  accentColor: string;
  description: string;
}

export const MINING_TIERS: Record<
  number,
  { tier: number; name: string; speedMult: number; energyCost: number; color: string; unlocks: string }
> = {
  1: {
    tier: 1,
    name: 'Extrator Nv. 1',
    speedMult: 1.0,
    energyCost: 12,
    color: '#38bdf8',
    unlocks: 'Regolito, Basalto, Gelo O₂ e Fungos',
  },
  2: {
    tier: 2,
    name: 'Extrator Nv. 2',
    speedMult: 1.3,
    energyCost: 10,
    color: '#f59e0b',
    unlocks: 'Libera Minério de Titânio',
  },
  3: {
    tier: 3,
    name: 'Extrator Nv. 3',
    speedMult: 1.6,
    energyCost: 8.5,
    color: '#22d3ee',
    unlocks: 'Libera Cristais de Plasma',
  },
  4: {
    tier: 4,
    name: 'Extrator Nv. 4',
    speedMult: 2.0,
    energyCost: 7,
    color: '#a855f7',
    unlocks: 'Libera Ouro Estelar e Rocha Magmática',
  },
};

export const WEAPON_TIERS: Record<
  number,
  { tier: number; name: string; damage: number; fireCooldown: number; color: string }
> = {
  1: {
    tier: 1,
    name: 'Pistola de Plasma Nv. 1',
    damage: 1,
    fireCooldown: 0.34,
    color: '#f97316',
  },
  2: {
    tier: 2,
    name: 'Rifle de Plasma Nv. 2',
    damage: 2,
    fireCooldown: 0.22,
    color: '#38bdf8',
  },
};

export const O2_TANK_TIERS: Record<
  number,
  { tier: number; name: string; shortLabel: string; maxOxygen: number }
> = {
  1: { tier: 1, name: 'Tanque de O₂ Pequeno', shortLabel: 'Tanque Peq.', maxOxygen: 60 },
  2: { tier: 2, name: 'Tanque de O₂ Médio', shortLabel: 'Tanque Méd.', maxOxygen: 100 },
  3: { tier: 3, name: 'Tanque de O₂ Grande', shortLabel: 'Tanque Grd.', maxOxygen: 150 },
};

export const BLOCK_DEFS: Record<number, BlockDefinition> = {
  [BlockId.AIR]: {
    id: BlockId.AIR,
    name: 'Vácuo',
    shortName: 'Ar',
    solid: false,
    transparent: true,
    hardness: 0,
    minMiningTier: 1,
    dropId: BlockId.AIR,
    dropCount: 0,
    category: 'natural',
    tiles: [0, 0, 0],
    accentColor: '#000000',
    description: 'Espaço aberto.',
  },
  [BlockId.REGOLITH]: {
    id: BlockId.REGOLITH,
    name: 'Regolito Planetário',
    shortName: 'Regolito',
    solid: true,
    transparent: false,
    hardness: 0.45,
    minMiningTier: 1,
    dropId: BlockId.REGOLITH,
    dropCount: 1,
    category: 'natural',
    tiles: [0, 1, 2],
    accentColor: '#b86141',
    description: 'Solo superficial rico em minerais alienígenas.',
  },
  [BlockId.ALIEN_ROCK]: {
    id: BlockId.ALIEN_ROCK,
    name: 'Basalto Estelar',
    shortName: 'Basalto',
    solid: true,
    transparent: false,
    hardness: 0.68,
    minMiningTier: 1,
    dropId: BlockId.ALIEN_ROCK,
    dropCount: 1,
    category: 'natural',
    tiles: [2, 2, 2],
    accentColor: '#64748b',
    description: 'Rocha densa usada para aprimorar ferramentas e bases.',
  },
  [BlockId.TITANIUM_ORE]: {
    id: BlockId.TITANIUM_ORE,
    name: 'Minério de Titânio',
    shortName: 'Titânio',
    solid: true,
    transparent: false,
    hardness: 0.9,
    minMiningTier: 2,
    dropId: BlockId.TITANIUM_ORE,
    dropCount: 2,
    category: 'ore',
    tiles: [3, 3, 3],
    accentColor: '#94a3b8',
    description: 'Requer Extrator Nv. 2. Metal essencial para bases e naves.',
  },
  [BlockId.ENERGY_CRYSTAL]: {
    id: BlockId.ENERGY_CRYSTAL,
    name: 'Cristal de Plasma',
    shortName: 'Cristal',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.95,
    minMiningTier: 3,
    dropId: BlockId.ENERGY_CRYSTAL,
    dropCount: 2,
    category: 'ore',
    tiles: [4, 4, 4],
    accentColor: '#22d3ee',
    description: 'Requer Extrator Nv. 3. Fonte de energia para células, motores e combustíveis.',
  },
  [BlockId.OXYGEN_ICE]: {
    id: BlockId.OXYGEN_ICE,
    name: 'Gelo de Oxigênio',
    shortName: 'Gelo O₂',
    solid: true,
    transparent: true,
    hardness: 0.48,
    minMiningTier: 1,
    dropId: BlockId.OXYGEN_ICE,
    dropCount: 2,
    category: 'ore',
    tiles: [5, 5, 5],
    accentColor: '#7dd3fc',
    description: 'Extrator Nv. 1. Gera Água Purificada, Combustível Orbital e recarrega O₂.',
  },
  [BlockId.BASE_HULL]: {
    id: BlockId.BASE_HULL,
    name: 'Casco Espacial',
    shortName: 'Casco',
    solid: true,
    transparent: false,
    hardness: 0.75,
    minMiningTier: 1,
    dropId: BlockId.BASE_HULL,
    dropCount: 1,
    category: 'base',
    tiles: [6, 6, 6],
    accentColor: '#cbd5e1',
    description: 'Bloco blindado para construir bases e a fuselagem modular das naves.',
  },
  [BlockId.SPACE_GLASS]: {
    id: BlockId.SPACE_GLASS,
    name: 'Vidro Blindado',
    shortName: 'Vidro',
    solid: true,
    transparent: true,
    hardness: 0.55,
    minMiningTier: 1,
    dropId: BlockId.SPACE_GLASS,
    dropCount: 1,
    category: 'base',
    tiles: [7, 7, 7],
    accentColor: '#bae6fd',
    description: 'Janela transparente para bases e cabines modulares.',
  },
  [BlockId.SOLAR_PANEL]: {
    id: BlockId.SOLAR_PANEL,
    name: 'Painel Solar',
    shortName: 'Solar',
    solid: true,
    transparent: false,
    hardness: 0.65,
    minMiningTier: 1,
    dropId: BlockId.SOLAR_PANEL,
    dropCount: 1,
    category: 'base',
    tiles: [8, 6, 6],
    accentColor: '#3b82f6',
    description: 'Recarrega traje, extrator e lentamente o combustível orbital durante o dia.',
  },
  [BlockId.O2_GENERATOR]: {
    id: BlockId.O2_GENERATOR,
    name: 'Gerador de O₂',
    shortName: 'Ger. O₂',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.75,
    minMiningTier: 1,
    dropId: BlockId.O2_GENERATOR,
    dropCount: 1,
    category: 'base',
    tiles: [9, 9, 6],
    accentColor: '#34d399',
    description: 'Cria uma zona de suporte de vida que recarrega O₂ e Vida.',
  },
  [BlockId.BASE_LAMP]: {
    id: BlockId.BASE_LAMP,
    name: 'Farol de Base',
    shortName: 'Farol',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.5,
    minMiningTier: 1,
    dropId: BlockId.BASE_LAMP,
    dropCount: 1,
    category: 'base',
    tiles: [10, 10, 10],
    accentColor: '#fde047',
    description: 'Ilumina bases e naves à noite e afasta drones hostis.',
  },
  [BlockId.SHIP_COCKPIT]: {
    id: BlockId.SHIP_COCKPIT,
    name: 'Cabine de Nave Pequena',
    shortName: 'Cab. Peq.',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.9,
    minMiningTier: 1,
    dropId: BlockId.SHIP_COCKPIT,
    dropCount: 1,
    category: 'ship',
    tiles: [11, 11, 6],
    accentColor: '#38bdf8',
    description: 'Núcleo de Nave Pequena (até 54 blocos). Voa no planeta, órbita e salta no mesmo sistema.',
  },
  [BlockId.SHIP_THRUSTER]: {
    id: BlockId.SHIP_THRUSTER,
    name: 'Motor Comum (Propulsor)',
    shortName: 'Propulsor',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.85,
    minMiningTier: 1,
    dropId: BlockId.SHIP_THRUSTER,
    dropCount: 1,
    category: 'ship',
    tiles: [6, 12, 12],
    accentColor: '#38bdf8',
    description: 'Motor de voo planetário e orbital. Consome Combustível Orbital (não faz saltos).',
  },
  [BlockId.MAGMA_ROCK]: {
    id: BlockId.MAGMA_ROCK,
    name: 'Rocha Magmática',
    shortName: 'Magma',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 1.15,
    minMiningTier: 4,
    dropId: BlockId.ALIEN_ROCK,
    dropCount: 2,
    category: 'natural',
    tiles: [13, 13, 13],
    accentColor: '#ef4444',
    description: 'Requer Extrator Nv. 4. Superfície vulcânica escaldante!',
  },
  [BlockId.ASTEROID_STONE]: {
    id: BlockId.ASTEROID_STONE,
    name: 'Rocha de Asteroide',
    shortName: 'Asteroide',
    solid: true,
    transparent: false,
    hardness: 0.65,
    minMiningTier: 1,
    dropId: BlockId.ASTEROID_STONE,
    dropCount: 1,
    category: 'natural',
    tiles: [14, 14, 14],
    accentColor: '#78716c',
    description: 'Fragmento orbital poroso que esconde minérios raros.',
  },
  [BlockId.GOLD_ORE]: {
    id: BlockId.GOLD_ORE,
    name: 'Ouro Estelar',
    shortName: 'Ouro',
    solid: true,
    transparent: false,
    hardness: 1.25,
    minMiningTier: 4,
    dropId: BlockId.GOLD_ORE,
    dropCount: 2,
    category: 'ore',
    tiles: [15, 15, 15],
    accentColor: '#facc15',
    description: 'Requer Extrator Nv. 4. Liga rara usada em Naves Grandes e Motores de Salto.',
  },
  [BlockId.ALIEN_FLORA]: {
    id: BlockId.ALIEN_FLORA,
    name: 'Fungo Estelar',
    shortName: 'Fungo',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.35,
    minMiningTier: 1,
    dropId: BlockId.ALIEN_FLORA,
    dropCount: 2,
    category: 'natural',
    tiles: [16, 16, 16],
    accentColor: '#4ade80',
    description: 'Extrator Nv. 1. Biomassa nutritiva para fabricar Ração Espacial.',
  },
  [BlockId.HYDROPONICS]: {
    id: BlockId.HYDROPONICS,
    name: 'Estufa Hidropônica',
    shortName: 'Estufa',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.65,
    minMiningTier: 1,
    dropId: BlockId.HYDROPONICS,
    dropCount: 1,
    category: 'base',
    tiles: [17, 17, 6],
    accentColor: '#22c55e',
    description: 'Cultiva alimentos e purifica água lentamente perto da sua base ou nave.',
  },
  [BlockId.SHIP_CORE_LARGE]: {
    id: BlockId.SHIP_CORE_LARGE,
    name: 'Ponte de Nave Grande',
    shortName: 'Ponte Grd.',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 1.0,
    minMiningTier: 1,
    dropId: BlockId.SHIP_CORE_LARGE,
    dropCount: 1,
    category: 'ship',
    tiles: [18, 18, 6],
    accentColor: '#f59e0b',
    description: 'Núcleo de Nave Grande (até 160 blocos, 260+ carga). Faz saltos entre sistemas estelares!',
  },
  [BlockId.JUMP_DRIVE]: {
    id: BlockId.JUMP_DRIVE,
    name: 'Motor de Salto',
    shortName: 'M. Salto',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.95,
    minMiningTier: 1,
    dropId: BlockId.JUMP_DRIVE,
    dropCount: 1,
    category: 'ship',
    tiles: [19, 19, 6],
    accentColor: '#a855f7',
    description: 'Obrigatório em Naves Pequenas e Grandes para realizar saltos. Consome Combustível de Salto.',
  },
  [BlockId.CARGO_POD]: {
    id: BlockId.CARGO_POD,
    name: 'Módulo de Carga',
    shortName: 'Carga',
    solid: true,
    transparent: false,
    hardness: 0.75,
    minMiningTier: 1,
    dropId: BlockId.CARGO_POD,
    dropCount: 1,
    category: 'ship',
    tiles: [20, 20, 6],
    accentColor: '#f97316',
    description: 'Acoplado à nave, amplia o Porão (+40 em Nave Pequena, +90 em Nave Grande).',
  },
  [BlockId.CRAFTING_BENCH]: {
    id: BlockId.CRAFTING_BENCH,
    name: 'Bancada de Fabricação',
    shortName: 'Bancada',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.6,
    minMiningTier: 1,
    dropId: BlockId.CRAFTING_BENCH,
    dropCount: 1,
    category: 'base',
    tiles: [21, 21, 6],
    accentColor: '#38bdf8',
    description: 'Posicione na base e interaja (E / Botão Dir.) para fabricar melhorias, blocos, baús e naves.',
  },
  [BlockId.STORAGE_CRATE]: {
    id: BlockId.STORAGE_CRATE,
    name: 'Baú de Armazenamento',
    shortName: 'Baú',
    solid: true,
    transparent: false,
    hardness: 0.65,
    minMiningTier: 1,
    dropId: BlockId.STORAGE_CRATE,
    dropCount: 1,
    category: 'base',
    tiles: [22, 22, 6],
    accentColor: '#f59e0b',
    description: 'Contêiner de base com 27 slots seguros para guardar blocos, consumíveis e Angelitas (E / Botão Dir.).',
  },
  [BlockId.HOVER_CORE]: {
    id: BlockId.HOVER_CORE,
    name: 'Núcleo Planador (HV)',
    shortName: 'Núcleo HV',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.85,
    minMiningTier: 1,
    dropId: BlockId.HOVER_CORE,
    dropCount: 1,
    category: 'ship',
    tiles: [23, 23, 6],
    accentColor: '#10b981',
    description:
      'Núcleo de Veículo Planador (HV) estilo Empyrion. Flutua sobre terrenos planetários com alto porão (120+ carga) e canhões de plasma.',
  },
};

export interface StarSystemConfig {
  id: StarSystemId;
  name: string;
  subtitle: string;
  distanceLabel: string;
  starColor: string;
  planets: PlanetId[];
}

export const STAR_SYSTEMS: Record<StarSystemId, StarSystemConfig> = {
  kepler_sys: {
    id: 'kepler_sys',
    name: 'Sistema Akua-Kepler',
    subtitle: 'Setor Inicial Polaris · Saltos locais com SV ou CV + Motor de Salto',
    distanceLabel: '0 Anos-Luz',
    starColor: '#fbbf24',
    planets: ['kepler', 'gliese', 'vespera'],
  },
  cygnus_sys: {
    id: 'cygnus_sys',
    name: 'Sistema Omicron-Cygnus',
    subtitle: 'Fronteira Zirax Distante · Salto interestelar exige Nave Capital (CV) + Motor de Salto',
    distanceLabel: '14,2 Anos-Luz',
    starColor: '#38bdf8',
    planets: ['aether', 'kronos', 'nyx'],
  },
};

export const STAR_SYSTEM_ORDER: StarSystemId[] = ['kepler_sys', 'cygnus_sys'];

export interface PlanetConfig {
  id: PlanetId;
  systemId: StarSystemId;
  name: string;
  subtitle: string;
  gravity: number;
  gravityLabel: string;
  atmosphere: string;
  o2DrainRate: number;
  daySkyHex: number;
  sunsetSkyHex: number;
  nightSkyHex: number;
  fogDensity: number;
  sunColorHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  surfaceTint: [number, number, number];
  rockTint: [number, number, number];
  seed: number;
  ringPlanetColor: number;
  ringColor: number;
  hazardNote: string;
}

export const PLANETS: Record<PlanetId, PlanetConfig> = {
  kepler: {
    id: 'kepler',
    systemId: 'kepler_sys',
    name: 'Akua-442 (Kepler)',
    subtitle: 'Mundo Férreo de Fronteira · Setor Polaris',
    gravity: 15.5,
    gravityLabel: '0.68g',
    atmosphere: 'Respirável c/ Filtro · Poeira de Ferro',
    o2DrainRate: 0.62,
    daySkyHex: 0x2a3b5c,
    sunsetSkyHex: 0x8f4634,
    nightSkyHex: 0x050814,
    fogDensity: 0.0085,
    sunColorHex: 0xfff0d4,
    hemiSkyHex: 0x6ea8e5,
    hemiGroundHex: 0x5c3425,
    surfaceTint: [1.0, 0.56, 0.4],
    rockTint: [0.58, 0.46, 0.45],
    seed: 1042,
    ringPlanetColor: 0xd98a5b,
    ringColor: 0xe6c79c,
    hazardNote: 'Local da queda. Patrulhas Zirax neutras na superfície e Estação Polaris em órbita espacial real.',
  },
  gliese: {
    id: 'gliese',
    systemId: 'kepler_sys',
    name: 'Ningues-Cryo (Gliese)',
    subtitle: 'Planeta Glacial de Baixa Gravidade',
    gravity: 10.2,
    gravityLabel: '0.44g',
    atmosphere: 'Criogênica · Aurora Polar',
    o2DrainRate: 0.88,
    daySkyHex: 0x183c59,
    sunsetSkyHex: 0x2d6b7c,
    nightSkyHex: 0x040b18,
    fogDensity: 0.009,
    sunColorHex: 0xdff5ff,
    hemiSkyHex: 0x7dd3fc,
    hemiGroundHex: 0x26445c,
    surfaceTint: [0.76, 0.92, 1.0],
    rockTint: [0.42, 0.56, 0.72],
    seed: 2891,
    ringPlanetColor: 0x54a8d9,
    ringColor: 0xa5e6ff,
    hazardNote: 'Abundante em Gelo de O₂ e Cristais. Cinturão de asteroides orbitais rico em Promécio/Cristal.',
  },
  vespera: {
    id: 'vespera',
    systemId: 'kepler_sys',
    name: 'Masperon-9 (Vespera)',
    subtitle: 'Mundo Vulcânico de Obsidiana · Domínio Zirax',
    gravity: 18.8,
    gravityLabel: '0.85g',
    atmosphere: 'Tóxica · Cinzas Solares',
    o2DrainRate: 1.12,
    daySkyHex: 0x3b1f33,
    sunsetSkyHex: 0x992b2b,
    nightSkyHex: 0x09040c,
    fogDensity: 0.01,
    sunColorHex: 0xffc699,
    hemiSkyHex: 0xd97757,
    hemiGroundHex: 0x3b1b1b,
    surfaceTint: [0.46, 0.34, 0.4],
    rockTint: [0.3, 0.25, 0.34],
    seed: 7713,
    ringPlanetColor: 0xc94a4a,
    ringColor: 0xf4a261,
    hazardNote: 'Rico em Ouro Estelar para Nave Capital (CV). Mechas de Patrulha Zirax guardam depósitos valiosos.',
  },
  aether: {
    id: 'aether',
    systemId: 'cygnus_sys',
    name: 'Omicron-Prime (Aether)',
    subtitle: 'Mundo Esmeralda de Esporos · Sistema Omicron',
    gravity: 12.6,
    gravityLabel: '0.55g',
    atmosphere: 'Densa · Esporos Bioluminescentes',
    o2DrainRate: 0.45,
    daySkyHex: 0x123e42,
    sunsetSkyHex: 0x256d65,
    nightSkyHex: 0x031114,
    fogDensity: 0.008,
    sunColorHex: 0xd8fff5,
    hemiSkyHex: 0x5eead4,
    hemiGroundHex: 0x164e3f,
    surfaceTint: [0.42, 0.88, 0.72],
    rockTint: [0.28, 0.52, 0.54],
    seed: 4409,
    ringPlanetColor: 0x14b8a6,
    ringColor: 0x99f6e4,
    hazardNote: 'Sistema Omicron-Cygnus. Abundante em Fungos Estelares, Cristais e asteroides espaciais em órbita.',
  },
  kronos: {
    id: 'kronos',
    systemId: 'cygnus_sys',
    name: 'Skillon-IV (Kronos)',
    subtitle: 'Mundo Árido de Cânions Dourados',
    gravity: 21.0,
    gravityLabel: '0.95g',
    atmosphere: 'Árida · Tempestades Solares',
    o2DrainRate: 0.95,
    daySkyHex: 0x4b3b1e,
    sunsetSkyHex: 0xa16207,
    nightSkyHex: 0x0d0904,
    fogDensity: 0.0092,
    sunColorHex: 0xfef08a,
    hemiSkyHex: 0xfacc15,
    hemiGroundHex: 0x5c3d15,
    surfaceTint: [0.96, 0.78, 0.42],
    rockTint: [0.58, 0.45, 0.28],
    seed: 6123,
    ringPlanetColor: 0xeab308,
    ringColor: 0xfef08a,
    hazardNote: 'Gravidade alta e veios massivos de Ouro e Titânio — ideal para comboios de HV e Nave Capital (CV).',
  },
  nyx: {
    id: 'nyx',
    systemId: 'cygnus_sys',
    name: 'Oscutune-Zero (Nyx)',
    subtitle: 'Planeta Sombrio de Quartzo Quântico',
    gravity: 11.4,
    gravityLabel: '0.50g',
    atmosphere: 'Rarefeita · Nebulosa Violeta',
    o2DrainRate: 1.05,
    daySkyHex: 0x1f163b,
    sunsetSkyHex: 0x581c87,
    nightSkyHex: 0x05030d,
    fogDensity: 0.0085,
    sunColorHex: 0xe9d5ff,
    hemiSkyHex: 0xa855f7,
    hemiGroundHex: 0x261742,
    surfaceTint: [0.62, 0.52, 0.86],
    rockTint: [0.34, 0.28, 0.48],
    seed: 9017,
    ringPlanetColor: 0x9333ea,
    ringColor: 0xd8b4fe,
    hazardNote: 'Fronteira profunda de Omicron-Cygnus. Órbita repleta de asteroides de Ouro e patrulhas Zirax.',
  },
};

export const PLANET_ORDER: PlanetId[] = ['kepler', 'gliese', 'vespera', 'aether', 'kronos', 'nyx'];

/** Exploration Points of Interest (POIs) with lootable rewards */
export interface PoiRewardBundle {
  blocks?: Array<{ block: BlockIdValue; count: number }>;
  water?: number;
  food?: number;
  ammo?: number;
  energyCells?: number;
  orbitalFuelCells?: number;
  jumpFuelCells?: number;
}

export interface PoiDefinition {
  id: string;
  planetId: PlanetId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  accentColor: string;
  guarded?: boolean;
  rewards: PoiRewardBundle;
}

export const PLANET_POIS: Record<PlanetId, PoiDefinition[]> = {
  kepler: [
    {
      id: 'kepler_pod_beta',
      planetId: 'kepler',
      name: 'Cápsula de Suprimentos Beta',
      subtitle: 'Contêiner ejetado da nave na queda',
      x: 28,
      z: -22,
      accentColor: '#38bdf8',
      rewards: {
        water: 2,
        food: 2,
        ammo: 12,
        energyCells: 1,
        orbitalFuelCells: 1,
        blocks: [
          { block: BlockId.ALIEN_ROCK, count: 4 },
          { block: BlockId.TITANIUM_ORE, count: 4 },
        ],
      },
    },
    {
      id: 'kepler_drill_rig',
      planetId: 'kepler',
      name: 'Sonda de Mineração Antiga',
      subtitle: 'Estação extratora desativada',
      x: -40,
      z: 18,
      accentColor: '#f59e0b',
      rewards: {
        energyCells: 2,
        ammo: 10,
        orbitalFuelCells: 1,
        blocks: [
          { block: BlockId.TITANIUM_ORE, count: 6 },
          { block: BlockId.ENERGY_CRYSTAL, count: 3 },
        ],
      },
    },
    {
      id: 'kepler_cryo_cache',
      planetId: 'kepler',
      name: 'Depósito Criogênico',
      subtitle: 'Reserva biológica e hídrica intacta',
      x: 12,
      z: 52,
      accentColor: '#22d3ee',
      rewards: {
        water: 3,
        food: 3,
        energyCells: 1,
        blocks: [
          { block: BlockId.OXYGEN_ICE, count: 6 },
          { block: BlockId.ALIEN_FLORA, count: 6 },
        ],
      },
    },
    {
      id: 'kepler_outpost',
      planetId: 'kepler',
      name: 'Posto Avançado Abandonado',
      subtitle: 'Abrigo de exploração vigiado por drone',
      x: 56,
      z: 34,
      accentColor: '#f43f5e',
      guarded: true,
      rewards: {
        ammo: 18,
        water: 2,
        food: 2,
        orbitalFuelCells: 2,
        blocks: [
          { block: BlockId.BASE_HULL, count: 6 },
          { block: BlockId.SPACE_GLASS, count: 4 },
          { block: BlockId.CARGO_POD, count: 1 },
        ],
      },
    },
    {
      id: 'kepler_engine_vault',
      planetId: 'kepler',
      name: 'Destroços do Propulsor',
      subtitle: 'Peça intacta do motor principal e núcleo de salto',
      x: -58,
      z: -52,
      accentColor: '#a855f7',
      guarded: true,
      rewards: {
        ammo: 20,
        energyCells: 2,
        jumpFuelCells: 1,
        blocks: [
          { block: BlockId.SHIP_THRUSTER, count: 1 },
          { block: BlockId.ENERGY_CRYSTAL, count: 5 },
          { block: BlockId.GOLD_ORE, count: 4 },
        ],
      },
    },
  ],
  gliese: [
    {
      id: 'gliese_ice_lab',
      planetId: 'gliese',
      name: 'Estação Glacial Alfa',
      subtitle: 'Pesquisa atmosférica congelada',
      x: 34,
      z: -28,
      accentColor: '#38bdf8',
      rewards: {
        water: 4,
        energyCells: 2,
        orbitalFuelCells: 2,
        blocks: [
          { block: BlockId.OXYGEN_ICE, count: 8 },
          { block: BlockId.ENERGY_CRYSTAL, count: 4 },
        ],
      },
    },
    {
      id: 'gliese_crystal_vault',
      planetId: 'gliese',
      name: 'Relíquia de Plasma Polar',
      subtitle: 'Depósito de células de alta carga e dobra',
      x: -48,
      z: 36,
      accentColor: '#22d3ee',
      guarded: true,
      rewards: {
        ammo: 20,
        energyCells: 3,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.ENERGY_CRYSTAL, count: 8 },
          { block: BlockId.TITANIUM_ORE, count: 6 },
        ],
      },
    },
    {
      id: 'gliese_dome',
      planetId: 'gliese',
      name: 'Cúpula Botânica Congelada',
      subtitle: 'Sementes e suprimentos preservados',
      x: 24,
      z: 58,
      accentColor: '#4ade80',
      rewards: {
        food: 4,
        water: 2,
        blocks: [
          { block: BlockId.HYDROPONICS, count: 1 },
          { block: BlockId.ALIEN_FLORA, count: 8 },
        ],
      },
    },
  ],
  vespera: [
    {
      id: 'vespera_forge',
      planetId: 'vespera',
      name: 'Forja Vulcânica de Ouro',
      subtitle: 'Extratora orbital de liga estelar',
      x: 38,
      z: 28,
      accentColor: '#facc15',
      guarded: true,
      rewards: {
        ammo: 24,
        energyCells: 2,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 8 },
          { block: BlockId.TITANIUM_ORE, count: 8 },
        ],
      },
    },
    {
      id: 'vespera_bunker',
      planetId: 'vespera',
      name: 'Bunker Térmico Delta',
      subtitle: 'Abrigo de emergência contra magma',
      x: -44,
      z: -32,
      accentColor: '#f97316',
      rewards: {
        water: 4,
        food: 3,
        ammo: 16,
        orbitalFuelCells: 2,
        blocks: [
          { block: BlockId.BASE_HULL, count: 8 },
          { block: BlockId.CARGO_POD, count: 1 },
        ],
      },
    },
  ],
  aether: [
    {
      id: 'aether_sanctuary',
      planetId: 'aether',
      name: 'Santuário de Cristal Esmeralda',
      subtitle: 'Antigo concentrador de energia de Cygnus-X',
      x: 32,
      z: -30,
      accentColor: '#14b8a6',
      rewards: {
        water: 3,
        food: 4,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.ENERGY_CRYSTAL, count: 10 },
          { block: BlockId.ALIEN_FLORA, count: 8 },
        ],
      },
    },
    {
      id: 'aether_dock',
      planetId: 'aether',
      name: 'Estaleiro Abandonado Cygnus',
      subtitle: 'Módulos navais preservados na vegetação',
      x: -46,
      z: 38,
      accentColor: '#38bdf8',
      guarded: true,
      rewards: {
        ammo: 24,
        orbitalFuelCells: 3,
        blocks: [
          { block: BlockId.CARGO_POD, count: 2 },
          { block: BlockId.BASE_HULL, count: 10 },
        ],
      },
    },
  ],
  kronos: [
    {
      id: 'kronos_vault',
      planetId: 'kronos',
      name: 'Câmara Dourada de Kronos',
      subtitle: 'Cofre mineral de altíssima pureza',
      x: 42,
      z: 22,
      accentColor: '#facc15',
      guarded: true,
      rewards: {
        ammo: 28,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 12 },
          { block: BlockId.TITANIUM_ORE, count: 10 },
        ],
      },
    },
    {
      id: 'kronos_refinery',
      planetId: 'kronos',
      name: 'Refinaria Orbital de Dobra',
      subtitle: 'Estoque intacto de combustíveis de nave',
      x: -36,
      z: -42,
      accentColor: '#f97316',
      rewards: {
        orbitalFuelCells: 4,
        jumpFuelCells: 2,
        energyCells: 3,
        blocks: [{ block: BlockId.SHIP_THRUSTER, count: 2 }],
      },
    },
  ],
  nyx: [
    {
      id: 'nyx_monolith',
      planetId: 'nyx',
      name: 'Monólito Quântico de Nyx',
      subtitle: 'Relíquia interestelar de dobra espacial',
      x: 36,
      z: 44,
      accentColor: '#a855f7',
      guarded: true,
      rewards: {
        jumpFuelCells: 4,
        ammo: 24,
        blocks: [
          { block: BlockId.JUMP_DRIVE, count: 1 },
          { block: BlockId.ENERGY_CRYSTAL, count: 10 },
          { block: BlockId.GOLD_ORE, count: 6 },
        ],
      },
    },
    {
      id: 'nyx_outpost',
      planetId: 'nyx',
      name: 'Observatório de Quartzo',
      subtitle: 'Estação de fronteira no sistema Cygnus-X',
      x: -50,
      z: -24,
      accentColor: '#38bdf8',
      rewards: {
        water: 4,
        food: 4,
        orbitalFuelCells: 3,
        blocks: [
          { block: BlockId.SPACE_GLASS, count: 8 },
          { block: BlockId.O2_GENERATOR, count: 1 },
        ],
      },
    },
  ],
};

function poiHash(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const PROCEDURAL_POI_ARCHETYPES: Array<{
  title: string;
  subtitle: string;
  accentColor: string;
  guarded: boolean;
  rewards: PoiRewardBundle;
}> = [
  {
    title: 'Cápsula de Carga Perdida',
    subtitle: 'Suprimentos orbitais preservados no setor',
    accentColor: '#38bdf8',
    guarded: false,
    rewards: {
      water: 2,
      food: 2,
      ammo: 12,
      orbitalFuelCells: 1,
      blocks: [
        { block: BlockId.TITANIUM_ORE, count: 6 },
        { block: BlockId.BASE_HULL, count: 6 },
      ],
    },
  },
  {
    title: 'Estação Extratora Abandonada',
    subtitle: 'Reserva mineral de expedição anterior',
    accentColor: '#f59e0b',
    guarded: true,
    rewards: {
      energyCells: 2,
      ammo: 16,
      orbitalFuelCells: 2,
      blocks: [
        { block: BlockId.TITANIUM_ORE, count: 8 },
        { block: BlockId.ENERGY_CRYSTAL, count: 4 },
      ],
    },
  },
  {
    title: 'Relíquia Quântica de Setor',
    subtitle: 'Núcleo de dobra intacto em campo aberto',
    accentColor: '#a855f7',
    guarded: true,
    rewards: {
      jumpFuelCells: 2,
      ammo: 18,
      blocks: [
        { block: BlockId.ENERGY_CRYSTAL, count: 6 },
        { block: BlockId.GOLD_ORE, count: 5 },
      ],
    },
  },
  {
    title: 'Abrigo Biológico de Fronteira',
    subtitle: 'Estufa e estoque hídrico de emergência',
    accentColor: '#22c55e',
    guarded: false,
    rewards: {
      water: 3,
      food: 3,
      energyCells: 1,
      blocks: [
        { block: BlockId.OXYGEN_ICE, count: 6 },
        { block: BlockId.ALIEN_FLORA, count: 6 },
        { block: BlockId.SPACE_GLASS, count: 4 },
      ],
    },
  },
];

/**
 * Deterministically generate exploration POIs across an immense/infinite planet.
 * Returns starter handcrafted POIs near origin + procedural regional POIs around (px, pz).
 */
export function getPlanetPoisAround(planetId: PlanetId, px: number, pz: number): PoiDefinition[] {
  const result: PoiDefinition[] = [...(PLANET_POIS[planetId] || [])];
  const sectorSize = 180;
  const seed = PLANETS[planetId].seed + 7711;
  const baseSx = Math.floor(px / sectorSize);
  const baseSz = Math.floor(pz / sectorSize);

  for (let dz = -2; dz <= 2; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const sx = baseSx + dx;
      const sz = baseSz + dz;
      // Skip origin sector (already populated by handcrafted starter POIs)
      if (sx === 0 && sz === 0) continue;
      const roll = poiHash(sx, sz, seed);
      if (roll < 0.34) continue;

      const ox = Math.round(sx * sectorSize + 24 + poiHash(sx, sz, seed + 13) * (sectorSize - 48));
      const oz = Math.round(sz * sectorSize + 24 + poiHash(sx, sz, seed + 29) * (sectorSize - 48));
      const archIdx = Math.floor(poiHash(sx, sz, seed + 53) * PROCEDURAL_POI_ARCHETYPES.length);
      const arch = PROCEDURAL_POI_ARCHETYPES[archIdx];
      const sectorTag = `${sx >= 0 ? 'E' : 'O'}${Math.abs(sx)}-${sz >= 0 ? 'S' : 'N'}${Math.abs(sz)}`;

      result.push({
        id: `proc_${planetId}_${sx}_${sz}`,
        planetId,
        name: `${arch.title} (${sectorTag})`,
        subtitle: arch.subtitle,
        x: ox,
        z: oz,
        accentColor: arch.accentColor,
        guarded: arch.guarded,
        rewards: arch.rewards,
      });
    }
  }

  return result;
}

export interface PoiStatusInfo {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  accentColor: string;
  looted: boolean;
  distance: number;
}

export interface DungeonDefinition {
  id: string;
  planetId: PlanetId;
  name: string;
  subtitle: string;
  tier: 1 | 2 | 3;
  x: number;
  z: number;
  accentColor: string;
  guardians: EnemyArchetype[];
  rewards: PoiRewardBundle & {
    angelitas: number;
    credits: number;
  };
}

export const PLANET_DUNGEONS: Record<PlanetId, DungeonDefinition[]> = {
  kepler: [
    {
      id: 'dng_kepler_catacombs',
      planetId: 'kepler',
      name: 'Catacumbas Zirax de Basalto',
      subtitle: 'Bunker subterrâneo Nv. 1 · Guardiões Zirax e Cofre de Titânio',
      tier: 1,
      x: 24,
      z: 30,
      accentColor: '#c084fc',
      guardians: ['zirax_trooper', 'zirax_drone'],
      rewards: {
        angelitas: 7,
        credits: 140,
        water: 3,
        food: 3,
        ammo: 24,
        energyCells: 2,
        orbitalFuelCells: 2,
        blocks: [
          { block: BlockId.TITANIUM_ORE, count: 10 },
          { block: BlockId.ENERGY_CRYSTAL, count: 6 },
          { block: BlockId.BASE_HULL, count: 8 },
        ],
      },
    },
    {
      id: 'dng_kepler_reactor',
      planetId: 'kepler',
      name: 'Cofre Subterrâneo do Reator',
      subtitle: 'Masmorra blindada Nv. 2 · Mecha Guardião e Relíquias de Nave',
      tier: 2,
      x: -56,
      z: 48,
      accentColor: '#f43f5e',
      guardians: ['zirax_trooper', 'zirax_trooper', 'zirax_mech'],
      rewards: {
        angelitas: 12,
        credits: 260,
        ammo: 32,
        energyCells: 3,
        orbitalFuelCells: 2,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 8 },
          { block: BlockId.ENERGY_CRYSTAL, count: 8 },
          { block: BlockId.SHIP_THRUSTER, count: 2 },
          { block: BlockId.CARGO_POD, count: 1 },
        ],
      },
    },
  ],
  gliese: [
    {
      id: 'dng_gliese_crypt',
      planetId: 'gliese',
      name: 'Cripta Criogênica Polar',
      subtitle: 'Masmorra congelada Nv. 2 · Depósito de Plasma e Oxigênio',
      tier: 2,
      x: -30,
      z: -36,
      accentColor: '#38bdf8',
      guardians: ['zirax_drone', 'zirax_trooper', 'zirax_drone'],
      rewards: {
        angelitas: 10,
        credits: 220,
        water: 4,
        food: 3,
        ammo: 28,
        energyCells: 3,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.OXYGEN_ICE, count: 12 },
          { block: BlockId.ENERGY_CRYSTAL, count: 10 },
          { block: BlockId.O2_GENERATOR, count: 1 },
        ],
      },
    },
    {
      id: 'dng_gliese_sanctuary',
      planetId: 'gliese',
      name: 'Santuário Subglacial Zirax',
      subtitle: 'Câmara profunda Nv. 3 · Chefe Mecha e Motor de Salto',
      tier: 3,
      x: 58,
      z: 34,
      accentColor: '#a855f7',
      guardians: ['zirax_trooper', 'zirax_mech', 'zirax_drone'],
      rewards: {
        angelitas: 14,
        credits: 340,
        ammo: 36,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 10 },
          { block: BlockId.ENERGY_CRYSTAL, count: 10 },
          { block: BlockId.JUMP_DRIVE, count: 1 },
        ],
      },
    },
  ],
  vespera: [
    {
      id: 'dng_vespera_citadel',
      planetId: 'vespera',
      name: 'Fortaleza Magmática Zirax',
      subtitle: 'Masmorra vulcânica Nv. 3 · Liga de Ouro Estelar e Armamento',
      tier: 3,
      x: -26,
      z: 42,
      accentColor: '#f97316',
      guardians: ['zirax_trooper', 'zirax_mech', 'zirax_mech'],
      rewards: {
        angelitas: 16,
        credits: 420,
        water: 4,
        ammo: 40,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 14 },
          { block: BlockId.TITANIUM_ORE, count: 12 },
          { block: BlockId.SHIP_THRUSTER, count: 2 },
        ],
      },
    },
    {
      id: 'dng_vespera_vault',
      planetId: 'vespera',
      name: 'Câmara do Ouro Antigo',
      subtitle: 'Abóbada de obsidiana Nv. 2 · Cofre de minérios nobres',
      tier: 2,
      x: 50,
      z: -38,
      accentColor: '#facc15',
      guardians: ['zirax_drone', 'zirax_trooper', 'zirax_mech'],
      rewards: {
        angelitas: 12,
        credits: 310,
        energyCells: 3,
        orbitalFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 12 },
          { block: BlockId.ENERGY_CRYSTAL, count: 8 },
          { block: BlockId.CARGO_POD, count: 2 },
        ],
      },
    },
  ],
  aether: [
    {
      id: 'dng_aether_temple',
      planetId: 'aether',
      name: 'Templo Subterrâneo de Esporos',
      subtitle: 'Ruína bioluminescente Nv. 2 · Cristais e Estufas',
      tier: 2,
      x: -36,
      z: -30,
      accentColor: '#14b8a6',
      guardians: ['zirax_trooper', 'zirax_drone', 'zirax_trooper'],
      rewards: {
        angelitas: 11,
        credits: 260,
        water: 4,
        food: 5,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.ENERGY_CRYSTAL, count: 12 },
          { block: BlockId.HYDROPONICS, count: 2 },
          { block: BlockId.ALIEN_FLORA, count: 12 },
        ],
      },
    },
    {
      id: 'dng_aether_archive',
      planetId: 'aether',
      name: 'Arquivo Quântico de Omicron',
      subtitle: 'Câmara selada Nv. 3 · Núcleos de Dobra e Angelitas',
      tier: 3,
      x: 52,
      z: 48,
      accentColor: '#c084fc',
      guardians: ['zirax_mech', 'zirax_trooper', 'zirax_drone'],
      rewards: {
        angelitas: 16,
        credits: 390,
        ammo: 36,
        jumpFuelCells: 4,
        blocks: [
          { block: BlockId.JUMP_DRIVE, count: 1 },
          { block: BlockId.GOLD_ORE, count: 10 },
          { block: BlockId.ENERGY_CRYSTAL, count: 12 },
        ],
      },
    },
  ],
  kronos: [
    {
      id: 'dng_kronos_tomb',
      planetId: 'kronos',
      name: 'Cripta Dourada dos Cânions',
      subtitle: 'Masmorra mineral Nv. 3 · Tesouro massivo de Ouro Estelar',
      tier: 3,
      x: 34,
      z: -42,
      accentColor: '#eab308',
      guardians: ['zirax_trooper', 'zirax_mech', 'zirax_mech'],
      rewards: {
        angelitas: 17,
        credits: 460,
        ammo: 42,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 16 },
          { block: BlockId.TITANIUM_ORE, count: 14 },
          { block: BlockId.CARGO_POD, count: 2 },
        ],
      },
    },
    {
      id: 'dng_kronos_bunker',
      planetId: 'kronos',
      name: 'Bunker da Refinaria Skillon',
      subtitle: 'Complexo subterrâneo Nv. 2 · Combustíveis e Propulsores',
      tier: 2,
      x: -54,
      z: 34,
      accentColor: '#f97316',
      guardians: ['zirax_trooper', 'zirax_drone', 'zirax_mech'],
      rewards: {
        angelitas: 13,
        credits: 320,
        orbitalFuelCells: 4,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.SHIP_THRUSTER, count: 2 },
          { block: BlockId.BASE_HULL, count: 14 },
        ],
      },
    },
  ],
  nyx: [
    {
      id: 'dng_nyx_abyss',
      planetId: 'nyx',
      name: 'Abismo de Quartzo Quântico',
      subtitle: 'Cidadela sombria Nv. 3 · Recompensa Suprema de Fronteira',
      tier: 3,
      x: -38,
      z: 44,
      accentColor: '#a855f7',
      guardians: ['zirax_mech', 'zirax_mech', 'zirax_trooper'],
      rewards: {
        angelitas: 20,
        credits: 520,
        ammo: 48,
        jumpFuelCells: 5,
        blocks: [
          { block: BlockId.JUMP_DRIVE, count: 1 },
          { block: BlockId.GOLD_ORE, count: 14 },
          { block: BlockId.ENERGY_CRYSTAL, count: 16 },
        ],
      },
    },
    {
      id: 'dng_nyx_citadel',
      planetId: 'nyx',
      name: 'Câmara Estelar de Oscutune',
      subtitle: 'Cofre profundo Nv. 2 · Cristais e Módulos de Capital',
      tier: 2,
      x: 48,
      z: -34,
      accentColor: '#38bdf8',
      guardians: ['zirax_drone', 'zirax_trooper', 'zirax_mech'],
      rewards: {
        angelitas: 14,
        credits: 360,
        water: 4,
        food: 4,
        orbitalFuelCells: 4,
        blocks: [
          { block: BlockId.ENERGY_CRYSTAL, count: 14 },
          { block: BlockId.BASE_HULL, count: 16 },
          { block: BlockId.SPACE_GLASS, count: 10 },
        ],
      },
    },
  ],
};

export function getPlanetDungeons(planetId: PlanetId): DungeonDefinition[] {
  return PLANET_DUNGEONS[planetId] || [];
}

export interface DungeonStatusInfo {
  id: string;
  name: string;
  subtitle: string;
  tier: 1 | 2 | 3;
  x: number;
  z: number;
  accentColor: string;
  cleared: boolean;
  distance: number;
}

export interface ActiveDungeonHud {
  id: string;
  name: string;
  tier: 1 | 2 | 3;
  guardiansAlive: number;
  guardiansTotal: number;
  cleared: boolean;
  vaultUnlocked: boolean;
}

export interface AutoSaveSummary {
  savedAt: number;
  planetId: PlanetId;
  playerName: string;
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  playerLevel: number;
  credits: number;
}

export interface MapMarker {
  id: string;
  planetId: PlanetId;
  label: string;
  x: number;
  z: number;
  color: string;
  icon: MarkerIconType;
}

export type ConsumableType = 'water' | 'food' | 'ammo' | 'energy_cell' | 'orbital_fuel' | 'jump_fuel';
export type UpgradeType = 'mining' | 'weapon' | 'o2_tank';

export interface CraftingRecipe {
  id: string;
  name: string;
  outputBlock?: BlockIdValue;
  outputConsumable?: ConsumableType;
  outputUpgrade?: { type: UpgradeType; targetTier: number };
  outputCount: number;
  ingredients: Array<{ block: BlockIdValue; count: number }>;
  category: 'gear' | 'survival' | 'base' | 'ship';
  /** false = Fabricação Manual (apenas sobrevivência essencial + Bancada); true = exige Bancada de Fabricação */
  requiresBench: boolean;
  description: string;
}

export const RECIPES: CraftingRecipe[] = [
  // === FABRICAÇÃO MANUAL (SOBREVIVÊNCIA ESSENCIAL + BANCADA) ===
  {
    id: 'crafting_bench',
    name: 'Bancada de Fabricação',
    outputBlock: BlockId.CRAFTING_BENCH,
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.REGOLITH, count: 4 },
    ],
    category: 'survival',
    requiresBench: false,
    description: 'Essencial! Posicione no chão para desbloquear melhorias, blocos de base, baús e peças de nave.',
  },
  {
    id: 'purified_water',
    name: 'Garrafa de Água Purificada',
    outputConsumable: 'water',
    outputCount: 2,
    ingredients: [{ block: BlockId.OXYGEN_ICE, count: 1 }],
    category: 'survival',
    requiresBench: false,
    description: 'Essencial de sobrevivência. Restaura +42% Sede e +12 O₂ (tecla Q ou barra rápida).',
  },
  {
    id: 'space_ration',
    name: 'Ração Espacial',
    outputConsumable: 'food',
    outputCount: 2,
    ingredients: [{ block: BlockId.ALIEN_FLORA, count: 2 }],
    category: 'survival',
    requiresBench: false,
    description: 'Essencial de sobrevivência. Restaura +45% Fome e +12% Vida (tecla V ou barra rápida).',
  },
  {
    id: 'energy_cell_basic',
    name: 'Célula de Energia (Extrator)',
    outputConsumable: 'energy_cell',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'survival',
    requiresBench: false,
    description: 'Essencial de sobrevivência. Recarrega 100% da bateria do seu Extrator (tecla R).',
  },
  {
    id: 'plasma_ammo',
    name: 'Munição de Plasma',
    outputConsumable: 'ammo',
    outputCount: 16,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 2 },
      { block: BlockId.REGOLITH, count: 2 },
    ],
    category: 'survival',
    requiresBench: false,
    description: 'Essencial de defesa. Cartuchos de energia para sua Pistola ou Rifle de Plasma.',
  },

  // === EXIGE BANCADA DE FABRICAÇÃO: FERRAMENTAS E MELHORIAS ===
  {
    id: 'upgrade_miner_2',
    name: 'Extrator de Mineração Nv. 2',
    outputUpgrade: { type: 'mining', targetTier: 2 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.REGOLITH, count: 4 },
      { block: BlockId.OXYGEN_ICE, count: 2 },
    ],
    category: 'gear',
    requiresBench: true,
    description: 'Desbloqueia a extração de Minério de Titânio e acelera a mineração em +30%.',
  },
  {
    id: 'upgrade_miner_3',
    name: 'Extrator de Plasma Nv. 3',
    outputUpgrade: { type: 'mining', targetTier: 3 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.OXYGEN_ICE, count: 2 },
    ],
    category: 'gear',
    requiresBench: true,
    description: 'Desbloqueia a extração de Cristais de Plasma (+60% velocidade).',
  },
  {
    id: 'upgrade_miner_4',
    name: 'Extrator Quântico Nv. 4',
    outputUpgrade: { type: 'mining', targetTier: 4 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
    ],
    category: 'gear',
    requiresBench: true,
    description: 'Desbloqueia Ouro Estelar e Rocha Magmática (2× velocidade).',
  },
  {
    id: 'upgrade_o2_2',
    name: 'Tanque de O₂ Médio (Nv. 2)',
    outputUpgrade: { type: 'o2_tank', targetTier: 2 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 4 },
      { block: BlockId.OXYGEN_ICE, count: 3 },
    ],
    category: 'gear',
    requiresBench: true,
    description: 'Aumenta a capacidade máxima de oxigênio de 60 para 100.',
  },
  {
    id: 'upgrade_o2_3',
    name: 'Tanque de O₂ Grande (Nv. 3)',
    outputUpgrade: { type: 'o2_tank', targetTier: 3 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 4 },
    ],
    category: 'gear',
    requiresBench: true,
    description: 'Aumenta a capacidade máxima de oxigênio para 150 para longas expedições.',
  },
  {
    id: 'upgrade_weapon_2',
    name: 'Rifle de Plasma Nv. 2',
    outputUpgrade: { type: 'weapon', targetTier: 2 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 5 },
      { block: BlockId.ENERGY_CRYSTAL, count: 3 },
    ],
    category: 'gear',
    requiresBench: true,
    description: 'Dobra o dano contra Drones Vigias e acelera a cadência de tiro.',
  },

  // === EXIGE BANCADA DE FABRICAÇÃO: BASE E ARMAZENAMENTO ===
  {
    id: 'storage_crate',
    name: 'Baú de Armazenamento',
    outputBlock: BlockId.STORAGE_CRATE,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 2 },
      { block: BlockId.ALIEN_ROCK, count: 2 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Contêiner de base com 27 slots seguros para guardar blocos, consumíveis e Angelitas.',
  },
  {
    id: 'o2gen',
    name: 'Gerador de O₂',
    outputBlock: BlockId.O2_GENERATOR,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 2 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Restaura oxigênio e vida em um raio de 10 blocos.',
  },
  {
    id: 'hydroponics',
    name: 'Estufa Hidropônica',
    outputBlock: BlockId.HYDROPONICS,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 2 },
      { block: BlockId.SPACE_GLASS, count: 2 },
      { block: BlockId.ALIEN_FLORA, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Restaura Fome e Sede gradualmente quando você está na base.',
  },
  {
    id: 'hull',
    name: 'Casco Espacial',
    outputBlock: BlockId.BASE_HULL,
    outputCount: 6,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.ALIEN_ROCK, count: 2 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Estruturas reforçadas para bases e fuselagem bloco a bloco das naves.',
  },
  {
    id: 'glass',
    name: 'Vidro Blindado',
    outputBlock: BlockId.SPACE_GLASS,
    outputCount: 4,
    ingredients: [
      { block: BlockId.REGOLITH, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Cúpulas panorâmicas para bases e pontes de comando.',
  },
  {
    id: 'solar',
    name: 'Painel Solar',
    outputBlock: BlockId.SOLAR_PANEL,
    outputCount: 2,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.ENERGY_CRYSTAL, count: 1 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Recarrega energia do traje, extrator e lentamente naves estacionadas.',
  },
  {
    id: 'lamp',
    name: 'Farol de Base',
    outputBlock: BlockId.BASE_LAMP,
    outputCount: 3,
    ingredients: [
      { block: BlockId.ENERGY_CRYSTAL, count: 1 },
      { block: BlockId.BASE_HULL, count: 1 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Ilumina a noite planetária e repele drones.',
  },

  // === EXIGE BANCADA DE FABRICAÇÃO: VEÍCULOS (HV / SV / CV) E COMBUSTÍVEIS ===
  {
    id: 'hover_core',
    name: 'Núcleo Planador (HV)',
    outputBlock: BlockId.HOVER_CORE,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 3 },
      { block: BlockId.TITANIUM_ORE, count: 3 },
      { block: BlockId.SPACE_GLASS, count: 1 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Núcleo de Veículo Planador (HV, 120+ carga). Desliza sobre o solo planetário e dispara canhões de plasma.',
  },
  {
    id: 'cockpit_small',
    name: 'Cabine de Nave Pequena (SV)',
    outputBlock: BlockId.SHIP_COCKPIT,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
      { block: BlockId.SPACE_GLASS, count: 2 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Núcleo da Nave Pequena SV (85+ carga). Sai para o espaço orbital real e salta no mesmo sistema.',
  },
  {
    id: 'core_large',
    name: 'Ponte de Nave Capital (CV)',
    outputBlock: BlockId.SHIP_CORE_LARGE,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 8 },
      { block: BlockId.GOLD_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
      { block: BlockId.SPACE_GLASS, count: 4 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Núcleo da Nave Capital CV (320+ carga, até 180 blocos). Vai à órbita real e faz saltos interestelares!',
  },
  {
    id: 'thruster',
    name: 'Motor Comum (Propulsor)',
    outputBlock: BlockId.SHIP_THRUSTER,
    outputCount: 2,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Motor de voo planetário e orbital (usa Combustível Orbital). Pequena: 1+, Grande: 2+.',
  },
  {
    id: 'jump_drive',
    name: 'Motor de Salto',
    outputBlock: BlockId.JUMP_DRIVE,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
      { block: BlockId.GOLD_ORE, count: 2 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Acoplado à nave, libera saltos espaciais usando Combustível de Salto.',
  },
  {
    id: 'cargo_pod',
    name: 'Módulo de Carga',
    outputBlock: BlockId.CARGO_POD,
    outputCount: 2,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 4 },
      { block: BlockId.TITANIUM_ORE, count: 2 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Expande o porão da nave (+40 em Nave Pequena, +90 em Nave Grande).',
  },
  {
    id: 'orbital_fuel',
    name: 'Célula de Combustível Orbital',
    outputConsumable: 'orbital_fuel',
    outputCount: 2,
    ingredients: [
      { block: BlockId.OXYGEN_ICE, count: 2 },
      { block: BlockId.ENERGY_CRYSTAL, count: 1 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Abastece +50 no tanque do Motor Comum (voo no planeta e órbita).',
  },
  {
    id: 'jump_fuel',
    name: 'Célula de Combustível de Salto',
    outputConsumable: 'jump_fuel',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
      { block: BlockId.GOLD_ORE, count: 1 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Abastece +2 cargas no Motor de Salto (1 local · 3 entre sistemas estelares).',
  },
];

export interface BlueprintItem {
  dx: number;
  dy: number;
  dz: number;
  block: BlockIdValue;
}

export interface BlueprintDef {
  id: string;
  name: string;
  description: string;
  shipClass?: ShipClass;
  isCustom?: boolean;
  createdAt?: number;
  cost: Array<{ block: BlockIdValue; count: number }>;
  blocks: BlueprintItem[];
}

export interface CustomBlueprint extends BlueprintDef {
  isCustom: true;
  createdAt: number;
}

export const BLUEPRINTS: BlueprintDef[] = [
  {
    id: 'mini_base',
    name: 'Módulo de Base Habitável',
    description: 'Abrigo pressurizado 5×4×5 com vidro, farol, painel solar e gerador de O₂.',
    cost: [
      { block: BlockId.BASE_HULL, count: 10 },
      { block: BlockId.SPACE_GLASS, count: 4 },
      { block: BlockId.O2_GENERATOR, count: 1 },
    ],
    blocks: (() => {
      const list: BlueprintItem[] = [];
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          list.push({ dx: x, dy: 0, dz: z, block: BlockId.BASE_HULL });
          list.push({
            dx: x,
            dy: 4,
            dz: z,
            block: Math.abs(x) <= 1 && Math.abs(z) <= 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL,
          });
          const edge = Math.abs(x) === 2 || Math.abs(z) === 2;
          if (edge) {
            for (let y = 1; y <= 3; y++) {
              if (z === 2 && x === 0 && (y === 1 || y === 2)) continue;
              const isWindow =
                y === 2 &&
                (Math.abs(x) <= 1 || Math.abs(z) <= 1) &&
                !(Math.abs(x) === 2 && Math.abs(z) === 2);
              list.push({
                dx: x,
                dy: y,
                dz: z,
                block: isWindow ? BlockId.SPACE_GLASS : BlockId.BASE_HULL,
              });
            }
          }
        }
      }
      list.push({ dx: -1, dy: 1, dz: -1, block: BlockId.O2_GENERATOR });
      list.push({ dx: 1, dy: 1, dz: -1, block: BlockId.BASE_LAMP });
      list.push({ dx: -1, dy: 1, dz: 1, block: BlockId.CRAFTING_BENCH });
      list.push({ dx: 1, dy: 1, dz: 1, block: BlockId.STORAGE_CRATE });
      list.push({ dx: -2, dy: 5, dz: -2, block: BlockId.SOLAR_PANEL });
      list.push({ dx: 2, dy: 5, dz: -2, block: BlockId.SOLAR_PANEL });
      return list;
    })(),
  },
  {
    id: 'hover_vessel',
    name: 'Chassi: Veículo Planador (HV)',
    description:
      'Veículo terrestre planador estilo Empyrion (editável bloco a bloco). Flutua sobre terreno, tem 170 de carga e canhões de plasma!',
    shipClass: 'hover',
    cost: [
      { block: BlockId.HOVER_CORE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 2 },
      { block: BlockId.BASE_HULL, count: 5 },
      { block: BlockId.CARGO_POD, count: 1 },
    ],
    blocks: [
      { dx: 0, dy: 0, dz: -2, block: BlockId.BASE_HULL },
      { dx: 0, dy: 0, dz: -1, block: BlockId.HOVER_CORE },
      { dx: 0, dy: 1, dz: -1, block: BlockId.SPACE_GLASS },
      { dx: 0, dy: 0, dz: 0, block: BlockId.CARGO_POD },
      { dx: -1, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: 1, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: -1, dy: 0, dz: -1, block: BlockId.BASE_HULL },
      { dx: 1, dy: 0, dz: -1, block: BlockId.BASE_HULL },
      { dx: -1, dy: 0, dz: 1, block: BlockId.SHIP_THRUSTER },
      { dx: 1, dy: 0, dz: 1, block: BlockId.SHIP_THRUSTER },
      { dx: 0, dy: 0, dz: 1, block: BlockId.BASE_LAMP },
    ],
  },
  {
    id: 'small_modular_ship',
    name: 'Chassi: Nave Pequena (SV)',
    description:
      'Posiciona os blocos de uma Nave Pequena SV (editável bloco a bloco). Capaz de sair para o Espaço Orbital e acoplar na Estação Polaris!',
    shipClass: 'small',
    cost: [
      { block: BlockId.SHIP_COCKPIT, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 2 },
      { block: BlockId.BASE_HULL, count: 6 },
      { block: BlockId.CARGO_POD, count: 1 },
    ],
    blocks: [
      // Nose & Cockpit
      { dx: 0, dy: 0, dz: -2, block: BlockId.BASE_HULL },
      { dx: 0, dy: 0, dz: -1, block: BlockId.SHIP_COCKPIT },
      { dx: 0, dy: 1, dz: -1, block: BlockId.SPACE_GLASS },
      // Center fuselage + cargo pod
      { dx: 0, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: 0, dy: 1, dz: 0, block: BlockId.CARGO_POD },
      { dx: 0, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      // Wings
      { dx: -1, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: 1, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: -2, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      { dx: 2, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      // Twin common engines
      { dx: -1, dy: 0, dz: 1, block: BlockId.SHIP_THRUSTER },
      { dx: 1, dy: 0, dz: 1, block: BlockId.SHIP_THRUSTER },
    ],
  },
  {
    id: 'large_modular_ship',
    name: 'Chassi: Nave Grande Interestelar',
    description:
      'Posiciona os blocos de uma Nave Grande (editável bloco a bloco) com Ponte, 4 Motores, 2 Porões de Carga e Motor de Salto!',
    shipClass: 'large',
    cost: [
      { block: BlockId.SHIP_CORE_LARGE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 4 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.CARGO_POD, count: 2 },
      { block: BlockId.BASE_HULL, count: 14 },
    ],
    blocks: [
      // Lower hull spine (3 wide x 5 long)
      { dx: 0, dy: 0, dz: -3, block: BlockId.BASE_HULL },
      { dx: -1, dy: 0, dz: -2, block: BlockId.BASE_HULL },
      { dx: 0, dy: 0, dz: -2, block: BlockId.BASE_HULL },
      { dx: 1, dy: 0, dz: -2, block: BlockId.BASE_HULL },
      { dx: -1, dy: 0, dz: -1, block: BlockId.BASE_HULL },
      { dx: 0, dy: 0, dz: -1, block: BlockId.BASE_HULL },
      { dx: 1, dy: 0, dz: -1, block: BlockId.BASE_HULL },
      { dx: -1, dy: 0, dz: 0, block: BlockId.CARGO_POD },
      { dx: 0, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: 1, dy: 0, dz: 0, block: BlockId.CARGO_POD },
      { dx: -1, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      { dx: 0, dy: 0, dz: 1, block: BlockId.JUMP_DRIVE },
      { dx: 1, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      // Command bridge deck
      { dx: 0, dy: 1, dz: -2, block: BlockId.SPACE_GLASS },
      { dx: -1, dy: 1, dz: -1, block: BlockId.SPACE_GLASS },
      { dx: 0, dy: 1, dz: -1, block: BlockId.SHIP_CORE_LARGE },
      { dx: 1, dy: 1, dz: -1, block: BlockId.SPACE_GLASS },
      { dx: 0, dy: 1, dz: 0, block: BlockId.BASE_HULL },
      { dx: 0, dy: 1, dz: 1, block: BlockId.BASE_LAMP },
      // Heavy wing nacelles & 4 common thrusters
      { dx: -2, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: 2, dy: 0, dz: 0, block: BlockId.BASE_HULL },
      { dx: -3, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      { dx: 3, dy: 0, dz: 1, block: BlockId.BASE_HULL },
      { dx: -2, dy: 0, dz: 2, block: BlockId.SHIP_THRUSTER },
      { dx: -1, dy: 0, dz: 2, block: BlockId.SHIP_THRUSTER },
      { dx: 1, dy: 0, dz: 2, block: BlockId.SHIP_THRUSTER },
      { dx: 2, dy: 0, dz: 2, block: BlockId.SHIP_THRUSTER },
    ],
  },
];

export const DEFAULT_HOTBAR: BlockIdValue[] = [
  BlockId.BASE_HULL,
  BlockId.SPACE_GLASS,
  BlockId.SHIP_COCKPIT,
  BlockId.SHIP_CORE_LARGE,
  BlockId.SHIP_THRUSTER,
  BlockId.JUMP_DRIVE,
  BlockId.CARGO_POD,
  BlockId.O2_GENERATOR,
  BlockId.SOLAR_PANEL,
];

export interface RemotePlayerInfo {
  id: string;
  name: string;
  color: string;
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  jetpack: boolean;
  inShip: boolean;
  holdingBlock: number;
}

export interface ChatMessage {
  id: string;
  sender: string;
  color: string;
  text: string;
  timestamp: number;
}

/**
 * Economy & Vendor Catalog
 * Golden Rule: Craftable / player-producible items are ONLY SOLD by vendors (never bought from players).
 * Players earn Créditos (CR) by selling raw extracted minerals/ores, defeating drones, or looting caches.
 */
export const RAW_SELL_PRICES: Record<number, number> = {
  [BlockId.REGOLITH]: 2,
  [BlockId.ALIEN_ROCK]: 4,
  [BlockId.OXYGEN_ICE]: 6,
  [BlockId.ALIEN_FLORA]: 7,
  [BlockId.ASTEROID_STONE]: 9,
  [BlockId.TITANIUM_ORE]: 15,
  [BlockId.ENERGY_CRYSTAL]: 26,
  [BlockId.MAGMA_ROCK]: 32,
  [BlockId.GOLD_ORE]: 45,
};

export const PRODUCIBLE_BLOCK_IDS = new Set<number>([
  BlockId.BASE_HULL,
  BlockId.SPACE_GLASS,
  BlockId.SOLAR_PANEL,
  BlockId.O2_GENERATOR,
  BlockId.BASE_LAMP,
  BlockId.HYDROPONICS,
  BlockId.HOVER_CORE,
  BlockId.SHIP_COCKPIT,
  BlockId.SHIP_CORE_LARGE,
  BlockId.SHIP_THRUSTER,
  BlockId.JUMP_DRIVE,
  BlockId.CARGO_POD,
  BlockId.CRAFTING_BENCH,
  BlockId.STORAGE_CRATE,
]);

export interface ShopOffer {
  id: string;
  hub: VendorHubKind;
  vendorName: string;
  name: string;
  description: string;
  price: number;
  outputBlock?: BlockIdValue;
  outputConsumable?: ConsumableType;
  outputAngelitas?: number;
  outputCount: number;
  producibleByPlayer: boolean;
}

export const SHOP_OFFERS: ShopOffer[] = [
  // --- Planetary Village Vendors (Survival, Base & Early Exploration) ---
  {
    id: 'vil_water',
    hub: 'village',
    vendorName: 'Mercador de Suprimentos',
    name: 'Garrafa de Água Purificada',
    description: 'Restaura +42% Sede e +12 O₂.',
    price: 22,
    outputConsumable: 'water',
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'vil_food',
    hub: 'village',
    vendorName: 'Mercador de Suprimentos',
    name: 'Ração Espacial',
    description: 'Restaura +45% Fome e +12% Vida.',
    price: 26,
    outputConsumable: 'food',
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'vil_ammo',
    hub: 'village',
    vendorName: 'Mercador de Suprimentos',
    name: 'Munição de Plasma',
    description: 'Cartuchos de energia para defesa contra drones.',
    price: 35,
    outputConsumable: 'ammo',
    outputCount: 16,
    producibleByPlayer: true,
  },
  {
    id: 'vil_cell',
    hub: 'village',
    vendorName: 'Mercador de Suprimentos',
    name: 'Célula de Energia (Extrator)',
    description: 'Recarrega 100% da bateria do extrator de mineração.',
    price: 30,
    outputConsumable: 'energy_cell',
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'vil_hull',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Casco Espacial',
    description: 'Blocos estruturais reforçados para bases e naves.',
    price: 45,
    outputBlock: BlockId.BASE_HULL,
    outputCount: 6,
    producibleByPlayer: true,
  },
  {
    id: 'vil_storage',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Baú de Armazenamento',
    description: 'Contêiner de base com 27 slots seguros para guardar blocos e Angelitas.',
    price: 40,
    outputBlock: BlockId.STORAGE_CRATE,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_glass',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Vidro Blindado',
    description: 'Painéis panorâmicos pressurizados.',
    price: 32,
    outputBlock: BlockId.SPACE_GLASS,
    outputCount: 4,
    producibleByPlayer: true,
  },
  {
    id: 'vil_o2gen',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Gerador de O₂',
    description: 'Mantém zona segura de oxigênio em um raio de 10m.',
    price: 75,
    outputBlock: BlockId.O2_GENERATOR,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_solar',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Painel Solar',
    description: 'Recarrega traje, extrator e naves estacionadas.',
    price: 68,
    outputBlock: BlockId.SOLAR_PANEL,
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'vil_hydro',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Estufa Hidropônica',
    description: 'Restaura Fome e Sede automaticamente perto da base.',
    price: 110,
    outputBlock: BlockId.HYDROPONICS,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_hover_core',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Núcleo Planador (HV)',
    description: 'Núcleo para construir Veículo Planador terrestre com canhões de plasma.',
    price: 115,
    outputBlock: BlockId.HOVER_CORE,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_lamp',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Farol de Base',
    description: 'Ilumina a noite e mantém patrulhas Zirax à distância.',
    price: 40,
    outputBlock: BlockId.BASE_LAMP,
    outputCount: 3,
    producibleByPlayer: true,
  },
  // --- Orbital Station Vendors (Modular Ships, Fuels & High-Tech Gear) ---
  {
    id: 'orb_fuel_orbital',
    hub: 'orbital',
    vendorName: 'Mercador Interestelar',
    name: 'Célula de Combustível Orbital',
    description: 'Abastece o Motor Comum para voos planetários e orbitais.',
    price: 55,
    outputConsumable: 'orbital_fuel',
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'orb_fuel_jump',
    hub: 'orbital',
    vendorName: 'Mercador Interestelar',
    name: 'Célula de Combustível de Salto',
    description: 'Abastece o Motor de Salto para viagens entre planetas/sistemas.',
    price: 120,
    outputConsumable: 'jump_fuel',
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'orb_cockpit',
    hub: 'orbital',
    vendorName: 'Comandante de Frota',
    name: 'Cabine de Nave Pequena',
    description: 'Núcleo de nave modular pequena (saltos no sistema atual).',
    price: 185,
    outputBlock: BlockId.SHIP_COCKPIT,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'orb_core_large',
    hub: 'orbital',
    vendorName: 'Comandante de Frota',
    name: 'Ponte de Nave Grande',
    description: 'Núcleo de nave capital com capacidade interestelar.',
    price: 420,
    outputBlock: BlockId.SHIP_CORE_LARGE,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'orb_thruster',
    hub: 'orbital',
    vendorName: 'Comandante de Frota',
    name: 'Motor Comum (Propulsor)',
    description: 'Propulsão planetária e orbital de alta eficiência.',
    price: 140,
    outputBlock: BlockId.SHIP_THRUSTER,
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'orb_jump_drive',
    hub: 'orbital',
    vendorName: 'Comandante de Frota',
    name: 'Motor de Salto Quântico',
    description: 'Habilita saltos planetários e interestelares na sua nave.',
    price: 290,
    outputBlock: BlockId.JUMP_DRIVE,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'orb_cargo',
    hub: 'orbital',
    vendorName: 'Comandante de Frota',
    name: 'Módulo de Carga',
    description: 'Expande o porão da sua nave modular.',
    price: 115,
    outputBlock: BlockId.CARGO_POD,
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'orb_hull_pack',
    hub: 'orbital',
    vendorName: 'Mercador Interestelar',
    name: 'Lote de Casco Espacial',
    description: 'Pacote orbital reforçado para expansão de naves grandes.',
    price: 82,
    outputBlock: BlockId.BASE_HULL,
    outputCount: 12,
    producibleByPlayer: true,
  },
  {
    id: 'orb_angelita_crate',
    hub: 'orbital',
    vendorName: 'Mercador Interestelar',
    name: 'Cápsula de Angelitas Puras',
    description: 'Item exclusivo orbital — converta em XP na Bancada de Leveis (L).',
    price: 150,
    outputAngelitas: 3,
    outputCount: 3,
    producibleByPlayer: false,
  },
];

export type WantedState = 'clear' | 'engaging' | 'reinforcing' | 'searching';

export const WANTED_LEVEL_LABELS: Record<number, string> = {
  1: 'Patrulha Zirax',
  2: 'Força de Intervenção',
  3: 'Esquadrão Tático',
  4: 'Blindado Pesado',
  5: 'Bloqueio Imperial',
};

export interface HudSnapshot {
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  dayCycleMinutes: number;
  creativeFly: boolean;
  customBlueprints: CustomBlueprint[];
  // Level progression & Economy
  playerLevel: number;
  playerXp: number;
  xpToNextLevel: number;
  angelitas: number;
  credits: number;
  maxHealth: number;
  health: number;
  oxygen: number;
  maxOxygen: number;
  o2TankTier: number;
  thirst: number;
  hunger: number;
  energy: number;
  waterCount: number;
  foodCount: number;
  // Tool & Weapon progression
  activeTool: ActiveToolMode;
  miningTier: number;
  miningCharge: number; // 0..100
  energyCellCount: number;
  weaponTier: number;
  ammoCount: number;
  // Modular Ship, True Orbital Space & Dual Fuels
  playfield: PlayfieldType;
  canExitAtmosphere: boolean;
  canReenterPlanet: boolean;
  orbitalTransitionText: string | null;
  orbitalWaypoints: Array<{
    label: string;
    x: number;
    y: number;
    z: number;
    color: string;
    distance: number;
    kind: 'station' | 'asteroid' | 'planet';
  }>;
  targetedEnemy: { name: string; hp: number; maxHp: number; provoked: boolean } | null;
  // No Man's Sky-style Zirax Wanted Level (0..5)
  wantedLevel: number;
  wantedState: WantedState;
  wantedTimer: number;
  wantedMaxTimer: number;
  wantedHostilesRemaining: number;
  orbitalFuelCells: number;
  jumpFuelCells: number;
  hasBuiltShip: boolean;
  activeShip: ShipSummaryHud | null;
  nearbyBuildableShip: NearbyBuildableShip | null;
  inOrbit: boolean;
  shipCoords: [number, number] | null;
  missionObjective: string;
  introCaption: string | null;
  nearLootPoi: { id: string; name: string } | null;
  nearDungeonVault: { id: string; name: string; locked: boolean; guardiansAlive: number } | null;
  activeDungeon: ActiveDungeonHud | null;
  dungeons: DungeonStatusInfo[];
  lastAutoSaveAt: number | null;
  vitalAlerts: {
    oxygen: 'ok' | 'low' | 'critical';
    thirst: 'ok' | 'low' | 'critical';
    hunger: 'ok' | 'low' | 'critical';
  };
  nearTomb: TechTombHud | null;
  tombs: TechTombHud[];
  nearVendor: { kind: VendorHubKind; name: string; vendorTitle: string } | null;
  nearLevelBench: boolean;
  nearCraftingBench: boolean;
  targetInteractable: 'crafting_bench' | 'storage_crate' | null;
  openStorage: StorageContainerData | null;
  storageCountOnPlanet: number;
  villageCoords: [number, number];
  orbitalStationCoords: [number, number, number];
  pois: PoiStatusInfo[];
  markers: MapMarker[];
  trackedMarkerId: string | null;
  // Environment & Movement
  jetpackActive: boolean;
  inShip: boolean;
  nearShip: boolean;
  nearBaseO2: boolean;
  nearHydroponics: boolean;
  nearSolar: boolean;
  planetId: PlanetId;
  timeOfDay: number;
  isNight: boolean;
  altitude: number;
  coords: [number, number, number];
  yaw: number;
  selectedSlot: number;
  hotbar: BlockIdValue[];
  inventorySlots: MaybeInventorySlot[]; // 36 Minecraft-style slots (0..8 hotbar, 9..35 backpack)
  inventory: Record<number, number>;
  targetBlockName: string | null;
  targetRequiredTier: number;
  miningProgress: number;
  pointerLocked: boolean;
  fps: number;
  dronesNearby: number;
  statusBanner: string | null;
}

export const QUALITY_SETTINGS: Record<
  QualityPreset,
  {
    label: string;
    renderRadius: number;
    maxPixelRatio: number;
    shadows: boolean;
    starCount: number;
  }
> = {
  low: {
    label: 'Leve',
    renderRadius: 3,
    maxPixelRatio: 1.0,
    shadows: false,
    starCount: 360,
  },
  medium: {
    label: 'Equilibrado',
    renderRadius: 4,
    maxPixelRatio: 1.4,
    shadows: true,
    starCount: 720,
  },
  high: {
    label: 'Alto',
    renderRadius: 5,
    maxPixelRatio: 2.0,
    shadows: true,
    starCount: 1200,
  },
};

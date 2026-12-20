import type { GridStats, SignalGroupState } from './gridSystems';
import type {
  CloneChamberVisualState,
  PlayerSpawnBinding,
  RespawnEvaluationSnapshot,
} from './cloneChamber';
export type { GridStats, SignalGroupId, SignalGroupState, PowerLoadState, CpuTier, StructureClass } from './gridSystems';
export type {
  CloneChamberAccessMode,
  CloneChamberDef,
  CloneChamberRecord,
  CloneChamberVisualState,
  PlayerSpawnBinding,
  RespawnEvaluationSnapshot,
  RespawnOption,
  RespawnOptionKind,
} from './cloneChamber';
import {
  buildProceduralPlanetConfig,
  buildProceduralPlanetVillage,
  CLASSIC_GALAXY_SEED,
  computeStarDistanceLy,
  deriveSeededPlanetSeed,
  formatStarId,
  GALAXY_SECTORS,
  GALAXY_STAR_COUNT,
  generateProceduralStarSystems,
  generateRandomGalaxySeed,
  hashGalaxySeed,
  isValidGalaxyPlanetId,
  normalizeGalaxySeedLabel,
  parseProceduralPlanetId,
  rotateCoordForGalaxySeed,
  SPECTRAL_CLASSES,
  type GalaxySector,
  type SpectralClass,
  type SpectralInfo,
} from './galaxy';
import type { ProceduralWeapon } from './weapons';
import type { FarmHudSnapshot, TargetedCropHud } from './farming';
import type { ActiveMission, FactionId, HumanFactionId, StandingMap } from './factions';
import { setEconomyGalaxySeed, type EconomyTier, type StarEconomyId, type TradeCargoMap } from './economy';
import { ARMOR_DEFS, ARMOR_SLOT_LABELS, type ArmorBonuses, type ArmorLoadout } from './armor';
import type { EcosystemSnapshot } from './synergies';
import type { TutorialSnapshot } from './tutorials';
import {
  BLUEPRINT_CLASS_META,
  BLUEPRINT_CLASS_ORDER,
  createFactoryBlueprints,
  getBlueprintCategory,
  type BlueprintCategory,
  type BlueprintClassMeta,
} from './blueprints';

export {
  BLUEPRINT_CLASS_META,
  BLUEPRINT_CLASS_ORDER,
  CLASSIC_GALAXY_SEED,
  computeStarDistanceLy,
  GALAXY_SECTORS,
  GALAXY_STAR_COUNT,
  generateRandomGalaxySeed,
  getBlueprintCategory,
  hashGalaxySeed,
  normalizeGalaxySeedLabel,
  SPECTRAL_CLASSES,
  type BlueprintCategory,
  type BlueprintClassMeta,
  type GalaxySector,
  type SpectralClass,
  type SpectralInfo,
};

export type ClassicStarSystemId = 'kepler_sys' | 'cygnus_sys' | 'helios_sys';
export type StarSystemId = string;
export type ClassicPlanetId =
  | 'kepler'
  | 'gliese'
  | 'vespera'
  | 'aether'
  | 'kronos'
  | 'nyx'
  | 'verdantia'
  | 'solaris'
  | 'thalassa';
export type PlanetId = string;
export type BiomeId =
  | 'plains'
  | 'highlands'
  | 'canyon'
  | 'crystal_grove'
  | 'spore_forest'
  | 'glacier'
  | 'ashlands'
  | 'dunes';
export type QualityPreset = 'low' | 'medium' | 'high';
export type GamePhase = 'title' | 'intro' | 'playing' | 'paused' | 'gameover';
export type GameMode = 'survival' | 'creative';
export type DifficultyLevel = 'light' | 'balanced' | 'hard' | 'custom';
export type EnemyAggressionMode = 'passive' | 'neutral' | 'aggressive';
export type DeathPenaltyMode = 'keep' | 'tomb_permanent' | 'tomb_timed';
export type ActiveToolMode = 'miner' | 'weapon';
export type MarkerIconType = 'pin' | 'base' | 'ore' | 'danger';
export type ShipClass = 'hover' | 'small' | 'large';
export type PlayfieldType = 'planet' | 'orbit';
export type EnemyArchetype = 'zirax_drone' | 'zirax_trooper' | 'zirax_mech' | 'zirax_space_drone';
export type VendorHubKind = 'village' | 'orbital';

export const DEFAULT_DAY_CYCLE_MINUTES = 24;
export const DAY_CYCLE_PRESETS = [6, 12, 24, 48] as const;

export interface ModularDifficultyConfig {
  o2DrainMult: number; // 0 | 0.5 | 1.0 | 1.5 | 2.0
  hungerDrainMult: number; // 0 | 0.5 | 1.0 | 1.5 | 2.0
  thirstDrainMult: number; // 0 | 0.5 | 1.0 | 1.5 | 2.0
  enemyDamageMult: number; // 0.5 | 1.0 | 1.5 | 2.0
  enemyHealthMult: number; // 0.6 | 1.0 | 1.5 | 2.0
  enemyAggression: EnemyAggressionMode;
  miningSpeedMult: number; // 0.75 | 1.0 | 1.5 | 2.0
  lootMult: number; // 0.75 | 1.0 | 1.5 | 2.0
  deathPenalty: DeathPenaltyMode;
  wantedEnabled: boolean;
  permadeath: boolean;
  /** Empyrion-style CPU limits & soft-cap efficiency enforcement */
  cpuEnabled: boolean;
  /** CPU limit multiplier (0.75 hardcore, 1.0 normal, 1.5 relaxed) */
  cpuLimitMult: number;
  /** Empyrion-style Mass & Volume cargo physics */
  massVolumeEnabled: boolean;
}

export const DIFFICULTY_PRESETS: Record<'light' | 'balanced' | 'hard', ModularDifficultyConfig> = {
  light: {
    o2DrainMult: 0.5,
    hungerDrainMult: 0.5,
    thirstDrainMult: 0.5,
    enemyDamageMult: 0.5,
    enemyHealthMult: 0.6,
    enemyAggression: 'neutral',
    miningSpeedMult: 1.5,
    lootMult: 1.5,
    deathPenalty: 'keep',
    wantedEnabled: false,
    permadeath: false,
    cpuEnabled: false,
    cpuLimitMult: 1.5,
    massVolumeEnabled: false,
  },
  balanced: {
    o2DrainMult: 1.0,
    hungerDrainMult: 1.0,
    thirstDrainMult: 1.0,
    enemyDamageMult: 1.0,
    enemyHealthMult: 1.0,
    enemyAggression: 'neutral',
    miningSpeedMult: 1.0,
    lootMult: 1.0,
    deathPenalty: 'tomb_permanent',
    wantedEnabled: true,
    permadeath: false,
    cpuEnabled: true,
    cpuLimitMult: 1.0,
    massVolumeEnabled: true,
  },
  hard: {
    o2DrainMult: 1.5,
    hungerDrainMult: 1.5,
    thirstDrainMult: 1.5,
    enemyDamageMult: 1.5,
    enemyHealthMult: 1.5,
    enemyAggression: 'aggressive',
    miningSpeedMult: 0.75,
    lootMult: 0.75,
    deathPenalty: 'tomb_timed',
    wantedEnabled: true,
    permadeath: false,
    cpuEnabled: true,
    cpuLimitMult: 0.75,
    massVolumeEnabled: true,
  },
};

export const DEFAULT_MODULAR_DIFFICULTY: ModularDifficultyConfig = { ...DIFFICULTY_PRESETS.balanced };

export function normalizeModularDifficulty(
  input?: Partial<ModularDifficultyConfig> | null,
  fallbackLevel: DifficultyLevel = 'balanced'
): ModularDifficultyConfig {
  const baseKey: 'light' | 'balanced' | 'hard' =
    fallbackLevel === 'light' || fallbackLevel === 'hard' ? fallbackLevel : 'balanced';
  const base = DIFFICULTY_PRESETS[baseKey];
  if (!input || typeof input !== 'object') return { ...base };
  const clampNum = (v: unknown, min: number, max: number, fallback: number): number => {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    return Math.max(min, Math.min(max, n));
  };
  const agg =
    input.enemyAggression === 'passive' ||
    input.enemyAggression === 'neutral' ||
    input.enemyAggression === 'aggressive'
      ? input.enemyAggression
      : base.enemyAggression;
  const dp =
    input.deathPenalty === 'keep' ||
    input.deathPenalty === 'tomb_permanent' ||
    input.deathPenalty === 'tomb_timed'
      ? input.deathPenalty
      : base.deathPenalty;
  return {
    o2DrainMult: clampNum(input.o2DrainMult, 0, 2.5, base.o2DrainMult),
    hungerDrainMult: clampNum(input.hungerDrainMult, 0, 2.5, base.hungerDrainMult),
    thirstDrainMult: clampNum(input.thirstDrainMult, 0, 2.5, base.thirstDrainMult),
    enemyDamageMult: clampNum(input.enemyDamageMult, 0.25, 3, base.enemyDamageMult),
    enemyHealthMult: clampNum(input.enemyHealthMult, 0.4, 3, base.enemyHealthMult),
    enemyAggression: agg,
    miningSpeedMult: clampNum(input.miningSpeedMult, 0.5, 3, base.miningSpeedMult),
    lootMult: clampNum(input.lootMult, 0.5, 3, base.lootMult),
    deathPenalty: dp,
    wantedEnabled: typeof input.wantedEnabled === 'boolean' ? input.wantedEnabled : base.wantedEnabled,
    permadeath: typeof input.permadeath === 'boolean' ? input.permadeath : base.permadeath,
    cpuEnabled: typeof input.cpuEnabled === 'boolean' ? input.cpuEnabled : base.cpuEnabled,
    cpuLimitMult: clampNum(input.cpuLimitMult, 0.5, 3.0, base.cpuLimitMult),
    massVolumeEnabled: typeof input.massVolumeEnabled === 'boolean' ? input.massVolumeEnabled : base.massVolumeEnabled,
  };
}

export function detectDifficultyPreset(cfg: ModularDifficultyConfig): DifficultyLevel {
  // Permadeath is intentionally independent of the difficulty preset
  const keys: Array<'light' | 'balanced' | 'hard'> = ['light', 'balanced', 'hard'];
  for (const k of keys) {
    const p = DIFFICULTY_PRESETS[k];
    if (
      Math.abs(cfg.o2DrainMult - p.o2DrainMult) < 0.01 &&
      Math.abs(cfg.hungerDrainMult - p.hungerDrainMult) < 0.01 &&
      Math.abs(cfg.thirstDrainMult - p.thirstDrainMult) < 0.01 &&
      Math.abs(cfg.enemyDamageMult - p.enemyDamageMult) < 0.01 &&
      Math.abs(cfg.enemyHealthMult - p.enemyHealthMult) < 0.01 &&
      cfg.enemyAggression === p.enemyAggression &&
      Math.abs(cfg.miningSpeedMult - p.miningSpeedMult) < 0.01 &&
      Math.abs(cfg.lootMult - p.lootMult) < 0.01 &&
      cfg.deathPenalty === p.deathPenalty &&
      cfg.wantedEnabled === p.wantedEnabled &&
      cfg.cpuEnabled === p.cpuEnabled &&
      Math.abs(cfg.cpuLimitMult - p.cpuLimitMult) < 0.01 &&
      cfg.massVolumeEnabled === p.massVolumeEnabled
    ) {
      return k;
    }
  }
  return 'custom';
}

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
    label: 'Fácil',
    description: 'Consumo reduzido, mineração ágil e itens mantidos ao morrer.',
    tombDurationMs: null,
    tombLabel: 'Manter Itens',
    damageMult: 0.5,
    drainMult: 0.5,
  },
  balanced: {
    id: 'balanced',
    label: 'Normal',
    description: 'Experiência padrão de sobrevivência. Túmulo Tecnológico permanente.',
    tombDurationMs: null,
    tombLabel: 'Permanente',
    damageMult: 1.0,
    drainMult: 1.0,
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    description: 'Sobrevivência intensa, inimigos agressivos e Túmulo de 24 min.',
    tombDurationMs: 24 * 60 * 1000,
    tombLabel: 'Expira em 24 min',
    damageMult: 1.5,
    drainMult: 1.5,
  },
  custom: {
    id: 'custom',
    label: 'Modular',
    description: 'Regras personalizadas individualmente pelo jogador.',
    tombDurationMs: null,
    tombLabel: 'Personalizado',
    damageMult: 1.0,
    drainMult: 1.0,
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

export const BASE_JETPACK_DURATION_SEC = 1.5;

export function getLevelBonuses(level: number): {
  maxHealth: number;
  bonusOxygen: number;
  bonusJetpackSec: number;
  miningSpeedMult: number;
  weaponDamageMult: number;
} {
  const lvl = Math.max(1, level);
  return {
    maxHealth: 100 + (lvl - 1) * 10,
    bonusOxygen: (lvl - 1) * 8,
    bonusJetpackSec: Number(((lvl - 1) * 0.4).toFixed(1)),
    miningSpeedMult: 1 + (lvl - 1) * 0.05,
    weaponDamageMult: 1 + (lvl - 1) * 0.08,
  };
}

export type SkillBranchId = 'survival' | 'mining' | 'combat';

export interface SkillNodeDef {
  id: string;
  branch: SkillBranchId;
  tier: 1 | 2 | 3 | 4;
  name: string;
  description: string;
  effectSummary: string;
  requiresSkillId?: string;
  minLevel: number;
  pointCost: number;
}

export const SKILL_BRANCH_META: Record<
  SkillBranchId,
  { id: SkillBranchId; name: string; subtitle: string; color: string }
> = {
  survival: {
    id: 'survival',
    name: 'Sobrevivência & Traje',
    subtitle: 'Oxigênio, metabolismo, blindagem e propulsão',
    color: '#38bdf8',
  },
  mining: {
    id: 'mining',
    name: 'Mineração & Engenharia',
    subtitle: 'Eficiência do extrator, rendimento e saques',
    color: '#f59e0b',
  },
  combat: {
    id: 'combat',
    name: 'Combate & Tática',
    subtitle: 'Poder de fogo, munição e caça de Angelitas',
    color: '#f43f5e',
  },
};

export const SKILL_TREE: SkillNodeDef[] = [
  // Branch 1: Survival & Suit
  {
    id: 'surv_lungs',
    branch: 'survival',
    tier: 1,
    name: 'Pulmão Biônico',
    description: 'Recirculador molecular de O₂ integrado ao capacete espacial.',
    effectSummary: '-20% consumo de O₂ · +20 O₂ máx.',
    minLevel: 2,
    pointCost: 1,
  },
  {
    id: 'surv_metabolism',
    branch: 'survival',
    tier: 2,
    name: 'Metabolismo Criogênico',
    description: 'Estabiliza hidratação e nutrientes em ambientes hostis.',
    effectSummary: '-25% consumo de Fome e Sede',
    requiresSkillId: 'surv_lungs',
    minLevel: 3,
    pointCost: 1,
  },
  {
    id: 'surv_exosuit',
    branch: 'survival',
    tier: 3,
    name: 'Exoesqueleto Reforçado',
    description: 'Placas compostas de titânio protegem contra ataques e quedas.',
    effectSummary: '+35 Vida Máx. · -15% dano recebido',
    requiresSkillId: 'surv_metabolism',
    minLevel: 4,
    pointCost: 1,
  },
  {
    id: 'surv_jetpack',
    branch: 'survival',
    tier: 4,
    name: 'Propulsor Iônico',
    description: 'Servomotores leves ampliam agilidade, tempo de voo do jetpack e booster espacial.',
    effectSummary: '+18% velocidade · +1.5s Jetpack / Booster',
    requiresSkillId: 'surv_exosuit',
    minLevel: 5,
    pointCost: 1,
  },

  // Branch 2: Mining & Engineering
  {
    id: 'mine_laser',
    branch: 'mining',
    tier: 1,
    name: 'Feixe Otimizado',
    description: 'Calibração de alta frequência acelera a quebra de rochas e asteroides.',
    effectSummary: '+20% velocidade de mineração',
    minLevel: 2,
    pointCost: 1,
  },
  {
    id: 'mine_battery',
    branch: 'mining',
    tier: 2,
    name: 'Célula Econômica',
    description: 'Capacitores regenerativos reduzem o consumo da bateria do extrator.',
    effectSummary: '-35% gasto de bateria do Extrator',
    requiresSkillId: 'mine_laser',
    minLevel: 3,
    pointCost: 1,
  },
  {
    id: 'mine_yield',
    branch: 'mining',
    tier: 3,
    name: 'Extração Profunda',
    description: 'Separação magnética recupera fragmentos extras de minérios raros.',
    effectSummary: '35% chance de +1 minério extra',
    requiresSkillId: 'mine_battery',
    minLevel: 4,
    pointCost: 1,
  },
  {
    id: 'mine_fortune',
    branch: 'mining',
    tier: 4,
    name: 'Prospecção Estelar',
    description: 'Scanner de alta precisão localiza compartimentos ocultos de saque.',
    effectSummary: '+25% recompensas em Caixas, Masmorras e Órbita',
    requiresSkillId: 'mine_yield',
    minLevel: 5,
    pointCost: 1,
  },

  // Branch 3: Combat & Tactics
  {
    id: 'comb_plasma',
    branch: 'combat',
    tier: 1,
    name: 'Sobrecarga de Plasma',
    description: 'Bobinas de alta tensão elevam o impacto de armas e canhões de nave.',
    effectSummary: '+20% dano em combate',
    minLevel: 2,
    pointCost: 1,
  },
  {
    id: 'comb_ammo',
    branch: 'combat',
    tier: 2,
    name: 'Reciclador Tático',
    description: 'Condensador térmico reaproveita parte da carga de plasma disparada.',
    effectSummary: '25% chance de tiro sem gastar munição',
    requiresSkillId: 'comb_plasma',
    minLevel: 3,
    pointCost: 1,
  },
  {
    id: 'comb_hunter',
    branch: 'combat',
    tier: 3,
    name: 'Caçador de Angelitas',
    description: 'Extração limpa dos núcleos energéticos de piratas e unidades hostis abatidas.',
    effectSummary: '+1 Angelita extra por inimigo derrotado',
    requiresSkillId: 'comb_ammo',
    minLevel: 4,
    pointCost: 1,
  },
  {
    id: 'comb_vanguard',
    branch: 'combat',
    tier: 4,
    name: 'Vanguarda Galáctica',
    description: 'Treinamento de elite amplia dano crítico e bônus de créditos.',
    effectSummary: '+25% dano adicional · +20% Créditos de saques',
    requiresSkillId: 'comb_hunter',
    minLevel: 5,
    pointCost: 1,
  },
];

export interface SkillBonuses {
  bonusHealth: number;
  bonusOxygen: number;
  bonusJetpackSec: number;
  o2DrainMult: number;
  hungerThirstDrainMult: number;
  damageTakenMult: number;
  moveSpeedMult: number;
  jetpackDrainMult: number;
  miningSpeedMult: number;
  extractorEnergyMult: number;
  oreBonusChance: number;
  lootBonusMult: number;
  weaponDamageMult: number;
  ammoSaveChance: number;
  bonusEnemyAngelitas: number;
  creditBonusMult: number;
}

export function getSkillBonuses(unlockedSkills: string[]): SkillBonuses {
  const has = (id: string) => unlockedSkills.includes(id);
  const dmg1 = has('comb_plasma') ? 0.2 : 0;
  const dmg2 = has('comb_vanguard') ? 0.25 : 0;
  return {
    bonusHealth: has('surv_exosuit') ? 35 : 0,
    bonusOxygen: has('surv_lungs') ? 20 : 0,
    bonusJetpackSec: has('surv_jetpack') ? 1.5 : 0,
    o2DrainMult: has('surv_lungs') ? 0.8 : 1.0,
    hungerThirstDrainMult: has('surv_metabolism') ? 0.75 : 1.0,
    damageTakenMult: has('surv_exosuit') ? 0.85 : 1.0,
    moveSpeedMult: has('surv_jetpack') ? 1.18 : 1.0,
    jetpackDrainMult: has('surv_jetpack') ? 0.7 : 1.0,
    miningSpeedMult: has('mine_laser') ? 1.2 : 1.0,
    extractorEnergyMult: has('mine_battery') ? 0.65 : 1.0,
    oreBonusChance: has('mine_yield') ? 0.35 : 0,
    lootBonusMult: has('mine_fortune') ? 1.25 : 1.0,
    weaponDamageMult: 1 + dmg1 + dmg2,
    ammoSaveChance: has('comb_ammo') ? 0.25 : 0,
    bonusEnemyAngelitas: has('comb_hunter') ? 1 : 0,
    creditBonusMult: has('comb_vanguard') ? 1.2 : 1.0,
  };
}

export function getAvailableSkillPoints(playerLevel: number, unlockedSkills: string[]): number {
  const earned = Math.max(0, playerLevel - 1);
  const spent = unlockedSkills.reduce((sum, id) => {
    const node = SKILL_TREE.find((s) => s.id === id);
    return sum + (node ? node.pointCost : 1);
  }, 0);
  return Math.max(0, earned - spent);
}

export interface TechNodeDef {
  id: string;
  tier: 1 | 2 | 3 | 4;
  category: 'gear' | 'base' | 'ship';
  name: string;
  description: string;
  angelitaCost: number;
  requiresTechIds: string[];
  unlocksRecipeIds: string[];
}

export const TECH_TREE: TechNodeDef[] = [
  {
    id: 'tech_extractor_2',
    tier: 1,
    category: 'gear',
    name: 'Extração Avançada Nv. 2',
    description: 'Libera a fabricação do Extrator Nv. 2 para minerar jazidas de Titânio.',
    angelitaCost: 2,
    requiresTechIds: [],
    unlocksRecipeIds: ['upgrade_miner_2'],
  },
  {
    id: 'tech_life_support',
    tier: 1,
    category: 'base',
    name: 'Suporte de Vida Colonial',
    description: 'Desbloqueia Tanque O₂ Médio, Gerador de O₂, Painel Solar e Farol de Base.',
    angelitaCost: 2,
    requiresTechIds: [],
    unlocksRecipeIds: ['upgrade_o2_2', 'o2gen', 'solar', 'lamp'],
  },
  {
    id: 'tech_plasma_arms',
    tier: 2,
    category: 'gear',
    name: 'Armamento de Plasma Nv. 2',
    description: 'Desbloqueia o Rifle de Plasma Nv. 2 com dobro de poder de fogo.',
    angelitaCost: 3,
    requiresTechIds: ['tech_extractor_2'],
    unlocksRecipeIds: ['upgrade_weapon_2'],
  },
  {
    id: 'tech_hydroponics',
    tier: 2,
    category: 'base',
    name: 'Bioengenharia & Tanque Grande',
    description: 'Libera Estufa Hidropônica e Tanque de O₂ Grande (150 O₂).',
    angelitaCost: 3,
    requiresTechIds: ['tech_life_support'],
    unlocksRecipeIds: ['hydroponics', 'upgrade_o2_3'],
  },
  {
    id: 'tech_extractor_3',
    tier: 2,
    category: 'gear',
    name: 'Extração de Plasma Nv. 3',
    description: 'Libera o Extrator Nv. 3 para minerar Cristais de Plasma energéticos.',
    angelitaCost: 4,
    requiresTechIds: ['tech_extractor_2'],
    unlocksRecipeIds: ['upgrade_miner_3'],
  },
  {
    id: 'tech_hover_veh',
    tier: 2,
    category: 'ship',
    name: 'Propulsão Repulsora (HV)',
    description: 'Desbloqueia o Núcleo Planador (HV) e Módulos de Carga para veículos.',
    angelitaCost: 4,
    requiresTechIds: ['tech_extractor_2'],
    unlocksRecipeIds: ['hover_core', 'cargo_pod'],
  },
  {
    id: 'tech_small_ship',
    tier: 3,
    category: 'ship',
    name: 'Engenharia Orbital (Nave SV)',
    description: 'Desbloqueia Cabine SV, Propulsores e Combustível Orbital para subir à órbita.',
    angelitaCost: 6,
    requiresTechIds: ['tech_extractor_3'],
    unlocksRecipeIds: ['cockpit_small', 'thruster', 'orbital_fuel'],
  },
  {
    id: 'tech_extractor_4',
    tier: 3,
    category: 'gear',
    name: 'Mineração Quântica Nv. 4',
    description: 'Desbloqueia o Extrator Quântico Nv. 4 para extrair Ouro Estelar e Magma.',
    angelitaCost: 6,
    requiresTechIds: ['tech_extractor_3'],
    unlocksRecipeIds: ['upgrade_miner_4'],
  },
  {
    id: 'tech_jump_drive',
    tier: 4,
    category: 'ship',
    name: 'Propulsão de Salto Quântico',
    description: 'Desbloqueia Motor de Salto e Células de Salto para viajar entre planetas.',
    angelitaCost: 8,
    requiresTechIds: ['tech_small_ship'],
    unlocksRecipeIds: ['jump_drive', 'jump_fuel'],
  },
  {
    id: 'tech_renewables',
    tier: 1,
    category: 'base',
    name: 'Engenharia Hídrica & Eólica',
    description: 'Desbloqueia Bomba Hidrelétrica, Turbina Eólica, Gerador a Carvão e Escotilha de Nave.',
    angelitaCost: 2,
    requiresTechIds: ['tech_life_support'],
    unlocksRecipeIds: ['water_pump', 'wind_turbine', 'coal_generator', 'ship_door'],
  },
  {
    id: 'tech_fission',
    tier: 3,
    category: 'base',
    name: 'Energia Nuclear de Fissão',
    description: 'Desbloqueia o Reator de Fissão a Urânio com resfriamento a água (+140 kW).',
    angelitaCost: 5,
    requiresTechIds: ['tech_renewables', 'tech_extractor_3'],
    unlocksRecipeIds: ['fission_reactor'],
  },
  {
    id: 'tech_fusion',
    tier: 4,
    category: 'base',
    name: 'Fusão Nuclear Tokamak',
    description: 'Desbloqueia o Reator de Fusão de Deutério/Água (+350 kW) para bases e naves capitais.',
    angelitaCost: 9,
    requiresTechIds: ['tech_fission', 'tech_extractor_4'],
    unlocksRecipeIds: ['fusion_reactor'],
  },
  {
    id: 'tech_capital_ship',
    tier: 4,
    category: 'ship',
    name: 'Engenharia de Nave Capital (CV)',
    description: 'Desbloqueia a Ponte de Nave Capital CV para saltos interestelares.',
    angelitaCost: 10,
    requiresTechIds: ['tech_jump_drive', 'tech_extractor_4'],
    unlocksRecipeIds: ['core_large'],
  },
];

export function getTechForRecipe(recipeId: string): TechNodeDef | null {
  return TECH_TREE.find((t) => t.unlocksRecipeIds.includes(recipeId)) ?? null;
}

export function isRecipeTechUnlocked(
  recipeId: string,
  unlockedTechs: string[],
  gameMode: GameMode,
): boolean {
  if (gameMode === 'creative') return true;
  const reqTech = getTechForRecipe(recipeId);
  if (!reqTech) return true;
  return unlockedTechs.includes(reqTech.id);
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

const CLASSIC_PLANET_VILLAGES: Record<string, { name: string; x: number; z: number }> = {
  kepler: { name: 'Entreposto Polaris Akua', x: -38, z: -28 },
  gliese: { name: 'Vila Termal Polaris Ningues', x: 34, z: -32 },
  vespera: { name: 'Posto Avançado Talon Masperon', x: -34, z: 36 },
  aether: { name: 'Colônia Comercial Omicron', x: 36, z: 28 },
  kronos: { name: 'Refinaria Polaris Skillon', x: -40, z: -26 },
  nyx: { name: 'Refúgio Orbital Oscutune', x: 32, z: -36 },
  verdantia: { name: 'Santuário Botânico Sylva', x: -34, z: -30 },
  solaris: { name: 'Oásis Solar Helios-V', x: 38, z: 26 },
  thalassa: { name: 'Porto Criogênico Thalassa', x: -36, z: 32 },
};

const PROCEDURAL_VILLAGE_CACHE = new Map<string, { name: string; x: number; z: number }>();
const CLASSIC_VILLAGE_SEEDED_CACHE = new Map<string, { name: string; x: number; z: number }>();

export const PLANET_VILLAGES: Record<PlanetId, { name: string; x: number; z: number }> = new Proxy(
  CLASSIC_PLANET_VILLAGES,
  {
    get(target, prop) {
      if (typeof prop !== 'string') return Reflect.get(target, prop);
      if (prop in target) {
        if (activeGalaxySeedNum === 0) return target[prop];
        let cachedClassic = CLASSIC_VILLAGE_SEEDED_CACHE.get(prop);
        if (!cachedClassic) {
          const base = target[prop];
          let salt = 101;
          for (let i = 0; i < prop.length; i++) salt = (salt * 31 + prop.charCodeAt(i)) | 0;
          const rot = rotateCoordForGalaxySeed(base.x, base.z, salt, activeGalaxySeedNum);
          cachedClassic = { name: base.name, x: rot.x, z: rot.z };
          CLASSIC_VILLAGE_SEEDED_CACHE.set(prop, cachedClassic);
        }
        return cachedClassic;
      }
      let cached = PROCEDURAL_VILLAGE_CACHE.get(prop);
      if (!cached) {
        const pCfg = PLANETS[prop];
        cached = buildProceduralPlanetVillage(prop, pCfg?.name ?? prop, activeGalaxySeedNum);
        PROCEDURAL_VILLAGE_CACHE.set(prop, cached);
      }
      return cached;
    },
  },
);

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
  WATER: 24, // Água planetária líquida (mares, lagos, rios e poças subterrâneas)
  COAL_ORE: 25, // Minério de Carvão Mineral (combustível termoelétrico)
  URANIUM_ORE: 26, // Minério de Urânio Enriquecido (combustível nuclear de fissão)
  WATER_PUMP: 27, // Bomba Hidrelétrica / Captação de Água (gera energia + resfria reatores)
  WIND_TURBINE: 28, // Turbina Eólica (gera energia limpa com vento e altitude)
  COAL_GENERATOR: 29, // Gerador Termoelétrico a Carvão (+30% eficiência com vapor d'água)
  FISSION_REACTOR: 30, // Reator Nuclear de Fissão (alta potência, exige resfriamento hídrico)
  FUSION_REACTOR: 31, // Reator Nuclear de Fusão Tokamak (energia máxima com Água/Deutério)
  SHIP_DOOR: 32, // Escotilha / Porta Pressurizada de Nave e Base (atravessável a pé)
  FARMLAND: 33, // Terra Arada fértil (criada com a Enxada de Titânio — +40% crescimento)
  SPRINKLER: 34, // Aspersor Básico (rega automaticamente área 3×3 ao redor)
  IRIDIUM_SPRINKLER: 35, // Aspersor de Irídio (rega área 5×5 + bônus de qualidade)
  SCARECROW: 36, // Espantalho Orbital (protege lavouras num raio de 8 blocos + qualidade)
  SHIPPING_BIN: 37, // Caixa de Expedição (venda rápida de colheitas e produtos artesanais)
  ARTISAN_KEG: 38, // Barril Artesanal (produz Vinho, Geleia, Suco, Queijo, Maionese e Tecido)
  CPU_EXTENDER_T2: 39, // Extensor de CPU Tier 2 (1x necessário para desbloquear CPU T2)
  CPU_EXTENDER_T3: 40, // Extensor de CPU Tier 3 (2x necessários para desbloquear CPU T3)
  CPU_EXTENDER_T4: 41, // Extensor de CPU Tier 4 (4x necessários para desbloquear CPU T4)
  POWER_CAPACITOR: 42, // Capacitor de Energia (+65 kWh de reserva e proteção contra Redline)
  CARGO_EXTENDER: 43, // Extensor de Carga (+4.500 L de volume de carga + 35 slots)
  CLONE_CHAMBER: 44, // Câmara de Clonagem (Ponto de Respawn vinculável para BA e CV)
} as const;

export type BlockIdValue = (typeof BlockId)[keyof typeof BlockId];

export const HOTBAR_SIZE = 9;
export const INVENTORY_SIZE = 36; // 0..8 = Hotbar, 9..35 = Mochila (3x9)
export const STORAGE_SLOT_COUNT = 27; // 3x9 Base Storage Container
export const MAX_STACK_SIZE = 64;

export type SpecialItemId =
  | 'multitool'
  | 'farm_hoe'
  | 'watering_can'
  | 'fertilizer_speed'
  | 'fertilizer_quality'
  | 'animal_feed'
  | 'angelita'
  | 'water'
  | 'food'
  | 'o2_tank'
  | 'ammo'
  | 'energy_cell'
  | 'orbital_fuel'
  | 'jump_fuel'
  | 'seed_fungo'
  | 'seed_fruta'
  | 'seed_alga'
  | 'seed_angelita'
  | 'seed_parsnip'
  | 'seed_strawberry'
  | 'seed_blueberry'
  | 'seed_melon'
  | 'seed_pumpkin'
  | 'seed_starfruit';

export type InventoryItemId =
  | `block:${BlockIdValue}`
  | `item:${SpecialItemId}`
  | `weapon:${string}`
  | `armor:${string}`;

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

export function weaponToItemId(weaponId: string): InventoryItemId {
  return `weapon:${weaponId}`;
}

export function armorToItemId(armorDefId: string): InventoryItemId {
  return `armor:${armorDefId}`;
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

export function itemIdToWeapon(itemId: InventoryItemId): string | null {
  if (!itemId.startsWith('weapon:')) return null;
  const id = itemId.slice(7);
  return id || null;
}

export function itemIdToArmor(itemId: InventoryItemId): string | null {
  if (!itemId.startsWith('armor:')) return null;
  const id = itemId.slice(6);
  return id || null;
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
  multitool: {
    id: 'multitool',
    name: 'Multiferramenta Extratora',
    shortName: 'Multitool',
    accentColor: '#38bdf8',
    maxStack: 1,
    description:
      'Coloque na Barra Rápida (1–9) e selecione para minerar minérios e asteroides. Atalho rápido: Tab.',
  },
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
  o2_tank: {
    id: 'o2_tank',
    name: 'Tanque de O₂ Portátil',
    shortName: 'Tanque O₂',
    accentColor: '#67e8f9',
    maxStack: 64,
    description: 'Recarrega +100% do Oxigênio do traje instantaneamente. Use na barra rápida ou pressione Z.',
  },
  ammo: {
    id: 'ammo',
    name: 'Munição de Plasma',
    shortName: 'Munição',
    accentColor: '#f97316',
    maxStack: 64,
    description: 'Cartuchos de energia para armas procedurais de plasma.',
  },
  energy_cell: {
    id: 'energy_cell',
    name: 'Célula de Energia',
    shortName: 'Célula',
    accentColor: '#22c55e',
    maxStack: 64,
    description: 'Recarrega 100% da bateria da Multiferramenta. Use na barra rápida ou pressione R.',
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
  seed_fungo: {
    id: 'seed_fungo',
    name: 'Semente de Fungo Estelar',
    shortName: 'Sem. Fungo',
    accentColor: '#34d399',
    maxStack: 64,
    description: 'Plante em Regolito ou Estufa Hidropônica (E / Botão Dir.). Colhe 3× Fungo Estelar.',
  },
  seed_fruta: {
    id: 'seed_fruta',
    name: 'Semente de Fruta Solar',
    shortName: 'Sem. Fruta',
    accentColor: '#fbbf24',
    maxStack: 64,
    description: 'Plante em Regolito ou Estufa Hidropônica. Colhe 2× Ração Espacial + 1× Água.',
  },
  seed_alga: {
    id: 'seed_alga',
    name: 'Semente de Alga de O₂',
    shortName: 'Sem. Alga',
    accentColor: '#38bdf8',
    maxStack: 64,
    description: 'Plante em Regolito ou Estufa Hidropônica. Colhe Gelo de O₂ + 1× Tanque de O₂.',
  },
  seed_angelita: {
    id: 'seed_angelita',
    name: 'Semente de Flor Angelita',
    shortName: 'Sem. Angelita',
    accentColor: '#e879f9',
    maxStack: 64,
    description: 'Cultivo raro. Plante em Terra Arada, Regolito ou Hidroponia para colher Angelitas.',
  },
  farm_hoe: {
    id: 'farm_hoe',
    name: 'Enxada de Titânio',
    shortName: 'Enxada',
    accentColor: '#d97706',
    maxStack: 1,
    description: 'Use Botão Direito em Regolito para arar o solo em Terra Arada (+40% velocidade de crescimento).',
  },
  watering_can: {
    id: 'watering_can',
    name: 'Regador Agrícola',
    shortName: 'Regador',
    accentColor: '#0ea5e9',
    maxStack: 1,
    description: 'Rega até 3×3 lavouras sem gastar Garrafas! Recarregue de graça mirando em qualquer água (Botão Dir.).',
  },
  fertilizer_speed: {
    id: 'fertilizer_speed',
    name: 'Fertilizante Solo-Rápido',
    shortName: 'Fert. Rápido',
    accentColor: '#22c55e',
    maxStack: 64,
    description: 'Aplique com Botão Dir. em uma lavoura para acelerar o crescimento em +45%.',
  },
  fertilizer_quality: {
    id: 'fertilizer_quality',
    name: 'Húmus Estelar (Qualidade)',
    shortName: 'Húmus Estelar',
    accentColor: '#facc15',
    maxStack: 64,
    description: 'Aplique com Botão Dir. em uma lavoura para aumentar muito a chance de colheita Ouro/Irídio.',
  },
  animal_feed: {
    id: 'animal_feed',
    name: 'Ração de Feno Estelar',
    shortName: 'Feno',
    accentColor: '#eab308',
    maxStack: 64,
    description: 'Alimenta Galinhas, Vacas, Ovelhas e Porcos para produzir Ovos, Leite, Lã e Trufas.',
  },
  seed_parsnip: {
    id: 'seed_parsnip',
    name: 'Semente de Chirívia Orbital',
    shortName: 'Sem. Chirívia',
    accentColor: '#fde68a',
    maxStack: 64,
    description: 'Primavera · Rápida (34s). Ideal para começar a fazendinha e lucrar rápido!',
  },
  seed_strawberry: {
    id: 'seed_strawberry',
    name: 'Semente de Morango Cósmico',
    shortName: 'Sem. Morango',
    accentColor: '#fb7185',
    maxStack: 64,
    description: 'Primavera · Rebrota automaticamente! Produz Morangos valiosos para Vinho Estelar.',
  },
  seed_blueberry: {
    id: 'seed_blueberry',
    name: 'Semente de Mirtilo Nebular',
    shortName: 'Sem. Mirtilo',
    accentColor: '#60a5fa',
    maxStack: 64,
    description: 'Verão · Rebrota e colhe 3–4 frutos por pé! Campeão de lucro em Geleia Cósmica.',
  },
  seed_melon: {
    id: 'seed_melon',
    name: 'Semente de Melão Solar',
    shortName: 'Sem. Melão',
    accentColor: '#f472b6',
    maxStack: 64,
    description: 'Verão · Fruto nobre de alto valor em Créditos e ótimo para Vinho Estelar.',
  },
  seed_pumpkin: {
    id: 'seed_pumpkin',
    name: 'Semente de Abóbora de Outono',
    shortName: 'Sem. Abóbora',
    accentColor: '#f97316',
    maxStack: 64,
    description: 'Outono · Abóbora pesada de alto lucro na Caixa de Expedição e em Suco Artesanal.',
  },
  seed_starfruit: {
    id: 'seed_starfruit',
    name: 'Semente de Fruta Estrela',
    shortName: 'Sem. Estrela',
    accentColor: '#facc15',
    maxStack: 64,
    description: 'Verão / Estufa · Cultura lendária com rebrota! A mais valiosa da galáxia.',
  },
};

export function getInventoryItemMeta(
  itemId: InventoryItemId,
  weaponsArsenal?: ProceduralWeapon[],
): {
  name: string;
  shortName: string;
  accentColor: string;
  maxStack: number;
  description: string;
  blockId: BlockIdValue | null;
  specialId: SpecialItemId | null;
  weaponId: string | null;
  armorId: string | null;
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
      weaponId: null,
      armorId: null,
    };
  }
  const wId = itemIdToWeapon(itemId);
  if (wId !== null) {
    const weapon = weaponsArsenal?.find((w) => w.id === wId) ?? null;
    if (weapon) {
      const durPct =
        weapon.maxDurability > 0 ? Math.round((weapon.durability / weapon.maxDurability) * 100) : 0;
      const repairsLeft = Math.max(0, weapon.maxRepairs - weapon.repairsUsed);
      return {
        name: weapon.name,
        shortName: weapon.name.split(' ').slice(0, 2).join(' '),
        accentColor: weapon.primaryColor || '#fb923c',
        maxStack: 1,
        description: `Arma Procedural Nv.${weapon.level} · Integridade ${durPct}% · ${repairsLeft}/3 consertos. Selecione na Barra (ou Tab) para disparar.`,
        blockId: null,
        specialId: null,
        weaponId: wId,
        armorId: null,
      };
    }
    return {
      name: 'Arma Procedural',
      shortName: 'Arma',
      accentColor: '#fb923c',
      maxStack: 1,
      description: 'Coloque na Barra Rápida e selecione (ou pressione Tab) para empunhar e disparar.',
      blockId: null,
      specialId: null,
      weaponId: wId,
      armorId: null,
    };
  }
  const aId = itemIdToArmor(itemId);
  if (aId !== null) {
    const aDef = ARMOR_DEFS[aId];
    if (aDef) {
      return {
        name: aDef.name,
        shortName: aDef.shortName,
        accentColor: aDef.accentColor,
        maxStack: 1,
        description: `[${ARMOR_SLOT_LABELS[aDef.slot]}] ${aDef.description} Clique Dir. ou equipe no Inventário (I).`,
        blockId: null,
        specialId: null,
        weaponId: null,
        armorId: aId,
      };
    }
  }
  const sId = itemIdToSpecial(itemId);
  const sDef = (sId && SPECIAL_ITEM_DEFS[sId]) ? SPECIAL_ITEM_DEFS[sId] : SPECIAL_ITEM_DEFS.angelita;
  return {
    name: sDef.name,
    shortName: sDef.shortName,
    accentColor: sDef.accentColor,
    maxStack: sDef.maxStack,
    description: sDef.description,
    blockId: null,
    specialId: sId,
    weaponId: null,
    armorId: null,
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
  BlockId.CRAFTING_BENCH,
  BlockId.STORAGE_CRATE,
  BlockId.COAL_GENERATOR,
  BlockId.FISSION_REACTOR,
  BlockId.FUSION_REACTOR,
  BlockId.SHIP_DOOR,
  BlockId.CPU_EXTENDER_T2,
  BlockId.CPU_EXTENDER_T3,
  BlockId.CPU_EXTENDER_T4,
  BlockId.POWER_CAPACITOR,
  BlockId.CARGO_EXTENDER,
  BlockId.CLONE_CHAMBER,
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
    maxBlocks: 56,
    buildHalfExtent: 5,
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
    maxBlocks: 110,
    buildHalfExtent: 6,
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
    maxBlocks: 340,
    buildHalfExtent: 10,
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
  hasCraftingBench?: boolean;
  hasHydroponics?: boolean;
  hasDoor?: boolean;
  solarCount?: number;
  coalGenCount?: number;
  fissionCount?: number;
  fusionCount?: number;
  interiorWalkableCount?: number;
  cargoCapacity: number;
  orbitalFuel: number;
  maxOrbitalFuel: number;
  jumpFuel: number;
  maxJumpFuel: number;
  cargo: Record<number, number>;
  /** Optional Empyrion-style ship capacitor charge (kWh) */
  batteryKwh?: number;
  /** Optional signal group switches (thrusters economy, production, lifeSupport, lights, warp) */
  signalGroups?: SignalGroupState;
  /** Optional combat-damaged CPU extenders counter for telemetry */
  damagedExtenders?: Partial<Record<2 | 3 | 4, number>>;
}

export interface ShipSummaryHud {
  shipClass: ShipClass;
  blockCount: number;
  thrusterCount: number;
  jumpDriveCount: number;
  cargoPodCount: number;
  hasO2Gen: boolean;
  hasCraftingBench: boolean;
  hasHydroponics: boolean;
  hasDoor: boolean;
  reactorCount: number;
  fusionCount: number;
  interiorWalkableCount: number;
  shipPowerKw: number;
  cargoUsed: number;
  cargoCapacity: number;
  orbitalFuel: number;
  maxOrbitalFuel: number;
  jumpFuel: number;
  maxJumpFuel: number;
  canJumpLocal: boolean;
  canJumpInterstellar: boolean;
  cargo: Record<number, number>;
  /** Full Empyrion-style Engineering Stats (CPU, Power/Capacitor, Mass/Volume, TWR, Bottlenecks) */
  gridStats?: GridStats;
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
  interiorWalkableCount: number;
  reactorCount: number;
  readyToMount: boolean;
  /** Preview engineering diagnostics before mounting */
  gridStats?: GridStats;
}

export interface ShipInteriorPrompt {
  kind: 'pilot' | 'craft' | 'cargo' | 'power' | 'exit' | 'clone_chamber';
  label: string;
}

export interface PowerGridHud {
  context: 'base' | 'ship';
  solarKw: number;
  windKw: number;
  hydroKw: number;
  coalKw: number;
  fissionKw: number;
  fusionKw: number;
  totalGenerationKw: number;
  totalDemandKw: number;
  netKw: number;
  batteryKwh: number;
  maxBatteryKwh: number;
  waterSupplyActive: boolean;
  waterPumpsCount: number;
  windTurbinesCount: number;
  solarPanelsCount: number;
  coalGensCount: number;
  fissionReactorsCount: number;
  fusionReactorsCount: number;
  coalFuelSec: number;
  uraniumFuelSec: number;
  deuteriumWaterSec: number;
  fissionTempC: number;
  fissionWaterCooled: boolean;
  coalSteamBoost: boolean;
  fusionIgnited: boolean;
  windSpeedPct: number;
  sunEfficiencyPct: number;
  /** Empyrion-style engineering stats for the active Base (BA) or Ship (HV/SV/CV) */
  gridStats?: GridStats;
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
  0: {
    tier: 0,
    name: 'Mãos (Coleta Manual)',
    speedMult: 0.14,
    energyCost: 0,
    color: '#94a3b8',
    unlocks: 'Força mínima (apenas Regolito, Basalto e Fungos) — fabrique a Multiferramenta em (C)',
  },
  1: {
    tier: 1,
    name: 'Multiferramenta Nv. 1',
    speedMult: 1.0,
    energyCost: 12,
    color: '#38bdf8',
    unlocks: 'Regolito, Basalto, Carvão, Gelo O₂, Fungos e Blocos',
  },
  2: {
    tier: 2,
    name: 'Multiferramenta Nv. 2',
    speedMult: 1.3,
    energyCost: 10,
    color: '#f59e0b',
    unlocks: 'Libera Minério de Titânio',
  },
  3: {
    tier: 3,
    name: 'Multiferramenta Nv. 3',
    speedMult: 1.6,
    energyCost: 8.5,
    color: '#22d3ee',
    unlocks: 'Libera Cristais de Plasma e Urânio Nuclear',
  },
  4: {
    tier: 4,
    name: 'Multiferramenta Nv. 4',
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
    minMiningTier: 0,
    dropId: BlockId.REGOLITH,
    dropCount: 1,
    category: 'natural',
    tiles: [0, 1, 2],
    accentColor: '#b86141',
    description: 'Solo fértil de superfície. Coletável à mão; aceita sementes para plantação.',
  },
  [BlockId.ALIEN_ROCK]: {
    id: BlockId.ALIEN_ROCK,
    name: 'Basalto Estelar',
    shortName: 'Basalto',
    solid: true,
    transparent: false,
    hardness: 0.68,
    minMiningTier: 0,
    dropId: BlockId.ALIEN_ROCK,
    dropCount: 1,
    category: 'natural',
    tiles: [2, 2, 2],
    accentColor: '#64748b',
    description: 'Rocha densa coletável à mão para fabricar a Multiferramenta e a Bancada.',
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
    description: 'Requer Multiferramenta Nv. 2. Metal essencial para bases e naves.',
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
    description: 'Requer Multiferramenta Nv. 3. Fonte de energia para células, motores e combustíveis.',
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
    description: 'Requer Multiferramenta Nv. 1. Gera Água Purificada, Tanques de O₂ e Combustível Orbital.',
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
    minMiningTier: 0,
    dropId: BlockId.ALIEN_FLORA,
    dropCount: 2,
    category: 'natural',
    tiles: [16, 16, 16],
    accentColor: '#4ade80',
    description: 'Coletável à mão. Solta sementes para plantação e biomassa para Ração Espacial.',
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
  [BlockId.WATER]: {
    id: BlockId.WATER,
    name: 'Água Planetária',
    shortName: 'Água',
    solid: false,
    transparent: true,
    hardness: 0.35,
    minMiningTier: 1,
    dropId: BlockId.WATER,
    dropCount: 1,
    category: 'natural',
    tiles: [24, 24, 24],
    accentColor: '#0ea5e9',
    description:
      'Água líquida natural. Pressione E próximo a lagos/mares para coletar água ou instale Bombas Hidrelétricas.',
  },
  [BlockId.COAL_ORE]: {
    id: BlockId.COAL_ORE,
    name: 'Carvão Mineral',
    shortName: 'Carvão',
    solid: true,
    transparent: false,
    hardness: 0.62,
    minMiningTier: 1,
    dropId: BlockId.COAL_ORE,
    dropCount: 2,
    category: 'ore',
    tiles: [24, 24, 24],
    accentColor: '#f97316',
    description: 'Extrator Nv. 1. Combustível sólido para Geradores Termoelétricos a Carvão.',
  },
  [BlockId.URANIUM_ORE]: {
    id: BlockId.URANIUM_ORE,
    name: 'Minério de Urânio',
    shortName: 'Urânio',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 1.05,
    minMiningTier: 3,
    dropId: BlockId.URANIUM_ORE,
    dropCount: 2,
    category: 'ore',
    tiles: [25, 25, 25],
    accentColor: '#84cc16',
    description: 'Requer Extrator Nv. 3. Combustível radioativo para Reatores Nucleares de Fissão.',
  },
  [BlockId.WATER_PUMP]: {
    id: BlockId.WATER_PUMP,
    name: 'Bomba Hidrelétrica',
    shortName: 'Hidro',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.7,
    minMiningTier: 1,
    dropId: BlockId.WATER_PUMP,
    dropCount: 1,
    category: 'base',
    tiles: [26, 26, 6],
    accentColor: '#06b6d4',
    description:
      'Instale perto de água: gera +18 kW hidrelétricos, resfria Reatores de Fissão, injeta vapor no Carvão e alimenta a Eletrólise.',
  },
  [BlockId.WIND_TURBINE]: {
    id: BlockId.WIND_TURBINE,
    name: 'Turbina Eólica',
    shortName: 'Eólica',
    solid: true,
    transparent: false,
    hardness: 0.72,
    minMiningTier: 1,
    dropId: BlockId.WIND_TURBINE,
    dropCount: 1,
    category: 'base',
    tiles: [27, 27, 6],
    accentColor: '#38bdf8',
    description:
      'Gera energia eólica limpa 24h por dia conforme a atmosfera e altitude do planeta (instale ao ar livre).',
  },
  [BlockId.COAL_GENERATOR]: {
    id: BlockId.COAL_GENERATOR,
    name: 'Gerador a Carvão',
    shortName: 'Termo',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.8,
    minMiningTier: 1,
    dropId: BlockId.COAL_GENERATOR,
    dropCount: 1,
    category: 'base',
    tiles: [28, 28, 6],
    accentColor: '#f97316',
    description:
      'Queima Carvão Mineral gerando +45 kW (ou +58 kW com bônus de vapor d’água conectado à rede). Pode ir em naves.',
  },
  [BlockId.FISSION_REACTOR]: {
    id: BlockId.FISSION_REACTOR,
    name: 'Reator de Fissão Nuclear',
    shortName: 'Fissão',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.95,
    minMiningTier: 1,
    dropId: BlockId.FISSION_REACTOR,
    dropCount: 1,
    category: 'base',
    tiles: [29, 29, 6],
    accentColor: '#a3e635',
    description:
      'Consome Urânio gerando até +140 kW! Exige resfriamento a água (Bomba Hidro) para potência máxima sem superaquecer.',
  },
  [BlockId.FUSION_REACTOR]: {
    id: BlockId.FUSION_REACTOR,
    name: 'Reator de Fusão Tokamak',
    shortName: 'Fusão',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 1.1,
    minMiningTier: 1,
    dropId: BlockId.FUSION_REACTOR,
    dropCount: 1,
    category: 'base',
    tiles: [30, 30, 6],
    accentColor: '#e879f9',
    description:
      'Energia estelar limpa (+350 kW) movida a Água/Deutério. Em naves, reduz o gasto de combustível em 45% e recarrega o tanque!',
  },
  [BlockId.SHIP_DOOR]: {
    id: BlockId.SHIP_DOOR,
    name: 'Escotilha Pressurizada',
    shortName: 'Escotilha',
    solid: false,
    transparent: true,
    emissive: true,
    hardness: 0.5,
    minMiningTier: 1,
    dropId: BlockId.SHIP_DOOR,
    dropCount: 1,
    category: 'ship',
    tiles: [31, 31, 31],
    accentColor: '#22d3ee',
    description:
      'Porta com campo de força atravessável a pé para entrar, caminhar e sair de naves modulares ou bases.',
  },
  [BlockId.FARMLAND]: {
    id: BlockId.FARMLAND,
    name: 'Terra Arada',
    shortName: 'Terra Arada',
    solid: true,
    transparent: false,
    hardness: 0.35,
    minMiningTier: 1,
    dropId: BlockId.REGOLITH,
    dropCount: 1,
    category: 'natural',
    tiles: [32, 1, 2],
    accentColor: '#92400e',
    description: 'Solo fértil preparado com a Enxada (+40% velocidade de crescimento das plantações).',
  },
  [BlockId.SPRINKLER]: {
    id: BlockId.SPRINKLER,
    name: 'Aspersor Agrícola (3×3)',
    shortName: 'Aspersor',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.55,
    minMiningTier: 1,
    dropId: BlockId.SPRINKLER,
    dropCount: 1,
    category: 'base',
    tiles: [33, 33, 6],
    accentColor: '#38bdf8',
    description: 'Rega automaticamente todas as 8 lavouras adjacentes (área 3×3) estilo Stardew Valley!',
  },
  [BlockId.IRIDIUM_SPRINKLER]: {
    id: BlockId.IRIDIUM_SPRINKLER,
    name: 'Aspersor de Irídio (5×5)',
    shortName: 'Asp. Irídio',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.65,
    minMiningTier: 1,
    dropId: BlockId.IRIDIUM_SPRINKLER,
    dropCount: 1,
    category: 'base',
    tiles: [34, 34, 6],
    accentColor: '#c084fc',
    description: 'Rega automaticamente 24 lavouras ao redor (área 5×5) e aumenta a velocidade de crescimento!',
  },
  [BlockId.SCARECROW]: {
    id: BlockId.SCARECROW,
    name: 'Espantalho Orbital',
    shortName: 'Espantalho',
    solid: true,
    transparent: false,
    hardness: 0.45,
    minMiningTier: 1,
    dropId: BlockId.SCARECROW,
    dropCount: 1,
    category: 'base',
    tiles: [35, 35, 35],
    accentColor: '#f59e0b',
    description: 'Protege todas as lavouras em um raio de 8 blocos contra corvos estelares e dá +12% qualidade!',
  },
  [BlockId.SHIPPING_BIN]: {
    id: BlockId.SHIPPING_BIN,
    name: 'Caixa de Expedição',
    shortName: 'Expedição',
    solid: true,
    transparent: false,
    hardness: 0.55,
    minMiningTier: 1,
    dropId: BlockId.SHIPPING_BIN,
    dropCount: 1,
    category: 'base',
    tiles: [36, 36, 36],
    accentColor: '#d97706',
    description: 'Interaja (E) para vender colheitas, ovos, leite, trufas e vinhos artesanais por Créditos!',
  },
  [BlockId.ARTISAN_KEG]: {
    id: BlockId.ARTISAN_KEG,
    name: 'Barril / Prensa Artesanal',
    shortName: 'Barril',
    solid: true,
    transparent: false,
    hardness: 0.55,
    minMiningTier: 1,
    dropId: BlockId.ARTISAN_KEG,
    dropCount: 1,
    category: 'base',
    tiles: [37, 37, 37],
    accentColor: '#b45309',
    description: 'Interaja (E) para transformar frutas, leite, ovos e trufas em bens artesanais de até 3.5× o valor!',
  },
  [BlockId.CPU_EXTENDER_T2]: {
    id: BlockId.CPU_EXTENDER_T2,
    name: 'Extensor de CPU T2',
    shortName: 'CPU T2',
    solid: true,
    transparent: false,
    hardness: 0.75,
    minMiningTier: 1,
    dropId: BlockId.CPU_EXTENDER_T2,
    dropCount: 1,
    category: 'ship',
    tiles: [38, 38, 38],
    accentColor: '#38bdf8',
    description: 'Instale 1 unidade em BA/HV/SV/CV para desbloquear CPU Tier 2 e evitar penalidade de eficiência.',
  },
  [BlockId.CPU_EXTENDER_T3]: {
    id: BlockId.CPU_EXTENDER_T3,
    name: 'Extensor de CPU T3',
    shortName: 'CPU T3',
    solid: true,
    transparent: false,
    hardness: 0.9,
    minMiningTier: 2,
    dropId: BlockId.CPU_EXTENDER_T3,
    dropCount: 1,
    category: 'ship',
    tiles: [39, 39, 39],
    accentColor: '#a855f7',
    description: 'Instale 2 unidades intactas em BA/HV/SV/CV para desbloquear CPU Tier 3 de alta capacidade.',
  },
  [BlockId.CPU_EXTENDER_T4]: {
    id: BlockId.CPU_EXTENDER_T4,
    name: 'Extensor de CPU T4',
    shortName: 'CPU T4',
    solid: true,
    transparent: false,
    hardness: 1.1,
    minMiningTier: 2,
    dropId: BlockId.CPU_EXTENDER_T4,
    dropCount: 1,
    category: 'ship',
    tiles: [40, 40, 40],
    accentColor: '#f59e0b',
    description: 'Instale 4 unidades intactas em BA/HV/SV/CV para desbloquear CPU Tier 4 (máxima potência de engenharia).',
  },
  [BlockId.POWER_CAPACITOR]: {
    id: BlockId.POWER_CAPACITOR,
    name: 'Capacitor de Energia',
    shortName: 'Capacitor',
    solid: true,
    transparent: false,
    hardness: 0.7,
    minMiningTier: 1,
    dropId: BlockId.POWER_CAPACITOR,
    dropCount: 1,
    category: 'base',
    tiles: [41, 41, 41],
    accentColor: '#22c55e',
    description: 'Adiciona +65 kWh ao banco de capacitores de Bases e Naves, absorvendo picos de Redline e reserva solar.',
  },
  [BlockId.CARGO_EXTENDER]: {
    id: BlockId.CARGO_EXTENDER,
    name: 'Extensor de Carga',
    shortName: 'Ext. Carga',
    solid: true,
    transparent: false,
    hardness: 0.65,
    minMiningTier: 1,
    dropId: BlockId.CARGO_EXTENDER,
    dropCount: 1,
    category: 'ship',
    tiles: [42, 42, 42],
    accentColor: '#fb923c',
    description: 'Expande o porão em +4.500 L de volume e +35 unidades de capacidade com baixo custo de CPU.',
  },
  [BlockId.CLONE_CHAMBER]: {
    id: BlockId.CLONE_CHAMBER,
    name: 'Câmara de Clonagem',
    shortName: 'Clonagem',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.85,
    minMiningTier: 1,
    dropId: BlockId.CLONE_CHAMBER,
    dropCount: 1,
    category: 'base',
    tiles: [43, 43, 43],
    accentColor: '#22d3ee',
    description: 'Interaja (E) em Bases (BA) ou Naves Capitais (CV) energizadas para definir seu Home Spawn ao morrer.',
  },
};

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  accentColor: string;
  surfaceTint: [number, number, number];
  rockTint: [number, number, number];
  heightOffset: number;
  roughnessMult: number;
  caveDensity: number;
  floraChance: number;
  crystalChance: number;
  iceChance: number;
  goldBoost: number;
  magmaFloor: boolean;
}

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  plains: {
    id: 'plains',
    name: 'Planícies Minerais',
    accentColor: '#38bdf8',
    surfaceTint: [1.0, 0.96, 0.9],
    rockTint: [0.95, 0.95, 0.98],
    heightOffset: 0,
    roughnessMult: 0.85,
    caveDensity: 1.0,
    floraChance: 0.022,
    crystalChance: 0.008,
    iceChance: 0.01,
    goldBoost: 0,
    magmaFloor: false,
  },
  highlands: {
    id: 'highlands',
    name: 'Cordilheira Rochosa',
    accentColor: '#94a3b8',
    surfaceTint: [0.84, 0.84, 0.9],
    rockTint: [0.82, 0.85, 0.94],
    heightOffset: 5.5,
    roughnessMult: 1.48,
    caveDensity: 1.35,
    floraChance: 0.01,
    crystalChance: 0.014,
    iceChance: 0.014,
    goldBoost: 0.018,
    magmaFloor: false,
  },
  canyon: {
    id: 'canyon',
    name: 'Cânions Profundos',
    accentColor: '#f97316',
    surfaceTint: [1.14, 0.72, 0.56],
    rockTint: [1.04, 0.68, 0.52],
    heightOffset: -2.4,
    roughnessMult: 1.3,
    caveDensity: 1.45,
    floraChance: 0.008,
    crystalChance: 0.012,
    iceChance: 0.006,
    goldBoost: 0.024,
    magmaFloor: false,
  },
  crystal_grove: {
    id: 'crystal_grove',
    name: 'Bosque Cristalino',
    accentColor: '#c084fc',
    surfaceTint: [0.76, 0.68, 1.18],
    rockTint: [0.68, 0.62, 1.08],
    heightOffset: 1.4,
    roughnessMult: 1.05,
    caveDensity: 1.25,
    floraChance: 0.018,
    crystalChance: 0.036,
    iceChance: 0.012,
    goldBoost: 0.012,
    magmaFloor: false,
  },
  spore_forest: {
    id: 'spore_forest',
    name: 'Floresta de Esporos',
    accentColor: '#22c55e',
    surfaceTint: [0.56, 1.12, 0.76],
    rockTint: [0.58, 0.88, 0.72],
    heightOffset: 0.6,
    roughnessMult: 0.92,
    caveDensity: 1.1,
    floraChance: 0.068,
    crystalChance: 0.016,
    iceChance: 0.012,
    goldBoost: 0.005,
    magmaFloor: false,
  },
  glacier: {
    id: 'glacier',
    name: 'Geleira Criogênica',
    accentColor: '#67e8f9',
    surfaceTint: [0.78, 1.06, 1.22],
    rockTint: [0.66, 0.92, 1.14],
    heightOffset: 2.2,
    roughnessMult: 1.15,
    caveDensity: 1.2,
    floraChance: 0.005,
    crystalChance: 0.015,
    iceChance: 0.056,
    goldBoost: 0.006,
    magmaFloor: false,
  },
  ashlands: {
    id: 'ashlands',
    name: 'Terras de Magma',
    accentColor: '#ef4444',
    surfaceTint: [0.72, 0.42, 0.44],
    rockTint: [0.58, 0.36, 0.4],
    heightOffset: -0.8,
    roughnessMult: 1.25,
    caveDensity: 1.4,
    floraChance: 0.004,
    crystalChance: 0.016,
    iceChance: 0.002,
    goldBoost: 0.032,
    magmaFloor: true,
  },
  dunes: {
    id: 'dunes',
    name: 'Dunas Solares',
    accentColor: '#facc15',
    surfaceTint: [1.18, 0.98, 0.62],
    rockTint: [1.02, 0.82, 0.56],
    heightOffset: 0.8,
    roughnessMult: 0.78,
    caveDensity: 1.15,
    floraChance: 0.006,
    crystalChance: 0.014,
    iceChance: 0.004,
    goldBoost: 0.022,
    magmaFloor: false,
  },
};

export interface StarSystemConfig {
  id: StarSystemId;
  index: number;
  catalogCode: string;
  name: string;
  subtitle: string;
  distanceLabel: string;
  starColor: string;
  spectralClass: SpectralClass;
  /** true para sistemas com Buraco Negro / Singularidade central */
  isBlackHole?: boolean;
  /** Sistema estelar distante conectado via Salto de Minhoca Gravitacional (custo reduzido: 1 Comb. Salto) */
  wormholeTargetSystemId?: StarSystemId;
  sector: GalaxySector;
  gx: number;
  gy: number;
  planets: PlanetId[];
  economyId: StarEconomyId;
  economyTier: EconomyTier;
  controllingFaction: HumanFactionId;
}

const CLASSIC_STAR_SYSTEMS: Record<ClassicStarSystemId, StarSystemConfig> = {
  kepler_sys: {
    id: 'kepler_sys',
    index: 0,
    catalogCode: 'AV-0001',
    name: 'Sistema Akua-Kepler',
    subtitle: 'Setor Inicial da Federação Solar · Economia de Mineração (venda em Manufatura)',
    distanceLabel: '0,0 Anos-Luz',
    starColor: '#fbbf24',
    spectralClass: 'G',
    sector: 'Núcleo Polaris',
    gx: 0,
    gy: 0,
    planets: ['kepler', 'gliese', 'vespera'],
    economyId: 'mining',
    economyTier: 2,
    controllingFaction: 'federacao',
  },
  cygnus_sys: {
    id: 'cygnus_sys',
    index: 1,
    catalogCode: 'AV-0002',
    name: 'Sistema Omicron-Cygnus',
    subtitle: 'Entreposto do Consórcio Mercante · Economia de Manufatura (compra Mineração caro)',
    distanceLabel: '14,2 Anos-Luz',
    starColor: '#38bdf8',
    spectralClass: 'B',
    sector: 'Braço de Orion',
    gx: 11.8,
    gy: -7.9,
    planets: ['aether', 'kronos', 'nyx'],
    economyId: 'manufacturing',
    economyTier: 2,
    controllingFaction: 'consorcio',
  },
  helios_sys: {
    id: 'helios_sys',
    index: 2,
    catalogCode: 'AV-0003',
    name: 'Sistema Helios-Draco',
    subtitle: 'Domínio do Sindicato Vespera · Alta Tecnologia Próspera (compra Manufatura caro)',
    distanceLabel: '28,6 Anos-Luz',
    starColor: '#f472b6',
    spectralClass: 'A',
    sector: 'Nebulosa Draco',
    gx: -21.4,
    gy: 19.0,
    planets: ['verdantia', 'solaris', 'thalassa'],
    economyId: 'high_tech',
    economyTier: 3,
    controllingFaction: 'sindicato',
  },
};

let activeGalaxySeedLabel: string = CLASSIC_GALAXY_SEED;
let activeGalaxySeedNum = 0;

let GENERATED_GALAXY = generateProceduralStarSystems(CLASSIC_STAR_SYSTEMS, activeGalaxySeedNum);

export const ALL_STAR_SYSTEMS: StarSystemConfig[] = [...GENERATED_GALAXY.systems];
export const GALAXY_TOTAL_STARS = ALL_STAR_SYSTEMS.length; // 1024
export let GALAXY_TOTAL_PLANETS = GENERATED_GALAXY.totalPlanets;
export let GALAXY_TOTAL_BLACK_HOLES = GENERATED_GALAXY.blackHoleCount;

export const STAR_SYSTEM_ORDER: StarSystemId[] = ALL_STAR_SYSTEMS.map((s) => s.id);

export const STAR_SYSTEMS: Record<StarSystemId, StarSystemConfig> = new Proxy(
  CLASSIC_STAR_SYSTEMS as Record<string, StarSystemConfig>,
  {
    get(_target, prop) {
      if (typeof prop !== 'string') return undefined;
      return GENERATED_GALAXY.systemMap.get(prop) ?? CLASSIC_STAR_SYSTEMS.kepler_sys;
    },
    has(_target, prop) {
      return typeof prop === 'string' && GENERATED_GALAXY.systemMap.has(prop);
    },
  },
);

export interface PlanetConfig {
  id: PlanetId;
  systemId: StarSystemId;
  name: string;
  subtitle: string;
  gravity: number;
  gravityLabel: string;
  atmosphere: string;
  /** true = oxigênio natural respirável na superfície (sem dreno de O₂ fora d'água) */
  breathableAtmosphere?: boolean;
  /** Etiqueta de clima exibida no HUD (ex: Temperado · 22°C) */
  climateLabel?: string;
  /** Temperatura ambiente média em °C */
  temperatureC?: number;
  /** Multiplicador de gasto de sede e fome (ex: 0.55 em mundos temperados fáceis) */
  metabolismMult?: number;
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
  seaLevel: number; // 0 = mundo árido/vulcânico sem oceanos de superfície
  waterTint: [number, number, number];
  biomes: BiomeId[];
  seed: number;
  ringPlanetColor: number;
  ringColor: number;
  hazardNote: string;
}

const CLASSIC_PLANETS: Record<ClassicPlanetId, PlanetConfig> = {
  kepler: {
    id: 'kepler',
    systemId: 'kepler_sys',
    name: 'Akua-442 (Kepler)',
    subtitle: 'Paraíso Temperado · Atmosfera Respirável',
    gravity: 15.0,
    gravityLabel: '0.66g',
    atmosphere: 'Respirável (21% O₂) · Clima Temperado 22°C',
    breathableAtmosphere: true,
    climateLabel: 'Temperado · 22°C',
    temperatureC: 22,
    metabolismMult: 0.55,
    o2DrainRate: 0,
    daySkyHex: 0x3b82c4,
    sunsetSkyHex: 0xc26d4a,
    nightSkyHex: 0x071124,
    fogDensity: 0.0068,
    sunColorHex: 0xfff7e2,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x3f623d,
    surfaceTint: [0.46, 0.78, 0.44],
    rockTint: [0.56, 0.54, 0.52],
    seaLevel: 9,
    waterTint: [0.14, 0.78, 0.96],
    biomes: ['plains', 'highlands', 'spore_forest', 'crystal_grove'],
    seed: 1042,
    ringPlanetColor: 0x56b881,
    ringColor: 0xd8f3dc,
    hazardNote:
      'Planeta inicial amigável: atmosfera 100% respirável, clima temperado (22°C), sede/fome mais lentas, lagos abundantes e zero piratas.',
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
    seaLevel: 9,
    waterTint: [0.34, 0.86, 1.0],
    biomes: ['glacier', 'highlands', 'crystal_grove', 'canyon'],
    seed: 2891,
    ringPlanetColor: 0x54a8d9,
    ringColor: 0xa5e6ff,
    hazardNote: 'Geleiras criogênicas, lagos polares e cavernas de gelo ricas em O₂ e Cristais.',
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
    seaLevel: 0,
    waterTint: [0.22, 0.56, 0.74],
    biomes: ['ashlands', 'canyon', 'highlands', 'crystal_grove'],
    seed: 7713,
    ringPlanetColor: 0xc94a4a,
    ringColor: 0xf4a261,
    hazardNote: 'Cavernas vulcânicas de magma ricas em Ouro Estelar para Nave Capital (CV). Mechas Zirax em patrulha.',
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
    seaLevel: 10,
    waterTint: [0.12, 0.9, 0.8],
    biomes: ['spore_forest', 'crystal_grove', 'plains', 'canyon'],
    seed: 4409,
    ringPlanetColor: 0x14b8a6,
    ringColor: 0x99f6e4,
    hazardNote: 'Florestas de esporos, lagoas turquesas bioluminescentes e grutas luminosas.',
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
    seaLevel: 0,
    waterTint: [0.24, 0.68, 0.84],
    biomes: ['dunes', 'canyon', 'highlands', 'ashlands'],
    seed: 6123,
    ringPlanetColor: 0xeab308,
    ringColor: 0xfef08a,
    hazardNote: 'Dunas solares, cânions gigantes e cavernas auríferas — ideal para comboios de HV e Nave Capital.',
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
    seaLevel: 8,
    waterTint: [0.46, 0.48, 1.0],
    biomes: ['crystal_grove', 'glacier', 'highlands', 'canyon'],
    seed: 9017,
    ringPlanetColor: 0x9333ea,
    ringColor: 0xd8b4fe,
    hazardNote: 'Fronteira de Omicron-Cygnus. Lagos quânticos violeta, cavernas profundas e asteroides de Ouro.',
  },
  verdantia: {
    id: 'verdantia',
    systemId: 'helios_sys',
    name: 'Sylva-Prime (Verdantia)',
    subtitle: 'Selva Bioluminescente de Cavernas Vivas',
    gravity: 16.0,
    gravityLabel: '0.72g',
    atmosphere: 'Rica em Oxigênio · Névoa Botânica',
    o2DrainRate: 0.36,
    daySkyHex: 0x144530,
    sunsetSkyHex: 0x2d7a4f,
    nightSkyHex: 0x04120c,
    fogDensity: 0.0078,
    sunColorHex: 0xe6ffdc,
    hemiSkyHex: 0x4ade80,
    hemiGroundHex: 0x143b24,
    surfaceTint: [0.46, 0.94, 0.52],
    rockTint: [0.32, 0.54, 0.38],
    seaLevel: 10,
    waterTint: [0.15, 0.86, 0.78],
    biomes: ['spore_forest', 'plains', 'crystal_grove', 'canyon', 'highlands'],
    seed: 12451,
    ringPlanetColor: 0x22c55e,
    ringColor: 0x86efac,
    hazardNote: 'Baixíssima perda de O₂, rios cristalinos na selva e redes extensas de cavernas vivas.',
  },
  solaris: {
    id: 'solaris',
    systemId: 'helios_sys',
    name: 'Helios-V (Solaris)',
    subtitle: 'Deserto Vítreo & Calderas de Magma',
    gravity: 18.2,
    gravityLabel: '0.82g',
    atmosphere: 'Superaquecida · Brisa de Quartzo',
    o2DrainRate: 1.02,
    daySkyHex: 0x5c2b19,
    sunsetSkyHex: 0xc2410c,
    nightSkyHex: 0x140705,
    fogDensity: 0.0088,
    sunColorHex: 0xffedd5,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x4a2012,
    surfaceTint: [1.0, 0.68, 0.36],
    rockTint: [0.56, 0.34, 0.24],
    seaLevel: 0,
    waterTint: [0.25, 0.68, 0.85],
    biomes: ['dunes', 'ashlands', 'canyon', 'highlands'],
    seed: 15803,
    ringPlanetColor: 0xf97316,
    ringColor: 0xfdba74,
    hazardNote: 'Dunas escaldantes e cavernas vulcânicas repletas de Ouro Estelar e Titânio. Sede aumenta mais rápido.',
  },
  thalassa: {
    id: 'thalassa',
    systemId: 'helios_sys',
    name: 'Thalassa-IX (Abissal)',
    subtitle: 'Mares Abissais & Grutas de Safira',
    gravity: 13.0,
    gravityLabel: '0.58g',
    atmosphere: 'Fria e Cristalina · Névoa Salina',
    o2DrainRate: 0.72,
    daySkyHex: 0x12325c,
    sunsetSkyHex: 0x2b598a,
    nightSkyHex: 0x040917,
    fogDensity: 0.0084,
    sunColorHex: 0xe0f2fe,
    hemiSkyHex: 0x38bdf8,
    hemiGroundHex: 0x172b4d,
    surfaceTint: [0.64, 0.86, 1.0],
    rockTint: [0.34, 0.48, 0.72],
    seaLevel: 12,
    waterTint: [0.1, 0.7, 1.0],
    biomes: ['glacier', 'crystal_grove', 'canyon', 'plains', 'highlands'],
    seed: 19309,
    ringPlanetColor: 0x0ea5e9,
    ringColor: 0x7dd3fc,
    hazardNote: 'Mares abissais de safira, arquipélagos glaciais e cavernas submersas ricas em Cristais Quânticos.',
  },
};

const PROCEDURAL_PLANET_CACHE = new Map<string, PlanetConfig>();
const CLASSIC_PLANET_SEEDED_CACHE = new Map<string, PlanetConfig>();

export function getActiveGalaxySeed(): { label: string; numeric: number } {
  return { label: activeGalaxySeedLabel, numeric: activeGalaxySeedNum };
}

/** Re-seed the entire 1,024-star galaxy, all classic & procedural planets, economies, villages, POIs, and dungeons */
export function setActiveGalaxySeed(seedLabel: string): { label: string; numeric: number } {
  const cleanLabel = seedLabel.trim() ? seedLabel.trim().slice(0, 24) : CLASSIC_GALAXY_SEED;
  const nextNum = hashGalaxySeed(cleanLabel);
  activeGalaxySeedLabel = cleanLabel;
  activeGalaxySeedNum = nextNum;

  setEconomyGalaxySeed(nextNum);
  GENERATED_GALAXY = generateProceduralStarSystems(CLASSIC_STAR_SYSTEMS, nextNum);

  ALL_STAR_SYSTEMS.splice(0, ALL_STAR_SYSTEMS.length, ...GENERATED_GALAXY.systems);
  STAR_SYSTEM_ORDER.splice(0, STAR_SYSTEM_ORDER.length, ...ALL_STAR_SYSTEMS.map((s) => s.id));
  GALAXY_TOTAL_PLANETS = GENERATED_GALAXY.totalPlanets;
  GALAXY_TOTAL_BLACK_HOLES = GENERATED_GALAXY.blackHoleCount;

  PROCEDURAL_PLANET_CACHE.clear();
  CLASSIC_PLANET_SEEDED_CACHE.clear();
  PROCEDURAL_VILLAGE_CACHE.clear();
  CLASSIC_VILLAGE_SEEDED_CACHE.clear();

  return { label: activeGalaxySeedLabel, numeric: activeGalaxySeedNum };
}

export function isValidPlanetId(id: unknown): id is PlanetId {
  return isValidGalaxyPlanetId(id, (sysId) => GENERATED_GALAXY.systemMap.get(sysId));
}

export const PLANETS: Record<PlanetId, PlanetConfig> = new Proxy(
  CLASSIC_PLANETS as Record<string, PlanetConfig>,
  {
    get(target, prop) {
      if (typeof prop !== 'string') return Reflect.get(target, prop);
      if (prop in target) {
        if (activeGalaxySeedNum === 0) return target[prop];
        let cachedClassic = CLASSIC_PLANET_SEEDED_CACHE.get(prop);
        if (!cachedClassic) {
          const base = target[prop];
          cachedClassic = {
            ...base,
            seed: deriveSeededPlanetSeed(base.seed, activeGalaxySeedNum),
          };
          CLASSIC_PLANET_SEEDED_CACHE.set(prop, cachedClassic);
        }
        return cachedClassic;
      }
      let cached = PROCEDURAL_PLANET_CACHE.get(prop);
      if (cached) return cached;
      const parsed = parseProceduralPlanetId(prop);
      if (parsed) {
        const sys = GENERATED_GALAXY.systemMap.get(formatStarId(parsed.starIdx));
        if (sys && parsed.planetIdx < sys.planets.length) {
          cached = buildProceduralPlanetConfig(
            prop,
            sys,
            parsed.starIdx,
            parsed.planetIdx,
            activeGalaxySeedNum,
          );
          PROCEDURAL_PLANET_CACHE.set(prop, cached);
          return cached;
        }
      }
      return target.kepler;
    },
    has(target, prop) {
      return typeof prop === 'string' && (prop in target || isValidPlanetId(prop));
    },
  },
);

export const PLANET_ORDER: PlanetId[] = [
  'kepler',
  'gliese',
  'vespera',
  'aether',
  'kronos',
  'nyx',
  'verdantia',
  'solaris',
  'thalassa',
];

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
  verdantia: [
    {
      id: 'verdantia_biodome',
      planetId: 'verdantia',
      name: 'Estufa Botânica Perdida',
      subtitle: 'Reserva orgânica e cristais energéticos de Sylva',
      x: 34,
      z: -36,
      accentColor: '#22c55e',
      rewards: {
        water: 5,
        food: 6,
        energyCells: 3,
        blocks: [
          { block: BlockId.ALIEN_FLORA, count: 12 },
          { block: BlockId.ENERGY_CRYSTAL, count: 8 },
          { block: BlockId.HYDROPONICS, count: 1 },
        ],
      },
    },
    {
      id: 'verdantia_cave_camp',
      planetId: 'verdantia',
      name: 'Acampamento Espeleológico',
      subtitle: 'Equipamento de exploração de cavernas profundas',
      x: -44,
      z: 38,
      accentColor: '#c084fc',
      guarded: true,
      rewards: {
        ammo: 24,
        orbitalFuelCells: 3,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.TITANIUM_ORE, count: 12 },
          { block: BlockId.GOLD_ORE, count: 6 },
          { block: BlockId.BASE_LAMP, count: 4 },
        ],
      },
    },
  ],
  solaris: [
    {
      id: 'solaris_array',
      planetId: 'solaris',
      name: 'Coletor Solar de Helios',
      subtitle: 'Matriz energética em dunas de quartzo',
      x: -36,
      z: -40,
      accentColor: '#f97316',
      guarded: true,
      rewards: {
        energyCells: 5,
        orbitalFuelCells: 4,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.SOLAR_PANEL, count: 2 },
          { block: BlockId.GOLD_ORE, count: 12 },
          { block: BlockId.TITANIUM_ORE, count: 10 },
        ],
      },
    },
    {
      id: 'solaris_caldera',
      planetId: 'solaris',
      name: 'Depósito da Caldera',
      subtitle: 'Reserva fortificada de ligas térmicas e salto',
      x: 48,
      z: -26,
      accentColor: '#eab308',
      guarded: true,
      rewards: {
        ammo: 30,
        water: 5,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 14 },
          { block: BlockId.SHIP_THRUSTER, count: 2 },
        ],
      },
    },
  ],
  thalassa: [
    {
      id: 'thalassa_cryo_rig',
      planetId: 'thalassa',
      name: 'Sonda Abissal de Thalassa',
      subtitle: 'Extratora criogênica na borda dos cânions de gelo',
      x: 42,
      z: 36,
      accentColor: '#38bdf8',
      rewards: {
        water: 6,
        orbitalFuelCells: 3,
        energyCells: 3,
        blocks: [
          { block: BlockId.OXYGEN_ICE, count: 14 },
          { block: BlockId.ENERGY_CRYSTAL, count: 10 },
          { block: BlockId.O2_GENERATOR, count: 1 },
        ],
      },
    },
    {
      id: 'thalassa_sapphire_vault',
      planetId: 'thalassa',
      name: 'Cofre de Safira Quântica',
      subtitle: 'Relíquia cristalina de dobra na fronteira Helios',
      x: -48,
      z: -28,
      accentColor: '#a855f7',
      guarded: true,
      rewards: {
        ammo: 28,
        jumpFuelCells: 4,
        blocks: [
          { block: BlockId.JUMP_DRIVE, count: 1 },
          { block: BlockId.ENERGY_CRYSTAL, count: 14 },
          { block: BlockId.GOLD_ORE, count: 8 },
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
  const starterPois = (PLANET_POIS[planetId] || []).map((poi, idx) => {
    if (activeGalaxySeedNum === 0) return poi;
    const rot = rotateCoordForGalaxySeed(poi.x, poi.z, 307 + idx * 53 + PLANETS[planetId].seed, activeGalaxySeedNum);
    return { ...poi, x: rot.x, z: rot.z };
  });
  const result: PoiDefinition[] = [...starterPois];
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
  verdantia: [
    {
      id: 'dng_verdantia_roots',
      planetId: 'verdantia',
      name: 'Gruta das Raízes Quânticas',
      subtitle: 'Santuário subterrâneo Nv. 2 · Esporos, Cristais e Angelitas',
      tier: 2,
      x: 44,
      z: 28,
      accentColor: '#22c55e',
      guardians: ['zirax_trooper', 'zirax_drone', 'zirax_mech'],
      rewards: {
        angelitas: 14,
        credits: 340,
        water: 5,
        food: 5,
        orbitalFuelCells: 3,
        blocks: [
          { block: BlockId.ENERGY_CRYSTAL, count: 14 },
          { block: BlockId.ALIEN_FLORA, count: 12 },
          { block: BlockId.TITANIUM_ORE, count: 12 },
        ],
      },
    },
    {
      id: 'dng_verdantia_sanctum',
      planetId: 'verdantia',
      name: 'Cripta Esmeralda de Sylva',
      subtitle: 'Cofre profundo Nv. 3 · Tecnologia de Dobra e Ouro',
      tier: 3,
      x: -46,
      z: -36,
      accentColor: '#c084fc',
      guardians: ['zirax_trooper', 'zirax_mech', 'zirax_mech'],
      rewards: {
        angelitas: 18,
        credits: 440,
        ammo: 36,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.JUMP_DRIVE, count: 1 },
          { block: BlockId.GOLD_ORE, count: 14 },
          { block: BlockId.ENERGY_CRYSTAL, count: 14 },
        ],
      },
    },
  ],
  solaris: [
    {
      id: 'dng_solaris_furnace',
      planetId: 'solaris',
      name: 'Fornalha Subterrânea de Helios',
      subtitle: 'Fortaleza térmica Nv. 3 · Ouro Estelar e Propulsores',
      tier: 3,
      x: -42,
      z: 36,
      accentColor: '#f97316',
      guardians: ['zirax_trooper', 'zirax_mech', 'zirax_mech'],
      rewards: {
        angelitas: 18,
        credits: 460,
        ammo: 40,
        orbitalFuelCells: 4,
        jumpFuelCells: 3,
        blocks: [
          { block: BlockId.GOLD_ORE, count: 18 },
          { block: BlockId.SHIP_THRUSTER, count: 3 },
          { block: BlockId.BASE_HULL, count: 16 },
        ],
      },
    },
    {
      id: 'dng_solaris_bunker',
      planetId: 'solaris',
      name: 'Bunker Solar de Quartzo',
      subtitle: 'Depósito Zirax Nv. 2 · Células de Salto e Carga',
      tier: 2,
      x: 40,
      z: -44,
      accentColor: '#eab308',
      guardians: ['zirax_drone', 'zirax_trooper', 'zirax_mech'],
      rewards: {
        angelitas: 14,
        credits: 360,
        water: 4,
        energyCells: 4,
        jumpFuelCells: 2,
        blocks: [
          { block: BlockId.CARGO_POD, count: 2 },
          { block: BlockId.GOLD_ORE, count: 12 },
          { block: BlockId.TITANIUM_ORE, count: 12 },
        ],
      },
    },
  ],
  thalassa: [
    {
      id: 'dng_thalassa_trench',
      planetId: 'thalassa',
      name: 'Cripta da Fossa Criogênica',
      subtitle: 'Laboratório abissal Nv. 2 · Gelo de O₂ e Cristais',
      tier: 2,
      x: 46,
      z: -32,
      accentColor: '#38bdf8',
      guardians: ['zirax_drone', 'zirax_trooper', 'zirax_mech'],
      rewards: {
        angelitas: 15,
        credits: 370,
        water: 5,
        orbitalFuelCells: 4,
        blocks: [
          { block: BlockId.OXYGEN_ICE, count: 16 },
          { block: BlockId.ENERGY_CRYSTAL, count: 14 },
          { block: BlockId.SPACE_GLASS, count: 10 },
        ],
      },
    },
    {
      id: 'dng_thalassa_citadel',
      planetId: 'thalassa',
      name: 'Cidadela de Safira Subterrânea',
      subtitle: 'Cofre estelar Nv. 3 · Motor de Salto e Angelitas',
      tier: 3,
      x: -44,
      z: 42,
      accentColor: '#a855f7',
      guardians: ['zirax_trooper', 'zirax_mech', 'zirax_mech'],
      rewards: {
        angelitas: 20,
        credits: 480,
        ammo: 38,
        jumpFuelCells: 4,
        blocks: [
          { block: BlockId.JUMP_DRIVE, count: 1 },
          { block: BlockId.GOLD_ORE, count: 14 },
          { block: BlockId.ENERGY_CRYSTAL, count: 16 },
        ],
      },
    },
  ],
};

export interface VillageDefinition {
  id: string;
  planetId: PlanetId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  accentColor: string;
  isStarter?: boolean;
}

export interface VillageStatusInfo {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  distance: number;
  isStarter?: boolean;
}

const PROCEDURAL_VILLAGE_PREFIXES = [
  'Entreposto Polaris',
  'Colônia Comercial',
  'Vila Mineradora',
  'Cidadela Livre',
  'Posto Avançado Talon',
  'Estação Mercante',
  'Refúgio de Fronteira',
  'Bazar Espacial',
];

const PROCEDURAL_VILLAGE_SUFFIXES = [
  'Alvorada',
  'Horizonte',
  'Vértice',
  'Solis',
  'Aurelia',
  'Bastion',
  'Zênite',
  'Helios',
  'Cérbero',
  'Nova Esperança',
  'Estrela Sul',
  'Vanguard',
];

const PROCEDURAL_VILLAGE_SUBTITLES = [
  'Zona segura com O₂, Comércio e Bancada de Leveis',
  'Entreposto comercial planetário com recarga de O₂',
  'Colônia ativa de exploradores e mercadores livres',
  'Abrigo pressurizado de fronteira e troca de recursos',
];

/**
 * Deterministically generate unlimited cities/settlements scattered across the infinite planet.
 * Includes the handcrafted starter city near origin + procedural cities across all sectors.
 */
export function getPlanetVillagesAround(
  planetId: PlanetId,
  px: number,
  pz: number,
  sectorRadius = 2
): VillageDefinition[] {
  const starter = PLANET_VILLAGES[planetId];
  const result: VillageDefinition[] = [
    {
      id: `city_${planetId}_starter`,
      planetId,
      name: starter.name,
      subtitle: 'Entreposto Principal · Zona Segura, Comércio e Bancada',
      x: starter.x,
      z: starter.z,
      accentColor: '#38bdf8',
      isStarter: true,
    },
  ];

  const sectorSize = 220;
  const seed = PLANETS[planetId].seed + 19337;
  const baseSx = Math.floor(px / sectorSize);
  const baseSz = Math.floor(pz / sectorSize);

  for (let dz = -sectorRadius; dz <= sectorRadius; dz++) {
    for (let dx = -sectorRadius; dx <= sectorRadius; dx++) {
      const sx = baseSx + dx;
      const sz = baseSz + dz;
      // Sector (0,0) already hosts the starter city
      if (sx === 0 && sz === 0) continue;

      const roll = poiHash(sx, sz, seed);
      if (roll < 0.56) continue; // ~44% of sectors contain a procedural city/settlement

      const ox = Math.round(sx * sectorSize + 36 + poiHash(sx, sz, seed + 17) * (sectorSize - 72));
      const oz = Math.round(sz * sectorSize + 36 + poiHash(sx, sz, seed + 41) * (sectorSize - 72));
      const prefIdx = Math.floor(poiHash(sx, sz, seed + 67) * PROCEDURAL_VILLAGE_PREFIXES.length);
      const suffIdx = Math.floor(poiHash(sx, sz, seed + 97) * PROCEDURAL_VILLAGE_SUFFIXES.length);
      const subIdx = Math.floor(poiHash(sx, sz, seed + 131) * PROCEDURAL_VILLAGE_SUBTITLES.length);
      const sectorTag = `${sx >= 0 ? 'E' : 'O'}${Math.abs(sx)}-${sz >= 0 ? 'S' : 'N'}${Math.abs(sz)}`;

      result.push({
        id: `city_${planetId}_${sx}_${sz}`,
        planetId,
        name: `${PROCEDURAL_VILLAGE_PREFIXES[prefIdx]} ${PROCEDURAL_VILLAGE_SUFFIXES[suffIdx]} (${sectorTag})`,
        subtitle: PROCEDURAL_VILLAGE_SUBTITLES[subIdx],
        x: ox,
        z: oz,
        accentColor: '#38bdf8',
      });
    }
  }

  return result;
}

const PROCEDURAL_DUNGEON_ARCHETYPES: Array<{
  title: string;
  subtitleBase: string;
  accentColor: string;
  bonusBlock: BlockIdValue;
  bonusBlockCount: number;
}> = [
  {
    title: 'Catacumbas Zirax',
    subtitleBase: 'Complexo subterrâneo hostil com cofre mineral',
    accentColor: '#c084fc',
    bonusBlock: BlockId.TITANIUM_ORE,
    bonusBlockCount: 10,
  },
  {
    title: 'Cofre do Reator Antigo',
    subtitleBase: 'Câmara blindada com propulsores e energia',
    accentColor: '#f43f5e',
    bonusBlock: BlockId.SHIP_THRUSTER,
    bonusBlockCount: 2,
  },
  {
    title: 'Cripta Quântica Subterrânea',
    subtitleBase: 'Ruína selada repleta de cristais e Angelitas',
    accentColor: '#a855f7',
    bonusBlock: BlockId.ENERGY_CRYSTAL,
    bonusBlockCount: 12,
  },
  {
    title: 'Bunker Aurífero de Fronteira',
    subtitleBase: 'Depósito fortificado de Ouro Estelar e carga',
    accentColor: '#eab308',
    bonusBlock: BlockId.GOLD_ORE,
    bonusBlockCount: 12,
  },
  {
    title: 'Santuário Criogênico Perdido',
    subtitleBase: 'Laboratório subterrâneo de suporte à vida',
    accentColor: '#38bdf8',
    bonusBlock: BlockId.OXYGEN_ICE,
    bonusBlockCount: 12,
  },
  {
    title: 'Fortaleza Tática Subterrânea',
    subtitleBase: 'Guarnição Zirax com tecnologia de dobra',
    accentColor: '#f97316',
    bonusBlock: BlockId.CARGO_POD,
    bonusBlockCount: 2,
  },
];

/**
 * Deterministically generate unlimited underground dungeons scattered across the infinite planet.
 * Includes handcrafted starter dungeons in sector (0,0) + procedural dungeons across all sectors.
 */
export function getPlanetDungeonsAround(
  planetId: PlanetId,
  px: number,
  pz: number,
  sectorRadius = 2
): DungeonDefinition[] {
  const starterVillage = PLANET_VILLAGES[planetId];
  const starterDungeons = (PLANET_DUNGEONS[planetId] || []).map((dng, idx) => {
    if (activeGalaxySeedNum === 0) return dng;
    let rot = rotateCoordForGalaxySeed(dng.x, dng.z, 619 + idx * 89 + PLANETS[planetId].seed, activeGalaxySeedNum);
    // Keep starter dungeons clear of the starter village plaza
    if (Math.hypot(rot.x - starterVillage.x, rot.z - starterVillage.z) < 28) {
      rot = { x: -rot.x, z: -rot.z };
    }
    return { ...dng, x: rot.x, z: rot.z };
  });
  const result: DungeonDefinition[] = [...starterDungeons];
  const sectorSize = 160;
  const seed = PLANETS[planetId].seed + 31337;
  const baseSx = Math.floor(px / sectorSize);
  const baseSz = Math.floor(pz / sectorSize);

  for (let dz = -sectorRadius; dz <= sectorRadius; dz++) {
    for (let dx = -sectorRadius; dx <= sectorRadius; dx++) {
      const sx = baseSx + dx;
      const sz = baseSz + dz;
      // Sector (0,0) already hosts the handcrafted starter dungeons
      if (sx === 0 && sz === 0) continue;

      const roll = poiHash(sx, sz, seed);
      if (roll < 0.46) continue; // ~54% of sectors contain a procedural underground dungeon

      const ox = Math.round(sx * sectorSize + 28 + poiHash(sx, sz, seed + 19) * (sectorSize - 56));
      const oz = Math.round(sz * sectorSize + 28 + poiHash(sx, sz, seed + 37) * (sectorSize - 56));

      // Keep a safe buffer away from any procedural city so terrain carving never clips a village plaza
      const citySectorSize = 220;
      const csx = Math.floor(ox / citySectorSize);
      const csz = Math.floor(oz / citySectorSize);
      const cSeed = PLANETS[planetId].seed + 19337;
      if (!(csx === 0 && csz === 0) && poiHash(csx, csz, cSeed) >= 0.56) {
        const cx = Math.round(csx * citySectorSize + 36 + poiHash(csx, csz, cSeed + 17) * (citySectorSize - 72));
        const cz = Math.round(csz * citySectorSize + 36 + poiHash(csx, csz, cSeed + 41) * (citySectorSize - 72));
        if (Math.hypot(ox - cx, oz - cz) < 34) continue;
      }

      const distFromOrigin = Math.hypot(ox, oz);
      const tierRoll = poiHash(sx, sz, seed + 71);
      const tier: 1 | 2 | 3 =
        distFromOrigin > 380 || tierRoll > 0.72
          ? 3
          : distFromOrigin > 190 || tierRoll > 0.35
            ? 2
            : 1;

      const archIdx = Math.floor(poiHash(sx, sz, seed + 109) * PROCEDURAL_DUNGEON_ARCHETYPES.length);
      const arch = PROCEDURAL_DUNGEON_ARCHETYPES[archIdx];
      const sectorTag = `${sx >= 0 ? 'E' : 'O'}${Math.abs(sx)}-${sz >= 0 ? 'S' : 'N'}${Math.abs(sz)}`;

      const guardians: EnemyArchetype[] =
        tier === 1
          ? ['zirax_trooper', 'zirax_drone']
          : tier === 2
            ? ['zirax_trooper', 'zirax_drone', 'zirax_mech']
            : ['zirax_trooper', 'zirax_mech', 'zirax_mech'];

      const rewardBlocks: Array<{ block: BlockIdValue; count: number }> = [
        { block: arch.bonusBlock, count: arch.bonusBlockCount },
        { block: BlockId.BASE_HULL, count: 6 + tier * 3 },
      ];
      if (tier === 3) {
        rewardBlocks.push({ block: BlockId.JUMP_DRIVE, count: 1 });
      }

      result.push({
        id: `dng_proc_${planetId}_${sx}_${sz}`,
        planetId,
        name: `${arch.title} (${sectorTag})`,
        subtitle: `Masmorra Nv. ${tier} · ${arch.subtitleBase}`,
        tier,
        x: ox,
        z: oz,
        accentColor: arch.accentColor,
        guardians,
        rewards: {
          angelitas: 6 + tier * 4,
          credits: 120 + tier * 110,
          water: tier >= 2 ? 3 : 2,
          food: tier >= 2 ? 3 : 2,
          ammo: 18 + tier * 10,
          energyCells: 1 + tier,
          orbitalFuelCells: 1 + tier,
          jumpFuelCells: tier >= 2 ? tier : 0,
          blocks: rewardBlocks,
        },
      });
    }
  }

  return result;
}

export function getPlanetDungeons(planetId: PlanetId): DungeonDefinition[] {
  return getPlanetDungeonsAround(planetId, 0, 0, 1);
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

export type OrbitalSiteKind = 'wreckage' | 'relay' | 'mining_rig' | 'monolith' | 'fuel_depot';

export interface OrbitalSiteDefinition {
  id: string;
  planetId: PlanetId;
  kind: OrbitalSiteKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  accentColor: string;
  guardians: EnemyArchetype[];
  rewards: PoiRewardBundle & {
    angelitas: number;
    credits: number;
  };
}

export interface OrbitalSiteStatusInfo {
  id: string;
  kind: OrbitalSiteKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  accentColor: string;
  explored: boolean;
  distance: number;
  guarded: boolean;
  guardiansAlive: number;
}

const ORBITAL_SITE_TEMPLATES: Array<{
  kind: OrbitalSiteKind;
  title: string;
  subtitle: string;
  accentColor: string;
  baseAngle: number;
  radius: number;
  yOffset: number;
  guardians: EnemyArchetype[];
  rewards: PoiRewardBundle & { angelitas: number; credits: number };
}> = [
  {
    kind: 'wreckage',
    title: 'Destroços de Cargueiro Estelar',
    subtitle: 'Casco partido à deriva · Caixas de carga e propulsores recuperáveis',
    accentColor: '#f59e0b',
    baseAngle: 0.55,
    radius: 86,
    yOffset: 16,
    guardians: ['zirax_space_drone', 'zirax_space_drone'],
    rewards: {
      angelitas: 9,
      credits: 240,
      ammo: 28,
      orbitalFuelCells: 3,
      jumpFuelCells: 2,
      blocks: [
        { block: BlockId.SHIP_THRUSTER, count: 2 },
        { block: BlockId.BASE_HULL, count: 12 },
        { block: BlockId.TITANIUM_ORE, count: 10 },
      ],
    },
  },
  {
    kind: 'relay',
    title: 'Satélite de Pesquisa Abandonado',
    subtitle: 'Matriz solar silenciosa · Dados de telemetria e cristais quânticos',
    accentColor: '#38bdf8',
    baseAngle: 1.85,
    radius: 104,
    yOffset: 28,
    guardians: ['zirax_space_drone'],
    rewards: {
      angelitas: 8,
      credits: 210,
      energyCells: 4,
      orbitalFuelCells: 2,
      blocks: [
        { block: BlockId.ENERGY_CRYSTAL, count: 10 },
        { block: BlockId.SOLAR_PANEL, count: 2 },
        { block: BlockId.SPACE_GLASS, count: 8 },
      ],
    },
  },
  {
    kind: 'mining_rig',
    title: 'Plataforma de Mineração Orbital',
    subtitle: 'Extratora acoplada a núcleo metálico · Ouro Estelar e Titânio',
    accentColor: '#eab308',
    baseAngle: 3.15,
    radius: 122,
    yOffset: 6,
    guardians: ['zirax_space_drone', 'zirax_space_drone'],
    rewards: {
      angelitas: 11,
      credits: 310,
      ammo: 24,
      orbitalFuelCells: 3,
      blocks: [
        { block: BlockId.GOLD_ORE, count: 12 },
        { block: BlockId.TITANIUM_ORE, count: 14 },
        { block: BlockId.CARGO_POD, count: 1 },
      ],
    },
  },
  {
    kind: 'monolith',
    title: 'Relíquia Orbital Antiga',
    subtitle: 'Anel monolítico desconhecido · Alta assinatura de Dobra e Angelitas',
    accentColor: '#c084fc',
    baseAngle: 4.45,
    radius: 140,
    yOffset: 34,
    guardians: ['zirax_space_drone', 'zirax_space_drone', 'zirax_space_drone'],
    rewards: {
      angelitas: 16,
      credits: 420,
      jumpFuelCells: 4,
      energyCells: 4,
      blocks: [
        { block: BlockId.JUMP_DRIVE, count: 1 },
        { block: BlockId.ENERGY_CRYSTAL, count: 14 },
        { block: BlockId.GOLD_ORE, count: 8 },
      ],
    },
  },
  {
    kind: 'fuel_depot',
    title: 'Depósito Orbital de Combustível',
    subtitle: 'Tanques pressurizados de reserva · Células Orbitais, Salto e O₂',
    accentColor: '#22c55e',
    baseAngle: 5.55,
    radius: 92,
    yOffset: -4,
    guardians: [],
    rewards: {
      angelitas: 6,
      credits: 170,
      water: 4,
      food: 4,
      orbitalFuelCells: 5,
      jumpFuelCells: 3,
      blocks: [
        { block: BlockId.OXYGEN_ICE, count: 10 },
        { block: BlockId.O2_GENERATOR, count: 1 },
      ],
    },
  },
];

export function getPlanetOrbitalSites(planetId: PlanetId): OrbitalSiteDefinition[] {
  const planet = PLANETS[planetId];
  const seed = planet.seed + 5151;
  const angleOffset = (seed % 360) * (Math.PI / 180);

  return ORBITAL_SITE_TEMPLATES.map((tpl, idx) => {
    const jitterAngle = (poiHash(idx + 1, seed, 11) - 0.5) * 0.35;
    const angle = tpl.baseAngle + angleOffset + jitterAngle;
    const r = tpl.radius + Math.round((poiHash(idx + 3, seed, 23) - 0.5) * 18);
    let x = Math.round(Math.cos(angle) * r);
    let z = Math.round(Math.sin(angle) * r);
    const y = Math.round(tpl.yOffset + (poiHash(idx + 5, seed, 37) - 0.5) * 12);

    // Ensure clean separation from Polaris Orbital Station at (0, 12, -58)
    if (Math.hypot(x - ORBITAL_STATION_POS.x, z - ORBITAL_STATION_POS.z) < 42) {
      z += 48;
      x += 24;
    }

    return {
      id: `orb_${planetId}_${tpl.kind}`,
      planetId,
      kind: tpl.kind,
      name: `${tpl.title} · ${planet.name}`,
      subtitle: tpl.subtitle,
      x,
      y,
      z,
      accentColor: tpl.accentColor,
      guardians: tpl.guardians,
      rewards: tpl.rewards,
    };
  });
}

export interface AutoSaveSummary {
  id: string;
  name: string;
  createdAt: number;
  savedAt: number;
  planetId: PlanetId;
  planetName?: string;
  playerName: string;
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  modularDifficulty?: ModularDifficultyConfig;
  playerLevel: number;
  credits: number;
  galaxySeed?: string;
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

export type ConsumableType =
  | 'water'
  | 'food'
  | 'o2_tank'
  | 'ammo'
  | 'energy_cell'
  | 'orbital_fuel'
  | 'jump_fuel'
  | 'farm_hoe'
  | 'watering_can'
  | 'fertilizer_speed'
  | 'fertilizer_quality'
  | 'animal_feed'
  | 'seed_fungo'
  | 'seed_fruta'
  | 'seed_alga'
  | 'seed_angelita'
  | 'seed_parsnip'
  | 'seed_strawberry'
  | 'seed_blueberry'
  | 'seed_melon'
  | 'seed_pumpkin'
  | 'seed_starfruit';
export type UpgradeType = 'mining' | 'weapon' | 'o2_tank';

export interface CraftingRecipe {
  id: string;
  name: string;
  outputBlock?: BlockIdValue;
  outputConsumable?: ConsumableType;
  outputUpgrade?: { type: UpgradeType; targetTier: number };
  outputArmor?: string;
  outputCount: number;
  ingredients: Array<{ block: BlockIdValue; count: number }>;
  category: 'gear' | 'armor' | 'survival' | 'farm' | 'base' | 'energy' | 'ship';
  /** false = Fabricação Manual (apenas sobrevivência essencial + Bancada); true = exige Bancada de Fabricação */
  requiresBench: boolean;
  description: string;
}

export const RECIPES: CraftingRecipe[] = [
  // === FABRICAÇÃO MANUAL (SOBREVIVÊNCIA ESSENCIAL + MULTIFERRAMENTA + BANCADA) ===
  {
    id: 'craft_multitool_1',
    name: 'Multiferramenta / Extrator Nv. 1',
    outputUpgrade: { type: 'mining', targetTier: 1 },
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.REGOLITH, count: 4 },
    ],
    category: 'gear',
    requiresBench: false,
    description: 'Primeiro item obrigatório! Coleta Basalto e Regolito à mão para construir sua Multiferramenta a laser (vem carregada em 100%).',
  },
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
    id: 'o2_tank_portable',
    name: 'Tanque de O₂ Portátil',
    outputConsumable: 'o2_tank',
    outputCount: 2,
    ingredients: [{ block: BlockId.OXYGEN_ICE, count: 2 }],
    category: 'survival',
    requiresBench: false,
    description: 'Cilindro reserva de oxigênio. Restaura +100% do O₂ do traje instantaneamente (tecla Z).',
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
    name: 'Célula de Energia (Multiferramenta)',
    outputConsumable: 'energy_cell',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'survival',
    requiresBench: false,
    description: 'Essencial de sobrevivência. Recarrega 100% da bateria da Multiferramenta (tecla R).',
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
    description: 'Essencial de defesa. Cartuchos de energia para suas armas procedurais.',
  },
  {
    id: 'farm_hoe_craft',
    name: 'Enxada de Titânio',
    outputConsumable: 'farm_hoe',
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 3 },
      { block: BlockId.REGOLITH, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Essencial da Fazendinha! Ara blocos de Regolito em Terra Arada (+40% crescimento).',
  },
  {
    id: 'watering_can_craft',
    name: 'Regador Agrícola (24 cargas)',
    outputConsumable: 'watering_can',
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 3 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Rega até 3×3 lavouras de uma vez sem gastar garrafas! Recarregue mirando em qualquer água.',
  },
  {
    id: 'seed_parsnip_craft',
    name: 'Sementes de Chirívia Orbital',
    outputConsumable: 'seed_parsnip',
    outputCount: 4,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 1 },
      { block: BlockId.REGOLITH, count: 1 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Primavera · Super rápida (34s). Perfeita para girar Créditos logo no primeiro dia!',
  },
  {
    id: 'seed_strawberry_craft',
    name: 'Sementes de Morango Cósmico',
    outputConsumable: 'seed_strawberry',
    outputCount: 3,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Primavera · Rebrota automaticamente após colher! Excelente para Vinho Estelar.',
  },
  {
    id: 'seed_blueberry_craft',
    name: 'Sementes de Mirtilo Nebular',
    outputConsumable: 'seed_blueberry',
    outputCount: 3,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Verão · Rebrota e colhe 3–4 frutos por pé!',
  },
  {
    id: 'seed_melon_craft',
    name: 'Sementes de Melão Solar',
    outputConsumable: 'seed_melon',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 3 },
      { block: BlockId.REGOLITH, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Verão · Melão nobre de alto valor e ótimo para Vinho Estelar.',
  },
  {
    id: 'seed_pumpkin_craft',
    name: 'Sementes de Abóbora de Outono',
    outputConsumable: 'seed_pumpkin',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 3 },
      { block: BlockId.ALIEN_ROCK, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Outono · Colheita valiosa para Caixa de Expedição e Suco Artesanal.',
  },
  {
    id: 'seed_starfruit_craft',
    name: 'Sementes de Fruta Estrela',
    outputConsumable: 'seed_starfruit',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
      { block: BlockId.GOLD_ORE, count: 1 },
      { block: BlockId.ALIEN_FLORA, count: 2 },
    ],
    category: 'farm',
    requiresBench: true,
    description: 'Lendária (Verão / Estufa) · Rebrota e produz o Vinho Estelar mais valioso da galáxia!',
  },
  {
    id: 'seed_fungo_craft',
    name: 'Sementes de Fungo Estelar',
    outputConsumable: 'seed_fungo',
    outputCount: 3,
    ingredients: [{ block: BlockId.ALIEN_FLORA, count: 1 }],
    category: 'farm',
    requiresBench: false,
    description: 'Plante em Terra Arada, Regolito ou Hidroponia para cultivar Fungos Estelares.',
  },
  {
    id: 'seed_fruta_craft',
    name: 'Sementes de Fruta Solar',
    outputConsumable: 'seed_fruta',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 2 },
      { block: BlockId.REGOLITH, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Primavera / Verão · Colhe Rações Espaciais, Água e Fruta Solar.',
  },
  {
    id: 'seed_alga_craft',
    name: 'Sementes de Alga de O₂',
    outputConsumable: 'seed_alga',
    outputCount: 2,
    ingredients: [
      { block: BlockId.OXYGEN_ICE, count: 2 },
      { block: BlockId.ALIEN_FLORA, count: 1 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Outono / Inverno · Resistente ao frio! Colhe Gelo de O₂ e Tanques de O₂.',
  },
  {
    id: 'seed_angelita_craft',
    name: 'Sementes de Flor Angelita',
    outputConsumable: 'seed_angelita',
    outputCount: 2,
    ingredients: [
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
      { block: BlockId.ALIEN_FLORA, count: 2 },
    ],
    category: 'farm',
    requiresBench: true,
    description: 'Todas as estações · Cultivo quântico raro que rende Angelitas e Cristal de Energia.',
  },
  {
    id: 'fertilizer_speed_craft',
    name: 'Fertilizante Solo-Rápido',
    outputConsumable: 'fertilizer_speed',
    outputCount: 6,
    ingredients: [
      { block: BlockId.REGOLITH, count: 2 },
      { block: BlockId.ALIEN_FLORA, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Acelera o crescimento de qualquer lavoura em +45% (Botão Dir. na planta).',
  },
  {
    id: 'fertilizer_quality_craft',
    name: 'Húmus Estelar (Qualidade)',
    outputConsumable: 'fertilizer_quality',
    outputCount: 6,
    ingredients: [
      { block: BlockId.REGOLITH, count: 2 },
      { block: BlockId.COAL_ORE, count: 1 },
      { block: BlockId.ALIEN_FLORA, count: 1 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Aumenta muito a chance de colheitas Prata, Ouro e Irídio!',
  },
  {
    id: 'animal_feed_craft',
    name: 'Ração de Feno Estelar',
    outputConsumable: 'animal_feed',
    outputCount: 8,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 2 },
      { block: BlockId.REGOLITH, count: 1 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Alimenta seus animais no Celeiro (U) ou interagindo com eles (E) para dobrar a produção!',
  },
  {
    id: 'shipping_bin_craft',
    name: 'Caixa de Expedição',
    outputBlock: BlockId.SHIPPING_BIN,
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.REGOLITH, count: 4 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Clássica caixa de vendas de Stardew Valley! Interaja (E) para despachar colheitas por Créditos.',
  },
  {
    id: 'scarecrow_craft',
    name: 'Espantalho Orbital',
    outputBlock: BlockId.SCARECROW,
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_FLORA, count: 3 },
      { block: BlockId.ALIEN_ROCK, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Protege todas as lavouras em 8 blocos de raio e concede +12% de qualidade na colheita.',
  },
  {
    id: 'sprinkler_craft',
    name: 'Aspersor Agrícola (3×3)',
    outputBlock: BlockId.SPRINKLER,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 2 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Rega automaticamente todas as 8 lavouras adjacentes (3×3) continuamente!',
  },
  {
    id: 'iridium_sprinkler_craft',
    name: 'Aspersor de Irídio (5×5)',
    outputBlock: BlockId.IRIDIUM_SPRINKLER,
    outputCount: 1,
    ingredients: [
      { block: BlockId.GOLD_ORE, count: 2 },
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 2 },
    ],
    category: 'farm',
    requiresBench: true,
    description: 'Rega automaticamente 24 lavouras ao redor (área 5×5) com bônus de velocidade!',
  },
  {
    id: 'artisan_keg_craft',
    name: 'Barril / Prensa Artesanal',
    outputBlock: BlockId.ARTISAN_KEG,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.ALIEN_ROCK, count: 4 },
    ],
    category: 'farm',
    requiresBench: false,
    description: 'Fermenta frutas, vegetais, leite, ovos e trufas em Vinho, Queijo, Maionese e Óleo (até 3.5× lucro)!',
  },
  {
    id: 'power_capacitor_craft',
    name: 'Capacitor de Energia (+65 kWh)',
    outputBlock: BlockId.POWER_CAPACITOR,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 3 },
      { block: BlockId.ENERGY_CRYSTAL, count: 3 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Armazena +65 kWh em Bases e Naves, protegendo contra sobrecarga (Redline) e quedas noturnas.',
  },
  {
    id: 'cargo_extender_craft',
    name: 'Extensor de Carga (+4.500 L)',
    outputBlock: BlockId.CARGO_EXTENDER,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 2 },
      { block: BlockId.TITANIUM_ORE, count: 2 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Adiciona +4.500 L de volume e +35 unidades ao porão da nave com baixo peso e CPU.',
  },
  {
    id: 'cpu_extender_t2_craft',
    name: 'Extensor de CPU T2',
    outputBlock: BlockId.CPU_EXTENDER_T2,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 3 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Instale 1 unidade em BA/HV/SV/CV para evoluir o limite de CPU para Tier 2.',
  },
  {
    id: 'cpu_extender_t3_craft',
    name: 'Extensor de CPU T3',
    outputBlock: BlockId.CPU_EXTENDER_T3,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.GOLD_ORE, count: 3 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Instale 2 unidades intactas em BA/HV/SV/CV para evoluir o limite de CPU para Tier 3.',
  },
  {
    id: 'cpu_extender_t4_craft',
    name: 'Extensor de CPU T4',
    outputBlock: BlockId.CPU_EXTENDER_T4,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 8 },
      { block: BlockId.GOLD_ORE, count: 4 },
      { block: BlockId.URANIUM_ORE, count: 2 },
      { block: BlockId.ENERGY_CRYSTAL, count: 6 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Instale 4 unidades intactas em BA/HV/SV/CV para liberar o teto máximo de CPU Tier 4.',
  },
  {
    id: 'clone_chamber_craft',
    name: 'Câmara de Clonagem (Home Spawn)',
    outputBlock: BlockId.CLONE_CHAMBER,
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
      { block: BlockId.OXYGEN_ICE, count: 4 },
      { block: BlockId.SPACE_GLASS, count: 2 },
    ],
    category: 'base',
    requiresBench: true,
    description: 'Instale em Bases (BA) ou Naves Capitais (CV) energizadas e aperte E para vincular como ponto de respawn.',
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
    category: 'energy',
    requiresBench: true,
    description: 'Gera +14 kW solares de dia (1.5× em planetas ensolarados e 1.4× na órbita).',
  },
  {
    id: 'water_pump',
    name: 'Bomba Hidrelétrica (Água)',
    outputBlock: BlockId.WATER_PUMP,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 2 },
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.OXYGEN_ICE, count: 1 },
    ],
    category: 'energy',
    requiresBench: true,
    description: 'Coloque junto à água: gera +18 kW, resfria Fissão, gera vapor para Carvão e abastece Eletrólise.',
  },
  {
    id: 'wind_turbine',
    name: 'Turbina Eólica',
    outputBlock: BlockId.WIND_TURBINE,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 2 },
      { block: BlockId.TITANIUM_ORE, count: 2 },
      { block: BlockId.ALIEN_ROCK, count: 2 },
    ],
    category: 'energy',
    requiresBench: true,
    description: 'Gera até +24 kW de energia eólica contínua (dia e noite) em áreas abertas e altas.',
  },
  {
    id: 'coal_generator',
    name: 'Gerador a Carvão',
    outputBlock: BlockId.COAL_GENERATOR,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 3 },
      { block: BlockId.COAL_ORE, count: 4 },
      { block: BlockId.TITANIUM_ORE, count: 2 },
    ],
    category: 'energy',
    requiresBench: true,
    description: 'Usina termoelétrica (+45 kW, ou +58 kW com vapor d’água). Abasteça com Carvão no Painel (P).',
  },
  {
    id: 'fission_reactor',
    name: 'Reator Nuclear de Fissão',
    outputBlock: BlockId.FISSION_REACTOR,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 6 },
      { block: BlockId.URANIUM_ORE, count: 4 },
      { block: BlockId.TITANIUM_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
    ],
    category: 'energy',
    requiresBench: true,
    description: 'Reator nuclear (+140 kW com resfriamento hídrico). Funciona em bases e naves modulares!',
  },
  {
    id: 'fusion_reactor',
    name: 'Reator Nuclear de Fusão',
    outputBlock: BlockId.FUSION_REACTOR,
    outputCount: 1,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 8 },
      { block: BlockId.GOLD_ORE, count: 4 },
      { block: BlockId.URANIUM_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 6 },
    ],
    category: 'energy',
    requiresBench: true,
    description: 'Reator Tokamak definitivo (+350 kW com Água/Deutério). Em naves, economiza 45% de combustível!',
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
  {
    id: 'ship_door',
    name: 'Escotilha Pressurizada (Porta)',
    outputBlock: BlockId.SHIP_DOOR,
    outputCount: 2,
    ingredients: [
      { block: BlockId.BASE_HULL, count: 2 },
      { block: BlockId.SPACE_GLASS, count: 2 },
    ],
    category: 'ship',
    requiresBench: true,
    description: 'Porta com campo de força atravessável a pé para andar dentro e sair das suas naves modulares.',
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

  // === SISTEMA DE ARMADURAS (4 CONJUNTOS · 4 SLOTS: CAPACETE, PEITORAL, PERNEIRAS, BOTAS) ===
  // Tier 1: Traje Colonial (acessível no início!)
  {
    id: 'craft_armor_helmet_1',
    name: 'Capacete Colonial Nv. 1',
    outputArmor: 'armor_helmet_1',
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.REGOLITH, count: 4 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Capacete] +4% Defesa · +15 O₂ máximo · 90 durabilidade.',
  },
  {
    id: 'craft_armor_chest_1',
    name: 'Peitoral Colonial Nv. 1',
    outputArmor: 'armor_chest_1',
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 6 },
      { block: BlockId.REGOLITH, count: 6 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Peitoral] +7% Defesa · +15 Vida máxima · 110 durabilidade.',
  },
  {
    id: 'craft_armor_legs_1',
    name: 'Perneiras Coloniais Nv. 1',
    outputArmor: 'armor_legs_1',
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 5 },
      { block: BlockId.REGOLITH, count: 4 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Perneiras] +5% Defesa · -8% gasto Jetpack · 100 durabilidade.',
  },
  {
    id: 'craft_armor_boots_1',
    name: 'Botas Coloniais Nv. 1',
    outputArmor: 'armor_boots_1',
    outputCount: 1,
    ingredients: [
      { block: BlockId.ALIEN_ROCK, count: 4 },
      { block: BlockId.REGOLITH, count: 3 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Botas] +4% Defesa · +6% velocidade · 95 durabilidade.',
  },

  // Tier 2: Armadura Tática de Titânio
  {
    id: 'craft_armor_helmet_2',
    name: 'Capacete Tático de Titânio',
    outputArmor: 'armor_helmet_2',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 4 },
      { block: BlockId.SPACE_GLASS, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Capacete] +7% Defesa · +28 O₂ máximo · 145 durabilidade.',
  },
  {
    id: 'craft_armor_chest_2',
    name: 'Peitoral Tático de Titânio',
    outputArmor: 'armor_chest_2',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.BASE_HULL, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Peitoral] +12% Defesa · +30 Vida máxima · 175 durabilidade.',
  },
  {
    id: 'craft_armor_legs_2',
    name: 'Perneiras Táticas de Titânio',
    outputArmor: 'armor_legs_2',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 5 },
      { block: BlockId.BASE_HULL, count: 1 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Perneiras] +9% Defesa · -14% gasto Jetpack · 160 durabilidade.',
  },
  {
    id: 'craft_armor_boots_2',
    name: 'Botas Táticas de Titânio',
    outputArmor: 'armor_boots_2',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 4 },
      { block: BlockId.ALIEN_ROCK, count: 3 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Botas] +8% Defesa · +10% velocidade · 150 durabilidade.',
  },

  // Tier 3: Exoesqueleto de Plasma
  {
    id: 'craft_armor_helmet_3',
    name: 'Elmo de Plasma Nv. 3',
    outputArmor: 'armor_helmet_3',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 5 },
      { block: BlockId.ENERGY_CRYSTAL, count: 3 },
      { block: BlockId.SPACE_GLASS, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Capacete] +11% Defesa · +48 O₂ máximo · 210 durabilidade.',
  },
  {
    id: 'craft_armor_chest_3',
    name: 'Couraça de Plasma Nv. 3',
    outputArmor: 'armor_chest_3',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 8 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Peitoral] +18% Defesa · +50 Vida máxima · 250 durabilidade.',
  },
  {
    id: 'craft_armor_legs_3',
    name: 'Exoperneiras de Plasma Nv. 3',
    outputArmor: 'armor_legs_3',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 6 },
      { block: BlockId.ENERGY_CRYSTAL, count: 3 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Perneiras] +14% Defesa · -22% gasto Jetpack · 225 durabilidade.',
  },
  {
    id: 'craft_armor_boots_3',
    name: 'Propulsores de Plasma Nv. 3',
    outputArmor: 'armor_boots_3',
    outputCount: 1,
    ingredients: [
      { block: BlockId.TITANIUM_ORE, count: 5 },
      { block: BlockId.ENERGY_CRYSTAL, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Botas] +11% Defesa · +14% velocidade · 215 durabilidade.',
  },

  // Tier 4: Armadura Quântica Estelar
  {
    id: 'craft_armor_helmet_4',
    name: 'Elmo Quântico Estelar',
    outputArmor: 'armor_helmet_4',
    outputCount: 1,
    ingredients: [
      { block: BlockId.GOLD_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
      { block: BlockId.URANIUM_ORE, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Capacete] +15% Defesa · +75 O₂ máximo · 290 durabilidade.',
  },
  {
    id: 'craft_armor_chest_4',
    name: 'Couraça Quântica Estelar',
    outputArmor: 'armor_chest_4',
    outputCount: 1,
    ingredients: [
      { block: BlockId.GOLD_ORE, count: 6 },
      { block: BlockId.ENERGY_CRYSTAL, count: 5 },
      { block: BlockId.URANIUM_ORE, count: 3 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Peitoral] +23% Defesa · +85 Vida máxima · 340 durabilidade.',
  },
  {
    id: 'craft_armor_legs_4',
    name: 'Exoperneiras Quânticas',
    outputArmor: 'armor_legs_4',
    outputCount: 1,
    ingredients: [
      { block: BlockId.GOLD_ORE, count: 5 },
      { block: BlockId.ENERGY_CRYSTAL, count: 4 },
      { block: BlockId.URANIUM_ORE, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Perneiras] +18% Defesa · -32% gasto Jetpack · 310 durabilidade.',
  },
  {
    id: 'craft_armor_boots_4',
    name: 'Botas Gravitacionais',
    outputArmor: 'armor_boots_4',
    outputCount: 1,
    ingredients: [
      { block: BlockId.GOLD_ORE, count: 4 },
      { block: BlockId.ENERGY_CRYSTAL, count: 3 },
      { block: BlockId.URANIUM_ORE, count: 2 },
    ],
    category: 'armor',
    requiresBench: true,
    description: '[Botas] +14% Defesa · +18% velocidade · 295 durabilidade.',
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
  roleTag?: string;
  isCustom?: boolean;
  createdAt?: number;
  cost: Array<{ block: BlockIdValue; count: number }>;
  blocks: BlueprintItem[];
}

export interface CustomBlueprint extends BlueprintDef {
  isCustom: true;
  createdAt: number;
}

export const BLUEPRINTS: BlueprintDef[] = createFactoryBlueprints(BlockId);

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
  playfield?: PlayfieldType;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  jetpack: boolean;
  inShip: boolean;
  holdingBlock: number;
  aboardShipId?: string | null;
  shipLocalX?: number;
  shipLocalY?: number;
  shipLocalZ?: number;
  shipLocalYaw?: number;
}

export interface SharedShipInfo {
  id: string;
  ownerId: string;
  ownerName: string;
  pilotId: string | null;
  pilotName: string | null;
  shipClass: ShipClass;
  planetId: PlanetId;
  playfield: PlayfieldType;
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  thrusting: boolean;
  blocks: ShipVoxel[];
  hasCraftingBench: boolean;
  hasO2Gen: boolean;
  hasHydroponics: boolean;
  hasDoor: boolean;
  reactorCount: number;
  fusionCount: number;
  interiorWalkableCount: number;
}

export interface BoardedShipHud {
  shipId: string;
  shipClass: ShipClass;
  ownerName: string;
  pilotName: string | null;
  isRemote: boolean;
  crewCount: number;
  shipPowerKw: number;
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
  [BlockId.COAL_ORE]: 10,
  [BlockId.TITANIUM_ORE]: 15,
  [BlockId.ENERGY_CRYSTAL]: 26,
  [BlockId.MAGMA_ROCK]: 32,
  [BlockId.URANIUM_ORE]: 38,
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
  BlockId.WATER_PUMP,
  BlockId.WIND_TURBINE,
  BlockId.COAL_GENERATOR,
  BlockId.FISSION_REACTOR,
  BlockId.FUSION_REACTOR,
  BlockId.SHIP_DOOR,
  BlockId.SPRINKLER,
  BlockId.IRIDIUM_SPRINKLER,
  BlockId.SCARECROW,
  BlockId.SHIPPING_BIN,
  BlockId.ARTISAN_KEG,
  BlockId.CPU_EXTENDER_T2,
  BlockId.CPU_EXTENDER_T3,
  BlockId.CPU_EXTENDER_T4,
  BlockId.POWER_CAPACITOR,
  BlockId.CARGO_EXTENDER,
  BlockId.CLONE_CHAMBER,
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
    id: 'vil_o2_tank',
    hub: 'village',
    vendorName: 'Mercador de Suprimentos',
    name: 'Tanque de O₂ Portátil',
    description: 'Recarrega +100% do Oxigênio do traje instantaneamente (tecla Z).',
    price: 30,
    outputConsumable: 'o2_tank',
    outputCount: 2,
    producibleByPlayer: true,
  },
  {
    id: 'vil_seed_fruta',
    hub: 'village',
    vendorName: 'Botânico da Colônia',
    name: 'Sementes de Fruta Solar',
    description: 'Plante em Regolito ou Estufa para colher Ração e Água.',
    price: 28,
    outputConsumable: 'seed_fruta',
    outputCount: 3,
    producibleByPlayer: true,
  },
  {
    id: 'vil_seed_alga',
    hub: 'village',
    vendorName: 'Botânico da Colônia',
    name: 'Sementes de Alga de O₂',
    description: 'Plante em Regolito ou Estufa para colher Gelo e Tanque de O₂.',
    price: 34,
    outputConsumable: 'seed_alga',
    outputCount: 3,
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
    name: 'Célula de Energia (Multiferramenta)',
    description: 'Recarrega 100% da bateria da Multiferramenta.',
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
    description: 'Ilumina a noite e mantém patrulhas hostis à distância.',
    price: 40,
    outputBlock: BlockId.BASE_LAMP,
    outputCount: 3,
    producibleByPlayer: true,
  },
  {
    id: 'vil_water_pump',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Bomba Hidrelétrica',
    description: 'Gera +18 kW perto de água, resfria reatores e abastece eletrólise.',
    price: 92,
    outputBlock: BlockId.WATER_PUMP,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_wind_turbine',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Turbina Eólica',
    description: 'Gera energia limpa 24h conforme vento e altitude.',
    price: 98,
    outputBlock: BlockId.WIND_TURBINE,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_coal_gen',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Gerador a Carvão',
    description: 'Queima Carvão Mineral (+45 a +58 kW com vapor d’água).',
    price: 135,
    outputBlock: BlockId.COAL_GENERATOR,
    outputCount: 1,
    producibleByPlayer: true,
  },
  {
    id: 'vil_ship_door',
    hub: 'village',
    vendorName: 'Engenheiro Colonial',
    name: 'Escotilha Pressurizada',
    description: 'Porta atravessável para andar dentro das suas naves modulares.',
    price: 55,
    outputBlock: BlockId.SHIP_DOOR,
    outputCount: 2,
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
  1: 'Alerta de Patrulha',
  2: 'Força de Intervenção',
  3: 'Esquadrão Tático',
  4: 'Blindado Pesado',
  5: 'Bloqueio de Frota',
};

export type DamageIndicatorKind = 'combat' | 'hazard' | 'fall' | 'vital';

export interface DamageIndicatorHud {
  id: number;
  kind: DamageIndicatorKind;
  /** Clockwise degrees from screen-top (0 = front, 90 = right, 180 = behind, -90 = left); null when non-directional */
  angleDeg: number | null;
  /** Remaining fade intensity (0..1) */
  intensity: number;
  /** Scaled damage dealt */
  amount: number;
  sourceLabel?: string;
}

export interface HudSnapshot {
  activeSaveName: string;
  gameMode: GameMode;
  difficulty: DifficultyLevel;
  modularDifficulty: ModularDifficultyConfig;
  dayCycleMinutes: number;
  creativeFly: boolean;
  customBlueprints: CustomBlueprint[];
  // Level progression, Skill Tree, Tech Unlocks & Economy
  playerLevel: number;
  playerXp: number;
  xpToNextLevel: number;
  skillPointsAvailable: number;
  unlockedSkills: string[];
  unlockedTechs: string[];
  lastDeathLevelLoss: { fromLevel: number; toLevel: number } | null;
  angelitas: number;
  credits: number;
  // 4 Human Factions, Pirates, 80 Mission Types & NMS Galactic Economy
  factionStandings: StandingMap;
  activeMissions: ActiveMission[];
  completedMissionsCount: number;
  tradeCargo: TradeCargoMap;
  currentSystemId: StarSystemId;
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
  o2TankCount: number;
  plantedCropCount: number;
  matureCropCount: number;
  targetedCrop: TargetedCropHud | null;
  farm: FarmHudSnapshot;
  // Tool, Weapon & Armor progression
  activeTool: ActiveToolMode;
  holdingMultitool: boolean;
  miningTier: number;
  miningCharge: number; // 0..100
  energyCellCount: number;
  weaponTier: number;
  ammoCount: number;
  weaponsArsenal: ProceduralWeapon[];
  equippedWeaponId: string | null;
  armorLoadout: ArmorLoadout;
  armorBonuses: ArmorBonuses;
  breathableAtmosphere: boolean;
  climateLabel: string;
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
    kind: 'station' | 'asteroid' | 'planet' | 'orbital_site';
    explored?: boolean;
  }>;
  targetedEnemy: {
    name: string;
    factionId: FactionId;
    factionName: string;
    factionColor: string;
    hp: number;
    maxHp: number;
    provoked: boolean;
  } | null;
  // Wanted Level (0..5) for pursuing faction or pirates
  wantedLevel: number;
  wantedState: WantedState;
  wantedFactionId: FactionId | null;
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
  nearOrbitalSite: { id: string; name: string; locked: boolean; guardiansAlive: number } | null;
  activeDungeon: ActiveDungeonHud | null;
  dungeons: DungeonStatusInfo[];
  villages: VillageStatusInfo[];
  orbitalSites: OrbitalSiteStatusInfo[];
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
  targetInteractable:
    | 'crafting_bench'
    | 'storage_crate'
    | 'power_block'
    | 'shipping_bin'
    | 'artisan_keg'
    | 'clone_chamber'
    | null;
  targetCloneChamberStatus?: {
    state: CloneChamberVisualState;
    label: string;
    isHome: boolean;
  } | null;
  homeSpawnBinding?: PlayerSpawnBinding | null;
  respawnOptions?: RespawnEvaluationSnapshot;
  openStorage: StorageContainerData | null;
  storageCountOnPlanet: number;
  villageCoords: [number, number];
  orbitalStationCoords: [number, number, number];
  pois: PoiStatusInfo[];
  markers: MapMarker[];
  trackedMarkerId: string | null;
  // Environment, Movement, Walkable Ship Interior & Power Grid
  jetpackActive: boolean;
  jetpackMaxDurationSec: number;
  jetpackRemainingSec: number;
  spaceBoosterActive: boolean;
  inShip: boolean;
  inShipInterior: boolean;
  shipInteriorPrompt: ShipInteriorPrompt | null;
  boardedShip: BoardedShipHud | null;
  nearRemoteShipName: string | null;
  nearShip: boolean;
  nearBaseO2: boolean;
  nearHydroponics: boolean;
  nearSolar: boolean;
  powerGrid: PowerGridHud;
  galaxySeed: string;
  planetId: PlanetId;
  currentBiomeName: string;
  currentBiomeColor: string;
  isUnderground: boolean;
  inWater: boolean;
  isUnderwater: boolean;
  canCollectWater: boolean;
  timeOfDay: number;
  isNight: boolean;
  altitude: number;
  coords: [number, number, number];
  yaw: number;
  shipPitchDeg: number;
  shipRollDeg: number;
  shipSpeed: number;
  invertShipPitchY: boolean;
  gamepadConnected: boolean;
  gamepadName: string | null;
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
  inDangerMusic: boolean;
  damageFlash: number;
  damageIndicators: DamageIndicatorHud[];
  statusBanner: string | null;
  ecosystem: EcosystemSnapshot;
  tutorials: TutorialSnapshot;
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

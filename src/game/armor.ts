// Pure Armor System (no runtime imports from types.ts to avoid circular dependencies)
// Numeric BlockId constants match src/game/types.ts:
// REGOLITH=1, ALIEN_ROCK=2, TITANIUM_ORE=3, ENERGY_CRYSTAL=4, GOLD_ORE=15, URANIUM_ORE=26

export type ArmorSlot = 'helmet' | 'chest' | 'legs' | 'boots';
export type ArmorTier = 1 | 2 | 3 | 4;

export const ARMOR_SLOTS: ArmorSlot[] = ['helmet', 'chest', 'legs', 'boots'];

export const ARMOR_SLOT_LABELS: Record<ArmorSlot, string> = {
  helmet: 'Capacete',
  chest: 'Peitoral',
  legs: 'Perneiras',
  boots: 'Botas',
};

export interface ArmorSetMeta {
  tier: ArmorTier;
  id: string;
  name: string;
  color: string;
  setBonusDefensePct: number;
  setBonusLabel: string;
}

export const ARMOR_SETS: Record<ArmorTier, ArmorSetMeta> = {
  1: {
    tier: 1,
    id: 'colonial',
    name: 'Traje Colonial',
    color: '#38bdf8',
    setBonusDefensePct: 5,
    setBonusLabel: 'Conjunto (4/4): +5% Defesa extra',
  },
  2: {
    tier: 2,
    id: 'tactical',
    name: 'Tática de Titânio',
    color: '#22c55e',
    setBonusDefensePct: 6,
    setBonusLabel: 'Conjunto (4/4): +6% Defesa · +15 Vida',
  },
  3: {
    tier: 3,
    id: 'plasma',
    name: 'Exoesqueleto de Plasma',
    color: '#c084fc',
    setBonusDefensePct: 7,
    setBonusLabel: 'Conjunto (4/4): +7% Defesa · +25 Vida · +0.9s Jetpack',
  },
  4: {
    tier: 4,
    id: 'quantum',
    name: 'Quântica Estelar',
    color: '#f59e0b',
    setBonusDefensePct: 8,
    setBonusLabel: 'Conjunto (4/4): +8% Defesa · +40 Vida · +25 O₂ · +1.5s Jetpack',
  },
};

export interface ArmorDef {
  id: string;
  slot: ArmorSlot;
  tier: ArmorTier;
  name: string;
  shortName: string;
  accentColor: string;
  /** Flat % damage reduction contributed by this piece */
  defensePct: number;
  bonusHealth: number;
  bonusOxygen: number;
  /** Extra seconds added to planetary jetpack duration and orbital EVA booster */
  bonusJetpackSec: number;
  /** Percentage reduction to jetpack energy drain (legacy compatibility) */
  jetpackDrainReduction: number;
  /** Percentage bonus to movement speed (0..0.2) */
  moveSpeedBonus: number;
  maxDurability: number;
  repairTitanium: number;
  repairCrystal: number;
  description: string;
}

export const ARMOR_DEF_LIST: ArmorDef[] = [
  // === TIER 1: TRAJE COLONIAL ===
  {
    id: 'armor_helmet_1',
    slot: 'helmet',
    tier: 1,
    name: 'Capacete Colonial Nv. 1',
    shortName: 'Cap. Colonial',
    accentColor: '#38bdf8',
    defensePct: 4,
    bonusHealth: 0,
    bonusOxygen: 15,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 90,
    repairTitanium: 1,
    repairCrystal: 0,
    description: 'Capacete leve de fibra composta. +4% Defesa e +15 O₂ máximo.',
  },
  {
    id: 'armor_chest_1',
    slot: 'chest',
    tier: 1,
    name: 'Peitoral Colonial Nv. 1',
    shortName: 'Peit. Colonial',
    accentColor: '#38bdf8',
    defensePct: 7,
    bonusHealth: 15,
    bonusOxygen: 0,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 110,
    repairTitanium: 2,
    repairCrystal: 0,
    description: 'Colete reforçado para colonos pioneiros. +7% Defesa e +15 Vida máxima.',
  },
  {
    id: 'armor_legs_1',
    slot: 'legs',
    tier: 1,
    name: 'Perneiras Coloniais Nv. 1',
    shortName: 'Pern. Colonial',
    accentColor: '#38bdf8',
    defensePct: 5,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 0.4,
    jetpackDrainReduction: 0.08,
    moveSpeedBonus: 0,
    maxDurability: 100,
    repairTitanium: 1,
    repairCrystal: 0,
    description: 'Proteção articular leve. +5% Defesa e +0.4s de Jetpack/Booster.',
  },
  {
    id: 'armor_boots_1',
    slot: 'boots',
    tier: 1,
    name: 'Botas Coloniais Nv. 1',
    shortName: 'Bot. Colonial',
    accentColor: '#38bdf8',
    defensePct: 4,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 0.3,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0.06,
    maxDurability: 95,
    repairTitanium: 1,
    repairCrystal: 0,
    description: 'Botas magnéticas leves. +4% Defesa, +6% velocidade e +0.3s Jetpack.',
  },

  // === TIER 2: TÁTICA DE TITÂNIO ===
  {
    id: 'armor_helmet_2',
    slot: 'helmet',
    tier: 2,
    name: 'Capacete Tático de Titânio',
    shortName: 'Cap. Titânio',
    accentColor: '#22c55e',
    defensePct: 7,
    bonusHealth: 0,
    bonusOxygen: 28,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 145,
    repairTitanium: 2,
    repairCrystal: 0,
    description: 'Visor balístico selado em Titânio. +7% Defesa e +28 O₂ máximo.',
  },
  {
    id: 'armor_chest_2',
    slot: 'chest',
    tier: 2,
    name: 'Peitoral Tático de Titânio',
    shortName: 'Peit. Titânio',
    accentColor: '#22c55e',
    defensePct: 12,
    bonusHealth: 30,
    bonusOxygen: 0,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 175,
    repairTitanium: 3,
    repairCrystal: 1,
    description: 'Placas balísticas de Titânio contra fogo de plasma. +12% Defesa e +30 Vida.',
  },
  {
    id: 'armor_legs_2',
    slot: 'legs',
    tier: 2,
    name: 'Perneiras Táticas de Titânio',
    shortName: 'Pern. Titânio',
    accentColor: '#22c55e',
    defensePct: 9,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 0.8,
    jetpackDrainReduction: 0.14,
    moveSpeedBonus: 0,
    maxDurability: 160,
    repairTitanium: 2,
    repairCrystal: 0,
    description: 'Estabilizadores hidráulicos de Titânio. +9% Defesa e +0.8s de Jetpack/Booster.',
  },
  {
    id: 'armor_boots_2',
    slot: 'boots',
    tier: 2,
    name: 'Botas Táticas de Titânio',
    shortName: 'Bot. Titânio',
    accentColor: '#22c55e',
    defensePct: 8,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 0.5,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0.1,
    maxDurability: 150,
    repairTitanium: 2,
    repairCrystal: 0,
    description: 'Amortecedores de impacto de combate. +8% Defesa, +10% vel. e +0.5s Jetpack.',
  },

  // === TIER 3: EXOESQUELETO DE PLASMA ===
  {
    id: 'armor_helmet_3',
    slot: 'helmet',
    tier: 3,
    name: 'Elmo de Plasma Nv. 3',
    shortName: 'Elmo Plasma',
    accentColor: '#c084fc',
    defensePct: 11,
    bonusHealth: 0,
    bonusOxygen: 48,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 210,
    repairTitanium: 3,
    repairCrystal: 1,
    description: 'Recirculador molecular com escudo energético. +11% Defesa e +48 O₂.',
  },
  {
    id: 'armor_chest_3',
    slot: 'chest',
    tier: 3,
    name: 'Couraça de Plasma Nv. 3',
    shortName: 'Cour. Plasma',
    accentColor: '#c084fc',
    defensePct: 18,
    bonusHealth: 50,
    bonusOxygen: 0,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 250,
    repairTitanium: 4,
    repairCrystal: 2,
    description: 'Blindagem energética ativa de Cristal de Plasma. +18% Defesa e +50 Vida.',
  },
  {
    id: 'armor_legs_3',
    slot: 'legs',
    tier: 3,
    name: 'Exoperneiras de Plasma Nv. 3',
    shortName: 'Pern. Plasma',
    accentColor: '#c084fc',
    defensePct: 14,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 1.3,
    jetpackDrainReduction: 0.22,
    moveSpeedBonus: 0,
    maxDurability: 225,
    repairTitanium: 3,
    repairCrystal: 1,
    description: 'Servomotores de plasma de alta eficiência. +14% Defesa e +1.3s de Jetpack/Booster.',
  },
  {
    id: 'armor_boots_3',
    slot: 'boots',
    tier: 3,
    name: 'Propulsores de Plasma Nv. 3',
    shortName: 'Bot. Plasma',
    accentColor: '#c084fc',
    defensePct: 11,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 0.8,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0.14,
    maxDurability: 215,
    repairTitanium: 3,
    repairCrystal: 1,
    description: 'Micro-jatos estabilizados. +11% Defesa, +14% vel. e +0.8s Jetpack/Booster.',
  },

  // === TIER 4: QUÂNTICA ESTELAR ===
  {
    id: 'armor_helmet_4',
    slot: 'helmet',
    tier: 4,
    name: 'Elmo Quântico Estelar',
    shortName: 'Elmo Quântico',
    accentColor: '#f59e0b',
    defensePct: 15,
    bonusHealth: 0,
    bonusOxygen: 75,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 290,
    repairTitanium: 5,
    repairCrystal: 2,
    description: 'Cúpula quântica de Ouro Estelar e Urânio. +15% Defesa e +75 O₂ máximo.',
  },
  {
    id: 'armor_chest_4',
    slot: 'chest',
    tier: 4,
    name: 'Couraça Quântica Estelar',
    shortName: 'Cour. Quântica',
    accentColor: '#f59e0b',
    defensePct: 23,
    bonusHealth: 85,
    bonusOxygen: 0,
    bonusJetpackSec: 0,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0,
    maxDurability: 340,
    repairTitanium: 6,
    repairCrystal: 3,
    description: 'Escudo quântico supremo contra piratas e mechs. +23% Defesa e +85 Vida.',
  },
  {
    id: 'armor_legs_4',
    slot: 'legs',
    tier: 4,
    name: 'Exoperneiras Quânticas',
    shortName: 'Pern. Quânticas',
    accentColor: '#f59e0b',
    defensePct: 18,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 1.8,
    jetpackDrainReduction: 0.32,
    moveSpeedBonus: 0,
    maxDurability: 310,
    repairTitanium: 5,
    repairCrystal: 2,
    description: 'Estrutura de liga estelar supercondutora. +18% Defesa e +1.8s de Jetpack/Booster.',
  },
  {
    id: 'armor_boots_4',
    slot: 'boots',
    tier: 4,
    name: 'Botas Gravitacionais',
    shortName: 'Bot. Quânticas',
    accentColor: '#f59e0b',
    defensePct: 14,
    bonusHealth: 0,
    bonusOxygen: 0,
    bonusJetpackSec: 1.2,
    jetpackDrainReduction: 0,
    moveSpeedBonus: 0.18,
    maxDurability: 295,
    repairTitanium: 5,
    repairCrystal: 2,
    description: 'Botas antigravidade de última geração. +14% Defesa, +18% vel. e +1.2s Jetpack/Booster.',
  },
];

export const ARMOR_DEFS: Record<string, ArmorDef> = Object.fromEntries(
  ARMOR_DEF_LIST.map((a) => [a.id, a]),
);

export interface EquippedArmorPiece {
  defId: string;
  durability: number;
  maxDurability: number;
}

export type ArmorLoadout = Record<ArmorSlot, EquippedArmorPiece | null>;

export function createEmptyArmorLoadout(): ArmorLoadout {
  return {
    helmet: null,
    chest: null,
    legs: null,
    boots: null,
  };
}

export function createArmorPiece(defId: string): EquippedArmorPiece | null {
  const def = ARMOR_DEFS[defId];
  if (!def) return null;
  return {
    defId: def.id,
    durability: def.maxDurability,
    maxDurability: def.maxDurability,
  };
}

export function sanitizeArmorLoadout(raw: unknown): ArmorLoadout {
  const out = createEmptyArmorLoadout();
  if (!raw || typeof raw !== 'object') return out;
  const obj = raw as Record<string, unknown>;
  for (const slot of ARMOR_SLOTS) {
    const piece = obj[slot];
    if (!piece || typeof piece !== 'object') continue;
    const p = piece as Record<string, unknown>;
    const defId = typeof p.defId === 'string' ? p.defId : '';
    const def = ARMOR_DEFS[defId];
    if (!def || def.slot !== slot) continue;
    const maxDurability = def.maxDurability;
    const durability = Math.max(0, Math.min(maxDurability, Number(p.durability) ?? maxDurability));
    out[slot] = { defId: def.id, durability, maxDurability };
  }
  return out;
}

export interface ArmorBonuses {
  defensePct: number; // 0..80 (total damage reduction %)
  damageTakenMult: number; // 1 - defensePct/100
  bonusHealth: number;
  bonusOxygen: number;
  bonusJetpackSec: number;
  jetpackDrainMult: number;
  moveSpeedMult: number;
  equippedCount: number;
  activeSetTier: ArmorTier | null;
  activeSetName: string | null;
  avgDurabilityPct: number;
}

export function computeArmorBonuses(loadout: ArmorLoadout): ArmorBonuses {
  let defensePct = 0;
  let bonusHealth = 0;
  let bonusOxygen = 0;
  let bonusJetpackSec = 0;
  let jetpackReduction = 0;
  let moveSpeedBonus = 0;
  let equippedCount = 0;
  let durSum = 0;
  let maxDurSum = 0;

  const tierCounts: Record<ArmorTier, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };

  for (const slot of ARMOR_SLOTS) {
    const piece = loadout[slot];
    if (!piece) continue;
    const def = ARMOR_DEFS[piece.defId];
    if (!def) continue;
    equippedCount += 1;
    durSum += Math.max(0, piece.durability);
    maxDurSum += Math.max(1, piece.maxDurability);

    // Broken armor (0 durability) still stays equipped so it can be repaired, but gives only 25% of its stats
    const effectiveness = piece.durability > 0 ? 1.0 : 0.25;
    defensePct += def.defensePct * effectiveness;
    bonusHealth += Math.round(def.bonusHealth * effectiveness);
    bonusOxygen += Math.round(def.bonusOxygen * effectiveness);
    bonusJetpackSec += def.bonusJetpackSec * effectiveness;
    jetpackReduction += def.jetpackDrainReduction * effectiveness;
    moveSpeedBonus += def.moveSpeedBonus * effectiveness;
    if (piece.durability > 0) {
      tierCounts[def.tier] += 1;
    }
  }

  let activeSetTier: ArmorTier | null = null;
  let activeSetName: string | null = null;
  for (const t of [4, 3, 2, 1] as ArmorTier[]) {
    if (tierCounts[t] === 4) {
      activeSetTier = t;
      activeSetName = ARMOR_SETS[t].name;
      defensePct += ARMOR_SETS[t].setBonusDefensePct;
      if (t === 2) bonusHealth += 15;
      else if (t === 3) {
        bonusHealth += 25;
        bonusJetpackSec += 0.9;
        jetpackReduction += 0.1;
      } else if (t === 4) {
        bonusHealth += 40;
        bonusOxygen += 25;
        bonusJetpackSec += 1.5;
      }
      break;
    }
  }

  const clampedDefense = Math.max(0, Math.min(82, Math.round(defensePct)));
  return {
    defensePct: clampedDefense,
    damageTakenMult: Number((1 - clampedDefense / 100).toFixed(3)),
    bonusHealth,
    bonusOxygen,
    bonusJetpackSec: Number(bonusJetpackSec.toFixed(1)),
    jetpackDrainMult: Math.max(0.45, Number((1 - jetpackReduction).toFixed(3))),
    moveSpeedMult: Number((1 + moveSpeedBonus).toFixed(3)),
    equippedCount,
    activeSetTier,
    activeSetName,
    avgDurabilityPct: maxDurSum > 0 ? Math.round((durSum / maxDurSum) * 100) : 0,
  };
}

export function getArmorDurabilityPct(piece: EquippedArmorPiece | null): number {
  if (!piece || piece.maxDurability <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((piece.durability / piece.maxDurability) * 100)));
}

export function pickLootArmorDef(source: 'poi' | 'dungeon' | 'orbital', tierHint = 1): ArmorDef {
  const roll = Math.random();
  let tier: ArmorTier = 1;
  if (source === 'orbital') {
    tier = roll > 0.7 ? 4 : roll > 0.3 ? 3 : 2;
  } else if (source === 'dungeon') {
    tier = roll > 0.78 ? 4 : roll > 0.42 ? 3 : roll > 0.14 ? 2 : 1;
  } else {
    tier = tierHint >= 3 && roll > 0.55 ? 3 : roll > 0.62 ? 2 : 1;
  }
  const candidates = ARMOR_DEF_LIST.filter((a) => a.tier === tier);
  return candidates[Math.floor(Math.random() * candidates.length) % candidates.length];
}

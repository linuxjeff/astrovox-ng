import { BlockId, BlockIdValue, PlanetId, SpecialItemId } from './types';

export type CropId = 'fungo' | 'fruta' | 'alga' | 'angelita';
export type SeedItemId = 'seed_fungo' | 'seed_fruta' | 'seed_alga' | 'seed_angelita';

export interface CropDefinition {
  id: CropId;
  seedId: SeedItemId;
  name: string;
  shortName: string;
  /** Base seconds to reach 100% maturity on dry soil */
  growthSeconds: number;
  stemColor: string;
  fruitColor: string;
  glowColor: string;
  harvestBlocks?: Array<{ block: BlockIdValue; count: number }>;
  harvestSpecials?: Array<{ item: SpecialItemId; count: number }>;
  seedReturnMin: number;
  seedReturnMax: number;
  description: string;
}

export interface PlantedCropData {
  key: string; // `${planetId}:${x},${y},${z}` (coordinate of the crop space ABOVE soil)
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  cropId: CropId;
  /** 0..1 */
  progress: number;
  watered: boolean;
  onHydroponics: boolean;
  plantedAt: number;
}

export interface TargetedCropHud {
  key: string;
  cropName: string;
  progressPct: number;
  mature: boolean;
  watered: boolean;
  onHydroponics: boolean;
  accentColor: string;
}

export const CROP_DEFS: Record<CropId, CropDefinition> = {
  fungo: {
    id: 'fungo',
    seedId: 'seed_fungo',
    name: 'Fungo Estelar Cultivado',
    shortName: 'Fungo Estelar',
    growthSeconds: 45,
    stemColor: '#15803d',
    fruitColor: '#34d399',
    glowColor: '#6ee7b7',
    harvestBlocks: [{ block: BlockId.ALIEN_FLORA, count: 3 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Cresce rápido. Colhe Fungo Estelar para fabricar Rações Espaciais.',
  },
  fruta: {
    id: 'fruta',
    seedId: 'seed_fruta',
    name: 'Fruta Solar Hidratante',
    shortName: 'Fruta Solar',
    growthSeconds: 60,
    stemColor: '#166534',
    fruitColor: '#fbbf24',
    glowColor: '#fde68a',
    harvestSpecials: [
      { item: 'food', count: 2 },
      { item: 'water', count: 1 },
    ],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Colhe diretamente 2× Ração Espacial e 1× Garrafa de Água.',
  },
  alga: {
    id: 'alga',
    seedId: 'seed_alga',
    name: 'Alga Criogênica de O₂',
    shortName: 'Alga de O₂',
    growthSeconds: 55,
    stemColor: '#0e7490',
    fruitColor: '#38bdf8',
    glowColor: '#7dd3fc',
    harvestBlocks: [{ block: BlockId.OXYGEN_ICE, count: 2 }],
    harvestSpecials: [{ item: 'o2_tank', count: 1 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Produz Gelo de O₂ e 1× Tanque de O₂ Portátil pronto para uso.',
  },
  angelita: {
    id: 'angelita',
    seedId: 'seed_angelita',
    name: 'Flor Quântica de Angelita',
    shortName: 'Flor Angelita',
    growthSeconds: 95,
    stemColor: '#6b21a8',
    fruitColor: '#e879f9',
    glowColor: '#f5d0fe',
    harvestBlocks: [{ block: BlockId.ENERGY_CRYSTAL, count: 1 }],
    harvestSpecials: [{ item: 'angelita', count: 2 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Cultivo raro que sintetiza Angelitas e Cristal de Energia.',
  },
};

export const SEED_TO_CROP: Record<SeedItemId, CropId> = {
  seed_fungo: 'fungo',
  seed_fruta: 'fruta',
  seed_alga: 'alga',
  seed_angelita: 'angelita',
};

export function isSeedSpecialId(id: SpecialItemId | null): id is SeedItemId {
  return id === 'seed_fungo' || id === 'seed_fruta' || id === 'seed_alga' || id === 'seed_angelita';
}

export function makeCropKey(planetId: PlanetId, x: number, y: number, z: number): string {
  return `${planetId}:${x},${y},${z}`;
}

export function getCropStage(progress: number): 0 | 1 | 2 | 3 {
  if (progress >= 1) return 3;
  if (progress >= 0.66) return 2;
  if (progress >= 0.33) return 1;
  return 0;
}

export function sanitizePlantedCrop(raw: unknown): PlantedCropData | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.planetId !== 'string' || typeof o.cropId !== 'string') return null;
  if (!(o.cropId in CROP_DEFS)) return null;
  const x = Math.trunc(Number(o.x));
  const y = Math.trunc(Number(o.y));
  const z = Math.trunc(Number(o.z));
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  const progress = Math.max(0, Math.min(1, Number(o.progress) || 0));
  return {
    key: makeCropKey(o.planetId, x, y, z),
    planetId: o.planetId,
    x,
    y,
    z,
    cropId: o.cropId as CropId,
    progress,
    watered: Boolean(o.watered),
    onHydroponics: Boolean(o.onHydroponics),
    plantedAt: Number(o.plantedAt) || Date.now(),
  };
}

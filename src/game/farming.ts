import { BlockId, BlockIdValue, PlanetId, SpecialItemId } from './types';

export type FarmSeason = 'spring' | 'summer' | 'autumn' | 'winter';
export type FarmWeather = 'sunny' | 'rain' | 'starbreeze';
export type CropQuality = 'normal' | 'silver' | 'gold' | 'iridium';
export type FertilizerType = 'none' | 'speed' | 'quality';

export type CropId =
  | 'fungo'
  | 'fruta'
  | 'alga'
  | 'angelita'
  | 'parsnip'
  | 'strawberry'
  | 'blueberry'
  | 'melon'
  | 'pumpkin'
  | 'starfruit';

export type SeedItemId =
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

export type FarmAnimalSpecies = 'chicken' | 'cow' | 'sheep' | 'pig';

export type FarmProduceId =
  | 'crop_fungo'
  | 'crop_fruta'
  | 'crop_alga'
  | 'crop_angelita'
  | 'crop_parsnip'
  | 'crop_strawberry'
  | 'crop_blueberry'
  | 'crop_melon'
  | 'crop_pumpkin'
  | 'crop_starfruit'
  | 'egg'
  | 'milk'
  | 'wool'
  | 'truffle'
  | 'artisan_wine'
  | 'artisan_jam'
  | 'artisan_juice'
  | 'artisan_mayo'
  | 'artisan_cheese'
  | 'artisan_cloth'
  | 'artisan_truffle_oil';

export interface SeasonMeta {
  id: FarmSeason;
  name: string;
  accentColor: string;
  badgeBg: string;
  description: string;
}

export const FARM_SEASONS: Record<FarmSeason, SeasonMeta> = {
  spring: {
    id: 'spring',
    name: 'Primavera',
    accentColor: '#4ade80',
    badgeBg: 'rgba(20, 83, 45, 0.72)',
    description: 'Estação fértil ideal para Chirívia, Morango Cósmico e Fruta Solar.',
  },
  summer: {
    id: 'summer',
    name: 'Verão',
    accentColor: '#fbbf24',
    badgeBg: 'rgba(120, 53, 15, 0.72)',
    description: 'Sol intenso: favorece Mirtilo Nebular, Melão Solar e Fruta Estrela.',
  },
  autumn: {
    id: 'autumn',
    name: 'Outono',
    accentColor: '#fb923c',
    badgeBg: 'rgba(124, 45, 18, 0.72)',
    description: 'Colheita dourada: perfeito para Abóbora de Outono, Alga de O₂ e Fungo.',
  },
  winter: {
    id: 'winter',
    name: 'Inverno',
    accentColor: '#38bdf8',
    badgeBg: 'rgba(12, 74, 110, 0.72)',
    description: 'Solo gelado ao ar livre. Alga de O₂ resiste; use Estufa Hidropônica para qualquer cultura!',
  },
};

export const SEASON_ORDER: FarmSeason[] = ['spring', 'summer', 'autumn', 'winter'];
export const DAYS_PER_SEASON = 7;

export const WEATHER_META: Record<
  FarmWeather,
  { id: FarmWeather; name: string; color: string; effect: string }
> = {
  sunny: {
    id: 'sunny',
    name: 'Ensolarado',
    color: '#fbbf24',
    effect: 'Luz solar ideal (+15% crescimento diurno).',
  },
  rain: {
    id: 'rain',
    name: 'Chuva Orbital',
    color: '#38bdf8',
    effect: 'Rega automaticamente todas as plantações ao ar livre!',
  },
  starbreeze: {
    id: 'starbreeze',
    name: 'Brisa Estelar',
    color: '#c084fc',
    effect: 'Pólen estelar: +25% velocidade de crescimento e maior qualidade!',
  },
};

export const QUALITY_META: Record<
  CropQuality,
  { id: CropQuality; label: string; stars: string; color: string; priceMult: number }
> = {
  normal: { id: 'normal', label: 'Normal', stars: '', color: '#cbd5e1', priceMult: 1.0 },
  silver: { id: 'silver', label: 'Prata', stars: '★', color: '#e2e8f0', priceMult: 1.25 },
  gold: { id: 'gold', label: 'Ouro', stars: '★★', color: '#facc15', priceMult: 1.5 },
  iridium: { id: 'iridium', label: 'Irídio', stars: '★★★', color: '#c084fc', priceMult: 2.0 },
};

export interface CropDefinition {
  id: CropId;
  seedId: SeedItemId;
  produceId: FarmProduceId;
  name: string;
  shortName: string;
  seasons: FarmSeason[];
  /** Base seconds to reach 100% maturity on dry soil */
  growthSeconds: number;
  /** If set, crop does NOT disappear on harvest and regrows in this many seconds (Stardew multi-harvest!) */
  regrowSeconds?: number;
  harvestYieldMin: number;
  harvestYieldMax: number;
  baseSellPrice: number;
  seedBuyPrice: number;
  artisanOutput: 'artisan_wine' | 'artisan_jam' | 'artisan_juice';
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
  onFarmland?: boolean;
  fertilizer: FertilizerType;
  /** True after first harvest on regrowing crops */
  hasHarvestedOnce?: boolean;
  plantedAt: number;
}

export interface TargetedCropHud {
  key: string;
  cropName: string;
  progressPct: number;
  mature: boolean;
  watered: boolean;
  onHydroponics: boolean;
  onFarmland: boolean;
  fertilizer: FertilizerType;
  regrows: boolean;
  inSeason: boolean;
  scarecrowProtected: boolean;
  accentColor: string;
}

export interface FarmAnimalSpec {
  species: FarmAnimalSpecies;
  name: string;
  plural: string;
  buyPrice: number;
  produceId: FarmProduceId;
  produceName: string;
  produceSeconds: number;
  accentColor: string;
  bodyColor: number;
  trimColor: number;
  description: string;
}

export interface FarmAnimalData {
  id: string;
  species: FarmAnimalSpecies;
  name: string;
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  /** 0..100 -> 0..5 hearts */
  friendship: number;
  pettedToday: boolean;
  fedToday: boolean;
  /** 0..1 progress to next egg/milk/wool/truffle */
  produceProgress: number;
  produceReady: boolean;
  adoptedAt: number;
}

export interface TargetedAnimalHud {
  id: string;
  name: string;
  species: FarmAnimalSpecies;
  speciesLabel: string;
  hearts: number;
  pettedToday: boolean;
  fedToday: boolean;
  produceReady: boolean;
  produceName: string;
  producePct: number;
  accentColor: string;
}

export interface ArtisanMachineData {
  id: string;
  planetId: PlanetId;
  x: number;
  y: number;
  z: number;
  inputProduceId: FarmProduceId | null;
  outputProduceId: FarmProduceId | null;
  outputQuality: CropQuality;
  /** 0..1 */
  progress: number;
  durationSec: number;
}

export interface FarmProduceDef {
  id: FarmProduceId;
  name: string;
  shortName: string;
  category: 'crop' | 'animal' | 'artisan';
  baseSellPrice: number;
  accentColor: string;
  artisanInto?: {
    outputId: FarmProduceId;
    durationSec: number;
    label: string;
  };
  description: string;
}

export interface FarmProduceStack {
  produceId: FarmProduceId;
  quality: CropQuality;
  count: number;
}

export interface FarmCalendarState {
  season: FarmSeason;
  day: number; // 1..DAYS_PER_SEASON
  year: number;
  weather: FarmWeather;
  dayProgressAcc: number;
  farmXp: number;
  farmLevel: number;
  totalShippedCredits: number;
  lastDayEarnings: number;
  totalHarvests: number;
  wateringCanWater: number; // 0..24 charges
  wateringCanMax: number;
}

export interface FarmHudSnapshot {
  calendar: FarmCalendarState;
  xpToNextLevel: number;
  cropsOnPlanet: PlantedCropData[];
  animalsOnPlanet: FarmAnimalData[];
  artisanMachines: ArtisanMachineData[];
  pantry: FarmProduceStack[];
  kegBlockCount: number;
  shippingBinCount: number;
  sprinklerCount: number;
  scarecrowCount: number;
  readyCount: number; // mature crops + ready animals + finished artisan goods
  targetedAnimal: TargetedAnimalHud | null;
}

export const CROP_DEFS: Record<CropId, CropDefinition> = {
  parsnip: {
    id: 'parsnip',
    seedId: 'seed_parsnip',
    produceId: 'crop_parsnip',
    name: 'Chirívia Orbital',
    shortName: 'Chirívia',
    seasons: ['spring'],
    growthSeconds: 34,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    baseSellPrice: 38,
    seedBuyPrice: 15,
    artisanOutput: 'artisan_juice',
    stemColor: '#16a34a',
    fruitColor: '#fde68a',
    glowColor: '#fef3c7',
    harvestSpecials: [{ item: 'food', count: 1 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Clássica da Primavera! Cresce muito rápido e rende ótimo lucro inicial.',
  },
  strawberry: {
    id: 'strawberry',
    seedId: 'seed_strawberry',
    produceId: 'crop_strawberry',
    name: 'Morango Cósmico',
    shortName: 'Morango',
    seasons: ['spring'],
    growthSeconds: 62,
    regrowSeconds: 34,
    harvestYieldMin: 2,
    harvestYieldMax: 3,
    baseSellPrice: 78,
    seedBuyPrice: 55,
    artisanOutput: 'artisan_wine',
    stemColor: '#15803d',
    fruitColor: '#fb7185',
    glowColor: '#fda4af',
    harvestSpecials: [{ item: 'food', count: 1 }],
    seedReturnMin: 0,
    seedReturnMax: 1,
    description: 'Rebrota continuamente na Primavera! Altíssimo valor em Vinho ou Geleia.',
  },
  blueberry: {
    id: 'blueberry',
    seedId: 'seed_blueberry',
    produceId: 'crop_blueberry',
    name: 'Mirtilo Nebular',
    shortName: 'Mirtilo',
    seasons: ['summer'],
    growthSeconds: 68,
    regrowSeconds: 36,
    harvestYieldMin: 3,
    harvestYieldMax: 4,
    baseSellPrice: 54,
    seedBuyPrice: 65,
    artisanOutput: 'artisan_jam',
    stemColor: '#166534',
    fruitColor: '#60a5fa',
    glowColor: '#93c5fd',
    harvestSpecials: [{ item: 'water', count: 1 }],
    seedReturnMin: 0,
    seedReturnMax: 1,
    description: 'Rebrota no Verão colhendo 3 a 4 frutos por pé! Campeão de lucro em massa.',
  },
  melon: {
    id: 'melon',
    seedId: 'seed_melon',
    produceId: 'crop_melon',
    name: 'Melão Solar Gigante',
    shortName: 'Melão Solar',
    seasons: ['summer'],
    growthSeconds: 82,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    baseSellPrice: 175,
    seedBuyPrice: 70,
    artisanOutput: 'artisan_wine',
    stemColor: '#15803d',
    fruitColor: '#f472b6',
    glowColor: '#fbcfe8',
    harvestSpecials: [
      { item: 'food', count: 2 },
      { item: 'water', count: 2 },
    ],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Fruto nobre do Verão. Excelente para Vinho Estelar e hidratação.',
  },
  pumpkin: {
    id: 'pumpkin',
    seedId: 'seed_pumpkin',
    produceId: 'crop_pumpkin',
    name: 'Abóbora de Outono',
    shortName: 'Abóbora',
    seasons: ['autumn'],
    growthSeconds: 84,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    baseSellPrice: 210,
    seedBuyPrice: 80,
    artisanOutput: 'artisan_juice',
    stemColor: '#3f6212',
    fruitColor: '#f97316',
    glowColor: '#fdba74',
    harvestSpecials: [{ item: 'food', count: 3 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Rainha do Outono! Rende Suco Artesanal valioso e muita comida.',
  },
  starfruit: {
    id: 'starfruit',
    seedId: 'seed_starfruit',
    produceId: 'crop_starfruit',
    name: 'Fruta Estrela Ancestral',
    shortName: 'Fruta Estrela',
    seasons: ['summer'],
    growthSeconds: 112,
    regrowSeconds: 56,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    baseSellPrice: 420,
    seedBuyPrice: 240,
    artisanOutput: 'artisan_wine',
    stemColor: '#0f766e',
    fruitColor: '#facc15',
    glowColor: '#fef08a',
    harvestSpecials: [{ item: 'angelita', count: 1 }],
    seedReturnMin: 0,
    seedReturnMax: 1,
    description: 'Cultura lendária que rebrota! Em Barril produz o lendário Vinho Estelar.',
  },
  fungo: {
    id: 'fungo',
    seedId: 'seed_fungo',
    produceId: 'crop_fungo',
    name: 'Fungo Estelar Cultivado',
    shortName: 'Fungo Estelar',
    seasons: ['spring', 'summer', 'autumn'],
    growthSeconds: 42,
    harvestYieldMin: 2,
    harvestYieldMax: 3,
    baseSellPrice: 34,
    seedBuyPrice: 18,
    artisanOutput: 'artisan_juice',
    stemColor: '#15803d',
    fruitColor: '#34d399',
    glowColor: '#6ee7b7',
    harvestBlocks: [{ block: BlockId.ALIEN_FLORA, count: 3 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Cresce rápido em quase toda estação. Fornece Fungo Estelar para rações.',
  },
  fruta: {
    id: 'fruta',
    seedId: 'seed_fruta',
    produceId: 'crop_fruta',
    name: 'Fruta Solar Hidratante',
    shortName: 'Fruta Solar',
    seasons: ['spring', 'summer'],
    growthSeconds: 56,
    harvestYieldMin: 2,
    harvestYieldMax: 2,
    baseSellPrice: 64,
    seedBuyPrice: 30,
    artisanOutput: 'artisan_jam',
    stemColor: '#166534',
    fruitColor: '#fbbf24',
    glowColor: '#fde68a',
    harvestSpecials: [
      { item: 'food', count: 2 },
      { item: 'water', count: 1 },
    ],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Colhe diretamente 2× Ração Espacial, 1× Água e frutas para Geleia Cósmica.',
  },
  alga: {
    id: 'alga',
    seedId: 'seed_alga',
    produceId: 'crop_alga',
    name: 'Alga Criogênica de O₂',
    shortName: 'Alga de O₂',
    seasons: ['autumn', 'winter'],
    growthSeconds: 52,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    baseSellPrice: 72,
    seedBuyPrice: 35,
    artisanOutput: 'artisan_juice',
    stemColor: '#0e7490',
    fruitColor: '#38bdf8',
    glowColor: '#7dd3fc',
    harvestBlocks: [{ block: BlockId.OXYGEN_ICE, count: 2 }],
    harvestSpecials: [{ item: 'o2_tank', count: 1 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Resistente ao Inverno! Produz Gelo de O₂ e Tanque de O₂ Portátil.',
  },
  angelita: {
    id: 'angelita',
    seedId: 'seed_angelita',
    produceId: 'crop_angelita',
    name: 'Flor Quântica de Angelita',
    shortName: 'Flor Angelita',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    growthSeconds: 92,
    harvestYieldMin: 1,
    harvestYieldMax: 2,
    baseSellPrice: 280,
    seedBuyPrice: 180,
    artisanOutput: 'artisan_wine',
    stemColor: '#6b21a8',
    fruitColor: '#e879f9',
    glowColor: '#f5d0fe',
    harvestBlocks: [{ block: BlockId.ENERGY_CRYSTAL, count: 1 }],
    harvestSpecials: [{ item: 'angelita', count: 2 }],
    seedReturnMin: 1,
    seedReturnMax: 2,
    description: 'Cultivo quântico raro que prospera em qualquer estação e gera Angelitas.',
  },
};

export const ALL_CROP_IDS: CropId[] = [
  'parsnip',
  'strawberry',
  'blueberry',
  'melon',
  'pumpkin',
  'starfruit',
  'fungo',
  'fruta',
  'alga',
  'angelita',
];

export const SEED_TO_CROP: Record<SeedItemId, CropId> = {
  seed_fungo: 'fungo',
  seed_fruta: 'fruta',
  seed_alga: 'alga',
  seed_angelita: 'angelita',
  seed_parsnip: 'parsnip',
  seed_strawberry: 'strawberry',
  seed_blueberry: 'blueberry',
  seed_melon: 'melon',
  seed_pumpkin: 'pumpkin',
  seed_starfruit: 'starfruit',
};

export const FARM_ANIMAL_SPECS: Record<FarmAnimalSpecies, FarmAnimalSpec> = {
  chicken: {
    species: 'chicken',
    name: 'Galinha Estelar',
    plural: 'Galinhas Estelares',
    buyPrice: 260,
    produceId: 'egg',
    produceName: 'Ovo Estelar',
    produceSeconds: 55,
    accentColor: '#fde68a',
    bodyColor: 0xf8fafc,
    trimColor: 0xef4444,
    description: 'Bota Ovos Estelares frequentemente. Converta em Maionese Orbital no Barril!',
  },
  cow: {
    species: 'cow',
    name: 'Vaca Lunar',
    plural: 'Vacas Lunares',
    buyPrice: 480,
    produceId: 'milk',
    produceName: 'Leite Lunar',
    produceSeconds: 72,
    accentColor: '#e2e8f0',
    bodyColor: 0xf1f5f9,
    trimColor: 0x1e293b,
    description: 'Produz Leite Lunar fresco. No Barril Artesanal vira Queijo Lunar de alto valor!',
  },
  sheep: {
    species: 'sheep',
    name: 'Ovelha Nebular',
    plural: 'Ovelhas Nebulares',
    buyPrice: 760,
    produceId: 'wool',
    produceName: 'Lã Nebular',
    produceSeconds: 95,
    accentColor: '#c084fc',
    bodyColor: 0xf3e8ff,
    trimColor: 0x6b21a8,
    description: 'Produz Lã Nebular macia que vira Tecido Estelar de luxo no Barril.',
  },
  pig: {
    species: 'pig',
    name: 'Porco Trufeiro',
    plural: 'Porcos Trufeiros',
    buyPrice: 1250,
    produceId: 'truffle',
    produceName: 'Trufa Cósmica',
    produceSeconds: 110,
    accentColor: '#f472b6',
    bodyColor: 0xf9a8d4,
    trimColor: 0xdb2777,
    description: 'Fareja Trufas Cósmicas raríssimas! Refinadas em Óleo de Trufa valem uma fortuna.',
  },
};

export const ALL_ANIMAL_SPECIES: FarmAnimalSpecies[] = ['chicken', 'cow', 'sheep', 'pig'];

export const FARM_PRODUCE_DEFS: Record<FarmProduceId, FarmProduceDef> = {
  crop_parsnip: {
    id: 'crop_parsnip',
    name: 'Chirívia Orbital',
    shortName: 'Chirívia',
    category: 'crop',
    baseSellPrice: 38,
    accentColor: '#fde68a',
    artisanInto: { outputId: 'artisan_juice', durationSec: 36, label: 'Suco Artesanal' },
    description: 'Raiz adocicada da Primavera. Venda na Caixa de Expedição ou faça Suco.',
  },
  crop_strawberry: {
    id: 'crop_strawberry',
    name: 'Morango Cósmico',
    shortName: 'Morango',
    category: 'crop',
    baseSellPrice: 78,
    accentColor: '#fb7185',
    artisanInto: { outputId: 'artisan_wine', durationSec: 52, label: 'Vinho Estelar' },
    description: 'Fruto vibrante da Primavera. Rende excelente Vinho Estelar no Barril.',
  },
  crop_blueberry: {
    id: 'crop_blueberry',
    name: 'Mirtilo Nebular',
    shortName: 'Mirtilo',
    category: 'crop',
    baseSellPrice: 54,
    accentColor: '#60a5fa',
    artisanInto: { outputId: 'artisan_jam', durationSec: 42, label: 'Geleia Cósmica' },
    description: 'Bagas azuis do Verão. Ideal para produção em massa de Geleia Cósmica.',
  },
  crop_melon: {
    id: 'crop_melon',
    name: 'Melão Solar',
    shortName: 'Melão Solar',
    category: 'crop',
    baseSellPrice: 175,
    accentColor: '#f472b6',
    artisanInto: { outputId: 'artisan_wine', durationSec: 65, label: 'Vinho Estelar' },
    description: 'Melão suculento do Verão com altíssimo retorno no Barril Artesanal.',
  },
  crop_pumpkin: {
    id: 'crop_pumpkin',
    name: 'Abóbora de Outono',
    shortName: 'Abóbora',
    category: 'crop',
    baseSellPrice: 210,
    accentColor: '#f97316',
    artisanInto: { outputId: 'artisan_juice', durationSec: 58, label: 'Suco Artesanal' },
    description: 'Abóbora robusta do Outono, estrela das vendas na Caixa de Expedição.',
  },
  crop_starfruit: {
    id: 'crop_starfruit',
    name: 'Fruta Estrela Ancestral',
    shortName: 'Fruta Estrela',
    category: 'crop',
    baseSellPrice: 420,
    accentColor: '#facc15',
    artisanInto: { outputId: 'artisan_wine', durationSec: 80, label: 'Vinho Estelar' },
    description: 'A joia da agricultura galáctica! Em Barril cria Vinho de valor astronômico.',
  },
  crop_fungo: {
    id: 'crop_fungo',
    name: 'Fungo Estelar Fresco',
    shortName: 'Fungo',
    category: 'crop',
    baseSellPrice: 34,
    accentColor: '#34d399',
    artisanInto: { outputId: 'artisan_juice', durationSec: 34, label: 'Suco Artesanal' },
    description: 'Fungo nutritivo colhido na fazenda.',
  },
  crop_fruta: {
    id: 'crop_fruta',
    name: 'Fruta Solar Fresca',
    shortName: 'Fruta Solar',
    category: 'crop',
    baseSellPrice: 64,
    accentColor: '#fbbf24',
    artisanInto: { outputId: 'artisan_jam', durationSec: 44, label: 'Geleia Cósmica' },
    description: 'Fruta doce rica em nutrientes solares.',
  },
  crop_alga: {
    id: 'crop_alga',
    name: 'Alga Criogênica',
    shortName: 'Alga O₂',
    category: 'crop',
    baseSellPrice: 72,
    accentColor: '#38bdf8',
    artisanInto: { outputId: 'artisan_juice', durationSec: 44, label: 'Suco Artesanal' },
    description: 'Alga oxigenada resistente ao Inverno.',
  },
  crop_angelita: {
    id: 'crop_angelita',
    name: 'Pétala de Angelita',
    shortName: 'Flor Angelita',
    category: 'crop',
    baseSellPrice: 280,
    accentColor: '#e879f9',
    artisanInto: { outputId: 'artisan_wine', durationSec: 72, label: 'Vinho Estelar' },
    description: 'Flor rara com brilho quântico muito valorizada por colecionadores.',
  },
  egg: {
    id: 'egg',
    name: 'Ovo Estelar',
    shortName: 'Ovo',
    category: 'animal',
    baseSellPrice: 65,
    accentColor: '#fde68a',
    artisanInto: { outputId: 'artisan_mayo', durationSec: 35, label: 'Maionese Orbital' },
    description: 'Ovo fresco de Galinha Estelar. Processe no Barril para fazer Maionese Orbital!',
  },
  milk: {
    id: 'milk',
    name: 'Leite Lunar',
    shortName: 'Leite',
    category: 'animal',
    baseSellPrice: 120,
    accentColor: '#f8fafc',
    artisanInto: { outputId: 'artisan_cheese', durationSec: 45, label: 'Queijo Lunar' },
    description: 'Leite cremoso de Vaca Lunar. No Barril vira Queijo Lunar premiado!',
  },
  wool: {
    id: 'wool',
    name: 'Lã Nebular',
    shortName: 'Lã',
    category: 'animal',
    baseSellPrice: 220,
    accentColor: '#c084fc',
    artisanInto: { outputId: 'artisan_cloth', durationSec: 55, label: 'Tecido Estelar' },
    description: 'Lã brilhante de Ovelha Nebular. Transforme em Tecido Estelar!',
  },
  truffle: {
    id: 'truffle',
    name: 'Trufa Cósmica',
    shortName: 'Trufa',
    category: 'animal',
    baseSellPrice: 440,
    accentColor: '#f472b6',
    artisanInto: { outputId: 'artisan_truffle_oil', durationSec: 65, label: 'Óleo de Trufa' },
    description: 'Iguaria rara encontrada por Porcos Trufeiros. Refina em Óleo de Trufa!',
  },
  artisan_wine: {
    id: 'artisan_wine',
    name: 'Vinho Estelar Artesanal',
    shortName: 'Vinho Estelar',
    category: 'artisan',
    baseSellPrice: 540,
    accentColor: '#f43f5e',
    description: 'Fermentado em Barril Artesanal. Um dos itens mais lucrativos da galáxia!',
  },
  artisan_jam: {
    id: 'artisan_jam',
    name: 'Geleia Cósmica',
    shortName: 'Geleia',
    category: 'artisan',
    baseSellPrice: 225,
    accentColor: '#fb7185',
    description: 'Conserva artesanal doce e vibrante feita com frutas frescas.',
  },
  artisan_juice: {
    id: 'artisan_juice',
    name: 'Suco Orgânico Estelar',
    shortName: 'Suco Estelar',
    category: 'artisan',
    baseSellPrice: 195,
    accentColor: '#4ade80',
    description: 'Bebida nutritiva artesanal prensada com vegetais da fazenda.',
  },
  artisan_mayo: {
    id: 'artisan_mayo',
    name: 'Maionese Orbital',
    shortName: 'Maionese',
    category: 'artisan',
    baseSellPrice: 190,
    accentColor: '#fef08a',
    description: 'Cremosa e artesanal! Quase triplica o lucro dos Ovos Estelares.',
  },
  artisan_cheese: {
    id: 'artisan_cheese',
    name: 'Queijo Lunar Curado',
    shortName: 'Queijo Lunar',
    category: 'artisan',
    baseSellPrice: 310,
    accentColor: '#fbbf24',
    description: 'Queijo artesanal maturado de Leite Lunar, muito procurado nas colônias.',
  },
  artisan_cloth: {
    id: 'artisan_cloth',
    name: 'Tecido Estelar Fino',
    shortName: 'Tecido Estelar',
    category: 'artisan',
    baseSellPrice: 520,
    accentColor: '#d8b4fe',
    description: 'Tecido nobre fiado de Lã Nebular.',
  },
  artisan_truffle_oil: {
    id: 'artisan_truffle_oil',
    name: 'Óleo de Trufa Cósmica',
    shortName: 'Óleo Trufa',
    category: 'artisan',
    baseSellPrice: 980,
    accentColor: '#f59e0b',
    description: 'Produto artesanal supremo extraído de Trufas Cósmicas.',
  },
};

export function isSeedSpecialId(id: SpecialItemId | null): id is SeedItemId {
  return Boolean(id && id in SEED_TO_CROP);
}

export function isFertilizerSpecialId(
  id: SpecialItemId | null,
): id is 'fertilizer_speed' | 'fertilizer_quality' {
  return id === 'fertilizer_speed' || id === 'fertilizer_quality';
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

export function getFarmXpForNextLevel(level: number): number {
  return Math.round(90 + (level - 1) * 75 + Math.pow(level - 1, 1.5) * 28);
}

export function getAnimalHearts(friendship: number): number {
  return Math.max(0, Math.min(5, Math.floor(friendship / 20)));
}

export function rollHarvestQuality(opts: {
  farmLevel: number;
  fertilizer: FertilizerType;
  scarecrowProtected: boolean;
  inSeason: boolean;
  weather: FarmWeather;
}): CropQuality {
  let score =
    0.08 +
    opts.farmLevel * 0.045 +
    (opts.fertilizer === 'quality' ? 0.32 : 0) +
    (opts.scarecrowProtected ? 0.12 : 0) +
    (opts.inSeason ? 0.1 : 0) +
    (opts.weather === 'starbreeze' ? 0.1 : 0);
  score = Math.min(0.95, score);
  const roll = Math.random();
  if (roll < score * 0.22) return 'iridium';
  if (roll < score * 0.56) return 'gold';
  if (roll < score) return 'silver';
  return 'normal';
}

export function rollAnimalProduceQuality(friendship: number, farmLevel: number): CropQuality {
  const hearts = getAnimalHearts(friendship);
  const score = Math.min(0.96, hearts * 0.16 + farmLevel * 0.03);
  const roll = Math.random();
  if (hearts >= 4 && roll < score * 0.3) return 'iridium';
  if (hearts >= 2 && roll < score * 0.62) return 'gold';
  if (roll < score) return 'silver';
  return 'normal';
}

export function computeProduceSellPrice(
  produceId: FarmProduceId,
  quality: CropQuality,
  farmLevel: number,
): number {
  const def = FARM_PRODUCE_DEFS[produceId];
  if (!def) return 10;
  // Stardew Tiller / Artisan bonus as Farmer Level rises
  const levelBonus =
    def.category === 'artisan' && farmLevel >= 5
      ? 1.25
      : 1 + Math.min(0.25, (farmLevel - 1) * 0.03);
  return Math.max(1, Math.round(def.baseSellPrice * QUALITY_META[quality].priceMult * levelBonus));
}

export function createDefaultFarmCalendar(): FarmCalendarState {
  return {
    season: 'spring',
    day: 1,
    year: 1,
    weather: 'sunny',
    dayProgressAcc: 0,
    farmXp: 0,
    farmLevel: 1,
    totalShippedCredits: 0,
    lastDayEarnings: 0,
    totalHarvests: 0,
    wateringCanWater: 24,
    wateringCanMax: 24,
  };
}

export function rollNextWeather(season: FarmSeason): FarmWeather {
  const r = Math.random();
  if (season === 'spring') return r < 0.34 ? 'rain' : r < 0.56 ? 'starbreeze' : 'sunny';
  if (season === 'summer') return r < 0.2 ? 'rain' : r < 0.45 ? 'starbreeze' : 'sunny';
  if (season === 'autumn') return r < 0.3 ? 'rain' : r < 0.55 ? 'starbreeze' : 'sunny';
  return r < 0.25 ? 'starbreeze' : 'sunny';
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
  const fert: FertilizerType =
    o.fertilizer === 'speed' || o.fertilizer === 'quality' ? o.fertilizer : 'none';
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
    onFarmland: Boolean(o.onFarmland),
    fertilizer: fert,
    hasHarvestedOnce: Boolean(o.hasHarvestedOnce),
    plantedAt: Number(o.plantedAt) || Date.now(),
  };
}

export function sanitizeFarmAnimal(raw: unknown): FarmAnimalData | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.planetId !== 'string') return null;
  if (typeof o.species !== 'string' || !(o.species in FARM_ANIMAL_SPECS)) return null;
  const x = Number(o.x);
  const y = Number(o.y);
  const z = Number(o.z);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  return {
    id: o.id,
    species: o.species as FarmAnimalSpecies,
    name: typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 20) : FARM_ANIMAL_SPECS[o.species as FarmAnimalSpecies].name,
    planetId: o.planetId,
    x,
    y,
    z,
    friendship: Math.max(0, Math.min(100, Number(o.friendship) || 10)),
    pettedToday: Boolean(o.pettedToday),
    fedToday: Boolean(o.fedToday),
    produceProgress: Math.max(0, Math.min(1, Number(o.produceProgress) || 0)),
    produceReady: Boolean(o.produceReady),
    adoptedAt: Number(o.adoptedAt) || Date.now(),
  };
}

export function sanitizeArtisanMachine(raw: unknown): ArtisanMachineData | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.planetId !== 'string') return null;
  const x = Math.trunc(Number(o.x));
  const y = Math.trunc(Number(o.y));
  const z = Math.trunc(Number(o.z));
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  const inputId =
    typeof o.inputProduceId === 'string' && o.inputProduceId in FARM_PRODUCE_DEFS
      ? (o.inputProduceId as FarmProduceId)
      : null;
  const outputId =
    typeof o.outputProduceId === 'string' && o.outputProduceId in FARM_PRODUCE_DEFS
      ? (o.outputProduceId as FarmProduceId)
      : null;
  const quality: CropQuality =
    o.outputQuality === 'silver' || o.outputQuality === 'gold' || o.outputQuality === 'iridium'
      ? o.outputQuality
      : 'normal';
  return {
    id: o.id,
    planetId: o.planetId,
    x,
    y,
    z,
    inputProduceId: inputId,
    outputProduceId: outputId,
    outputQuality: quality,
    progress: Math.max(0, Math.min(1, Number(o.progress) || 0)),
    durationSec: Math.max(10, Number(o.durationSec) || 45),
  };
}

export function sanitizeFarmCalendar(raw: unknown): FarmCalendarState {
  const base = createDefaultFarmCalendar();
  if (!raw || typeof raw !== 'object') return base;
  const o = raw as Record<string, unknown>;
  const season: FarmSeason =
    o.season === 'spring' || o.season === 'summer' || o.season === 'autumn' || o.season === 'winter'
      ? o.season
      : 'spring';
  const weather: FarmWeather =
    o.weather === 'sunny' || o.weather === 'rain' || o.weather === 'starbreeze' ? o.weather : 'sunny';
  return {
    season,
    day: Math.max(1, Math.min(DAYS_PER_SEASON, Math.trunc(Number(o.day) || 1))),
    year: Math.max(1, Math.trunc(Number(o.year) || 1)),
    weather,
    dayProgressAcc: Math.max(0, Number(o.dayProgressAcc) || 0),
    farmXp: Math.max(0, Math.trunc(Number(o.farmXp) || 0)),
    farmLevel: Math.max(1, Math.min(10, Math.trunc(Number(o.farmLevel) || 1))),
    totalShippedCredits: Math.max(0, Math.trunc(Number(o.totalShippedCredits) || 0)),
    lastDayEarnings: Math.max(0, Math.trunc(Number(o.lastDayEarnings) || 0)),
    totalHarvests: Math.max(0, Math.trunc(Number(o.totalHarvests) || 0)),
    wateringCanWater: Math.max(0, Math.min(24, Math.trunc(Number(o.wateringCanWater ?? 24)))),
    wateringCanMax: 24,
  };
}

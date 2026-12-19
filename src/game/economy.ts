import { HUMAN_FACTION_IDS, type HumanFactionId, getStandingTier } from './factions';

export type StarEconomyId =
  | 'mining'
  | 'manufacturing'
  | 'high_tech'
  | 'power_gen'
  | 'trading'
  | 'advanced_mat'
  | 'scientific';

export type EconomyTier = 1 | 2 | 3;

export interface StarEconomyDef {
  id: StarEconomyId;
  name: string;
  shortName: string;
  color: string;
  loopName: 'Ciclo Industrial' | 'Ciclo Comercial';
  sellsTo: StarEconomyId; // Where goods PRODUCED here sell for huge profit!
  buysFrom: StarEconomyId; // Whose goods are IN HIGH DEMAND here!
  description: string;
}

export const STAR_ECONOMIES: Record<StarEconomyId, StarEconomyDef> = {
  // Ciclo Industrial (4 estrelas): Mineração -> Manufatura -> Alta Tecnologia -> Geração de Energia -> Mineração
  mining: {
    id: 'mining',
    name: 'Mineração',
    shortName: 'Mineração',
    color: '#fb923c',
    loopName: 'Ciclo Industrial',
    sellsTo: 'manufacturing',
    buysFrom: 'power_gen',
    description: 'Extrai minérios brutos baratos. Compra energia pesada caro e vende matéria-prima para Manufatura.',
  },
  manufacturing: {
    id: 'manufacturing',
    name: 'Manufatura',
    shortName: 'Manufatura',
    color: '#facc15',
    loopName: 'Ciclo Industrial',
    sellsTo: 'high_tech',
    buysFrom: 'mining',
    description: 'Transforma minérios em peças industriais. Paga caro por Mineração e exporta para Alta Tecnologia.',
  },
  high_tech: {
    id: 'high_tech',
    name: 'Alta Tecnologia',
    shortName: 'Alta Tec.',
    color: '#38bdf8',
    loopName: 'Ciclo Industrial',
    sellsTo: 'power_gen',
    buysFrom: 'manufacturing',
    description: 'Fabrica microcircuitos e IA quântica. Paga caro por Manufatura e exporta para Geração de Energia.',
  },
  power_gen: {
    id: 'power_gen',
    name: 'Geração de Energia',
    shortName: 'Energia',
    color: '#ef4444',
    loopName: 'Ciclo Industrial',
    sellsTo: 'mining',
    buysFrom: 'high_tech',
    description: 'Produz células de plasma e núcleos baratos. Paga caro por Alta Tecnologia e exporta para Mineração.',
  },

  // Ciclo Comercial (3 estrelas): Comercial -> Materiais Avançados -> Científica -> Comercial
  trading: {
    id: 'trading',
    name: 'Comercial',
    shortName: 'Comercial',
    color: '#34d399',
    loopName: 'Ciclo Comercial',
    sellsTo: 'advanced_mat',
    buysFrom: 'scientific',
    description: 'Entreposto mercantil de bens de consumo. Paga caro por Científica e vende para Materiais Avançados.',
  },
  advanced_mat: {
    id: 'advanced_mat',
    name: 'Materiais Avançados',
    shortName: 'Mat. Avanç.',
    color: '#a855f7',
    loopName: 'Ciclo Comercial',
    sellsTo: 'scientific',
    buysFrom: 'trading',
    description: 'Sintetiza ligas e polímeros raros. Paga caro por Comercial e exporta para Científica.',
  },
  scientific: {
    id: 'scientific',
    name: 'Científica',
    shortName: 'Científica',
    color: '#60a5fa',
    loopName: 'Ciclo Comercial',
    sellsTo: 'trading',
    buysFrom: 'advanced_mat',
    description: 'Desenvolve reagentes e sensores de ponta. Paga caro por Materiais Avançados e exporta para Comercial.',
  },
};

export const STAR_ECONOMY_IDS: StarEconomyId[] = [
  'mining',
  'manufacturing',
  'high_tech',
  'power_gen',
  'trading',
  'advanced_mat',
  'scientific',
];

export const INDUSTRIAL_LOOP: StarEconomyId[] = ['mining', 'manufacturing', 'high_tech', 'power_gen'];
export const COMMERCIAL_LOOP: StarEconomyId[] = ['trading', 'advanced_mat', 'scientific'];

export interface TradeCommodityDef {
  id: string;
  name: string;
  producedBy: StarEconomyId;
  demandedBy: StarEconomyId;
  tier: EconomyTier;
  basePrice: number;
  unitLabel: string;
  description: string;
}

export const TRADE_COMMODITIES: TradeCommodityDef[] = [
  // Mineração -> vende em Manufatura
  {
    id: 'com_raw_ore_slurry',
    name: 'Concentrado Mineral Bruto',
    producedBy: 'mining',
    demandedBy: 'manufacturing',
    tier: 1,
    basePrice: 180,
    unitLabel: 't',
    description: 'Lote de minério triturado pronto para fundições industriais.',
  },
  {
    id: 'com_unrefined_pyrite',
    name: 'Ligas de Pirita Espacial',
    producedBy: 'mining',
    demandedBy: 'manufacturing',
    tier: 2,
    basePrice: 640,
    unitLabel: 't',
    description: 'Minério denso muito procurado por fábricas de cascos.',
  },
  {
    id: 'com_bromide_salt',
    name: 'Cristais de Brometo Profundo',
    producedBy: 'mining',
    demandedBy: 'manufacturing',
    tier: 3,
    basePrice: 1850,
    unitLabel: 'cx',
    description: 'Mineral raro de minas profundas com altíssima margem em Manufatura.',
  },

  // Manufatura -> vende em Alta Tecnologia
  {
    id: 'com_enamel_plates',
    name: 'Chapas de Cerâmica Industrial',
    producedBy: 'manufacturing',
    demandedBy: 'high_tech',
    tier: 1,
    basePrice: 210,
    unitLabel: 'cx',
    description: 'Componentes estruturais padronizados para eletrônica pesada.',
  },
  {
    id: 'com_servo_actuators',
    name: 'Servomotores de Precisão',
    producedBy: 'manufacturing',
    demandedBy: 'high_tech',
    tier: 2,
    basePrice: 720,
    unitLabel: 'un',
    description: 'Atuadores robóticos essenciais em linhas de Alta Tecnologia.',
  },
  {
    id: 'com_vector_compressors',
    name: 'Compressores Vetoriais',
    producedBy: 'manufacturing',
    demandedBy: 'high_tech',
    tier: 3,
    basePrice: 2100,
    unitLabel: 'un',
    description: 'Maquinário industrial de precisão com enorme lucro em estrelas de Alta Tecnologia.',
  },

  // Alta Tecnologia -> vende em Geração de Energia
  {
    id: 'com_optical_bus',
    name: 'Barramentos Ópticos',
    producedBy: 'high_tech',
    demandedBy: 'power_gen',
    tier: 1,
    basePrice: 240,
    unitLabel: 'cx',
    description: 'Fibras de controle digital usadas em usinas estelares.',
  },
  {
    id: 'com_quantum_regulators',
    name: 'Reguladores Quânticos',
    producedBy: 'high_tech',
    demandedBy: 'power_gen',
    tier: 2,
    basePrice: 820,
    unitLabel: 'un',
    description: 'Controladores de fluxo críticos para reatores de fusão.',
  },
  {
    id: 'com_ai_valves',
    name: 'Núcleos de Telemetria IA',
    producedBy: 'high_tech',
    demandedBy: 'power_gen',
    tier: 3,
    basePrice: 2450,
    unitLabel: 'un',
    description: 'Sistemas autônomos disputados por estrelas de Geração de Energia.',
  },

  // Geração de Energia -> vende em Mineração
  {
    id: 'com_spark_canisters',
    name: 'Cilindros de Descarga',
    producedBy: 'power_gen',
    demandedBy: 'mining',
    tier: 1,
    basePrice: 195,
    unitLabel: 'un',
    description: 'Células compactas que alimentam brocas de escavação.',
  },
  {
    id: 'com_plasma_capacitors',
    name: 'Capacitores de Plasma',
    producedBy: 'power_gen',
    demandedBy: 'mining',
    tier: 2,
    basePrice: 690,
    unitLabel: 'un',
    description: 'Armazenamento energético industrial muito valorizado em sistemas de Mineração.',
  },
  {
    id: 'com_fusion_cores_trade',
    name: 'Núcleos de Fusão Portáteis',
    producedBy: 'power_gen',
    demandedBy: 'mining',
    tier: 3,
    basePrice: 2250,
    unitLabel: 'un',
    description: 'Fonte de energia extrema para escavadeiras planetárias de grande porte.',
  },

  // Comercial -> vende em Materiais Avançados
  {
    id: 'com_colony_spices',
    name: 'Especiarias Coloniais',
    producedBy: 'trading',
    demandedBy: 'advanced_mat',
    tier: 1,
    basePrice: 190,
    unitLabel: 'cx',
    description: 'Mercadoria de giro rápido valorizada por refinarias de materiais.',
  },
  {
    id: 'com_luxury_textiles',
    name: 'Fibras Sintéticas Nobres',
    producedBy: 'trading',
    demandedBy: 'advanced_mat',
    tier: 2,
    basePrice: 670,
    unitLabel: 'cx',
    description: 'Tecidos técnicos comprados em peso por polos de Materiais Avançados.',
  },
  {
    id: 'com_star_silk',
    name: 'Seda Estelar Catalítica',
    producedBy: 'trading',
    demandedBy: 'advanced_mat',
    tier: 3,
    basePrice: 1950,
    unitLabel: 'cx',
    description: 'Matéria nobre rara com lucro elevado em sistemas de Materiais Avançados.',
  },

  // Materiais Avançados -> vende em Científica
  {
    id: 'com_graphene_sheets',
    name: 'Folhas de Grafeno Puro',
    producedBy: 'advanced_mat',
    demandedBy: 'scientific',
    tier: 1,
    basePrice: 225,
    unitLabel: 'cx',
    description: 'Substrato ultraleve indispensável para laboratórios espaciais.',
  },
  {
    id: 'com_superconductors',
    name: 'Bobinas Supercondutoras',
    producedBy: 'advanced_mat',
    demandedBy: 'scientific',
    tier: 2,
    basePrice: 780,
    unitLabel: 'un',
    description: 'Imãs de resistência zero usados em aceleradores científicos.',
  },
  {
    id: 'com_metamaterial_prism',
    name: 'Prismas de Metamaterial',
    producedBy: 'advanced_mat',
    demandedBy: 'scientific',
    tier: 3,
    basePrice: 2350,
    unitLabel: 'un',
    description: 'Composto exótico pago a preço de ouro em estrelas Científicas.',
  },

  // Científica -> vende em Comercial
  {
    id: 'com_bio_enzymes',
    name: 'Enzimas de Purificação',
    producedBy: 'scientific',
    demandedBy: 'trading',
    tier: 1,
    basePrice: 205,
    unitLabel: 'cx',
    description: 'Bio-reagentes de saúde procurados nos mercados Comerciais.',
  },
  {
    id: 'com_neural_stim',
    name: 'Implantes de Navegação',
    producedBy: 'scientific',
    demandedBy: 'trading',
    tier: 2,
    basePrice: 750,
    unitLabel: 'un',
    description: 'Tecnologia de precisão com altíssima procura em entrepostos Comerciais.',
  },
  {
    id: 'com_chrono_lenses',
    name: 'Lentes Espectrais de Luxo',
    producedBy: 'scientific',
    demandedBy: 'trading',
    tier: 3,
    basePrice: 2200,
    unitLabel: 'un',
    description: 'Instrumentos raros que geram fortunas quando vendidos em sistemas Comerciais.',
  },
];

export const COMMODITY_BY_ID: Record<string, TradeCommodityDef> = Object.fromEntries(
  TRADE_COMMODITIES.map((c) => [c.id, c]),
);

export interface TradeCargoEntry {
  qty: number;
  avgCost: number;
}

export type TradeCargoMap = Record<string, TradeCargoEntry>;

export function sanitizeTradeCargo(raw: unknown): TradeCargoMap {
  const out: TradeCargoMap = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!COMMODITY_BY_ID[id] || !value || typeof value !== 'object') continue;
    const v = value as Record<string, unknown>;
    const qty = Math.max(0, Math.floor(Number(v.qty) || 0));
    const avgCost = Math.max(1, Math.round(Number(v.avgCost) || COMMODITY_BY_ID[id].basePrice));
    if (qty > 0) {
      out[id] = { qty, avgCost };
    }
  }
  return out;
}

export interface StarEconomyProfile {
  economyId: StarEconomyId;
  economyTier: EconomyTier;
  controllingFaction: HumanFactionId;
  buyMod: number; // e.g. -0.24 (24% cheaper locally produced)
  sellMod: number; // e.g. +0.58 (58% higher for demanded goods)
}

function hashEconomyInt(n: number): number {
  let x = (n ^ 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function getEconomyTierLabel(tier: EconomyTier): string {
  if (tier === 3) return 'Próspera ★★★';
  if (tier === 2) return 'Equilibrada ★★';
  return 'Em Desenvolvimento ★';
}

let activeEconomyGalaxySeed = 0;

export function setEconomyGalaxySeed(seedNum: number): void {
  activeEconomyGalaxySeed = seedNum >>> 0;
}

export function getStarEconomyProfile(
  starIndex: number,
  systemId: string,
  galaxySeedNum = activeEconomyGalaxySeed,
): StarEconomyProfile {
  // Starter & core classic systems form an immediate, easy-to-follow NMS loop!
  if (systemId === 'kepler_sys' || starIndex === 0) {
    return {
      economyId: 'mining',
      economyTier: 2,
      controllingFaction: 'federacao',
      buyMod: -0.22,
      sellMod: 0.52,
    };
  }
  if (systemId === 'cygnus_sys' || starIndex === 1) {
    return {
      economyId: 'manufacturing',
      economyTier: 2,
      controllingFaction: 'consorcio',
      buyMod: -0.24,
      sellMod: 0.56,
    };
  }
  if (systemId === 'helios_sys' || starIndex === 2) {
    return {
      economyId: 'high_tech',
      economyTier: 3,
      controllingFaction: 'sindicato',
      buyMod: -0.28,
      sellMod: 0.68,
    };
  }

  const seedMix = galaxySeedNum >>> 0;
  const h1 = hashEconomyInt(((starIndex * 7919 + 137) ^ Math.imul(seedMix, 2654435761)) >>> 0);
  const h2 = hashEconomyInt(((starIndex * 6151 + 911) ^ Math.imul(seedMix, 2246822519)) >>> 0);
  const h3 = hashEconomyInt(((starIndex * 3571 + 409) ^ Math.imul(seedMix, 1597334677)) >>> 0);

  const economyId = STAR_ECONOMY_IDS[h1 % STAR_ECONOMY_IDS.length];
  const tierRoll = h2 % 100;
  const economyTier: EconomyTier = tierRoll < 32 ? 1 : tierRoll < 74 ? 2 : 3;
  const controllingFaction = HUMAN_FACTION_IDS[h3 % HUMAN_FACTION_IDS.length];

  // Wealthy (★★★) stars have deeper local supply discounts and pay higher premiums for demanded imports!
  const jitterBuy = ((h1 >>> 8) % 9) * 0.01; // 0.00..0.08
  const jitterSell = ((h2 >>> 8) % 14) * 0.01; // 0.00..0.13
  const baseBuy = economyTier === 3 ? -0.26 : economyTier === 2 ? -0.2 : -0.15;
  const baseSell = economyTier === 3 ? 0.62 : economyTier === 2 ? 0.48 : 0.36;

  return {
    economyId,
    economyTier,
    controllingFaction,
    buyMod: Number((baseBuy - jitterBuy).toFixed(2)),
    sellMod: Number((baseSell + jitterSell).toFixed(2)),
  };
}

export interface MarketCommodityQuote {
  commodity: TradeCommodityDef;
  buyPrice: number;
  sellPrice: number;
  buyDeltaPct: number; // negative = bargain!
  sellDeltaPct: number; // positive = high demand!
  isProducedHere: boolean;
  isDemandedHere: boolean;
  availableStock: number;
}

export function getSystemMarketQuotes(
  starIndex: number,
  systemId: string,
  standingWithController: number,
): MarketCommodityQuote[] {
  const profile = getStarEconomyProfile(starIndex, systemId);
  const standingTier = getStandingTier(standingWithController);
  const econ = STAR_ECONOMIES[profile.economyId];

  return TRADE_COMMODITIES.map((commodity) => {
    const isProducedHere = commodity.producedBy === profile.economyId;
    const isDemandedHere = commodity.demandedBy === profile.economyId;

    // Buying here: local production is cheap (-15%..-34%); non-local goods aren't sold as surplus
    let buyMultiplier = isProducedHere ? 1 + profile.buyMod : 1.12;
    buyMultiplier = Math.max(0.52, buyMultiplier * (1 - standingTier.buyDiscount));

    // Selling here: if THIS economy demands this commodity (i.e. produced by econ.buysFrom), huge profit (+36%..+78%)!
    // Selling back to the same economy that produces it yields low price (-20%..-32%).
    let sellMultiplier = 0.88;
    if (isDemandedHere) {
      sellMultiplier = 1 + profile.sellMod;
    } else if (isProducedHere) {
      sellMultiplier = 0.72;
    } else if (STAR_ECONOMIES[commodity.producedBy].loopName === econ.loopName) {
      sellMultiplier = 0.96;
    }
    sellMultiplier = Math.max(0.55, sellMultiplier * (1 + standingTier.sellBonus));

    const buyPrice = Math.max(25, Math.round(commodity.basePrice * buyMultiplier));
    const sellPrice = Math.max(20, Math.round(commodity.basePrice * sellMultiplier));

    const buyDeltaPct = Math.round(((buyPrice - commodity.basePrice) / commodity.basePrice) * 100);
    const sellDeltaPct = Math.round(((sellPrice - commodity.basePrice) / commodity.basePrice) * 100);

    let availableStock = 0;
    if (isProducedHere) {
      if (commodity.tier <= profile.economyTier) {
        availableStock = commodity.tier === 1 ? 40 : commodity.tier === 2 ? 22 : 10;
      } else {
        availableStock = 0; // Tier 3 luxury goods only stocked in ★★★ Próspera stars, Tier 2 in ★★+
      }
    }

    return {
      commodity,
      buyPrice,
      sellPrice,
      buyDeltaPct,
      sellDeltaPct,
      isProducedHere,
      isDemandedHere,
      availableStock,
    };
  });
}

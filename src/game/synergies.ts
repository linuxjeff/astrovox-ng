import { StarEconomyId, STAR_ECONOMIES } from './economy';
import { StandingMap } from './factions';

export type BubbleId =
  | 'survival_farm'
  | 'industry_power'
  | 'combat_loot'
  | 'diplomacy_economy'
  | 'ships_galaxy';

export interface BubbleDependencyLink {
  id: string;
  from: BubbleId;
  to: BubbleId;
  title: string;
  mechanism: string;
  /** Current computed live status string, e.g. "+30% velocidade" or "Inativo (construa gerador)" */
  liveValue: string;
  active: boolean;
}

export interface BubbleDefinition {
  id: BubbleId;
  order: number;
  name: string;
  shortName: string;
  subtitle: string;
  color: string;
  bgTint: string;
  hotkey: string;
  factionPatron: string;
  mechanics: string[];
  summary: string;
}

export interface BubbleLiveStatus {
  id: BubbleId;
  scorePct: number; // 0..100 mastery/activation score
  tierLabel: string;
  nextStepHint: string;
  keyMetric: string;
}

export interface CrossBubbleBonuses {
  // Bolha 2 (Indústria/Energia) -> Bolha 1 (Fazenda)
  powerToFarmSpeedMult: number; // 1.30 when energized, 0.75 in blackout, 1.0 neutral
  powerFarmState: 'energized' | 'neutral' | 'blackout';

  // Bolha 1 (Fazenda) -> Bolha 2 (Indústria) & Bolha 3 (Combate/Sobrevivência)
  farmToMiningSpeedMult: number; // +3% per farmer level above 1 (up to 1.27)
  farmToMaxHealthBonus: number; // +3 HP per farmer level above 1 (up to +27)
  farmEnvResistMult: number; // 0.88 thirst/hunger drain at Farmer Lv 5+

  // Bolha 4 (Facções) -> cada Bolha especializada (1-para-1)
  colonosFarmSellMult: number; // OCL -> Bolha 1: up to +25% Shipping Bin sell price
  colonosFarmBuyMult: number; // OCL -> Bolha 1: up to -20% seed & animal buy price
  sindicatoPowerMult: number; // STV -> Bolha 2: up to +25% power generation
  sindicatoElectroCostMult: number; // STV -> Bolha 2: up to -20% electrolysis kWh cost
  federacaoDamageMult: number; // FED -> Bolha 3: up to +20% weapon damage
  federacaoWearMult: number; // FED -> Bolha 3: up to -20% weapon wear per shot
  consorcioFuelSaveChance: number; // CMO -> Bolha 5: up to 25% chance to preserve orbital/jump fuel cell
  consorcioTradeBonusPct: number; // CMO -> Bolha 4/5: extra commodity margin awareness

  // Bolha 2 (Energia) -> Bolha 3 (Combate/Reparos)
  powerRepairDiscountMult: number; // 0.75 (-25% repair cost) when base >= 20kW

  // Bolha 5 (Galáxia/Economia Estelar & Buracos Negros) -> Bolha 1 (Fazenda), Bolha 2 (Fusão/Solar) & Bolha 3 (Loot)
  starEconomyFarmSellMult: number; // +25% in Commercial stars, +18% in Scientific stars
  starEconomyFarmLabel: string;
  galaxyLootRarityBoost: number; // +0.0..+0.40 weapon rarity boost (deep systems + Black Hole singularity)
  blackHoleActive: boolean;
  blackHoleSolarMult: number; // 0.45 in Black Hole systems (no normal sun), 1.0 elsewhere
  blackHoleReactorMult: number; // 1.35 (+35% Fission/Fusion power) in Black Hole systems
  blackHoleLootRarityBonus: number; // +0.25 extra rarity boost in Black Hole systems
}

export interface EcosystemSnapshot {
  bonuses: CrossBubbleBonuses;
  bubbles: Record<BubbleId, BubbleLiveStatus>;
  links: BubbleDependencyLink[];
  overallHarmonyPct: number;
  activeLinksCount: number;
  totalLinksCount: number;
}

export const BUBBLE_ORDER: BubbleId[] = [
  'survival_farm',
  'industry_power',
  'combat_loot',
  'diplomacy_economy',
  'ships_galaxy',
];

export const BUBBLE_DEFS: Record<BubbleId, BubbleDefinition> = {
  survival_farm: {
    id: 'survival_farm',
    order: 1,
    name: 'Bolha 1 · Sobrevivência, Água & Fazendinha',
    shortName: 'Fazenda & Vital',
    subtitle: 'Raiz Vital & Sustentação Biológica',
    color: '#4ade80',
    bgTint: 'rgba(20, 83, 45, 0.45)',
    hotkey: 'U',
    factionPatron: 'Ordem dos Colonos Livres (OCL)',
    mechanics: [
      'Vida, Oxigênio, Sede, Fome e Energia',
      'Física da Água estilo Minecraft (fontes 2×2, cachoeiras, rios)',
      '4 Estações, Clima (Chuva Orbital / Brisa Estelar) e 10 Culturas com Rebrota',
      'Rancho com 4 Animais 3D, Barris Artesanais e Caixa de Expedição',
    ],
    summary:
      'Fornece comida, água, vida máxima extra, velocidade de mineração e água para reatores. Depende de Energia (Bolha 2) para turbinar Estufas/Barris e de Estrelas Comerciais (Bolhas 4 e 5) para lucrar máximo com Vinhos e Óleo de Trufa.',
  },
  industry_power: {
    id: 'industry_power',
    order: 2,
    name: 'Bolha 2 · Mineração, Indústria & Energia',
    shortName: 'Indústria & Energia',
    subtitle: 'Motor Produtivo da Base',
    color: '#fbbf24',
    bgTint: 'rgba(120, 53, 15, 0.45)',
    hotkey: 'P',
    factionPatron: 'Sindicato Tecnológico Vespera (STV)',
    mechanics: [
      'Multiferramenta (Nv. 1–4) & 38 Blocos Voxel',
      'Bancada de Fabricação (70 receitas), Baús e Blueprints (N)',
      'Matriz Energética (Solar, Eólica, Hídrica, Carvão, Fissão, Fusão Tokamak)',
      'Eletrólise (Água, Células e Combustível Orbital via kWh)',
    ],
    summary:
      'Transforma minérios e água em ferramentas, armaduras, munição, aspersores, energia e peças de nave. Uma rede positiva (+kW) acelera a Fazenda em +30% e dá -25% no custo de reparo de armas e armaduras.',
  },
  combat_loot: {
    id: 'combat_loot',
    order: 3,
    name: 'Bolha 3 · Combate, Armas, Armaduras & Masmorras',
    shortName: 'Combate & Saque',
    subtitle: 'Fronteira de Ação & Conquista',
    color: '#f43f5e',
    bgTint: 'rgba(136, 19, 55, 0.45)',
    hotkey: 'K',
    factionPatron: 'Federação Solar (FED)',
    mechanics: [
      'Armas Procedurais estilo Borderlands (desgaste + máx. 3 consertos)',
      'Armaduras em 4 slots / 4 conjuntos (defesa % + bônus 4/4)',
      'Masmorras subterrâneas, POIs, Piratas e Sistema de Procurado',
      'Cristais de Angelita & Árvore de Tecnologias/Habilidades (L)',
    ],
    summary:
      'Desbloqueia Angelitas para tecnologias avançadas, protege rotas contra Piratas e sobe reputação com facções. Depende de armaduras/reparos da Indústria (Bolha 2), nutrição da Fazenda (Bolha 1) e sistemas distantes (Bolha 5) para armas Lendárias.',
  },
  diplomacy_economy: {
    id: 'diplomacy_economy',
    order: 4,
    name: 'Bolha 4 · Diplomacia, 80 Missões & Economia NMS',
    shortName: 'Facções & Economia',
    subtitle: 'Rede Política & Ciclos Comerciais',
    color: '#38bdf8',
    bgTint: 'rgba(12, 74, 110, 0.45)',
    hotkey: 'J',
    factionPatron: 'Consórcio Mercante Orion (CMO)',
    mechanics: [
      '4 Facções Humanas Neutras (FED, CMO, OCL, STV) + Piratas',
      '80 Contratos Únicos (20 por facção) conectados a todas as bolhas',
      'Economia No Man’s Sky: 7 economias em 2 ciclos e 21 mercadorias',
      'Bônus exclusivos por facção que fortalecem cada uma das outras 4 bolhas',
    ],
    summary:
      'Conecta todas as atividades em recompensas permanentes: OCL turbina a Fazenda, STV turbina Energia, FED turbina Combate e CMO turbina Comércio & Naves. Depende de Naves (Bolha 5) para executar os ciclos econômicos interestelares.',
  },
  ships_galaxy: {
    id: 'ships_galaxy',
    order: 5,
    name: 'Bolha 5 · Naves Modulares, Órbita & 1.024 Estrelas',
    shortName: 'Naves & Galáxia',
    subtitle: 'Horizonte Espacial & Co-op',
    color: '#a855f7',
    bgTint: 'rgba(88, 28, 135, 0.45)',
    hotkey: 'B',
    factionPatron: 'Consórcio Mercante Orion (CMO)',
    mechanics: [
      'Naves Modulares (HV, SV Orbital e CV Capital) com Interiores Andáveis',
      '1.024 Sistemas Estelares em 7 Setores Galácticos + Buracos Negros raros (M)',
      'Saltos de Minhoca Gravitacionais (1 Comb. Salto) através de Singularidades',
      'Estações Orbitais, Asteroides, Bases Móveis e Tripulação Multiplayer Co-op',
    ],
    summary:
      'Expande todas as bolhas para escala galáctica: leva safras a estrelas Comerciais (+25%), usa Buracos Negros como túneis de minhoca econômicos (+35% Fissão/Fusão, +25% raridade Lendária, Solar a 45%) e abre rotas NMS. Depende da Indústria (Bolha 2) e Combate (Bolha 3).',
  },
};

export interface EcosystemEvalInput {
  farmLevel: number;
  plantedCropsCount: number;
  animalsCount: number;
  pantryCount: number;
  sprinklersCount: number;
  kegsCount: number;

  miningTier: number;
  totalGenerationKw: number;
  netKw: number;
  waterSupplyActive: boolean;
  unlockedTechsCount: number;

  weaponsCount: number;
  equippedArmorPieces: number;
  clearedDungeonsCount: number;
  playerLevel: number;

  standings: StandingMap;
  completedMissionsCount: number;
  tradeCargoUnits: number;

  hasBuiltShip: boolean;
  shipClass: 'hv' | 'sv' | 'cv' | null;
  visitedSystemsCount: number;
  currentSystemEconomy: StarEconomyId;
  currentSystemDistanceLy: number;
  inBlackHoleSystem: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function standingBonusRatio(points: number): number {
  // Maps 0..100 standing to 0..1 positive bonus ratio; negative standing gives 0 bonus (never bricks loop)
  return clamp01(points / 100);
}

export function computeCrossBubbleBonuses(input: EcosystemEvalInput): CrossBubbleBonuses {
  // 1. Bolha 2 -> Bolha 1: Base Power boosts Hydroponics, Sprinklers & Artisan Kegs
  let powerFarmState: 'energized' | 'neutral' | 'blackout' = 'neutral';
  let powerToFarmSpeedMult = 1.0;
  if (input.totalGenerationKw > 0 && input.netKw >= 0) {
    powerFarmState = 'energized';
    powerToFarmSpeedMult = 1.3;
  } else if (input.netKw < 0) {
    powerFarmState = 'blackout';
    powerToFarmSpeedMult = 0.75;
  }

  // 2. Bolha 1 -> Bolha 2 & 3: Farmer skill nourishes explorer (mining speed + max HP + env resist)
  const extraFarmerLv = Math.max(0, Math.min(9, input.farmLevel - 1));
  const farmToMiningSpeedMult = Number((1 + extraFarmerLv * 0.03).toFixed(2));
  const farmToMaxHealthBonus = extraFarmerLv * 3;
  const farmEnvResistMult = input.farmLevel >= 5 ? 0.88 : 1.0;

  // 3. Bolha 4 (4 Human Factions) -> Specialized 1-to-1 Bubble Patronage
  const oclRatio = standingBonusRatio(input.standings.colonos);
  const stvRatio = standingBonusRatio(input.standings.sindicato);
  const fedRatio = standingBonusRatio(input.standings.federacao);
  const cmoRatio = standingBonusRatio(input.standings.consorcio);

  const colonosFarmSellMult = Number((1 + oclRatio * 0.25).toFixed(2)); // up to +25%
  const colonosFarmBuyMult = Number((1 - oclRatio * 0.2).toFixed(2)); // up to -20%
  const sindicatoPowerMult = Number((1 + stvRatio * 0.25).toFixed(2)); // up to +25%
  const sindicatoElectroCostMult = Number((1 - stvRatio * 0.2).toFixed(2)); // up to -20%
  const federacaoDamageMult = Number((1 + fedRatio * 0.2).toFixed(2)); // up to +20%
  const federacaoWearMult = Number((1 - fedRatio * 0.2).toFixed(2)); // up to -20% wear
  const consorcioFuelSaveChance = Number((cmoRatio * 0.25).toFixed(2)); // up to 25% fuel save
  const consorcioTradeBonusPct = Math.round(cmoRatio * 18);

  // 4. Bolha 2 -> Bolha 3: Energized industrial base lowers weapon/armor repair material cost
  const powerRepairDiscountMult =
    input.totalGenerationKw >= 20 && input.netKw >= 0 ? 0.75 : 1.0;

  // 5. Bolha 5 (Galaxy & Star Economy) -> Bolha 1 (Farm Exports) & Bolha 3 (Deep-space Loot)
  let starEconomyFarmSellMult = 1.0;
  let starEconomyFarmLabel = `${STAR_ECONOMIES[input.currentSystemEconomy]?.shortName ?? 'Padrão'} (1.0×)`;
  if (input.currentSystemEconomy === 'trading') {
    starEconomyFarmSellMult = 1.25;
    starEconomyFarmLabel = 'Estrela Comercial (+25% venda agrícola)';
  } else if (input.currentSystemEconomy === 'scientific') {
    starEconomyFarmSellMult = 1.18;
    starEconomyFarmLabel = 'Estrela Científica (+18% venda artesanal)';
  } else if (input.currentSystemEconomy === 'high_tech') {
    starEconomyFarmSellMult = 1.1;
    starEconomyFarmLabel = 'Alta Tecnologia (+10% produtos orgânicos)';
  }

  const blackHoleActive = Boolean(input.inBlackHoleSystem);
  const blackHoleSolarMult = blackHoleActive ? 0.45 : 1.0;
  const blackHoleReactorMult = blackHoleActive ? 1.35 : 1.0;
  const blackHoleLootRarityBonus = blackHoleActive ? 0.25 : 0.0;

  const baseDistBoost = Math.min(0.25, Math.max(0, input.currentSystemDistanceLy / 360) * 0.25);
  const galaxyLootRarityBoost = Number(
    Math.min(0.4, baseDistBoost + blackHoleLootRarityBonus).toFixed(2),
  );

  return {
    powerToFarmSpeedMult,
    powerFarmState,
    farmToMiningSpeedMult,
    farmToMaxHealthBonus,
    farmEnvResistMult,
    colonosFarmSellMult,
    colonosFarmBuyMult,
    sindicatoPowerMult,
    sindicatoElectroCostMult,
    federacaoDamageMult,
    federacaoWearMult,
    consorcioFuelSaveChance,
    consorcioTradeBonusPct,
    powerRepairDiscountMult,
    starEconomyFarmSellMult,
    starEconomyFarmLabel,
    galaxyLootRarityBoost,
    blackHoleActive,
    blackHoleSolarMult,
    blackHoleReactorMult,
    blackHoleLootRarityBonus,
  };
}

export function buildEcosystemSnapshot(input: EcosystemEvalInput): EcosystemSnapshot {
  const bonuses = computeCrossBubbleBonuses(input);

  // Score each bubble 0..100 for clear visual progression & bottleneck guidance
  const farmScore = Math.min(
    100,
    Math.round(
      Math.min(35, input.plantedCropsCount * 6) +
        Math.min(25, input.animalsCount * 8) +
        Math.min(25, (input.farmLevel - 1) * 4 + (input.farmLevel >= 1 ? 5 : 0)) +
        Math.min(15, (input.sprinklersCount + input.kegsCount) * 5),
    ),
  );

  const industryScore = Math.min(
    100,
    Math.round(
      input.miningTier * 15 +
        Math.min(25, Math.round(input.totalGenerationKw / 4)) +
        (input.waterSupplyActive ? 10 : 0) +
        Math.min(15, input.unlockedTechsCount * 2),
    ),
  );

  const combatScore = Math.min(
    100,
    Math.round(
      Math.min(30, input.weaponsCount * 12) +
        input.equippedArmorPieces * 10 +
        Math.min(20, input.clearedDungeonsCount * 10) +
        Math.min(10, (input.playerLevel - 1) * 2),
    ),
  );

  const bestStanding = Math.max(
    input.standings.federacao,
    input.standings.consorcio,
    input.standings.colonos,
    input.standings.sindicato,
  );
  const diplomacyScore = Math.min(
    100,
    Math.round(
      Math.min(40, Math.max(0, bestStanding) * 0.6) +
        Math.min(40, input.completedMissionsCount * 8) +
        Math.min(20, input.tradeCargoUnits * 4),
    ),
  );

  const shipTierScore =
    input.shipClass === 'cv' ? 55 : input.shipClass === 'sv' ? 35 : input.shipClass === 'hv' ? 18 : 0;
  const galaxyScore = Math.min(
    100,
    Math.round(shipTierScore + Math.min(45, Math.max(0, input.visitedSystemsCount - 1) * 12 + 8)),
  );

  const tierFor = (pct: number) =>
    pct >= 80 ? 'Mestre' : pct >= 50 ? 'Avançada' : pct >= 25 ? 'Ativa' : 'Inicial';

  const bubbles: Record<BubbleId, BubbleLiveStatus> = {
    survival_farm: {
      id: 'survival_farm',
      scorePct: farmScore,
      tierLabel: tierFor(farmScore),
      keyMetric: `Fazendeiro Nv.${input.farmLevel} · ${input.plantedCropsCount} lavouras · ${input.animalsCount} animais`,
      nextStepHint:
        input.plantedCropsCount === 0
          ? 'Are Regolito com a Enxada e plante sementes (U) para iniciar o ciclo vital.'
          : input.animalsCount === 0
            ? 'Adote uma Galinha ou Vaca 3D em Fazenda (U) para produzir Ovos/Leite artesanais.'
            : bonuses.powerFarmState !== 'energized'
              ? 'Gere energia positiva na Bolha 2 (P) para acelerar Fazenda e Barris em +30%!'
              : 'Envie Vinhos e Óleo de Trufa em estrelas Comerciais (+25%) via Nave Capital!',
    },
    industry_power: {
      id: 'industry_power',
      scorePct: industryScore,
      tierLabel: tierFor(industryScore),
      keyMetric: `Extrator Nv.${input.miningTier} · ${input.totalGenerationKw} kW (${input.netKw >= 0 ? '+' : ''}${input.netKw} líq.)`,
      nextStepHint:
        input.miningTier === 0
          ? 'Fabrique sua Multiferramenta Nv.1 em C (4 Basalto + 4 Regolito).'
          : input.totalGenerationKw < 20
            ? 'Instale Painéis Solares, Turbinas ou Bombas Hídricas (20+ kW libera -25% custo de reparo!).'
            : !input.waterSupplyActive
              ? 'Conecte uma Bomba Hidrelétrica à água para refrigerar reatores (+40%) e carvão (+30%).'
              : 'Pesquise Fissão/Fusão (L) com Angelitas obtidas na Bolha 3 para alimentar uma Nave Capital.',
    },
    combat_loot: {
      id: 'combat_loot',
      scorePct: combatScore,
      tierLabel: tierFor(combatScore),
      keyMetric: `${input.weaponsCount} armas · ${input.equippedArmorPieces}/4 armadura · ${input.clearedDungeonsCount} masmorras`,
      nextStepHint:
        input.weaponsCount === 0
          ? 'Explore POIs ou Masmorras no mapa (M) para encontrar sua primeira Arma Procedural.'
          : input.equippedArmorPieces < 4
            ? 'Fabrique o conjunto completo de Armadura na aba Armaduras (C) para o bônus 4/4.'
            : input.standings.federacao < 25
              ? 'Complete missões da Federação Solar (J) para ganhar +dano e -desgaste nas armas.'
              : 'Viaje a estrelas distantes (Bolha 5) para saquear Armas Procedurais Épicas e Lendárias!',
    },
    diplomacy_economy: {
      id: 'diplomacy_economy',
      scorePct: diplomacyScore,
      tierLabel: tierFor(diplomacyScore),
      keyMetric: `${input.completedMissionsCount} missões · Melhor rep: ${bestStanding >= 0 ? '+' : ''}${bestStanding}`,
      nextStepHint:
        input.completedMissionsCount === 0
          ? 'Aceite contratos das 4 Facções Humanas em Facções (J) para subir reputação.'
          : !input.hasBuiltShip || input.shipClass !== 'cv'
            ? 'Construa uma Nave Capital CV (Bolha 5) para lucrar nos ciclos de 7 economias NMS.'
            : 'Suba OCL (Fazenda), STV (Energia), FED (Combate) e CMO (Combustível/Comércio)!',
    },
    ships_galaxy: {
      id: 'ships_galaxy',
      scorePct: galaxyScore,
      tierLabel: tierFor(galaxyScore),
      keyMetric: `${input.shipClass ? input.shipClass.toUpperCase() : 'Sem Nave'} · ${input.visitedSystemsCount}/1.024 estrelas`,
      nextStepHint:
        !input.hasBuiltShip
          ? 'Fabrique um Núcleo HV ou Cabine SV na Bolha 2 (C) para montar sua primeira nave modular.'
          : input.shipClass !== 'cv'
            ? 'Evolua para Nave Capital (CV) com Motor de Salto para explorar as 1.024 estrelas!'
            : 'Instale Estufa e Bancada no interior da CV e visite estrelas Comerciais para vender safras!',
    },
  };

  const links: BubbleDependencyLink[] = [
    {
      id: 'power_to_farm',
      from: 'industry_power',
      to: 'survival_farm',
      title: 'Rede Elétrica → Estufas & Barris',
      mechanism: 'Rede positiva (+kW) acelera lavouras e Barris Artesanais em +30% (blecaute reduz a 75%).',
      liveValue:
        bonuses.powerFarmState === 'energized'
          ? '+30% Velocidade Ativa'
          : bonuses.powerFarmState === 'blackout'
            ? '-25% Blecaute!'
            : 'Neutro (instale gerador)',
      active: bonuses.powerFarmState === 'energized',
    },
    {
      id: 'farm_to_industry_combat',
      from: 'survival_farm',
      to: 'industry_power',
      title: 'Nutrição de Fazendeiro → Mineração & Saúde',
      mechanism: 'Cada nível de Fazendeiro concede +3% velocidade de mineração e +3 Vida Máx. (Nv.5+ reduz sede/fome).',
      liveValue: `+${Math.round((bonuses.farmToMiningSpeedMult - 1) * 100)}% Mineração · +${bonuses.farmToMaxHealthBonus} HP`,
      active: input.farmLevel > 1,
    },
    {
      id: 'power_to_combat',
      from: 'industry_power',
      to: 'combat_loot',
      title: 'Oficina Energizada → Reparo de Armas & Armaduras',
      mechanism: 'Base com ≥20 kW líquidos reduz em 25% o custo de materiais para consertar armas (3×) e armaduras.',
      liveValue:
        bonuses.powerRepairDiscountMult < 1
          ? '-25% Custo de Reparo Ativo'
          : `Falta energia (${input.totalGenerationKw}/20 kW)`,
      active: bonuses.powerRepairDiscountMult < 1,
    },
    {
      id: 'farm_to_diplomacy',
      from: 'survival_farm',
      to: 'diplomacy_economy',
      title: 'Exportação Agrícola ↔ Colonos Livres (OCL)',
      mechanism: 'Despachar na Caixa gera reputação com OCL; reputação OCL aumenta venda (+25%) e reduz preço de sementes/animais (-20%).',
      liveValue: `+${Math.round((bonuses.colonosFarmSellMult - 1) * 100)}% Venda · -${Math.round((1 - bonuses.colonosFarmBuyMult) * 100)}% Sementes`,
      active: bonuses.colonosFarmSellMult > 1,
    },
    {
      id: 'diplomacy_to_power',
      from: 'diplomacy_economy',
      to: 'industry_power',
      title: 'Sindicato Vespera (STV) → Potência & Eletrólise',
      mechanism: 'Reputação com STV aumenta geração elétrica (+25%) e reduz consumo kWh na Eletrólise (-20%).',
      liveValue: `+${Math.round((bonuses.sindicatoPowerMult - 1) * 100)}% kW · -${Math.round((1 - bonuses.sindicatoElectroCostMult) * 100)}% Eletrólise`,
      active: bonuses.sindicatoPowerMult > 1,
    },
    {
      id: 'diplomacy_to_combat',
      from: 'diplomacy_economy',
      to: 'combat_loot',
      title: 'Federação Solar (FED) → Dano & Durabilidade',
      mechanism: 'Reputação com FED aumenta dano das armas (+20%) e reduz desgaste por tiro (-20%). Abater Piratas sobe FED!',
      liveValue: `+${Math.round((bonuses.federacaoDamageMult - 1) * 100)}% Dano · -${Math.round((1 - bonuses.federacaoWearMult) * 100)}% Desgaste`,
      active: bonuses.federacaoDamageMult > 1,
    },
    {
      id: 'diplomacy_to_ships',
      from: 'diplomacy_economy',
      to: 'ships_galaxy',
      title: 'Consórcio Orion (CMO) → Economia de Salto & Comércio',
      mechanism: 'Reputação com CMO dá até 25% de chance de economizar Combustível Orbital/Salto e impulsiona rotas NMS.',
      liveValue: `${Math.round(bonuses.consorcioFuelSaveChance * 100)}% Economia Combustível`,
      active: bonuses.consorcioFuelSaveChance > 0,
    },
    {
      id: 'galaxy_to_farm',
      from: 'ships_galaxy',
      to: 'survival_farm',
      title: 'Estrelas Comerciais/Científicas → Lucro Artesanal',
      mechanism: 'Viajar para estrelas Comerciais (+25%) ou Científicas (+18%) multiplica o pagamento da Caixa de Expedição.',
      liveValue: bonuses.starEconomyFarmLabel,
      active: bonuses.starEconomyFarmSellMult > 1,
    },
    {
      id: 'galaxy_to_combat',
      from: 'ships_galaxy',
      to: 'combat_loot',
      title: 'Fronteira Galáctica → Armas Épicas & Lendárias',
      mechanism: 'Sistemas distantes do Núcleo aumentam a raridade procedural das armas encontradas em planetas e masmorras.',
      liveValue:
        bonuses.galaxyLootRarityBoost > 0
          ? `+${Math.round(bonuses.galaxyLootRarityBoost * 100)}% Sorte de Raridade`
          : 'Sistema Inicial (salte para fronteira)',
      active: bonuses.galaxyLootRarityBoost > 0,
    },
    {
      id: 'combat_to_industry',
      from: 'combat_loot',
      to: 'industry_power',
      title: 'Masmorras & Angelitas → Tecnologias de Fusão & Salto',
      mechanism: 'Explorar e vencer Masmorras fornece Angelitas e Urânio para desbloquear Reatores e Motores de Salto (L).',
      liveValue: `${input.unlockedTechsCount}/13 Tecnologias Desbloqueadas`,
      active: input.unlockedTechsCount > 0,
    },
    {
      id: 'blackhole_singularity',
      from: 'ships_galaxy',
      to: 'industry_power',
      title: 'Buracos Negros → Fusão (+35%), Saque Lendário (+25%) & Minhoca',
      mechanism:
        'Sistemas de Buraco Negro reduzem Solar (45%), mas turbinam Reatores de Fissão/Fusão (+35% kW), somam +25% sorte Lendária em armas e liberam Salto de Minhoca por apenas 1 Comb. Salto!',
      liveValue: bonuses.blackHoleActive
        ? 'Singularidade Ativa! (+35% Fissão/Fusão · +25% Raridade)'
        : 'Inativo (salte a um Buraco Negro BH em M)',
      active: bonuses.blackHoleActive,
    },
  ];

  const activeLinksCount = links.filter((l) => l.active).length;
  const avgBubbleScore = Math.round(
    (farmScore + industryScore + combatScore + diplomacyScore + galaxyScore) / 5,
  );
  const overallHarmonyPct = Math.min(
    100,
    Math.round(avgBubbleScore * 0.65 + (activeLinksCount / links.length) * 35),
  );

  return {
    bonuses,
    bubbles,
    links,
    overallHarmonyPct,
    activeLinksCount,
    totalLinksCount: links.length,
  };
}

export function createDefaultEcosystemSnapshot(): EcosystemSnapshot {
  return buildEcosystemSnapshot({
    farmLevel: 1,
    plantedCropsCount: 0,
    animalsCount: 0,
    pantryCount: 0,
    sprinklersCount: 0,
    kegsCount: 0,
    miningTier: 0,
    totalGenerationKw: 0,
    netKw: 0,
    waterSupplyActive: false,
    unlockedTechsCount: 0,
    weaponsCount: 0,
    equippedArmorPieces: 0,
    clearedDungeonsCount: 0,
    playerLevel: 1,
    standings: { federacao: 0, consorcio: 0, colonos: 0, sindicato: 0 },
    completedMissionsCount: 0,
    tradeCargoUnits: 0,
    hasBuiltShip: false,
    shipClass: null,
    visitedSystemsCount: 1,
    currentSystemEconomy: 'trading',
    currentSystemDistanceLy: 0,
    inBlackHoleSystem: false,
  });
}

// Pure faction & mission definitions (numeric BlockId values match src/game/types.ts)

export type HumanFactionId = 'federacao' | 'consorcio' | 'colonos' | 'sindicato';
export type FactionId = HumanFactionId | 'piratas';

export const HUMAN_FACTION_IDS: HumanFactionId[] = [
  'federacao',
  'consorcio',
  'colonos',
  'sindicato',
];

export interface FactionDef {
  id: FactionId;
  name: string;
  shortName: string;
  code: string;
  color: string;
  accentHex: number;
  bodyHex: number;
  visorHex: number;
  tagline: string;
  description: string;
  isHuman: boolean;
  alwaysHostile: boolean;
  canBefriend: boolean;
  rivalFaction?: HumanFactionId;
  homeFocus: string;
}

export const HUMAN_FACTIONS: Record<HumanFactionId, FactionDef> = {
  federacao: {
    id: 'federacao',
    name: 'Federação Solar',
    shortName: 'Federação',
    code: 'FED',
    color: '#38bdf8',
    accentHex: 0x38bdf8,
    bodyHex: 0x1e3a5f,
    visorHex: 0x7dd3fc,
    tagline: 'Defesa Orbital, Ordem e Soberania Humana',
    description:
      'Coalizão militar e administrativa que patrulha rotas coloniais, caça piratas e protege estações orbitais humanas.',
    isHuman: true,
    alwaysHostile: false,
    canBefriend: true,
    rivalFaction: 'sindicato',
    homeFocus: 'Segurança, patrulhas orbitais e disciplina tática',
  },
  consorcio: {
    id: 'consorcio',
    name: 'Consórcio Mercante Orion',
    shortName: 'Consórcio',
    code: 'CMO',
    color: '#f59e0b',
    accentHex: 0xf59e0b,
    bodyHex: 0x4a3514,
    visorHex: 0xfcd34d,
    tagline: 'Rotas Interestelares, Comércio e Logística',
    description:
      'Gigante comercial que controla entrepostos estelares, contratos de carga e rotas lucrativas entre economias.',
    isHuman: true,
    alwaysHostile: false,
    canBefriend: true,
    rivalFaction: 'colonos',
    homeFocus: 'Comércio galáctico, extração industrial e contratos',
  },
  colonos: {
    id: 'colonos',
    name: 'Ordem dos Colonos Livres',
    shortName: 'Colonos',
    code: 'OCL',
    color: '#10b981',
    accentHex: 0x10b981,
    bodyHex: 0x174435,
    visorHex: 0x6ee7b7,
    tagline: 'Fronteira Agrícola, Água Pura e Autonomia',
    description:
      'Aliança de pioneiros planetários dedicada a estufas, purificação de água, energia limpa e colônias independentes.',
    isHuman: true,
    alwaysHostile: false,
    canBefriend: true,
    rivalFaction: 'consorcio',
    homeFocus: 'Plantações, água, sobrevivência e assentamentos',
  },
  sindicato: {
    id: 'sindicato',
    name: 'Sindicato Tecnológico Vespera',
    shortName: 'Sindicato',
    code: 'STV',
    color: '#a855f7',
    accentHex: 0xa855f7,
    bodyHex: 0x351c54,
    visorHex: 0xd8b4fe,
    tagline: 'Pesquisa Quântica, Energia Nuclear e Artefatos',
    description:
      'Ordem científica e industrial obcecada por reatores de fissão/fusão, armas avançadas e ruínas estelares.',
    isHuman: true,
    alwaysHostile: false,
    canBefriend: true,
    rivalFaction: 'federacao',
    homeFocus: 'Alta tecnologia, reatores avançados e pesquisa',
  },
};

export const PIRATE_FACTION: FactionDef = {
  id: 'piratas',
  name: 'Corsários do Vazio',
  shortName: 'Piratas',
  code: 'PIR',
  color: '#ef4444',
  accentHex: 0xef4444,
  bodyHex: 0x261014,
  visorHex: 0xff3b3b,
  tagline: 'Inimigos de Todos — Sem Diplomacia',
  description:
    'Frota saqueadora que ataca o jogador e todas as 4 facções humanas igualmente. Nunca operam no planeta inicial (Akua-442) e não aceitam alianças.',
  isHuman: false,
  alwaysHostile: true,
  canBefriend: false,
  homeFocus: 'Saques orbitais, emboscadas e destruição',
};

export const ALL_FACTIONS: Record<FactionId, FactionDef> = {
  ...HUMAN_FACTIONS,
  piratas: PIRATE_FACTION,
};

export type StandingMap = Record<HumanFactionId, number>;

export function createInitialStandings(): StandingMap {
  return {
    federacao: 0,
    consorcio: 0,
    colonos: 0,
    sindicato: 0,
  };
}

export function clampStanding(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-100, Math.min(100, Math.round(value)));
}

export function sanitizeStandings(raw: unknown): StandingMap {
  const base = createInitialStandings();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const id of HUMAN_FACTION_IDS) {
    if (typeof obj[id] === 'number') {
      base[id] = clampStanding(obj[id] as number);
    }
  }
  return base;
}

export interface StandingTierInfo {
  id: 'nemesis' | 'hostile' | 'neutral' | 'friendly' | 'allied' | 'exalted';
  label: string;
  color: string;
  bgClass: string;
  isHostile: boolean;
  buyDiscount: number; // e.g. 0.15 = 15% cheaper when buying
  sellBonus: number; // e.g. 0.12 = 12% more credits when selling
}

export function getStandingTier(points: number): StandingTierInfo {
  if (points <= -50) {
    return {
      id: 'nemesis',
      label: 'Inimigo Declarado',
      color: '#ef4444',
      bgClass: 'bg-red-500/20 text-red-300 border-red-500/40',
      isHostile: true,
      buyDiscount: -0.25,
      sellBonus: -0.2,
    };
  }
  if (points <= -25) {
    return {
      id: 'hostile',
      label: 'Hostil',
      color: '#f97316',
      bgClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
      isHostile: true,
      buyDiscount: -0.12,
      sellBonus: -0.1,
    };
  }
  if (points < 20) {
    return {
      id: 'neutral',
      label: 'Neutro',
      color: '#94a3b8',
      bgClass: 'bg-slate-500/20 text-slate-200 border-slate-400/40',
      isHostile: false,
      buyDiscount: 0,
      sellBonus: 0,
    };
  }
  if (points < 50) {
    return {
      id: 'friendly',
      label: 'Amigável',
      color: '#38bdf8',
      bgClass: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
      isHostile: false,
      buyDiscount: 0.08,
      sellBonus: 0.06,
    };
  }
  if (points < 80) {
    return {
      id: 'allied',
      label: 'Aliado',
      color: '#10b981',
      bgClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
      isHostile: false,
      buyDiscount: 0.15,
      sellBonus: 0.12,
    };
  }
  return {
    id: 'exalted',
    label: 'Exaltado',
    color: '#fbbf24',
    bgClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    isHostile: false,
    buyDiscount: 0.22,
    sellBonus: 0.18,
  };
}

export function isFactionHostileToPlayer(factionId: FactionId, standings: StandingMap): boolean {
  if (factionId === 'piratas') return true;
  return getStandingTier(standings[factionId] ?? 0).isHostile;
}

export type MissionObjectiveKind =
  | 'kill_pirates'
  | 'kill_pirate_orbit'
  | 'kill_pirate_mechs'
  | 'kill_rival'
  | 'mine_ore'
  | 'mine_specific_block'
  | 'harvest_crops'
  | 'trade_buy'
  | 'trade_sell_profit'
  | 'trade_credits_earned'
  | 'craft_items'
  | 'build_blocks'
  | 'build_power'
  | 'collect_water'
  | 'loot_poi'
  | 'clear_dungeon'
  | 'explore_orbital'
  | 'visit_systems'
  | 'loot_weapon'
  | 'repair_weapon';

export type MissionCategory = 'Combate' | 'Mineração' | 'Comércio' | 'Colônia' | 'Exploração' | 'Engenharia';

export interface MissionTemplate {
  id: string;
  factionId: HumanFactionId;
  typeIndex: number; // 1..20 per faction
  category: MissionCategory;
  title: string;
  description: string;
  objectiveKind: MissionObjectiveKind;
  targetCount: number;
  targetBlockId?: number;
  targetFactionId?: HumanFactionId;
  minStanding?: number;
  rewardStanding: number;
  rewardCredits: number;
  rewardAngelitas: number;
  rewardItemBlockId?: number;
  rewardItemQty?: number;
  difficulty: 'Fácil' | 'Média' | 'Difícil' | 'Elite';
}

export interface ActiveMission {
  instanceId: string;
  templateId: string;
  factionId: HumanFactionId;
  progress: number;
  targetCount: number;
  acceptedAt: number;
}

interface FactionMissionBlueprint {
  typeIndex: number;
  category: MissionCategory;
  objectiveKind: MissionObjectiveKind;
  title: string;
  description: string;
  targetCount: number;
  targetBlockId?: number;
  targetFactionId?: HumanFactionId;
  rewardStanding: number;
  rewardCredits: number;
  rewardAngelitas: number;
  rewardItemBlockId?: number;
  rewardItemQty?: number;
  difficulty: 'Fácil' | 'Média' | 'Difícil' | 'Elite';
}

const FEDERACAO_BLUEPRINTS: FactionMissionBlueprint[] = [
  {
    typeIndex: 1,
    category: 'Combate',
    objectiveKind: 'kill_pirates',
    title: 'Patrulha Anti-Pirata',
    description: 'Elimine 4 corsários piratas em planetas fora de Akua-442 ou em órbita.',
    targetCount: 4,
    rewardStanding: 12,
    rewardCredits: 420,
    rewardAngelitas: 8,
    difficulty: 'Média',
  },
  {
    typeIndex: 2,
    category: 'Combate',
    objectiveKind: 'kill_pirate_orbit',
    title: 'Interceptação Orbital',
    description: 'Abata 3 drones ou corsários piratas em combate espacial orbital.',
    targetCount: 3,
    rewardStanding: 15,
    rewardCredits: 580,
    rewardAngelitas: 12,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 3,
    category: 'Combate',
    objectiveKind: 'kill_pirate_mechs',
    title: 'Caça ao Blindado Pirata',
    description: 'Destrua 2 Mechas Piratas pesados em qualquer setor da galáxia.',
    targetCount: 2,
    rewardStanding: 20,
    rewardCredits: 950,
    rewardAngelitas: 18,
    difficulty: 'Elite',
  },
  {
    typeIndex: 4,
    category: 'Combate',
    objectiveKind: 'kill_rival',
    title: 'Contenção do Sindicato',
    description: 'Neutralize 3 unidades do Sindicato Tecnológico Vespera (reduz reputação com o STV).',
    targetCount: 3,
    targetFactionId: 'sindicato',
    rewardStanding: 16,
    rewardCredits: 640,
    rewardAngelitas: 12,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 5,
    category: 'Mineração',
    objectiveKind: 'mine_ore',
    title: 'Suprimento Metálico da Frota',
    description: 'Extraia 18 blocos de minérios para blindagem das fragatas federais.',
    targetCount: 18,
    rewardStanding: 9,
    rewardCredits: 320,
    rewardAngelitas: 6,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 6,
    category: 'Mineração',
    objectiveKind: 'mine_specific_block',
    title: 'Cota de Titânio Naval',
    description: 'Minere 6 blocos de Minério de Titânio para cascos de cruzadores.',
    targetCount: 6,
    targetBlockId: 3, // BlockId.TITANIUM_ORE
    rewardStanding: 14,
    rewardCredits: 560,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 7,
    category: 'Colônia',
    objectiveKind: 'harvest_crops',
    title: 'Rações da Guarnição',
    description: 'Colha 6 plantações frescas para reabastecer os postos avançados da Federação.',
    targetCount: 6,
    rewardStanding: 9,
    rewardCredits: 290,
    rewardAngelitas: 5,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 8,
    category: 'Comércio',
    objectiveKind: 'trade_buy',
    title: 'Requisição Logística',
    description: 'Adquira 6 unidades de mercadorias galácticas em terminais comerciais.',
    targetCount: 6,
    rewardStanding: 8,
    rewardCredits: 310,
    rewardAngelitas: 5,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 9,
    category: 'Comércio',
    objectiveKind: 'trade_sell_profit',
    title: 'Corredor de Abastecimento',
    description: 'Venda 4 cargas galácticas com lucro em estrelas de economia compatível.',
    targetCount: 4,
    rewardStanding: 13,
    rewardCredits: 520,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 10,
    category: 'Comércio',
    objectiveKind: 'trade_credits_earned',
    title: 'Fundo de Defesa Estelar',
    description: 'Movimente 1.500 CR em vendas de mercadorias galácticas.',
    targetCount: 1500,
    rewardStanding: 15,
    rewardCredits: 700,
    rewardAngelitas: 14,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 11,
    category: 'Engenharia',
    objectiveKind: 'craft_items',
    title: 'Produção de Arsenal',
    description: 'Fabrique 8 itens ou componentes no Construtor.',
    targetCount: 8,
    rewardStanding: 10,
    rewardCredits: 340,
    rewardAngelitas: 6,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 12,
    category: 'Engenharia',
    objectiveKind: 'build_blocks',
    title: 'Fortificação de Perímetro',
    description: 'Construa 24 blocos estruturais em bases ou naves.',
    targetCount: 24,
    rewardStanding: 10,
    rewardCredits: 360,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 13,
    category: 'Engenharia',
    objectiveKind: 'build_power',
    title: 'Rede Energética Militar',
    description: 'Instale 2 geradores de energia (solar, eólica, carvão, fissão ou fusão).',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 490,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
  {
    typeIndex: 14,
    category: 'Colônia',
    objectiveKind: 'collect_water',
    title: 'Reserva Hídrica Tática',
    description: 'Colete 6 unidades de água ou gelo para sistemas de suporte de vida.',
    targetCount: 6,
    rewardStanding: 8,
    rewardCredits: 260,
    rewardAngelitas: 5,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 15,
    category: 'Exploração',
    objectiveKind: 'loot_poi',
    title: 'Inspeção de Postos Perdidos',
    description: 'Investigue e recupere suprimentos em 2 pontos de interesse (POIs) planetários.',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 480,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 16,
    category: 'Exploração',
    objectiveKind: 'clear_dungeon',
    title: 'Limpeza de Bunker Hostil',
    description: 'Conclua 1 masmorra planetária para restabelecer o controle federal.',
    targetCount: 1,
    rewardStanding: 18,
    rewardCredits: 820,
    rewardAngelitas: 16,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 17,
    category: 'Exploração',
    objectiveKind: 'explore_orbital',
    title: 'Varredura de Destroços Orbitais',
    description: 'Explore 1 instalação ou destroço em órbita planetária.',
    targetCount: 1,
    rewardStanding: 14,
    rewardCredits: 550,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 18,
    category: 'Exploração',
    objectiveKind: 'visit_systems',
    title: 'Reconhecimento de Fronteira',
    description: 'Realize saltos hiperespaciais para 2 sistemas estelares diferentes.',
    targetCount: 2,
    rewardStanding: 12,
    rewardCredits: 460,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
  {
    typeIndex: 19,
    category: 'Engenharia',
    objectiveKind: 'loot_weapon',
    title: 'Apreensão de Armamento',
    description: 'Encontre 2 armas procedurais em planetas, POIs ou inimigos.',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 510,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 20,
    category: 'Engenharia',
    objectiveKind: 'repair_weapon',
    title: 'Manutenção de Campo',
    description: 'Repare 1 arma procedural desgastada na bancada/inventário.',
    targetCount: 1,
    rewardStanding: 11,
    rewardCredits: 390,
    rewardAngelitas: 8,
    difficulty: 'Fácil',
  },
];

const CONSORCIO_BLUEPRINTS: FactionMissionBlueprint[] = [
  {
    typeIndex: 1,
    category: 'Combate',
    objectiveKind: 'kill_pirates',
    title: 'Escolta de Comboio Mercante',
    description: 'Elimine 4 piratas que ameaçam as rotas comerciais do Consórcio.',
    targetCount: 4,
    rewardStanding: 12,
    rewardCredits: 520,
    rewardAngelitas: 7,
    difficulty: 'Média',
  },
  {
    typeIndex: 2,
    category: 'Combate',
    objectiveKind: 'kill_pirate_orbit',
    title: 'Desbloqueio de Rota Orbital',
    description: 'Abata 3 interceptadores piratas em órbita para liberar cargueiros.',
    targetCount: 3,
    rewardStanding: 14,
    rewardCredits: 680,
    rewardAngelitas: 11,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 3,
    category: 'Combate',
    objectiveKind: 'kill_pirate_mechs',
    title: 'Seguro contra Mechas Saqueadores',
    description: 'Destrua 2 Mechas Piratas que pilham depósitos comerciais.',
    targetCount: 2,
    rewardStanding: 19,
    rewardCredits: 1100,
    rewardAngelitas: 16,
    difficulty: 'Elite',
  },
  {
    typeIndex: 4,
    category: 'Combate',
    objectiveKind: 'kill_rival',
    title: 'Embargo aos Colonos Livres',
    description: 'Intercepte 3 patrulhas da Ordem dos Colonos Livres (reduz reputação com a OCL).',
    targetCount: 3,
    targetFactionId: 'colonos',
    rewardStanding: 15,
    rewardCredits: 740,
    rewardAngelitas: 11,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 5,
    category: 'Mineração',
    objectiveKind: 'mine_ore',
    title: 'Lote de Commodities Brutas',
    description: 'Extraia 22 blocos de minérios para exportação do Consórcio.',
    targetCount: 22,
    rewardStanding: 10,
    rewardCredits: 410,
    rewardAngelitas: 6,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 6,
    category: 'Mineração',
    objectiveKind: 'mine_specific_block',
    title: 'Reserva de Ouro Estelar',
    description: 'Minere 5 blocos de Minério de Ouro para lastro bancário de Orion.',
    targetCount: 5,
    targetBlockId: 15, // BlockId.GOLD_ORE
    rewardStanding: 16,
    rewardCredits: 840,
    rewardAngelitas: 13,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 7,
    category: 'Colônia',
    objectiveKind: 'harvest_crops',
    title: 'Exportação Agrícola Premium',
    description: 'Colha 8 plantações para suprir o mercado gourmet das estações.',
    targetCount: 8,
    rewardStanding: 9,
    rewardCredits: 370,
    rewardAngelitas: 6,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 8,
    category: 'Comércio',
    objectiveKind: 'trade_buy',
    title: 'Compra no Atacado Galáctico',
    description: 'Compre 10 unidades de mercadorias comerciais no mercado estelar.',
    targetCount: 10,
    rewardStanding: 11,
    rewardCredits: 460,
    rewardAngelitas: 8,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 9,
    category: 'Comércio',
    objectiveKind: 'trade_sell_profit',
    title: 'Arbitragem Interestelar',
    description: 'Venda 6 cargas com lucro seguindo o ciclo econômico entre estrelas.',
    targetCount: 6,
    rewardStanding: 16,
    rewardCredits: 790,
    rewardAngelitas: 13,
    difficulty: 'Média',
  },
  {
    typeIndex: 10,
    category: 'Comércio',
    objectiveKind: 'trade_credits_earned',
    title: 'Magnata de Orion',
    description: 'Fature 2.800 CR vendendo mercadorias galácticas em rotas comerciais.',
    targetCount: 2800,
    rewardStanding: 22,
    rewardCredits: 1250,
    rewardAngelitas: 20,
    difficulty: 'Elite',
  },
  {
    typeIndex: 11,
    category: 'Engenharia',
    objectiveKind: 'craft_items',
    title: 'Linha de Montagem Privada',
    description: 'Fabrique 10 itens no Construtor para revenda corporativa.',
    targetCount: 10,
    rewardStanding: 10,
    rewardCredits: 430,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 12,
    category: 'Engenharia',
    objectiveKind: 'build_blocks',
    title: 'Expansão de Armazéns',
    description: 'Coloque 20 blocos de construção em sua base ou cargueiro.',
    targetCount: 20,
    rewardStanding: 9,
    rewardCredits: 380,
    rewardAngelitas: 6,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 13,
    category: 'Engenharia',
    objectiveKind: 'build_power',
    title: 'Energia para Entrepostos',
    description: 'Instale 2 geradores elétricos para manter terminais operando.',
    targetCount: 2,
    rewardStanding: 12,
    rewardCredits: 540,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
  {
    typeIndex: 14,
    category: 'Colônia',
    objectiveKind: 'collect_water',
    title: 'Engarrafamento Orbital',
    description: 'Recolha 8 porções de água ou gelo para venda em planetas áridos.',
    targetCount: 8,
    rewardStanding: 9,
    rewardCredits: 350,
    rewardAngelitas: 5,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 15,
    category: 'Exploração',
    objectiveKind: 'loot_poi',
    title: 'Recuperação de Cargas Perdidas',
    description: 'Saqueie 2 POIs planetários em busca de inventário abandonado.',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 590,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 16,
    category: 'Exploração',
    objectiveKind: 'clear_dungeon',
    title: 'Cofre Subterrâneo Corporativo',
    description: 'Complete 1 masmorra planetária e recupere o espólio de alto valor.',
    targetCount: 1,
    rewardStanding: 17,
    rewardCredits: 920,
    rewardAngelitas: 15,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 17,
    category: 'Exploração',
    objectiveKind: 'explore_orbital',
    title: 'Salvamento de Cargueiro',
    description: 'Explore 1 destroço ou estação abandonada em órbita.',
    targetCount: 1,
    rewardStanding: 14,
    rewardCredits: 640,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 18,
    category: 'Exploração',
    objectiveKind: 'visit_systems',
    title: 'Mapeamento de Mercados',
    description: 'Visite 3 sistemas estelares distintos para catalogar cotações.',
    targetCount: 3,
    rewardStanding: 14,
    rewardCredits: 620,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 19,
    category: 'Engenharia',
    objectiveKind: 'loot_weapon',
    title: 'Leilão de Armamentos Raros',
    description: 'Obtenha 2 armas procedurais novas durante expedições.',
    targetCount: 2,
    rewardStanding: 12,
    rewardCredits: 560,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
  {
    typeIndex: 20,
    category: 'Engenharia',
    objectiveKind: 'repair_weapon',
    title: 'Restauração para Revenda',
    description: 'Conserte 2 armas procedurais desgastadas.',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 520,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
];

const COLONOS_BLUEPRINTS: FactionMissionBlueprint[] = [
  {
    typeIndex: 1,
    category: 'Combate',
    objectiveKind: 'kill_pirates',
    title: 'Defesa da Colônia',
    description: 'Afugente e elimine 3 saqueadores piratas que atacam assentamentos.',
    targetCount: 3,
    rewardStanding: 12,
    rewardCredits: 390,
    rewardAngelitas: 8,
    difficulty: 'Média',
  },
  {
    typeIndex: 2,
    category: 'Combate',
    objectiveKind: 'kill_pirate_orbit',
    title: 'Guarda do Céu Livre',
    description: 'Abata 2 drones piratas em órbita sobre mundos coloniais.',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 470,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 3,
    category: 'Combate',
    objectiveKind: 'kill_pirate_mechs',
    title: 'Quebra de Cerco Pirata',
    description: 'Destrua 2 Mechas Piratas que ameaçam fazendas de fronteira.',
    targetCount: 2,
    rewardStanding: 19,
    rewardCredits: 860,
    rewardAngelitas: 17,
    difficulty: 'Elite',
  },
  {
    typeIndex: 4,
    category: 'Combate',
    objectiveKind: 'kill_rival',
    title: 'Resistência ao Consórcio',
    description: 'Expulse 3 agentes armados do Consórcio Mercante Orion (reduz reputação com o CMO).',
    targetCount: 3,
    targetFactionId: 'consorcio',
    rewardStanding: 16,
    rewardCredits: 610,
    rewardAngelitas: 12,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 5,
    category: 'Mineração',
    objectiveKind: 'mine_ore',
    title: 'Ferramentas da Fronteira',
    description: 'Minere 15 blocos de minérios básicos para oficinas comunitárias.',
    targetCount: 15,
    rewardStanding: 9,
    rewardCredits: 310,
    rewardAngelitas: 6,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 6,
    category: 'Mineração',
    objectiveKind: 'mine_specific_block',
    title: 'Carvão das Caldeiras',
    description: 'Extraia 8 blocos de Minério de Carvão para aquecimento de abrigos.',
    targetCount: 8,
    targetBlockId: 25, // BlockId.COAL_ORE
    rewardStanding: 12,
    rewardCredits: 430,
    rewardAngelitas: 9,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 7,
    category: 'Colônia',
    objectiveKind: 'harvest_crops',
    title: 'Grande Colheita Comunitária',
    description: 'Colha 12 plantações em estufas ou canteiros irrigados.',
    targetCount: 12,
    rewardStanding: 15,
    rewardCredits: 520,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 8,
    category: 'Comércio',
    objectiveKind: 'trade_buy',
    title: 'Compra Cooperativa',
    description: 'Adquira 5 mercadorias comerciais para abastecer vilas isoladas.',
    targetCount: 5,
    rewardStanding: 8,
    rewardCredits: 290,
    rewardAngelitas: 5,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 9,
    category: 'Comércio',
    objectiveKind: 'trade_sell_profit',
    title: 'Feira Interestelar Livre',
    description: 'Realize 4 vendas lucrativas de carga em outra economia estelar.',
    targetCount: 4,
    rewardStanding: 13,
    rewardCredits: 490,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 10,
    category: 'Comércio',
    objectiveKind: 'trade_credits_earned',
    title: 'Tesouro da Cooperativa',
    description: 'Arrecade 1.400 CR com vendas comerciais entre estrelas.',
    targetCount: 1400,
    rewardStanding: 14,
    rewardCredits: 620,
    rewardAngelitas: 12,
    difficulty: 'Média',
  },
  {
    typeIndex: 11,
    category: 'Engenharia',
    objectiveKind: 'craft_items',
    title: 'Mutirão de Fabricação',
    description: 'Produza 8 equipamentos ou suprimentos no Construtor.',
    targetCount: 8,
    rewardStanding: 10,
    rewardCredits: 340,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 12,
    category: 'Engenharia',
    objectiveKind: 'build_blocks',
    title: 'Ergam as Estufas',
    description: 'Construa 30 blocos de base, abrigo ou estrutura agrícola.',
    targetCount: 30,
    rewardStanding: 12,
    rewardCredits: 420,
    rewardAngelitas: 9,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 13,
    category: 'Engenharia',
    objectiveKind: 'build_power',
    title: 'Energia Limpa nas Colônias',
    description: 'Instale 3 geradores de energia em bases ou postos avançados.',
    targetCount: 3,
    rewardStanding: 15,
    rewardCredits: 580,
    rewardAngelitas: 12,
    difficulty: 'Média',
  },
  {
    typeIndex: 14,
    category: 'Colônia',
    objectiveKind: 'collect_water',
    title: 'Água para os Pomares',
    description: 'Colete 10 unidades de água ou gelo para irrigação das plantações.',
    targetCount: 10,
    rewardStanding: 12,
    rewardCredits: 390,
    rewardAngelitas: 8,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 15,
    category: 'Exploração',
    objectiveKind: 'loot_poi',
    title: 'Resgate de Sementes e Suprimentos',
    description: 'Explore e colete recursos em 2 POIs abandonados.',
    targetCount: 2,
    rewardStanding: 13,
    rewardCredits: 470,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 16,
    category: 'Exploração',
    objectiveKind: 'clear_dungeon',
    title: 'Santuário Subterrâneo Seguro',
    description: 'Desobstrua e conclua 1 masmorra planetária.',
    targetCount: 1,
    rewardStanding: 18,
    rewardCredits: 790,
    rewardAngelitas: 16,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 17,
    category: 'Exploração',
    objectiveKind: 'explore_orbital',
    title: 'Satélite Climático Perdido',
    description: 'Inspecione 1 instalação orbital para restaurar dados meteorológicos.',
    targetCount: 1,
    rewardStanding: 14,
    rewardCredits: 540,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 18,
    category: 'Exploração',
    objectiveKind: 'visit_systems',
    title: 'Busca por Mundos Férteis',
    description: 'Viaje para 2 sistemas estelares novos na galáxia.',
    targetCount: 2,
    rewardStanding: 12,
    rewardCredits: 450,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
  {
    typeIndex: 19,
    category: 'Engenharia',
    objectiveKind: 'loot_weapon',
    title: 'Milícia de Autodefesa',
    description: 'Encontre 2 armas procedurais para defesa dos assentamentos.',
    targetCount: 2,
    rewardStanding: 12,
    rewardCredits: 460,
    rewardAngelitas: 9,
    difficulty: 'Média',
  },
  {
    typeIndex: 20,
    category: 'Engenharia',
    objectiveKind: 'repair_weapon',
    title: 'Oficina dos Pioneiros',
    description: 'Conserte 1 arma procedural desgastada para prolongar sua vida útil.',
    targetCount: 1,
    rewardStanding: 10,
    rewardCredits: 360,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
];

const SINDICATO_BLUEPRINTS: FactionMissionBlueprint[] = [
  {
    typeIndex: 1,
    category: 'Combate',
    objectiveKind: 'kill_pirates',
    title: 'Expurgo de Interferência Pirata',
    description: 'Elimine 4 piratas perto de laboratórios e zonas de pesquisa.',
    targetCount: 4,
    rewardStanding: 12,
    rewardCredits: 460,
    rewardAngelitas: 10,
    difficulty: 'Média',
  },
  {
    typeIndex: 2,
    category: 'Combate',
    objectiveKind: 'kill_pirate_orbit',
    title: 'Teste de Balística no Vácuo',
    description: 'Abata 3 unidades piratas em combate orbital.',
    targetCount: 3,
    rewardStanding: 15,
    rewardCredits: 620,
    rewardAngelitas: 14,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 3,
    category: 'Combate',
    objectiveKind: 'kill_pirate_mechs',
    title: 'Desmontagem de Mechas Hostis',
    description: 'Destrua 2 Mechas Piratas e colete telemetria de blindagem.',
    targetCount: 2,
    rewardStanding: 21,
    rewardCredits: 980,
    rewardAngelitas: 22,
    difficulty: 'Elite',
  },
  {
    typeIndex: 4,
    category: 'Combate',
    objectiveKind: 'kill_rival',
    title: 'Sabotagem à Federação Solar',
    description: 'Neutralize 3 unidades da Federação Solar (reduz reputação com a FED).',
    targetCount: 3,
    targetFactionId: 'federacao',
    rewardStanding: 17,
    rewardCredits: 690,
    rewardAngelitas: 15,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 5,
    category: 'Mineração',
    objectiveKind: 'mine_ore',
    title: 'Amostras Minerais Exóticas',
    description: 'Extraia 18 blocos de minérios para espectroscopia do Sindicato.',
    targetCount: 18,
    rewardStanding: 10,
    rewardCredits: 360,
    rewardAngelitas: 8,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 6,
    category: 'Mineração',
    objectiveKind: 'mine_specific_block',
    title: 'Isótopos de Urânio Enriquecido',
    description: 'Minere 5 blocos de Minério de Urânio para pesquisas de fissão/fusão.',
    targetCount: 5,
    targetBlockId: 26, // BlockId.URANIUM_ORE
    rewardStanding: 17,
    rewardCredits: 780,
    rewardAngelitas: 18,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 7,
    category: 'Colônia',
    objectiveKind: 'harvest_crops',
    title: 'Culturas Bio-Sintéticas',
    description: 'Colha 6 plantações para análise genética e biomassa.',
    targetCount: 6,
    rewardStanding: 9,
    rewardCredits: 320,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 8,
    category: 'Comércio',
    objectiveKind: 'trade_buy',
    title: 'Aquisição de Componentes',
    description: 'Compre 6 cargas comerciais em terminais estelares.',
    targetCount: 6,
    rewardStanding: 9,
    rewardCredits: 350,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 9,
    category: 'Comércio',
    objectiveKind: 'trade_sell_profit',
    title: 'Transferência Tecnológica',
    description: 'Venda 5 mercadorias galácticas com lucro no ciclo econômico.',
    targetCount: 5,
    rewardStanding: 15,
    rewardCredits: 640,
    rewardAngelitas: 14,
    difficulty: 'Média',
  },
  {
    typeIndex: 10,
    category: 'Comércio',
    objectiveKind: 'trade_credits_earned',
    title: 'Patrocínio Científico',
    description: 'Obtenha 1.800 CR vendendo cargas em estrelas de alta demanda.',
    targetCount: 1800,
    rewardStanding: 17,
    rewardCredits: 820,
    rewardAngelitas: 17,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 11,
    category: 'Engenharia',
    objectiveKind: 'craft_items',
    title: 'Prototipagem Acelerada',
    description: 'Fabrique 12 itens ou circuitos no Construtor.',
    targetCount: 12,
    rewardStanding: 13,
    rewardCredits: 470,
    rewardAngelitas: 11,
    difficulty: 'Média',
  },
  {
    typeIndex: 12,
    category: 'Engenharia',
    objectiveKind: 'build_blocks',
    title: 'Módulo de Laboratório',
    description: 'Instale 22 blocos de estrutura em sua base ou nave.',
    targetCount: 22,
    rewardStanding: 10,
    rewardCredits: 390,
    rewardAngelitas: 8,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 13,
    category: 'Engenharia',
    objectiveKind: 'build_power',
    title: 'Matriz de Alta Potência',
    description: 'Construa 3 geradores de energia para alimentar experimentos quânticos.',
    targetCount: 3,
    rewardStanding: 16,
    rewardCredits: 660,
    rewardAngelitas: 15,
    difficulty: 'Média',
  },
  {
    typeIndex: 14,
    category: 'Colônia',
    objectiveKind: 'collect_water',
    title: 'Refrigeração de Reatores',
    description: 'Colete 8 unidades de água ou gelo para sistemas criogênicos.',
    targetCount: 8,
    rewardStanding: 10,
    rewardCredits: 340,
    rewardAngelitas: 7,
    difficulty: 'Fácil',
  },
  {
    typeIndex: 15,
    category: 'Exploração',
    objectiveKind: 'loot_poi',
    title: 'Coleta de Dados de Campo',
    description: 'Investigue 2 POIs planetários para extrair registros técnicos.',
    targetCount: 2,
    rewardStanding: 14,
    rewardCredits: 530,
    rewardAngelitas: 12,
    difficulty: 'Média',
  },
  {
    typeIndex: 16,
    category: 'Exploração',
    objectiveKind: 'clear_dungeon',
    title: 'Expedição a Relíquias Profundas',
    description: 'Conclua 1 masmorra planetária para catalogar artefatos.',
    targetCount: 1,
    rewardStanding: 20,
    rewardCredits: 890,
    rewardAngelitas: 20,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 17,
    category: 'Exploração',
    objectiveKind: 'explore_orbital',
    title: 'Engenharia Reversa Orbital',
    description: 'Explore 2 instalações ou destroços em órbita.',
    targetCount: 2,
    rewardStanding: 18,
    rewardCredits: 760,
    rewardAngelitas: 17,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 18,
    category: 'Exploração',
    objectiveKind: 'visit_systems',
    title: 'Cartografia Astrofísica',
    description: 'Salte para 3 sistemas estelares distintos para leituras espectrais.',
    targetCount: 3,
    rewardStanding: 15,
    rewardCredits: 610,
    rewardAngelitas: 14,
    difficulty: 'Média',
  },
  {
    typeIndex: 19,
    category: 'Engenharia',
    objectiveKind: 'loot_weapon',
    title: 'Análise de Armas Procedurais',
    description: 'Recolha 3 armas procedurais diferentes em expedições.',
    targetCount: 3,
    rewardStanding: 16,
    rewardCredits: 660,
    rewardAngelitas: 15,
    difficulty: 'Difícil',
  },
  {
    typeIndex: 20,
    category: 'Engenharia',
    objectiveKind: 'repair_weapon',
    title: 'Recalibração de Arma',
    description: 'Repare 2 armas procedurais para testar ligas restauradoras.',
    targetCount: 2,
    rewardStanding: 14,
    rewardCredits: 530,
    rewardAngelitas: 12,
    difficulty: 'Média',
  },
];

function buildTemplates(factionId: HumanFactionId, blueprints: FactionMissionBlueprint[]): MissionTemplate[] {
  return blueprints.map((bp) => ({
    ...bp,
    id: `${factionId}_m${String(bp.typeIndex).padStart(2, '0')}`,
    factionId,
  }));
}

export const MISSION_TEMPLATES: MissionTemplate[] = [
  ...buildTemplates('federacao', FEDERACAO_BLUEPRINTS),
  ...buildTemplates('consorcio', CONSORCIO_BLUEPRINTS),
  ...buildTemplates('colonos', COLONOS_BLUEPRINTS),
  ...buildTemplates('sindicato', SINDICATO_BLUEPRINTS),
];

export const MISSION_TEMPLATE_BY_ID: Record<string, MissionTemplate> = Object.fromEntries(
  MISSION_TEMPLATES.map((t) => [t.id, t]),
);

export function getMissionTemplatesForFaction(factionId: HumanFactionId): MissionTemplate[] {
  return MISSION_TEMPLATES.filter((t) => t.factionId === factionId);
}

export function sanitizeActiveMissions(raw: unknown): ActiveMission[] {
  if (!Array.isArray(raw)) return [];
  const out: ActiveMission[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const templateId = typeof m.templateId === 'string' ? m.templateId : '';
    const tpl = MISSION_TEMPLATE_BY_ID[templateId];
    if (!tpl) continue;
    out.push({
      instanceId:
        typeof m.instanceId === 'string' && m.instanceId.length > 0
          ? m.instanceId
          : `${tpl.id}_${Date.now()}_${out.length}`,
      templateId: tpl.id,
      factionId: tpl.factionId,
      progress: Math.max(0, Math.min(tpl.targetCount, Math.floor(Number(m.progress) || 0))),
      targetCount: tpl.targetCount,
      acceptedAt: typeof m.acceptedAt === 'number' ? m.acceptedAt : Date.now(),
    });
    if (out.length >= 8) break;
  }
  return out;
}

export const MAX_ACTIVE_MISSIONS = 6;

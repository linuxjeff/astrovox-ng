import type { HumanFactionId } from './factions';
import type { BubbleId } from './synergies';

export type TutorialActionTarget =
  | 'craft'
  | 'craft_farm'
  | 'craft_armor'
  | 'farm'
  | 'power'
  | 'arsenal'
  | 'inventory'
  | 'levels'
  | 'factions'
  | 'map'
  | 'ship'
  | 'ecosystem';

export interface TutorialFlags {
  collectedWater: boolean;
  tilledOrPlanted: boolean;
  usedArtisanKeg: boolean;
  shippedFarmProduce: boolean;
  placedCraftingBench: boolean;
  acceptedFactionMission: boolean;
  tradedCommodity: boolean;
  enteredOrbit: boolean;
}

export function createEmptyTutorialFlags(): TutorialFlags {
  return {
    collectedWater: false,
    tilledOrPlanted: false,
    usedArtisanKeg: false,
    shippedFarmProduce: false,
    placedCraftingBench: false,
    acceptedFactionMission: false,
    tradedCommodity: false,
    enteredOrbit: false,
  };
}

export function sanitizeTutorialFlags(raw: unknown): TutorialFlags {
  const base = createEmptyTutorialFlags();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  return {
    collectedWater: Boolean(obj.collectedWater),
    tilledOrPlanted: Boolean(obj.tilledOrPlanted),
    usedArtisanKeg: Boolean(obj.usedArtisanKeg),
    shippedFarmProduce: Boolean(obj.shippedFarmProduce),
    placedCraftingBench: Boolean(obj.placedCraftingBench),
    acceptedFactionMission: Boolean(obj.acceptedFactionMission),
    tradedCommodity: Boolean(obj.tradedCommodity),
    enteredOrbit: Boolean(obj.enteredOrbit),
  };
}

export interface TutorialReward {
  credits: number;
  xp: number;
  factionId?: HumanFactionId;
  factionStanding?: number;
  /** Special items (e.g., 'energy_cell', 'ammo', 'angelita', 'seed_strawberry', 'orbital_fuel', 'jump_fuel', 'fertilizer_speed') */
  specialItems?: Array<{ id: string; count: number; label: string }>;
  /** Block rewards (BlockId numeric values) */
  blocks?: Array<{ blockId: number; count: number; label: string }>;
}

export interface TutorialQuestDef {
  id: string;
  bubbleId: BubbleId;
  /** 1..3 inside its Bubble */
  stepInBubble: 1 | 2 | 3;
  /** 1..15 recommended guided campaign order for new players */
  guidedOrder: number;
  title: string;
  shortObjective: string;
  howToSteps: string[];
  bubbleLesson: string;
  actionLabel: string;
  actionTarget: TutorialActionTarget;
  actionHotkey: string;
  reward: TutorialReward;
}

export interface TutorialQuestSubStep {
  id: string;
  label: string;
  current: number;
  target: number;
  unit?: string;
  done: boolean;
}

export interface TutorialQuestLive {
  def: TutorialQuestDef;
  current: number;
  target: number;
  progressLabel: string;
  progressPct: number;
  subSteps: TutorialQuestSubStep[];
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export interface TutorialBubbleProgress {
  bubbleId: BubbleId;
  completedCount: number;
  claimedCount: number;
  totalCount: number;
  claimableCount: number;
}

export interface TutorialSnapshot {
  quests: TutorialQuestLive[];
  byBubble: Record<BubbleId, TutorialBubbleProgress>;
  activeQuestId: string | null;
  activeQuest: TutorialQuestLive | null;
  completedCount: number;
  claimedCount: number;
  claimableCount: number;
  totalCount: number;
  allCompleted: boolean;
}

export interface TutorialEvalInput {
  flags: TutorialFlags;
  claimedIds: string[];
  pinnedQuestId: string | null;

  // Live resource / inventory counts for granular HUD evolution
  basaltCount: number;
  regolithCount: number;
  craftingBenchItemCount: number;
  pantryItemsCount: number;
  powerGeneratorsCount: number;
  lootedPoisCount: number;
  armorOwnedCount: number;
  angelitasCount: number;
  shipCoreCount: number;
  shipThrusterCount: number;
  orbitalFuelReady: number;
  jumpFuelReady: number;

  // Bolha 1 — Sobrevivência, Água & Fazendinha
  farmLevel: number;
  plantedCropsCount: number;
  totalHarvests: number;
  animalsCount: number;
  totalShippedCredits: number;
  hasFarmTool: boolean; // hoe or watering can

  // Bolha 2 — Mineração, Indústria & Energia
  miningTier: number;
  hasCraftingBenchOnPlanet: boolean;
  totalGenerationKw: number;
  netKw: number;

  // Bolha 3 — Combate, Armas, Armaduras & Masmorras
  weaponsCount: number;
  equippedArmorPieces: number;
  clearedDungeonsCount: number;
  unlockedTechsCount: number;

  // Bolha 4 — Diplomacia & Economia NMS
  activeMissionsCount: number;
  completedMissionsCount: number;
  bestHumanStanding: number;
  tradeCargoUnits: number;

  // Bolha 5 — Naves & 1.024 Estrelas
  hasBuiltShip: boolean;
  inOrbit: boolean;
  visitedSystemsCount: number;
}

export const TUTORIAL_QUESTS: TutorialQuestDef[] = [
  // ==================== BOLHA 2 · INÍCIO RAIZ (GUIDED 1, 3, 5) ====================
  {
    id: 'tut_b2_multitool',
    bubbleId: 'industry_power',
    stepInBubble: 1,
    guidedOrder: 1,
    title: 'Forjando sua Multiferramenta',
    shortObjective: 'Colete 4 Basalto + 4 Regolito à mão e fabrique a Multiferramenta Nv. 1 em (C).',
    howToSteps: [
      'Mire no chão (Regolito) e em rochas escuras (Basalto) e segure Botão Esquerdo para coletar com as mãos.',
      'Pressione C para abrir a Fabricação e construa a Multiferramenta Nv. 1.',
      'Deixe a Multiferramenta na Barra Rápida (1–9) e use Tab ou o número do slot para empunhá-la!',
    ],
    bubbleLesson:
      'A Bolha 2 (Indústria) é o motor da sua jornada: sem a Multiferramenta você não minera Titânio, Carvão ou Cristais para avançar nas outras bolhas.',
    actionLabel: 'Abrir Fabricação (C)',
    actionTarget: 'craft',
    actionHotkey: 'C',
    reward: {
      credits: 70,
      xp: 35,
      specialItems: [{ id: 'energy_cell', count: 2, label: '2× Célula de Energia' }],
    },
  },
  {
    id: 'tut_b1_water_farm',
    bubbleId: 'survival_farm',
    stepInBubble: 1,
    guidedOrder: 2,
    title: 'Sobrevivência, Água & Raiz da Fazenda',
    shortObjective: 'Colete Água de um lago/rio (E) OU fabrique uma Enxada/Regador (C) para iniciar sua fazenda.',
    howToSteps: [
      'Aproxime-se de qualquer lago ou rio em Akua-442 e aperte E para encher Garrafas de Água grátis.',
      'Dica: Com uma Garrafa na mão, Shift + Botão Direito cria uma nova nascente (2×2 vira fonte infinita!).',
      'Abra C → aba Fazendinha para fabricar sua Enxada de Titânio e arar Regolito com Botão Direito.',
    ],
    bubbleLesson:
      'A Bolha 1 garante sua vitalidade e abastece com água os reatores e turbinas hidrelétricas da Bolha 2!',
    actionLabel: 'Abrir Fazendinha (C)',
    actionTarget: 'craft_farm',
    actionHotkey: 'C',
    reward: {
      credits: 80,
      xp: 40,
      factionId: 'colonos',
      factionStanding: 5,
      specialItems: [
        { id: 'seed_parsnip', count: 4, label: '4× Semente de Chirívia' },
        { id: 'fertilizer_speed', count: 2, label: '2× Solo-Rápido' },
      ],
    },
  },
  {
    id: 'tut_b2_bench',
    bubbleId: 'industry_power',
    stepInBubble: 2,
    guidedOrder: 3,
    title: 'Montando a Bancada da Base',
    shortObjective: 'Fabrique e posicione uma Bancada de Fabricação no planeta para liberar todas as 70 receitas.',
    howToSteps: [
      'Abra C, fabrique a Bancada de Fabricação e selecione-a na Barra Rápida (1–9).',
      'Use Botão Direito no chão para posicionar a Bancada — fique perto dela (ou aperte E mirando nela).',
      'Com a Bancada montada você libera Armaduras, Aspersores, Geradores de Energia e Peças de Nave!',
    ],
    bubbleLesson:
      'A Bancada conecta a mineração da Bolha 2 diretamente com equipamentos da Bolha 3 (Armaduras), Bolha 1 (Aspersores/Barris) e Bolha 5 (Naves).',
    actionLabel: 'Abrir Fabricação (C)',
    actionTarget: 'craft',
    actionHotkey: 'C',
    reward: {
      credits: 100,
      xp: 45,
      factionId: 'sindicato',
      factionStanding: 5,
      blocks: [{ blockId: 6, count: 6, label: '6× Casco Espacial' }],
    },
  },
  {
    id: 'tut_b1_harvest',
    bubbleId: 'survival_farm',
    stepInBubble: 2,
    guidedOrder: 4,
    title: 'Primeira Colheita ou Rancho 3D',
    shortObjective: 'Plante e colha sua primeira lavoura (E) OU adote seu primeiro Animal 3D em Fazenda (U).',
    howToSteps: [
      'Abra a Fazendinha (U) para ver a Estação atual, o Clima e comprar sementes da estação (+35% velocidade!).',
      'Plante com Botão Direito em Terra Arada/Regolito, regue com o Regador (ou espere Chuva Orbital) e colha com E.',
      'Você também pode adotar uma Galinha ou Vaca 3D na aba Animais & Celeiro de U — acaricie com E!',
    ],
    bubbleLesson:
      'Cada nível de Fazendeiro na Bolha 1 dá +3% de velocidade de mineração (Bolha 2) e +3 de Vida Máxima (Bolha 3)!',
    actionLabel: 'Abrir Fazenda (U)',
    actionTarget: 'farm',
    actionHotkey: 'U',
    reward: {
      credits: 120,
      xp: 55,
      factionId: 'colonos',
      factionStanding: 8,
      specialItems: [
        { id: 'seed_strawberry', count: 3, label: '3× Sem. Morango (Rebrota)' },
        { id: 'animal_feed', count: 4, label: '4× Feno Estelar' },
      ],
    },
  },
  {
    id: 'tut_b2_power',
    bubbleId: 'industry_power',
    stepInBubble: 3,
    guidedOrder: 5,
    title: 'Ligando a Matriz Energética (+20 kW)',
    shortObjective: 'Gere pelo menos 20 kW líquidos positivos na sua Rede Elétrica (P).',
    howToSteps: [
      'Fabrique Painéis Solares, Turbinas Eólicas ou uma Bomba Hidrelétrica (perto da água!) na Bancada (C).',
      'Posicione-os na base e pressione P para monitorar geração, bateria kWh e usar a Eletrólise.',
      'Mantenha o saldo de kW positivo (≥20 kW) para ativar os dois grandes bônus cruzados da Bolha 2!',
    ],
    bubbleLesson:
      'Rede positiva (+kW) acelera a Fazenda e Barris da Bolha 1 em +30%, e ≥20 kW ativa a Oficina Energizada (-25% custo de reparo na Bolha 3)!',
    actionLabel: 'Abrir Energia (P)',
    actionTarget: 'power',
    actionHotkey: 'P',
    reward: {
      credits: 160,
      xp: 65,
      factionId: 'sindicato',
      factionStanding: 10,
      blocks: [
        { blockId: 8, count: 1, label: '1× Painel Solar' },
        { blockId: 34, count: 1, label: '1× Aspersor 3×3' },
      ],
    },
  },
  {
    id: 'tut_b1_artisan',
    bubbleId: 'survival_farm',
    stepInBubble: 3,
    guidedOrder: 6,
    title: 'Vinhos Artesanais & Caixa de Expedição',
    shortObjective: 'Fermente 1 produto no Barril Artesanal OU despache itens na Caixa de Expedição (U).',
    howToSteps: [
      'Abra a Fazenda (U) → aba Barris Artesanais e coloque uma fruta, leite ou ovo para fermentar (até 3× valor!).',
      'Depois abra a aba Caixa de Expedição em U (ou interaja com o bloco Caixa de Expedição) e clique em Despachar.',
      'Vender safras dá Créditos E sobe automaticamente sua reputação com os Colonos Livres (OCL)!',
    ],
    bubbleLesson:
      'Conexão total: Energia (Bolha 2) acelera os Barris (+30%), OCL (Bolha 4) paga +25% e estrelas Comerciais (Bolha 5) pagam mais +25%!',
    actionLabel: 'Abrir Fazenda (U)',
    actionTarget: 'farm',
    actionHotkey: 'U',
    reward: {
      credits: 180,
      xp: 70,
      factionId: 'colonos',
      factionStanding: 10,
      blocks: [{ blockId: 38, count: 1, label: '1× Barril Artesanal' }],
    },
  },

  // ==================== BOLHA 3 · COMBATE, ARMAS & ARMADURAS (GUIDED 7, 8, 9) ====================
  {
    id: 'tut_b3_weapon',
    bubbleId: 'combat_loot',
    stepInBubble: 1,
    guidedOrder: 7,
    title: 'Sua Primeira Arma Procedural',
    shortObjective: 'Encontre e saqueie 1 Arma Procedural em Cápsulas/POIs (M) ou Masmorras.',
    howToSteps: [
      'Pressione M para abrir o Mapa Planetário e localize uma Cápsula de Suprimentos ou POI próximo.',
      'Vá até o local e pressione E no cofre/cápsula para encontrar uma Arma Procedural estilo Borderlands.',
      'A arma vai para a Barra Rápida (1–9): pressione Tab para alternar entre Multiferramenta e Arma, e K para ver o Arsenal (máx. 3 consertos!).',
    ],
    bubbleLesson:
      'Armas sofrem desgaste a cada tiro e podem ser consertadas até 3 vezes — ter ≥20 kW na Bolha 2 reduz em 25% o custo de cada conserto!',
    actionLabel: 'Abrir Mapa (M)',
    actionTarget: 'map',
    actionHotkey: 'M',
    reward: {
      credits: 130,
      xp: 55,
      specialItems: [{ id: 'ammo', count: 24, label: '24× Munição de Plasma' }],
    },
  },
  {
    id: 'tut_b3_armor',
    bubbleId: 'combat_loot',
    stepInBubble: 2,
    guidedOrder: 8,
    title: 'Blindagem & Conjuntos de Armadura',
    shortObjective: 'Equipe pelo menos 2 peças de Armadura nos slots do Inventário (I).',
    howToSteps: [
      'Abra a Fabricação (C) → aba Armaduras para fabricar peças (Explorador, Titânio, Plasma ou Quântica) ou saqueie em POIs.',
      'Abra o Inventário (I) e clique na peça de Armadura (ou Botão Direito na barra) para equipar.',
      'Equipar as 4 peças do mesmo conjunto ativa o Bônus Completo 4/4!',
    ],
    bubbleLesson:
      'A Bolha 2 fabrica suas Armaduras para você sobreviver a Masmorras e Piratas fora do planeta inicial Akua-442.',
    actionLabel: 'Fabricar Armadura (C)',
    actionTarget: 'craft_armor',
    actionHotkey: 'C',
    reward: {
      credits: 150,
      xp: 60,
      factionId: 'federacao',
      factionStanding: 8,
      blocks: [{ blockId: 3, count: 4, label: '4× Minério de Titânio' }],
    },
  },
  {
    id: 'tut_b3_dungeon_tech',
    bubbleId: 'combat_loot',
    stepInBubble: 3,
    guidedOrder: 9,
    title: 'Masmorras, Angelitas & Tecnologias',
    shortObjective: 'Conclua 1 Masmorra subterrânea OU desbloqueie 1 Tecnologia com Angelitas em (L).',
    howToSteps: [
      'Localize uma Masmorra no Mapa (M), derrote os guardiões e abra o Cofre de Angelitas com E.',
      'Pressione L para abrir a Bancada de Leveis & Tecnologias e gaste Angelitas para liberar novas máquinas e naves.',
      'Dica: A Flor de Angelita (Bolha 1) também produz Angelitas na sua fazenda!',
    ],
    bubbleLesson:
      'A Bolha 3 abastece a Bolha 2 com Angelitas para pesquisar Extratores Nv. 2–4, Reatores Nucleares e Naves Capitais (Bolha 5)!',
    actionLabel: 'Abrir Tecnologias (L)',
    actionTarget: 'levels',
    actionHotkey: 'L',
    reward: {
      credits: 220,
      xp: 80,
      factionId: 'federacao',
      factionStanding: 12,
      specialItems: [{ id: 'angelita', count: 2, label: '2× Cristal de Angelita' }],
    },
  },

  // ==================== BOLHA 4 · FACÇÕES & ECONOMIA NMS (GUIDED 10, 11, 12) ====================
  {
    id: 'tut_b4_contract',
    bubbleId: 'diplomacy_economy',
    stepInBubble: 1,
    guidedOrder: 10,
    title: 'Primeiro Contrato com as 4 Facções',
    shortObjective: 'Abra Facções (J) e aceite seu primeiro contrato de qualquer facção humana.',
    howToSteps: [
      'Pressione J para ver as 4 facções humanas neutras: Federação Solar (FED), Consórcio Orion (CMO), Colonos (OCL) e Sindicato (STV).',
      'Todas começam neutras: escolha uma missão entre os 80 contratos disponíveis e clique em Aceitar.',
      'Atenção: Piratas (Corsários do Vazio) são inimigos permanentes de todos, mas nunca aparecem em Akua-442.',
    ],
    bubbleLesson:
      'Cada facção é patrona de uma Bolha: OCL turbina Fazenda, STV turbina Energia, FED turbina Combate e CMO turbina Naves & Comércio!',
    actionLabel: 'Abrir Facções (J)',
    actionTarget: 'factions',
    actionHotkey: 'J',
    reward: {
      credits: 90,
      xp: 40,
    },
  },
  {
    id: 'tut_b4_reputation',
    bubbleId: 'diplomacy_economy',
    stepInBubble: 2,
    guidedOrder: 11,
    title: 'Aliança Diplomática Ativa',
    shortObjective: 'Complete e resgate 1 missão de facção (J) OU alcance +15 de reputação com qualquer facção.',
    howToSteps: [
      'Conclua o objetivo do contrato aceito e clique em Resgatar no painel de Facções (J).',
      'Abater Piratas fora do planeta inicial ou exportar safras na Fazenda também aumenta reputação!',
      'Confira seus bônus de patronato crescendo ao vivo no painel Bolhas (Y).',
    ],
    bubbleLesson:
      'Subir reputação na Bolha 4 libera bônus permanentes de até +25% em energia, vendas agrícolas, dano de armas e economia de combustível!',
    actionLabel: 'Abrir Facções (J)',
    actionTarget: 'factions',
    actionHotkey: 'J',
    reward: {
      credits: 190,
      xp: 70,
      specialItems: [{ id: 'angelita', count: 1, label: '1× Cristal de Angelita' }],
    },
  },
  {
    id: 'tut_b4_trade_nms',
    bubbleId: 'diplomacy_economy',
    stepInBubble: 3,
    guidedOrder: 12,
    title: 'Rota Comercial Estilo No Man’s Sky',
    shortObjective: 'Visite o Entreposto da Vila ou Estação Orbital (E) e compre sua 1ª mercadoria galáctica.',
    howToSteps: [
      'Use o Mapa (M) para encontrar o Entreposto da Vila no planeta (ou a Estação Polaris na Órbita).',
      'Chegue perto do comerciante, aperte E e abra a aba Comércio Galáctico (NMS).',
      'Compre mercadorias baratas na economia local (ex.: Mineração) para vender caro na próxima economia do ciclo (ex.: Manufatura)!',
    ],
    bubbleLesson:
      'A Economia NMS liga a Bolha 4 diretamente à Bolha 5: quanto maior sua Nave, mais carga você lucra saltando entre estrelas.',
    actionLabel: 'Localizar Vila no Mapa (M)',
    actionTarget: 'map',
    actionHotkey: 'M',
    reward: {
      credits: 250,
      xp: 75,
      factionId: 'consorcio',
      factionStanding: 12,
    },
  },

  // ==================== BOLHA 5 · NAVES MODULARES, ÓRBITA & 1.024 ESTRELAS (GUIDED 13, 14, 15) ====================
  {
    id: 'tut_b5_ship',
    bubbleId: 'ships_galaxy',
    stepInBubble: 1,
    guidedOrder: 13,
    title: 'Construindo sua Nave Modular Andável',
    shortObjective: 'Construa e monte sua primeira nave (HV Planador, SV Orbital ou CV Capital) em (B).',
    howToSteps: [
      'Pesquise a tecnologia da nave em L e fabrique um Núcleo HV, Cabine SV ou Ponte CV + Propulsores na Bancada (C).',
      'Posicione a Cabine/Núcleo e conecte Propulsores e Casco ao redor em blocos voxel (use Escotilha para interior andável!).',
      'Olhe para a estrutura ou abra o painel de Nave (B) para montar a nave; pressione F para pilotar e X para andar no interior.',
    ],
    bubbleLesson:
      'Sua nave (Bolha 5) pode carregar Bancada, Estufa Hidropônica e Reatores da Bolha 2 direto no interior — uma base móvel galáctica!',
    actionLabel: 'Abrir Painel da Nave (B)',
    actionTarget: 'ship',
    actionHotkey: 'B',
    reward: {
      credits: 220,
      xp: 75,
      specialItems: [{ id: 'orbital_fuel', count: 2, label: '2× Combustível Orbital' }],
    },
  },
  {
    id: 'tut_b5_orbit',
    bubbleId: 'ships_galaxy',
    stepInBubble: 2,
    guidedOrder: 14,
    title: 'Rompendo a Atmosfera (Órbita Real)',
    shortObjective: 'Decole para a Órbita Real (O) pilotando uma Nave SV ou CV.',
    howToSteps: [
      'Abasteça o Combustível Orbital no painel da Nave (B) e entre na pilotagem com F.',
      'Segure Espaço para subir acima de 46m de altitude e pressione O para romper a atmosfera!',
      'Em Órbita você encontra a Estação Orbital Polaris, asteroides ricos em minério e batalhas espaciais contra Piratas.',
    ],
    bubbleLesson:
      'Reputação com o Consórcio Orion (CMO, Bolha 4) dá até 25% de chance de economizar Combustível Orbital e de Salto ao abastecer e viajar!',
    actionLabel: 'Abrir Painel da Nave (B)',
    actionTarget: 'ship',
    actionHotkey: 'B',
    reward: {
      credits: 280,
      xp: 90,
      factionId: 'consorcio',
      factionStanding: 10,
      specialItems: [{ id: 'jump_fuel', count: 2, label: '2× Combustível de Salto' }],
    },
  },
  {
    id: 'tut_b5_galaxy',
    bubbleId: 'ships_galaxy',
    stepInBubble: 3,
    guidedOrder: 15,
    title: 'Pioneiro das 1.024 Estrelas',
    shortObjective: 'Salte para um segundo sistema estelar usando o Mapa Galáctico (M).',
    howToSteps: [
      'Acople um Motor de Salto na sua Nave Capital (CV) e abasteça Combustível de Salto em B.',
      'Abra o Mapa (M) → aba Mapa Galáctico e use o filtro de economias para achar uma estrela Comercial ou alvo do ciclo NMS.',
      'Clique em Saltar para viajar entre as 1.024 estrelas — complete o ciclo mestre das 5 Bolhas!',
    ],
    bubbleLesson:
      'Estrelas Comerciais multiplicam vendas da Fazenda em +25% (Bolha 1), estrelas distantes dão +25% sorte de Armas Lendárias (Bolha 3) e fecham o ciclo NMS (Bolha 4)!',
    actionLabel: 'Abrir Mapa Galáctico (M)',
    actionTarget: 'map',
    actionHotkey: 'M',
    reward: {
      credits: 450,
      xp: 120,
      factionId: 'consorcio',
      factionStanding: 15,
      specialItems: [{ id: 'angelita', count: 3, label: '3× Cristal de Angelita' }],
    },
  },
];

export const TUTORIAL_QUESTS_BY_ID: Record<string, TutorialQuestDef> = Object.fromEntries(
  TUTORIAL_QUESTS.map((q) => [q.id, q]),
);

function evaluateQuest(
  def: TutorialQuestDef,
  input: TutorialEvalInput,
): {
  current: number;
  target: number;
  progressLabel: string;
  subSteps: TutorialQuestSubStep[];
  completed: boolean;
} {
  switch (def.id) {
    case 'tut_b2_multitool': {
      const done = input.miningTier >= 1;
      const basalt = done ? 4 : Math.min(4, input.basaltCount);
      const regolith = done ? 4 : Math.min(4, input.regolithCount);
      const crafted = done ? 1 : 0;
      const readyToCraft = !done && basalt >= 4 && regolith >= 4;
      return {
        current: basalt + regolith + crafted,
        target: 9,
        progressLabel: done
          ? 'Multiferramenta pronta'
          : readyToCraft
            ? 'Materiais prontos! Fabrique em (C)'
            : `Basalto ${basalt}/4 · Regolito ${regolith}/4`,
        subSteps: [
          { id: 'basalt', label: 'Basalto', current: basalt, target: 4, done: basalt >= 4 },
          { id: 'regolith', label: 'Regolito', current: regolith, target: 4, done: regolith >= 4 },
          { id: 'craft_mt', label: 'Fabricar Nv.1 (C)', current: crafted, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b1_water_farm': {
      const done =
        input.flags.collectedWater ||
        input.flags.tilledOrPlanted ||
        input.hasFarmTool ||
        input.plantedCropsCount > 0;
      const basalt = done ? 3 : Math.min(3, input.basaltCount);
      const regolith = done ? 2 : Math.min(2, input.regolithCount);
      const hoeProgress = basalt + regolith; // 0..5 out of 6 (+1 craft)
      const current = done ? 6 : hoeProgress;
      return {
        current,
        target: 6,
        progressLabel: done
          ? 'Água/Fazenda iniciada'
          : hoeProgress >= 5
            ? 'Pronto p/ Enxada (C) ou colete Água (E)'
            : `Água 0/1 · ou Enxada: Basalto ${basalt}/3, Regolito ${regolith}/2`,
        subSteps: [
          {
            id: 'water',
            label: 'Coletar Água (E)',
            current: done ? 1 : 0,
            target: 1,
            done,
          },
          {
            id: 'hoe_basalt',
            label: 'OU Basalto (Enxada)',
            current: basalt,
            target: 3,
            done: done || basalt >= 3,
          },
          {
            id: 'hoe_regolith',
            label: 'OU Regolito (Enxada)',
            current: regolith,
            target: 2,
            done: done || regolith >= 2,
          },
        ],
        completed: done,
      };
    }
    case 'tut_b2_bench': {
      const done = input.flags.placedCraftingBench || input.hasCraftingBenchOnPlanet;
      const hasBenchItem = done || input.craftingBenchItemCount >= 1;
      const basalt = hasBenchItem ? 4 : Math.min(4, input.basaltCount);
      const regolith = hasBenchItem ? 4 : Math.min(4, input.regolithCount);
      const crafted = hasBenchItem ? 1 : 0;
      const placed = done ? 1 : 0;
      const readyToCraft = !hasBenchItem && basalt >= 4 && regolith >= 4;
      return {
        current: basalt + regolith + crafted + placed,
        target: 10,
        progressLabel: done
          ? 'Bancada montada'
          : hasBenchItem
            ? 'Bancada pronta! Posicione no chão'
            : readyToCraft
              ? 'Materiais prontos! Fabrique Bancada (C)'
              : `Basalto ${basalt}/4 · Regolito ${regolith}/4`,
        subSteps: [
          { id: 'bench_basalt', label: 'Basalto', current: basalt, target: 4, done: basalt >= 4 },
          { id: 'bench_regolith', label: 'Regolito', current: regolith, target: 4, done: regolith >= 4 },
          { id: 'bench_craft', label: 'Fabricar Bancada (C)', current: crafted, target: 1, done: hasBenchItem },
          { id: 'bench_place', label: 'Posicionar no chão', current: placed, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b1_harvest': {
      const done = input.totalHarvests >= 1 || input.animalsCount >= 1 || input.farmLevel >= 2;
      const planted = done ? 1 : Math.min(1, input.plantedCropsCount);
      const harvestedOrAnimal = done ? 1 : Math.min(1, input.totalHarvests + input.animalsCount);
      return {
        current: planted + harvestedOrAnimal,
        target: 2,
        progressLabel: done
          ? 'Colheita/Rancho concluído'
          : planted >= 1
            ? 'Lavoura plantada (1/1) · Aguarde e colha (E)'
            : 'Plante 1 semente ou adote 1 animal (U)',
        subSteps: [
          { id: 'crop_planted', label: 'Plantar lavoura', current: planted, target: 1, done: planted >= 1 },
          {
            id: 'crop_harvest',
            label: 'Colher (E) ou Animal 3D (U)',
            current: harvestedOrAnimal,
            target: 1,
            done,
          },
        ],
        completed: done,
      };
    }
    case 'tut_b2_power': {
      const kw = Math.max(0, Math.round(input.netKw >= 0 ? input.totalGenerationKw : 0));
      const done = input.totalGenerationKw >= 20 && input.netKw >= 0;
      const gens = done ? Math.max(1, input.powerGeneratorsCount) : input.powerGeneratorsCount;
      const clampedKw = done ? 20 : Math.min(20, kw);
      return {
        current: clampedKw,
        target: 20,
        progressLabel: done ? `${input.totalGenerationKw} kW líquidos` : `${kw}/20 kW líquidos`,
        subSteps: [
          {
            id: 'power_gens',
            label: 'Geradores na base',
            current: Math.min(1, gens),
            target: 1,
            done: gens >= 1,
          },
          {
            id: 'power_kw',
            label: 'Energia líquida',
            current: clampedKw,
            target: 20,
            unit: ' kW',
            done,
          },
        ],
        completed: done,
      };
    }
    case 'tut_b1_artisan': {
      const done =
        input.flags.usedArtisanKeg ||
        input.flags.shippedFarmProduce ||
        input.totalShippedCredits > 0;
      const pantry = done ? 1 : Math.min(1, input.pantryItemsCount);
      const processed = done ? 1 : 0;
      return {
        current: pantry + processed,
        target: 2,
        progressLabel: done
          ? 'Artesanal/Expedição ativa'
          : pantry >= 1
            ? 'Despensa 1/1 · Use Barril ou Expedição (U)'
            : 'Colha 1 item p/ Despensa e processe em (U)',
        subSteps: [
          { id: 'pantry', label: 'Colheita na Despensa', current: pantry, target: 1, done: pantry >= 1 },
          { id: 'artisan', label: 'Barril ou Expedição (U)', current: processed, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b3_weapon': {
      const done = input.weaponsCount >= 1;
      const pois = done ? 1 : Math.min(1, input.lootedPoisCount);
      const weapons = done ? 1 : 0;
      return {
        current: pois + weapons,
        target: 2,
        progressLabel: done
          ? `${input.weaponsCount} arma(s) no Arsenal`
          : `POIs saqueados ${pois}/1 · Arma 0/1`,
        subSteps: [
          { id: 'poi', label: 'Saque de POI/Cápsula (M)', current: pois, target: 1, done: pois >= 1 },
          { id: 'weapon', label: 'Arma Procedural obtida', current: weapons, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b3_armor': {
      const done = input.equippedArmorPieces >= 2;
      const owned = done ? 2 : Math.min(2, input.armorOwnedCount);
      const equipped = done ? 2 : Math.min(2, input.equippedArmorPieces);
      return {
        current: owned + equipped,
        target: 4,
        progressLabel: done
          ? `${input.equippedArmorPieces}/2 peças equipadas`
          : `Obtidas ${owned}/2 · Equipadas ${equipped}/2`,
        subSteps: [
          { id: 'armor_own', label: 'Peças fabricadas/saqueadas', current: owned, target: 2, done: owned >= 2 },
          { id: 'armor_eq', label: 'Peças equipadas (I)', current: equipped, target: 2, done },
        ],
        completed: done,
      };
    }
    case 'tut_b3_dungeon_tech': {
      const done = input.clearedDungeonsCount >= 1 || input.unlockedTechsCount >= 1;
      const ang = done ? 1 : Math.min(1, input.angelitasCount);
      return {
        current: ang + (done ? 1 : 0),
        target: 2,
        progressLabel: done
          ? `${input.clearedDungeonsCount} masmorras · ${input.unlockedTechsCount} techs`
          : `Angelitas ${ang}/1 · Masmorra ou Tech 0/1`,
        subSteps: [
          { id: 'ang', label: 'Cristal de Angelita', current: ang, target: 1, done: ang >= 1 },
          { id: 'tech_or_dung', label: 'Masmorra ou Tech (L)', current: done ? 1 : 0, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b4_contract': {
      const done =
        input.flags.acceptedFactionMission ||
        input.activeMissionsCount >= 1 ||
        input.completedMissionsCount >= 1;
      return {
        current: done ? 1 : 0,
        target: 1,
        progressLabel: done ? 'Contrato aceito (1/1)' : 'Contratos aceitos 0/1 · Abra (J)',
        subSteps: [
          { id: 'contract', label: 'Aceitar contrato em (J)', current: done ? 1 : 0, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b4_reputation': {
      const done = input.completedMissionsCount >= 1 || input.bestHumanStanding >= 15;
      const rep = Math.max(0, Math.min(15, Math.round(input.bestHumanStanding)));
      const missions = Math.min(1, input.completedMissionsCount);
      return {
        current: done ? 15 : rep,
        target: 15,
        progressLabel: done
          ? `${input.completedMissionsCount} missões · Rep +${Math.max(0, input.bestHumanStanding)}`
          : `Missões ${missions}/1 · ou Rep +${rep}/15`,
        subSteps: [
          { id: 'fac_done', label: 'Missão de Facção resgatada', current: missions, target: 1, done: missions >= 1 },
          { id: 'fac_rep', label: 'OU Reputação máx.', current: rep, target: 15, done: rep >= 15 },
        ],
        completed: done,
      };
    }
    case 'tut_b4_trade_nms': {
      const done = input.flags.tradedCommodity || input.tradeCargoUnits >= 1;
      const units = done ? Math.max(1, input.tradeCargoUnits) : 0;
      return {
        current: done ? 1 : 0,
        target: 1,
        progressLabel: done ? `Comércio NMS ativo (${units} un.)` : 'Mercadorias NMS compradas 0/1',
        subSteps: [
          {
            id: 'nms_buy',
            label: 'Comprar mercadoria NMS (E na Vila)',
            current: done ? 1 : 0,
            target: 1,
            done,
          },
        ],
        completed: done,
      };
    }
    case 'tut_b5_ship': {
      const done = input.hasBuiltShip;
      const core = done ? 1 : Math.min(1, input.shipCoreCount);
      const thruster = done ? 1 : Math.min(1, input.shipThrusterCount);
      const built = done ? 1 : 0;
      return {
        current: core + thruster + built,
        target: 3,
        progressLabel: done
          ? 'Nave Modular montada'
          : `Cabine ${core}/1 · Propulsor ${thruster}/1 · Montar (B)`,
        subSteps: [
          { id: 'ship_core', label: 'Núcleo/Cabine de Nave', current: core, target: 1, done: core >= 1 },
          { id: 'ship_thr', label: 'Motor Propulsor', current: thruster, target: 1, done: thruster >= 1 },
          { id: 'ship_build', label: 'Montar Nave em (B)', current: built, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b5_orbit': {
      const done = input.flags.enteredOrbit || input.inOrbit || input.visitedSystemsCount >= 2;
      const ship = done || input.hasBuiltShip ? 1 : 0;
      const fuel = done || input.orbitalFuelReady >= 1 ? 1 : 0;
      const orb = done ? 1 : 0;
      return {
        current: ship + fuel + orb,
        target: 3,
        progressLabel: done
          ? 'Órbita Real alcançada'
          : `Nave ${ship}/1 · Comb. Orbital ${fuel}/1 · Decolar (O)`,
        subSteps: [
          { id: 'orb_ship', label: 'Nave montada', current: ship, target: 1, done: ship >= 1 },
          { id: 'orb_fuel', label: 'Combustível Orbital', current: fuel, target: 1, done: fuel >= 1 },
          { id: 'orb_go', label: 'Romper atmosfera (O)', current: orb, target: 1, done },
        ],
        completed: done,
      };
    }
    case 'tut_b5_galaxy': {
      const done = input.visitedSystemsCount >= 2;
      const fuel = done || input.jumpFuelReady >= 1 ? 1 : 0;
      const systems = Math.min(2, input.visitedSystemsCount);
      return {
        current: fuel + Math.max(0, systems - 1),
        target: 2,
        progressLabel: done
          ? `${input.visitedSystemsCount}/1.024 estrelas visitadas`
          : `Comb. Salto ${fuel}/1 · Sistemas ${systems}/2`,
        subSteps: [
          { id: 'gal_fuel', label: 'Combustível de Salto', current: fuel, target: 1, done: fuel >= 1 },
          { id: 'gal_sys', label: 'Sistemas visitados', current: systems, target: 2, done },
        ],
        completed: done,
      };
    }
    default:
      return { current: 0, target: 1, progressLabel: '0/1', subSteps: [], completed: false };
  }
}

export function buildTutorialSnapshot(input: TutorialEvalInput): TutorialSnapshot {
  const claimedSet = new Set(input.claimedIds);

  const quests: TutorialQuestLive[] = [...TUTORIAL_QUESTS]
    .sort((a, b) => a.guidedOrder - b.guidedOrder)
    .map((def) => {
      const ev = evaluateQuest(def, input);
      const claimed = claimedSet.has(def.id);
      const completed = ev.completed || claimed;
      const subSteps = completed
        ? ev.subSteps.map((s) => ({ ...s, current: s.target, done: true }))
        : ev.subSteps;
      return {
        def,
        current: completed ? ev.target : ev.current,
        target: ev.target,
        progressLabel: ev.progressLabel,
        progressPct: completed ? 100 : Math.min(99, Math.round((ev.current / Math.max(1, ev.target)) * 100)),
        subSteps,
        completed,
        claimed,
        claimable: completed && !claimed,
      };
    });

  const byBubble: Record<BubbleId, TutorialBubbleProgress> = {
    survival_farm: { bubbleId: 'survival_farm', completedCount: 0, claimedCount: 0, totalCount: 0, claimableCount: 0 },
    industry_power: { bubbleId: 'industry_power', completedCount: 0, claimedCount: 0, totalCount: 0, claimableCount: 0 },
    combat_loot: { bubbleId: 'combat_loot', completedCount: 0, claimedCount: 0, totalCount: 0, claimableCount: 0 },
    diplomacy_economy: { bubbleId: 'diplomacy_economy', completedCount: 0, claimedCount: 0, totalCount: 0, claimableCount: 0 },
    ships_galaxy: { bubbleId: 'ships_galaxy', completedCount: 0, claimedCount: 0, totalCount: 0, claimableCount: 0 },
  };

  let completedCount = 0;
  let claimedCount = 0;
  let claimableCount = 0;

  for (const q of quests) {
    const b = byBubble[q.def.bubbleId];
    b.totalCount++;
    if (q.completed) {
      completedCount++;
      b.completedCount++;
    }
    if (q.claimed) {
      claimedCount++;
      b.claimedCount++;
    }
    if (q.claimable) {
      claimableCount++;
      b.claimableCount++;
    }
  }

  // Pick active quest:
  // 1) Pinned quest if still unclaimed
  // 2) First claimable quest in guided order (so player immediately notices their reward!)
  // 3) Next uncompleted quest in guided order
  let activeQuest: TutorialQuestLive | null = null;
  if (input.pinnedQuestId) {
    const pinned = quests.find((q) => q.def.id === input.pinnedQuestId && !q.claimed);
    if (pinned) activeQuest = pinned;
  }
  if (!activeQuest) {
    activeQuest =
      quests.find((q) => q.claimable) ??
      quests.find((q) => !q.claimed) ??
      null;
  }

  return {
    quests,
    byBubble,
    activeQuestId: activeQuest?.def.id ?? null,
    activeQuest,
    completedCount,
    claimedCount,
    claimableCount,
    totalCount: quests.length,
    allCompleted: claimedCount >= quests.length,
  };
}

export function createDefaultTutorialSnapshot(): TutorialSnapshot {
  return buildTutorialSnapshot({
    flags: createEmptyTutorialFlags(),
    claimedIds: [],
    pinnedQuestId: null,
    basaltCount: 0,
    regolithCount: 0,
    craftingBenchItemCount: 0,
    pantryItemsCount: 0,
    powerGeneratorsCount: 0,
    lootedPoisCount: 0,
    armorOwnedCount: 0,
    angelitasCount: 0,
    shipCoreCount: 0,
    shipThrusterCount: 0,
    orbitalFuelReady: 0,
    jumpFuelReady: 0,
    farmLevel: 1,
    plantedCropsCount: 0,
    totalHarvests: 0,
    animalsCount: 0,
    totalShippedCredits: 0,
    hasFarmTool: false,
    miningTier: 0,
    hasCraftingBenchOnPlanet: false,
    totalGenerationKw: 0,
    netKw: 0,
    weaponsCount: 0,
    equippedArmorPieces: 0,
    clearedDungeonsCount: 0,
    unlockedTechsCount: 0,
    activeMissionsCount: 0,
    completedMissionsCount: 0,
    bestHumanStanding: 0,
    tradeCargoUnits: 0,
    hasBuiltShip: false,
    inOrbit: false,
    visitedSystemsCount: 1,
  });
}

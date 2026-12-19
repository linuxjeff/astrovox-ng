import { getStarEconomyProfile } from './economy';
import type { BiomeId, PlanetConfig, PlanetId, StarSystemConfig, StarSystemId } from './types';

export const GALAXY_STAR_COUNT = 1024;
export const MAX_PLANETS_PER_STAR = 6;

export type SpectralClass = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M' | 'BH';

export interface SpectralInfo {
  code: SpectralClass;
  label: string;
  color: string;
  glowColor: string;
  tempLabel: string;
  radiusPx: number;
}

export const SPECTRAL_CLASSES: Record<SpectralClass, SpectralInfo> = {
  O: {
    code: 'O',
    label: 'Supergigante Azul (O)',
    color: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.55)',
    tempLabel: '34.000 K',
    radiusPx: 4.2,
  },
  B: {
    code: 'B',
    label: 'Gigante Azul-Branca (B)',
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.5)',
    tempLabel: '18.500 K',
    radiusPx: 3.5,
  },
  A: {
    code: 'A',
    label: 'Estrela Branca (A)',
    color: '#e0f2fe',
    glowColor: 'rgba(224, 242, 254, 0.45)',
    tempLabel: '9.200 K',
    radiusPx: 3.0,
  },
  F: {
    code: 'F',
    label: 'Amarelo-Branca (F)',
    color: '#fef08a',
    glowColor: 'rgba(254, 240, 138, 0.42)',
    tempLabel: '6.800 K',
    radiusPx: 2.7,
  },
  G: {
    code: 'G',
    label: 'Anã Amarela Solar (G)',
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.45)',
    tempLabel: '5.800 K',
    radiusPx: 2.6,
  },
  K: {
    code: 'K',
    label: 'Anã Laranja (K)',
    color: '#fb923c',
    glowColor: 'rgba(251, 146, 60, 0.42)',
    tempLabel: '4.400 K',
    radiusPx: 2.3,
  },
  M: {
    code: 'M',
    label: 'Anã Vermelha (M)',
    color: '#f87171',
    glowColor: 'rgba(248, 113, 113, 0.4)',
    tempLabel: '3.100 K',
    radiusPx: 2.0,
  },
  BH: {
    code: 'BH',
    label: 'Buraco Negro (Singularidade)',
    color: '#c084fc',
    glowColor: 'rgba(249, 115, 22, 0.78)',
    tempLabel: 'Disco 120.000 K · Horizonte 0 K',
    radiusPx: 4.9,
  },
};

const BLACK_HOLE_NAMES = [
  'Sagittarius-X*',
  'Gargantua Prime',
  'Cygnus X-1',
  'Erebus Singularis',
  'Abismo de Carina',
  'Horizonte de Orion',
  'Vórtice de Draco',
  'Nadir Absoluto',
  'Kael Evento',
  'Lira Negra',
  'Quasar Umbra',
  'Tiamat Vazio',
  'Nyx Singularis',
  'Corvus Colapso',
  'Draconis X-9',
  'Aethel Abismo',
  'Vespera Evento',
  'Oberon Negro',
  'Hydra Singularis',
  'Thalassa Vórtice',
  'Zenith Horizonte',
  'Scorpionis X-4',
  'Cetus Colapso',
  'Persei Abismo',
  'Valkyr Singularis',
  'Vela X-7',
  'Pyxis Evento',
  'Rigel Sombra',
  'Antares Colapso',
  'Mizar Abismo',
  'Lyra Horizonte',
  'Spica Singularis',
];

export const GALAXY_SECTORS = [
  'Núcleo Polaris',
  'Braço de Orion',
  'Braço de Perseu',
  'Braço de Carina',
  'Braço de Sagitário',
  'Nebulosa Draco',
  'Fronteira Externa',
] as const;

export type GalaxySector = (typeof GALAXY_SECTORS)[number];

/** Fast deterministic PRNG (Mulberry32) */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashInt(n: number): number {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export const CLASSIC_GALAXY_SEED = 'CLASSIC';

const RANDOM_SEED_PREFIXES = [
  'NOVA',
  'ORION',
  'VEGA',
  'LYRA',
  'DRACO',
  'PULSAR',
  'QUASAR',
  'SOLAR',
  'CYGNUS',
  'KEPLER',
  'AETHER',
  'ZENITH',
  'TITAN',
  'HELIOS',
  'ATLAS',
  'SIRIUS',
];

export function generateRandomGalaxySeed(): string {
  const prefix = RANDOM_SEED_PREFIXES[Math.floor(Math.random() * RANDOM_SEED_PREFIXES.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function normalizeGalaxySeedLabel(raw?: string | null): string {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/\s+/g, '-').slice(0, 24) : '';
  return cleaned || generateRandomGalaxySeed();
}

/** Deterministically hash any user-entered galaxy seed string into a 32-bit unsigned integer (0 reserved for CLASSIC) */
export function hashGalaxySeed(label: string): number {
  const trimmed = label.trim().toUpperCase();
  if (!trimmed || trimmed === CLASSIC_GALAXY_SEED) return 0;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const mixed = hashInt(h);
  return mixed === 0 ? 1 : mixed;
}

export function deriveSeededPlanetSeed(baseSeed: number, galaxySeedNum: number): number {
  if (galaxySeedNum === 0) return baseSeed;
  const mixed = hashInt((baseSeed ^ Math.imul(galaxySeedNum, 2654435761)) >>> 0);
  return 1000 + (mixed % 990000);
}

export function rotateCoordForGalaxySeed(
  x: number,
  z: number,
  salt: number,
  galaxySeedNum: number,
): { x: number; z: number } {
  if (galaxySeedNum === 0) return { x, z };
  const h = hashInt((salt * 31337) ^ Math.imul(galaxySeedNum, 2246822519));
  const angle = ((h & 0xffff) / 65536) * Math.PI * 2;
  const distScale = 0.88 + (((h >>> 16) & 0xff) / 255) * 0.24;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let rx = Math.round((x * cos - z * sin) * distScale);
  let rz = Math.round((x * sin + z * cos) * distScale);
  // Keep clear of the starter crash crater around (4.5, 4.5)
  if (Math.hypot(rx - 4.5, rz - 4.5) < 22) {
    const dir = Math.atan2(rz - 4.5, rx - 4.5);
    rx = Math.round(4.5 + Math.cos(dir) * 26);
    rz = Math.round(4.5 + Math.sin(dir) * 26);
  }
  return { x: rx, z: rz };
}

const STAR_PREFIXES = [
  'Aethel', 'Alder', 'Altar', 'Antar', 'Aquil', 'Arctur', 'Aurel', 'Boreas',
  'Caelum', 'Calix', 'Canop', 'Carin', 'Cassio', 'Centaur', 'Cephei', 'Cetus',
  'Corvus', 'Cygn', 'Delph', 'Dracon', 'Eridan', 'Fomal', 'Galen', 'Hesper',
  'Hydra', 'Hyper', 'Ignis', 'Ilion', 'Izar', 'Jovian', 'Kael', 'Kestrel',
  'Korin', 'Lacus', 'Lira', 'Lumin', 'Lyra', 'Marek', 'Mizar', 'Nadir',
  'Nereid', 'Nexus', 'Niven', 'Novae', 'Oberon', 'Ophiuch', 'Orbis', 'Orion',
  'Pallas', 'Persei', 'Phoen', 'Polar', 'Procyon', 'Pyxis', 'Quasar', 'Rasal',
  'Regul', 'Rigel', 'Sadir', 'Sagit', 'Sarin', 'Scorp', 'Serpen', 'Sirus',
  'Solan', 'Spica', 'Stell', 'Taur', 'Thal', 'Theron', 'Tiamat', 'Ursa',
  'Valkyr', 'Vega', 'Vela', 'Vesper', 'Volans', 'Xanthe', 'Zaurak', 'Zenith',
];

const STAR_SUFFIXES = [
  'is', 'on', 'ar', 'us', 'ia', 'or', 'en', 'ax',
  'os', 'an', 'el', 'um', 'ae', 'ix', 'yn', 'ir',
];

const GREEK_DESIGNATIONS = [
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta',
  'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi',
  'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'Chi', 'Psi', 'Omega',
];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

const VILLAGE_PREFIXES = [
  'Entreposto Polaris',
  'Colônia Orbital',
  'Posto Avançado Talon',
  'Refinaria Estelar',
  'Santuário Científico',
  'Porto Livre',
  'Estação Fronteiriça',
  'Vila Mineradora',
];

type PlanetArchetype =
  | 'volcanic'
  | 'desert'
  | 'oceanic'
  | 'biosphere'
  | 'frontier'
  | 'crystalline'
  | 'cryogenic'
  | 'barren_moon';

interface ArchetypeTemplate {
  kind: PlanetArchetype;
  subtitlePool: string[];
  atmospherePool: string[];
  hazardPool: string[];
  biomes: BiomeId[][];
  daySky: number[];
  sunsetSky: number[];
  nightSky: number[];
  sunHex: number[];
  hemiSky: number[];
  hemiGround: number[];
  surfaceTints: [number, number, number][];
  rockTints: [number, number, number][];
  waterTints: [number, number, number][];
  ringPlanetColors: number[];
  ringColors: number[];
  seaLevelRange: [number, number]; // 0 = no ocean
  gravityRange: [number, number];
  o2DrainRange: [number, number];
  fogRange: [number, number];
}

const ARCHETYPES: Record<PlanetArchetype, ArchetypeTemplate> = {
  volcanic: {
    kind: 'volcanic',
    subtitlePool: [
      'Mundo Magmático & Fendas Vulcânicas',
      'Crosta Tectônica & Rios de Cinza',
      'Forja Planetária de Ouro Estelar',
    ],
    atmospherePool: [
      'Densa em Enxofre · Alta Temperatura',
      'Névoa Vulcânica · Filtro Térmico',
      'Cinzas Ionizadas · Baixo Oxigênio',
    ],
    hazardPool: [
      'Solo vulcânico instável e cavernas profundas ricas em Ouro Estelar, Carvão e Urânio.',
      'Atividade geotérmica intensa. Sem oceanos de superfície — traga reservas de água.',
    ],
    biomes: [
      ['ashlands', 'canyon', 'highlands', 'dunes'],
      ['ashlands', 'highlands', 'canyon', 'crystal_grove'],
    ],
    daySky: [0x3b1714, 0x4a1d18, 0x2e151c],
    sunsetSky: [0x9a2c14, 0xb43b18, 0x7c1f24],
    nightSky: [0x0b0406, 0x100508, 0x09040a],
    sunHex: [0xffb07c, 0xff925c, 0xffc68a],
    hemiSky: [0xe06b42, 0xc95238, 0xd97746],
    hemiGround: [0x3a1410, 0x2f1112, 0x421810],
    surfaceTints: [[0.86, 0.42, 0.34], [0.76, 0.38, 0.36], [0.92, 0.5, 0.32]],
    rockTints: [[0.52, 0.3, 0.3], [0.46, 0.28, 0.32], [0.58, 0.34, 0.28]],
    waterTints: [[0.92, 0.36, 0.12]],
    ringPlanetColors: [0xdc2626, 0xea580c, 0xb91c1c],
    ringColors: [0xfca5a5, 0xfdba74, 0xfef08a],
    seaLevelRange: [0, 0],
    gravityRange: [15.5, 22.0],
    o2DrainRange: [0.95, 1.35],
    fogRange: [0.009, 0.012],
  },
  desert: {
    kind: 'desert',
    subtitlePool: [
      'Dunas Solares & Cânions de Âmbar',
      'Deserto Dourado de Alta Radiação',
      'Planícies Áridas & Oásis Subterrâneos',
    ],
    atmospherePool: [
      'Seca e Quente · Alta Energia Solar',
      'Poeira Dourada · Respirável c/ Filtro',
      'Ar Rarefeito Quente · Ventos Fortes',
    ],
    hazardPool: [
      'Painéis solares e turbinas eólicas operam com alta eficiência. Veios de Ouro e Titânio em cânions.',
      'Dunas vastas com cavernas frescas e bolsões de água subterrânea.',
    ],
    biomes: [
      ['dunes', 'canyon', 'highlands', 'plains'],
      ['dunes', 'canyon', 'ashlands', 'crystal_grove'],
    ],
    daySky: [0x4f341c, 0x5c3e1e, 0x3b4863],
    sunsetSky: [0xc2692b, 0xb45309, 0x9a4a2c],
    nightSky: [0x09070d, 0x0b0812, 0x070914],
    sunHex: [0xffe7a8, 0xffdf8e, 0xfff0c2],
    hemiSky: [0xf5b864, 0xe8a852, 0xf2c879],
    hemiGround: [0x6e4724, 0x5c3a1c, 0x734d28],
    surfaceTints: [[1.15, 0.9, 0.56], [1.08, 0.78, 0.48], [1.18, 0.96, 0.64]],
    rockTints: [[0.84, 0.62, 0.42], [0.76, 0.54, 0.38], [0.88, 0.68, 0.48]],
    waterTints: [[0.18, 0.78, 0.72], [0.16, 0.68, 0.84]],
    ringPlanetColors: [0xd97706, 0xf59e0b, 0xea580c],
    ringColors: [0xfde68a, 0xfdba74, 0xfef3c7],
    seaLevelRange: [0, 8],
    gravityRange: [13.5, 19.0],
    o2DrainRange: [0.68, 1.05],
    fogRange: [0.0078, 0.0102],
  },
  oceanic: {
    kind: 'oceanic',
    subtitlePool: [
      'Mares Abissais & Arquipélagos Vivos',
      'Mundo Oceânico & Recifes Cristalinos',
      'Ilhas Tropicais & Grutas Submersas',
    ],
    atmospherePool: [
      'Úmida e Rica em Oxigênio · Brisa Marinha',
      'Névoa Salina · Pressão Confortável',
      'Respirável · Correntes Oceânicas Fortes',
    ],
    hazardPool: [
      'Abundância de água para usinas hidrelétricas e reatores de fusão. Ilhas elevadas guardam relíquias.',
      'Mares profundos com cavernas submersas ricas em Cristais Quânticos e Titânio.',
    ],
    biomes: [
      ['plains', 'spore_forest', 'crystal_grove', 'highlands'],
      ['glacier', 'plains', 'canyon', 'crystal_grove'],
    ],
    daySky: [0x153b66, 0x1a4a75, 0x164e63],
    sunsetSky: [0x3b6d9c, 0x9a554a, 0x2b6e84],
    nightSky: [0x040917, 0x050d1c, 0x041019],
    sunHex: [0xe0f2fe, 0xfff5dc, 0xcffafe],
    hemiSky: [0x5ec2f5, 0x38bdf8, 0x5eead4],
    hemiGround: [0x16384d, 0x1b3a54, 0x143b42],
    surfaceTints: [[0.68, 0.92, 0.96], [0.74, 0.98, 0.84], [0.64, 0.86, 1.0]],
    rockTints: [[0.38, 0.56, 0.72], [0.42, 0.6, 0.66], [0.34, 0.48, 0.72]],
    waterTints: [[0.08, 0.68, 0.98], [0.1, 0.82, 0.86], [0.16, 0.58, 0.96]],
    ringPlanetColors: [0x0284c7, 0x0ea5e9, 0x0d9488],
    ringColors: [0x7dd3fc, 0x99f6e4, 0xbae6fd],
    seaLevelRange: [11, 13],
    gravityRange: [12.5, 17.5],
    o2DrainRange: [0.35, 0.68],
    fogRange: [0.0075, 0.0095],
  },
  biosphere: {
    kind: 'biosphere',
    subtitlePool: [
      'Biosfera Exótica & Florestas de Esporos',
      'Jardim Alienígena & Vales Bioluminescentes',
      'Mundo Temperado Rico em Flora',
    ],
    atmospherePool: [
      'Densa e Respirável · Esporos Luminosos',
      'Temperada · Baixo Consumo de O₂',
      'Rica em Oxigênio · Umidade Elevada',
    ],
    hazardPool: [
      'Ecossistema vibrante com flora abundante, rios limpos e masmorras cobertas por vegetação.',
      'Baixa drenagem de oxigênio; ótimo planeta para construir bases permanentes e fazendas hidropônicas.',
    ],
    biomes: [
      ['spore_forest', 'plains', 'crystal_grove', 'highlands'],
      ['spore_forest', 'canyon', 'plains', 'dunes'],
    ],
    daySky: [0x1a4742, 0x1e4a52, 0x244c3c],
    sunsetSky: [0x59855a, 0x8f6b3e, 0x3b7a6c],
    nightSky: [0x04100e, 0x051214, 0x06120c],
    sunHex: [0xe6ffd9, 0xfff6d6, 0xd1fae5],
    hemiSky: [0x5eead4, 0x6ee7b7, 0x7dd3fc],
    hemiGround: [0x1c4532, 0x22422e, 0x1a3d3b],
    surfaceTints: [[0.62, 1.06, 0.74], [0.72, 1.02, 0.66], [0.58, 0.98, 0.84]],
    rockTints: [[0.44, 0.66, 0.56], [0.48, 0.62, 0.48], [0.4, 0.58, 0.6]],
    waterTints: [[0.14, 0.82, 0.74], [0.18, 0.76, 0.88], [0.12, 0.86, 0.64]],
    ringPlanetColors: [0x10b981, 0x059669, 0x14b8a6],
    ringColors: [0x6ee7b7, 0xa7f3d0, 0x99f6e4],
    seaLevelRange: [9, 11],
    gravityRange: [13.0, 17.5],
    o2DrainRange: [0.3, 0.55],
    fogRange: [0.0076, 0.0094],
  },
  frontier: {
    kind: 'frontier',
    subtitlePool: [
      'Mundo Férreo de Fronteira · Planícies & Cânions',
      'Colônia Mineral & Cordilheiras Rubras',
      'Terreno Equilibrado · Lagos & Jazidas',
    ],
    atmospherePool: [
      'Respirável c/ Filtro · Poeira Mineral',
      'Temperada Seca · Pressão Padrão',
      'Céu Terracota · Ventos Moderados',
    ],
    hazardPool: [
      'Recursos equilibrados de Titânio, Carvão e Água. Patrulhas de drones Zirax vigiam depósitos.',
      'Excelente mundo de apoio logístico para mineração e fabricação de componentes de nave.',
    ],
    biomes: [
      ['plains', 'highlands', 'canyon', 'dunes'],
      ['plains', 'spore_forest', 'highlands', 'canyon'],
    ],
    daySky: [0x2a3b5c, 0x324163, 0x3b334f],
    sunsetSky: [0x8f4634, 0x9c5238, 0x7a3e48],
    nightSky: [0x050814, 0x070a18, 0x080716],
    sunHex: [0xfff0d4, 0xffe8c2, 0xfef3c7],
    hemiSky: [0x6ea8e5, 0x7fb4eb, 0x94a3e8],
    hemiGround: [0x5c3425, 0x4f3228, 0x54382c],
    surfaceTints: [[1.0, 0.64, 0.46], [0.94, 0.72, 0.52], [0.88, 0.66, 0.58]],
    rockTints: [[0.58, 0.46, 0.45], [0.54, 0.48, 0.46], [0.62, 0.5, 0.44]],
    waterTints: [[0.16, 0.74, 0.94], [0.2, 0.7, 0.88]],
    ringPlanetColors: [0xd97706, 0x6366f1, 0xe11d48],
    ringColors: [0xfde68a, 0xc7d2fe, 0xfda4af],
    seaLevelRange: [8, 10],
    gravityRange: [13.5, 18.0],
    o2DrainRange: [0.55, 0.82],
    fogRange: [0.008, 0.0095],
  },
  crystalline: {
    kind: 'crystalline',
    subtitlePool: [
      'Bosques Quânticos & Cavernas de Ametista',
      'Mundo Ressonante de Cristais Energéticos',
      'Anomalia Violeta & Cânions Luminosos',
    ],
    atmospherePool: [
      'Ionizada · Brilho Quântico Atmosférico',
      'Rarefeita Violeta · Filtro Recomendado',
      'Carregada de Partículas · Alta Energia',
    ],
    hazardPool: [
      'Alta concentração de Cristais de Energia e Angelitas em cavernas profundas e monólitos.',
      'Tempestades iônicas suaves; ótima fonte de cristal para Motores de Salto e reatores.',
    ],
    biomes: [
      ['crystal_grove', 'highlands', 'canyon', 'plains'],
      ['crystal_grove', 'glacier', 'spore_forest', 'highlands'],
    ],
    daySky: [0x261a4a, 0x2e1a54, 0x1e2252],
    sunsetSky: [0x6d28d9, 0x86198f, 0x4f46e5],
    nightSky: [0x070414, 0x0a051a, 0x050618],
    sunHex: [0xe9d5ff, 0xf5d0fe, 0xc7d2fe],
    hemiSky: [0xc084fc, 0xa855f7, 0x818cf8],
    hemiGround: [0x2e174a, 0x251642, 0x1f1d4a],
    surfaceTints: [[0.78, 0.66, 1.16], [0.88, 0.64, 1.12], [0.68, 0.74, 1.18]],
    rockTints: [[0.54, 0.44, 0.82], [0.6, 0.42, 0.78], [0.46, 0.48, 0.84]],
    waterTints: [[0.54, 0.36, 0.96], [0.32, 0.56, 0.98], [0.68, 0.32, 0.92]],
    ringPlanetColors: [0x9333ea, 0x7c3aed, 0xc026d3],
    ringColors: [0xe9d5ff, 0xf0abfc, 0xc4b5fd],
    seaLevelRange: [8, 10],
    gravityRange: [11.5, 16.5],
    o2DrainRange: [0.65, 0.95],
    fogRange: [0.0082, 0.0102],
  },
  cryogenic: {
    kind: 'cryogenic',
    subtitlePool: [
      'Geleiras Eternas & Mares de Gelo',
      'Mundo Criogênico · Reservas de Oxigênio',
      'Tundra Boreal & Grutas de Safira',
    ],
    atmospherePool: [
      'Fria e Fina · Alto Teor de Gelo de O₂',
      'Criogênica · Nevasca Cristalina',
      'Subzero · Visibilidade Limpa',
    ],
    hazardPool: [
      'Riquíssimo em Gelo de Oxigênio e cavernas azuis. Frio acelera consumo de traje fora de abrigos.',
      'Ótimo local para coletar gelo de O₂ e água pura para sistemas de suporte vital.',
    ],
    biomes: [
      ['glacier', 'highlands', 'crystal_grove', 'plains'],
      ['glacier', 'canyon', 'highlands', 'crystal_grove'],
    ],
    daySky: [0x17324d, 0x1d3f5e, 0x142c47],
    sunsetSky: [0x3b6e99, 0x4f689c, 0x2c5c85],
    nightSky: [0x030812, 0x040b18, 0x050916],
    sunHex: [0xdbf4ff, 0xe0f2fe, 0xf0f9ff],
    hemiSky: [0x7dd3fc, 0x67e8f9, 0x93c5fd],
    hemiGround: [0x1c3147, 0x182b42, 0x22384f],
    surfaceTints: [[0.76, 0.96, 1.18], [0.84, 1.02, 1.16], [0.7, 0.9, 1.14]],
    rockTints: [[0.5, 0.68, 0.88], [0.56, 0.72, 0.86], [0.44, 0.62, 0.84]],
    waterTints: [[0.14, 0.78, 0.98], [0.22, 0.86, 0.96]],
    ringPlanetColors: [0x38bdf8, 0x06b6d4, 0x60a5fa],
    ringColors: [0xbae6fd, 0xa5f3fc, 0xdbeafe],
    seaLevelRange: [9, 11],
    gravityRange: [11.5, 16.5],
    o2DrainRange: [0.7, 1.05],
    fogRange: [0.008, 0.0098],
  },
  barren_moon: {
    kind: 'barren_moon',
    subtitlePool: [
      'Lua Rochosa de Baixa Gravidade',
      'Satélite Minerador & Crateras Profundas',
      'Mundo Sem Atmosfera · Céu Estrelado',
    ],
    atmospherePool: [
      'Vácuo / Traços Mínimos · Traje Obrigatório',
      'Exosfera Fina · Baixa Gravidade',
      'Sem Atmosfera · Alta Drenagem de O₂',
    ],
    hazardPool: [
      'Gravidade reduzida facilita saltos enormes com jetpack! Rico em Titânio, Urânio e minérios expostos.',
      'Sem atmosfera respirável — mantenha cilindros de O₂ carregados durante expedições.',
    ],
    biomes: [
      ['highlands', 'canyon', 'plains', 'crystal_grove'],
      ['highlands', 'dunes', 'canyon', 'ashlands'],
    ],
    daySky: [0x0c1120, 0x111829, 0x141326],
    sunsetSky: [0x262f4a, 0x332b47, 0x1e293b],
    nightSky: [0x02040a, 0x03050c, 0x04040d],
    sunHex: [0xf8fafc, 0xe2e8f0, 0xfff7ed],
    hemiSky: [0x94a3b8, 0x818cf8, 0x64748b],
    hemiGround: [0x262d3d, 0x2b2938, 0x1f2633],
    surfaceTints: [[0.78, 0.8, 0.86], [0.84, 0.8, 0.76], [0.72, 0.76, 0.86]],
    rockTints: [[0.52, 0.55, 0.62], [0.58, 0.54, 0.52], [0.48, 0.52, 0.6]],
    waterTints: [[0.2, 0.6, 0.8]],
    ringPlanetColors: [0x64748b, 0x94a3b8, 0x475569],
    ringColors: [0xcbd5e1, 0xe2e8f0, 0x94a3b8],
    seaLevelRange: [0, 0],
    gravityRange: [8.5, 11.8],
    o2DrainRange: [1.05, 1.45],
    fogRange: [0.0058, 0.0074],
  },
};

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function pickSpectralClass(rng: () => number, radiusNorm: number): SpectralClass {
  const r = rng();
  // Rare Stellar Black Holes (~2.6% of stars, slightly richer near deep core & outer frontier)
  const bhChance = radiusNorm < 0.16 || radiusNorm > 0.72 ? 0.032 : 0.022;
  if (r < bhChance) return 'BH';
  // Core has slightly more luminous O/B/A stars; rim has slightly more K/M stars
  const coreBias = (1 - radiusNorm) * 0.05;
  if (r < 0.055 + coreBias * 0.5) return 'O';
  if (r < 0.13 + coreBias) return 'B';
  if (r < 0.25 + coreBias) return 'A';
  if (r < 0.41) return 'F';
  if (r < 0.62) return 'G';
  if (r < 0.83) return 'K';
  return 'M';
}

function pickArchetypeForSlot(
  spectral: SpectralClass,
  slotIdx: number,
  totalPlanets: number,
  rng: () => number,
): PlanetArchetype {
  // Planets outside the Roche limit of a Black Hole are exotic tidal/crystalline/volcanic/cryogenic worlds
  if (spectral === 'BH') {
    if (slotIdx === 0) return rng() < 0.55 ? 'volcanic' : 'crystalline';
    const r = rng();
    if (r < 0.42) return 'crystalline';
    if (r < 0.68) return 'cryogenic';
    if (r < 0.86) return 'frontier';
    return 'barren_moon';
  }
  const orbitRatio = totalPlanets <= 1 ? 0.5 : slotIdx / (totalPlanets - 1);
  // Hot inner orbit
  if (orbitRatio < 0.24) {
    if (spectral === 'O' || spectral === 'B' || spectral === 'A') {
      return rng() < 0.62 ? 'volcanic' : 'desert';
    }
    if (spectral === 'M') {
      return rng() < 0.45 ? 'frontier' : rng() < 0.72 ? 'desert' : 'barren_moon';
    }
    return rng() < 0.42 ? 'volcanic' : rng() < 0.8 ? 'desert' : 'barren_moon';
  }
  // Habitable temperate zone
  if (orbitRatio <= 0.68) {
    const r = rng();
    if (spectral === 'G' || spectral === 'F' || spectral === 'K') {
      if (r < 0.28) return 'biosphere';
      if (r < 0.54) return 'oceanic';
      if (r < 0.76) return 'frontier';
      if (r < 0.9) return 'crystalline';
      return 'desert';
    }
    if (spectral === 'O' || spectral === 'B') {
      if (r < 0.34) return 'crystalline';
      if (r < 0.58) return 'desert';
      if (r < 0.8) return 'frontier';
      return 'oceanic';
    }
    // A or M
    if (r < 0.26) return 'crystalline';
    if (r < 0.48) return 'oceanic';
    if (r < 0.7) return 'frontier';
    if (r < 0.86) return 'biosphere';
    return 'cryogenic';
  }
  // Outer cold / exotic rim
  const r = rng();
  if (r < 0.46) return 'cryogenic';
  if (r < 0.72) return 'barren_moon';
  if (r < 0.9) return 'crystalline';
  return 'oceanic';
}

export function formatStarId(index: number): StarSystemId {
  if (index === 0) return 'kepler_sys';
  if (index === 1) return 'cygnus_sys';
  if (index === 2) return 'helios_sys';
  return `star_${String(index).padStart(4, '0')}`;
}

export function parseStarIndex(sysId: StarSystemId): number | null {
  if (sysId === 'kepler_sys') return 0;
  if (sysId === 'cygnus_sys') return 1;
  if (sysId === 'helios_sys') return 2;
  const m = /^star_(\d{4})$/.exec(sysId);
  if (!m) return null;
  const idx = Number(m[1]);
  if (!Number.isInteger(idx) || idx < 3 || idx >= GALAXY_STAR_COUNT) return null;
  return idx;
}

const CLASSIC_PLANET_SET = new Set<string>([
  'kepler',
  'gliese',
  'vespera',
  'aether',
  'kronos',
  'nyx',
  'verdantia',
  'solaris',
  'thalassa',
]);

export function parseProceduralPlanetId(planetId: string): { starIdx: number; planetIdx: number } | null {
  const m = /^g_(\d{1,4})_(\d)$/.exec(planetId);
  if (!m) return null;
  const starIdx = Number(m[1]);
  const planetIdx = Number(m[2]);
  if (!Number.isInteger(starIdx) || starIdx < 3 || starIdx >= GALAXY_STAR_COUNT) return null;
  if (!Number.isInteger(planetIdx) || planetIdx < 0 || planetIdx >= MAX_PLANETS_PER_STAR) return null;
  return { starIdx, planetIdx };
}

export function isValidGalaxyPlanetId(planetId: unknown, systemLookup?: (id: StarSystemId) => StarSystemConfig | undefined): planetId is PlanetId {
  if (typeof planetId !== 'string' || !planetId) return false;
  if (CLASSIC_PLANET_SET.has(planetId)) return true;
  const parsed = parseProceduralPlanetId(planetId);
  if (!parsed) return false;
  if (systemLookup) {
    const sys = systemLookup(formatStarId(parsed.starIdx));
    return Boolean(sys && parsed.planetIdx < sys.planets.length);
  }
  return true;
}

export function generateProceduralStarSystems(
  classicSystems: Record<string, StarSystemConfig>,
  galaxySeedNum = 0,
): {
  systems: StarSystemConfig[];
  systemMap: Map<StarSystemId, StarSystemConfig>;
  totalPlanets: number;
  blackHoleCount: number;
} {
  const systems: StarSystemConfig[] = [];
  const systemMap = new Map<StarSystemId, StarSystemConfig>();
  let totalPlanets = 0;
  let blackHoleCount = 0;

  // Global spiral galaxy twist & rotation offset derived from galaxySeedNum
  const galaxyRotation = galaxySeedNum === 0 ? 0 : (((galaxySeedNum % 3600) / 3600) * Math.PI * 2);

  // Indices 0, 1, 2 are the curated starter/core systems (rotate outer core stars on custom seeds)
  const coreOrder = ['kepler_sys', 'cygnus_sys', 'helios_sys'];
  for (const id of coreOrder) {
    const baseSys = classicSystems[id];
    let sys = baseSys;
    if (galaxySeedNum !== 0 && id !== 'kepler_sys') {
      const rot = rotateCoordForGalaxySeed(baseSys.gx, baseSys.gy, baseSys.index + 17, galaxySeedNum);
      const realDist = Math.round(Math.hypot(rot.x, rot.z) * 10) / 10;
      sys = {
        ...baseSys,
        gx: rot.x,
        gy: rot.z,
        distanceLabel: `${realDist.toFixed(1).replace('.', ',')} Anos-Luz`,
      };
    }
    systems.push(sys);
    systemMap.set(id, sys);
    totalPlanets += sys.planets.length;
  }

  const usedNames = new Set<string>(systems.map((s) => s.name));
  const ARM_SECTORS: GalaxySector[] = [
    'Braço de Orion',
    'Braço de Perseu',
    'Braço de Carina',
    'Braço de Sagitário',
  ];

  // Generate stars 3..1023 in a lush 4-arm barred spiral galaxy
  for (let i = 3; i < GALAXY_STAR_COUNT; i++) {
    const rng = mulberry32(
      hashInt(((i * 7919 + 42013) ^ Math.imul(galaxySeedNum, 2654435761)) >>> 0),
    );
    const sysId = formatStarId(i);
    const catalogCode = `AV-${String(i + 1).padStart(4, '0')}`;

    // Radial distribution: denser near galactic core, sweeping outward to 285 LY
    const u = rng();
    const radiusNorm = Math.pow(u, 0.72); // 0..1
    const distLy = 9.5 + radiusNorm * 275;

    let gx = 0;
    let gy = 0;
    let sector: GalaxySector = 'Núcleo Polaris';

    // Index 3 is the guaranteed iconic Supermassive Central Black Hole near the Galactic Core
    const isCentralBlackHole = i === 3;

    if (isCentralBlackHole) {
      const baseAngle = Math.atan2(-10.8, -8.4) + galaxyRotation;
      const baseR = Math.hypot(-8.4, -10.8);
      gx = Math.cos(baseAngle) * baseR;
      gy = Math.sin(baseAngle) * baseR;
      sector = 'Núcleo Polaris';
    } else if (radiusNorm < 0.14) {
      // Barred galactic core cluster
      const theta = rng() * Math.PI * 2 + galaxyRotation;
      const barStretch = 1.35;
      gx = Math.cos(theta) * distLy * barStretch;
      gy = Math.sin(theta) * distLy * 0.72;
      sector = 'Núcleo Polaris';
    } else {
      // 4 logarithmic-style spiral arms
      const armIndex = i % 4;
      const baseArmAngle = (armIndex * Math.PI) / 2 + galaxyRotation;
      const spiralTwist = radiusNorm * 3.15;
      const scatter = (rng() + rng() - 1) * (0.28 + radiusNorm * 0.24);
      const angle = baseArmAngle + spiralTwist + scatter;
      gx = Math.cos(angle) * distLy;
      gy = Math.sin(angle) * distLy;

      if (radiusNorm > 0.84) {
        sector = 'Fronteira Externa';
      } else if (armIndex === 3 && radiusNorm > 0.35 && radiusNorm < 0.72 && rng() < 0.45) {
        sector = 'Nebulosa Draco';
      } else {
        sector = ARM_SECTORS[armIndex];
      }
    }

    gx = Math.round(gx * 10) / 10;
    gy = Math.round(gy * 10) / 10;
    const realDist = Math.round(Math.hypot(gx, gy) * 10) / 10;

    const spectralClass: SpectralClass = isCentralBlackHole
      ? 'BH'
      : pickSpectralClass(rng, radiusNorm);
    const isBlackHole = spectralClass === 'BH';
    const specInfo = SPECTRAL_CLASSES[spectralClass];

    // Planet count: Black Holes host 2..4 exotic tidal worlds; regular stars host 2..6
    const pRoll = rng();
    let planetCount = 3;
    if (isBlackHole) {
      planetCount = isCentralBlackHole ? 3 : pRoll < 0.35 ? 2 : pRoll < 0.78 ? 3 : 4;
    } else if (pRoll < 0.14) planetCount = 2;
    else if (pRoll < 0.42) planetCount = 3;
    else if (pRoll < 0.72) planetCount = 4;
    else if (pRoll < 0.91) planetCount = 5;
    else planetCount = 6;

    const planets: PlanetId[] = [];
    for (let p = 0; p < planetCount; p++) {
      planets.push(`g_${i}_${p}`);
    }

    // Generate distinctive star / singularity name
    let starName: string;
    if (isBlackHole) {
      const bhTemplate = BLACK_HOLE_NAMES[blackHoleCount % BLACK_HOLE_NAMES.length];
      starName = usedNames.has(bhTemplate) ? `${bhTemplate} X-${blackHoleCount + 1}` : bhTemplate;
      blackHoleCount++;
    } else {
      const prefix = STAR_PREFIXES[(i * 17 + Math.floor(rng() * STAR_PREFIXES.length)) % STAR_PREFIXES.length];
      const suffix = STAR_SUFFIXES[Math.floor(rng() * STAR_SUFFIXES.length)];
      const greek = GREEK_DESIGNATIONS[Math.floor(rng() * GREEK_DESIGNATIONS.length)];
      starName = `${prefix}${suffix} ${greek}`;
      if (usedNames.has(starName)) {
        starName = `${prefix}${suffix}-${i + 1}`;
      }
    }
    usedNames.add(starName);

    const econProfile = getStarEconomyProfile(i, sysId, galaxySeedNum);

    const sys: StarSystemConfig = {
      id: sysId,
      index: i,
      catalogCode: isBlackHole ? `BH-${String(blackHoleCount).padStart(3, '0')}` : catalogCode,
      name: starName,
      subtitle: isBlackHole
        ? isCentralBlackHole
          ? `Buraco Negro Supermassivo Central · ${planetCount} mundos exóticos · Túnel de Minhoca ativo (+25% raridade, +35% Fusão)`
          : `Singularidade Gravitacional · ${sector} · ${planetCount} mundos exóticos · Salto de Minhoca (1 Comb. Salto)`
        : `${specInfo.label} · ${sector} · ${planetCount} planetas exploráveis`,
      distanceLabel: `${realDist.toFixed(1).replace('.', ',')} Anos-Luz`,
      starColor: specInfo.color,
      spectralClass,
      isBlackHole,
      sector,
      gx,
      gy,
      planets,
      economyId: isBlackHole ? 'scientific' : econProfile.economyId,
      economyTier: isBlackHole ? 3 : econProfile.economyTier,
      controllingFaction: econProfile.controllingFaction,
    };

    systems.push(sys);
    systemMap.set(sysId, sys);
    totalPlanets += planetCount;
  }

  // Deterministically link each Black Hole to a distant destination system (Gravitational Wormhole Tunnel)
  for (let i = 0; i < systems.length; i++) {
    const sys = systems[i];
    if (!sys.isBlackHole) continue;
    const wRng = mulberry32(
      hashInt(((sys.index * 54321 + 9973) ^ Math.imul(galaxySeedNum, 2246822519)) >>> 0),
    );
    let bestTarget: StarSystemConfig | null = null;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candIdx = 4 + Math.floor(wRng() * (systems.length - 4));
      const cand = systems[candIdx];
      if (!cand || cand.id === sys.id || cand.isBlackHole) continue;
      const dist = Math.hypot(cand.gx - sys.gx, cand.gy - sys.gy);
      if (dist >= 110 && cand.sector !== sys.sector) {
        bestTarget = cand;
        break;
      }
      if (!bestTarget && dist >= 70) {
        bestTarget = cand;
      }
    }
    if (bestTarget) {
      sys.wormholeTargetSystemId = bestTarget.id;
    }
  }

  return { systems, systemMap, totalPlanets, blackHoleCount };
}

export function buildProceduralPlanetConfig(
  planetId: PlanetId,
  starSystem: StarSystemConfig,
  starIdx: number,
  planetIdx: number,
  galaxySeedNum = 0,
): PlanetConfig {
  const seedBase = hashInt(
    ((starIdx * 104729 + planetIdx * 15485863 + 9001) ^ Math.imul(galaxySeedNum, 2246822519)) >>> 0,
  );
  const rng = mulberry32(seedBase);
  const totalPlanets = starSystem.planets.length;
  const archetypeKind = pickArchetypeForSlot(starSystem.spectralClass, planetIdx, totalPlanets, rng);
  const tpl = ARCHETYPES[archetypeKind];

  const isBh = Boolean(starSystem.isBlackHole);
  const rawGravity = tpl.gravityRange[0] + rng() * (tpl.gravityRange[1] - tpl.gravityRange[0]);
  const gravity = Math.round((isBh ? rawGravity * 1.14 : rawGravity) * 10) / 10;
  const gRatio = (gravity / 22.8).toFixed(2);
  const o2DrainRate =
    Math.round((tpl.o2DrainRange[0] + rng() * (tpl.o2DrainRange[1] - tpl.o2DrainRange[0])) * 100) / 100;
  const fogDensity =
    Math.round((tpl.fogRange[0] + rng() * (tpl.fogRange[1] - tpl.fogRange[0])) * 10000) / 10000;

  let seaLevel = 0;
  if (tpl.seaLevelRange[1] > 0) {
    if (tpl.seaLevelRange[0] === 0 && rng() < 0.45) {
      seaLevel = 0;
    } else {
      const minSea = Math.max(7, tpl.seaLevelRange[0]);
      seaLevel = minSea + Math.floor(rng() * (tpl.seaLevelRange[1] - minSea + 1));
    }
  }

  const baseStarWord = starSystem.name.split(' ')[0].replace(/[^a-zA-ZÀ-ÿ0-9-]/g, '');
  const roman = ROMAN_NUMERALS[planetIdx] ?? String(planetIdx + 1);
  const planetName = `${baseStarWord}-${roman}`;

  // Subtle color jitter so each planet looks truly distinct
  const baseSurf = pick(tpl.surfaceTints, rng);
  const baseRock = pick(tpl.rockTints, rng);
  const j = () => 0.92 + rng() * 0.16;
  const surfaceTint: [number, number, number] = [
    Math.round(Math.min(1.22, baseSurf[0] * j()) * 100) / 100,
    Math.round(Math.min(1.22, baseSurf[1] * j()) * 100) / 100,
    Math.round(Math.min(1.22, baseSurf[2] * j()) * 100) / 100,
  ];
  const rockTint: [number, number, number] = [
    Math.round(Math.min(1.1, baseRock[0] * j()) * 100) / 100,
    Math.round(Math.min(1.1, baseRock[1] * j()) * 100) / 100,
    Math.round(Math.min(1.1, baseRock[2] * j()) * 100) / 100,
  ];

  // Keep terrain seed in clean positive range (1000..999999)
  const worldSeed = 1000 + (seedBase % 990000);

  return {
    id: planetId,
    systemId: starSystem.id,
    name: planetName,
    subtitle: isBh
      ? `Mundo de Maré da Singularidade · ${starSystem.sector}`
      : `${pick(tpl.subtitlePool, rng)} · ${starSystem.sector}`,
    gravity,
    gravityLabel: `${gRatio}g`,
    atmosphere: pick(tpl.atmospherePool, rng),
    o2DrainRate,
    daySkyHex: isBh ? 0x160d29 : pick(tpl.daySky, rng),
    sunsetSkyHex: isBh ? 0x451a12 : pick(tpl.sunsetSky, rng),
    nightSkyHex: isBh ? 0x05020d : pick(tpl.nightSky, rng),
    fogDensity,
    sunColorHex: isBh ? 0xfb923c : pick(tpl.sunHex, rng),
    hemiSkyHex: isBh ? 0xa855f7 : pick(tpl.hemiSky, rng),
    hemiGroundHex: isBh ? 0x2a1428 : pick(tpl.hemiGround, rng),
    surfaceTint,
    rockTint,
    seaLevel,
    waterTint: pick(tpl.waterTints, rng),
    biomes: [...pick(tpl.biomes, rng)],
    seed: worldSeed,
    ringPlanetColor: isBh ? 0x4c1d95 : pick(tpl.ringPlanetColors, rng),
    ringColor: isBh ? 0xf97316 : pick(tpl.ringColors, rng),
    hazardNote: isBh
      ? 'Órbita de Buraco Negro: Painéis Solares operam a 45%, mas Fissão/Fusão ganham +35% kW e saques +25% chance Lendária!'
      : pick(tpl.hazardPool, rng),
  };
}

export function buildProceduralPlanetVillage(
  planetId: PlanetId,
  planetName: string,
  galaxySeedNum = 0,
): { name: string; x: number; z: number } {
  const parsed = parseProceduralPlanetId(planetId);
  const seed = parsed
    ? hashInt(((parsed.starIdx * 31337 + parsed.planetIdx * 8191 + 77) ^ Math.imul(galaxySeedNum, 1597334677)) >>> 0)
    : hashInt((12345 ^ galaxySeedNum) >>> 0);
  const rng = mulberry32(seed);
  const angle = rng() * Math.PI * 2;
  const dist = 34 + rng() * 14;
  const x = Math.round(Math.cos(angle) * dist);
  const z = Math.round(Math.sin(angle) * dist);
  const prefix = pick(VILLAGE_PREFIXES, rng);
  return {
    name: `${prefix} ${planetName}`,
    x,
    z,
  };
}

export function computeStarDistanceLy(a: StarSystemConfig, b: StarSystemConfig): number {
  const d = Math.hypot(a.gx - b.gx, a.gy - b.gy);
  return Math.round(d * 10) / 10;
}

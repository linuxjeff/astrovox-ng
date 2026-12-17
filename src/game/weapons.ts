import { BlockId, PLANETS, PlanetId } from './types';

export type WeaponArchetype = 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper' | 'launcher';
export type WeaponRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type WeaponElement = 'kinetic' | 'incendiary' | 'shock' | 'cryo' | 'quantum';
export type WeaponManufacturerId = 'valkyr' | 'hypernova' | 'kodiak' | 'aether' | 'zirax' | 'polaris';

export const MAX_WEAPON_REPAIRS = 3;
export const MAX_ARSENAL_SIZE = 24;

export interface ProceduralWeapon {
  id: string;
  seed: number;
  name: string;
  manufacturer: WeaponManufacturerId;
  archetype: WeaponArchetype;
  rarity: WeaponRarity;
  element: WeaponElement;
  level: number;
  /** Per-pellet base damage */
  damage: number;
  /** Projectiles fired per trigger pull (shotguns fire 4-7) */
  pellets: number;
  /** Seconds between shots */
  fireCooldown: number;
  /** Projectile velocity (m/s) */
  projectileSpeed: number;
  /** Spread angle in radians */
  spread: number;
  /** Splash radius (m) for launchers / explosive perks */
  splashRadius: number;
  /** Critical hit chance (0..1) */
  critChance: number;
  /** Critical hit multiplier */
  critMult: number;
  /** Current durability (0 = broken, cannot fire) */
  durability: number;
  /** Maximum durability */
  maxDurability: number;
  /** Durability lost per shot */
  wearPerShot: number;
  /** Number of times repaired (max 3) */
  repairsUsed: number;
  /** Always 3 */
  maxRepairs: number;
  /** Optional legendary/epic perk label */
  perkTitle: string | null;
  perkDesc: string | null;
  perkId: 'double_tap' | 'ammo_recycle' | 'crit_no_wear' | 'explosive_rounds' | 'overcharge' | null;
  /** Flavor quote (Borderlands red/gold text on legendaries & epics) */
  flavorText: string | null;
  /** Planet where the weapon was discovered */
  foundPlanetId: PlanetId;
  foundPlanetName: string;
  foundAt: number;
  /** Visual colors */
  primaryColor: string;
  boltColor: string;
}

export const WEAPON_RARITY_META: Record<
  WeaponRarity,
  {
    label: string;
    color: string;
    borderClass: string;
    bgClass: string;
    damageMult: number;
    durabilityMult: number;
    repairTitanium: number;
    repairCrystal: number;
    scrapTitanium: number;
    scrapCrystal: number;
    scrapCredits: number;
    order: number;
  }
> = {
  common: {
    label: 'Comum',
    color: '#cbd5e1',
    borderClass: 'border-slate-500/70',
    bgClass: 'bg-slate-900/70',
    damageMult: 1.0,
    durabilityMult: 1.0,
    repairTitanium: 2,
    repairCrystal: 1,
    scrapTitanium: 2,
    scrapCrystal: 1,
    scrapCredits: 20,
    order: 1,
  },
  uncommon: {
    label: 'Incomum',
    color: '#22c55e',
    borderClass: 'border-emerald-500/75',
    bgClass: 'bg-emerald-950/35',
    damageMult: 1.24,
    durabilityMult: 1.16,
    repairTitanium: 3,
    repairCrystal: 1,
    scrapTitanium: 3,
    scrapCrystal: 2,
    scrapCredits: 45,
    order: 2,
  },
  rare: {
    label: 'Raro',
    color: '#38bdf8',
    borderClass: 'border-sky-500/80',
    bgClass: 'bg-sky-950/35',
    damageMult: 1.52,
    durabilityMult: 1.32,
    repairTitanium: 4,
    repairCrystal: 2,
    scrapTitanium: 5,
    scrapCrystal: 3,
    scrapCredits: 90,
    order: 3,
  },
  epic: {
    label: 'Épico',
    color: '#c084fc',
    borderClass: 'border-purple-500/85',
    bgClass: 'bg-purple-950/35',
    damageMult: 1.88,
    durabilityMult: 1.5,
    repairTitanium: 6,
    repairCrystal: 3,
    scrapTitanium: 7,
    scrapCrystal: 5,
    scrapCredits: 170,
    order: 4,
  },
  legendary: {
    label: 'Lendário',
    color: '#f59e0b',
    borderClass: 'border-amber-400/90',
    bgClass: 'bg-amber-950/35',
    damageMult: 2.32,
    durabilityMult: 1.72,
    repairTitanium: 8,
    repairCrystal: 4,
    scrapTitanium: 10,
    scrapCrystal: 7,
    scrapCredits: 320,
    order: 5,
  },
};

export const WEAPON_ELEMENT_META: Record<
  WeaponElement,
  { label: string; shortLabel: string; color: string; effectNote: string }
> = {
  kinetic: {
    label: 'Plasma Cinético',
    shortLabel: 'Cinético',
    color: '#fbbf24',
    effectNote: 'Impacto bruto equilibrado',
  },
  incendiary: {
    label: 'Incendiário',
    shortLabel: 'Fogo',
    color: '#fb923c',
    effectNote: '+20% dano térmico contínuo',
  },
  shock: {
    label: 'Elétrico',
    shortLabel: 'Choque',
    color: '#38bdf8',
    effectNote: '+35% dano contra drones e mechs',
  },
  cryo: {
    label: 'Criogênico',
    shortLabel: 'Gelo',
    color: '#67e8f9',
    effectNote: 'Desacelera inimigos atingidos',
  },
  quantum: {
    label: 'Quântico',
    shortLabel: 'Quântico',
    color: '#e879f9',
    effectNote: '+14% chance crítica e alto impacto',
  },
};

export const WEAPON_MANUFACTURER_META: Record<
  WeaponManufacturerId,
  {
    name: string;
    tagline: string;
    damageMult: number;
    fireRateMult: number;
    durabilityMult: number;
    critBonus: number;
    accent: string;
  }
> = {
  valkyr: {
    name: 'Valkyr Arms',
    tagline: 'Precisão cirúrgica & críticos altos',
    damageMult: 1.14,
    fireRateMult: 0.94,
    durabilityMult: 1.0,
    critBonus: 0.12,
    accent: '#f8fafc',
  },
  hypernova: {
    name: 'Hypernova',
    tagline: 'Cadência extrema de rajadas',
    damageMult: 0.9,
    fireRateMult: 1.32,
    durabilityMult: 1.12,
    critBonus: 0.04,
    accent: '#38bdf8',
  },
  kodiak: {
    name: 'Kodiak Heavy',
    tagline: 'Poder bruto e dispersão pesada',
    damageMult: 1.26,
    fireRateMult: 0.84,
    durabilityMult: 1.08,
    critBonus: 0.03,
    accent: '#f97316',
  },
  aether: {
    name: 'Aether Tech',
    tagline: 'Especialista em armas elementais',
    damageMult: 1.06,
    fireRateMult: 1.05,
    durabilityMult: 0.96,
    critBonus: 0.08,
    accent: '#c084fc',
  },
  zirax: {
    name: 'Zirax Forge',
    tagline: 'Armamento militar confiscado',
    damageMult: 1.12,
    fireRateMult: 1.08,
    durabilityMult: 1.15,
    critBonus: 0.05,
    accent: '#fb7185',
  },
  polaris: {
    name: 'Polaris Foundry',
    tagline: 'Confiabilidade e alta durabilidade',
    damageMult: 1.0,
    fireRateMult: 1.0,
    durabilityMult: 1.35,
    critBonus: 0.06,
    accent: '#34d399',
  },
};

export const WEAPON_ARCHETYPE_META: Record<
  WeaponArchetype,
  {
    label: string;
    baseDamage: number;
    pellets: number;
    baseCooldown: number;
    baseSpeed: number;
    baseSpread: number;
    baseDurability: number;
    splashRadius: number;
    barrelScale: [number, number, number]; // x, y (length), z
  }
> = {
  pistol: {
    label: 'Pistola',
    baseDamage: 1.35,
    pellets: 1,
    baseCooldown: 0.28,
    baseSpeed: 40,
    baseSpread: 0.012,
    baseDurability: 80,
    splashRadius: 0,
    barrelScale: [0.95, 0.9, 0.95],
  },
  smg: {
    label: 'Submetralhadora',
    baseDamage: 0.88,
    pellets: 1,
    baseCooldown: 0.14,
    baseSpeed: 42,
    baseSpread: 0.036,
    baseDurability: 125,
    splashRadius: 0,
    barrelScale: [1.05, 1.05, 1.05],
  },
  rifle: {
    label: 'Fuzil de Assalto',
    baseDamage: 1.55,
    pellets: 1,
    baseCooldown: 0.22,
    baseSpeed: 50,
    baseSpread: 0.014,
    baseDurability: 95,
    splashRadius: 0,
    barrelScale: [1.0, 1.48, 1.0],
  },
  shotgun: {
    label: 'Escopeta',
    baseDamage: 0.72,
    pellets: 5,
    baseCooldown: 0.62,
    baseSpeed: 38,
    baseSpread: 0.082,
    baseDurability: 60,
    splashRadius: 0,
    barrelScale: [1.38, 1.22, 1.38],
  },
  sniper: {
    label: 'Rifle Railgun',
    baseDamage: 3.9,
    pellets: 1,
    baseCooldown: 0.78,
    baseSpeed: 84,
    baseSpread: 0.002,
    baseDurability: 52,
    splashRadius: 0,
    barrelScale: [0.85, 1.95, 0.85],
  },
  launcher: {
    label: 'Canhão de Plasma',
    baseDamage: 3.3,
    pellets: 1,
    baseCooldown: 0.88,
    baseSpeed: 32,
    baseSpread: 0.016,
    baseDurability: 46,
    splashRadius: 4.2,
    barrelScale: [1.55, 1.42, 1.55],
  },
};

const PREFIX_ADJECTIVES: Record<WeaponElement, string[]> = {
  kinetic: ['Brutal', 'Tático', 'Forjado', 'Vetor', 'Blindado', 'Pesado', 'Preciso'],
  incendiary: ['Solar', 'Vulcânico', 'Brasa', 'Ígneo', 'Calcinante', 'Supernova'],
  shock: ['Voltaico', 'Tempestade', 'Arco', 'Pulsante', 'Relâmpago', 'Iônico'],
  cryo: ['Glacial', 'Zero-K', 'Criogênico', 'Gélido', 'Boreal', 'Subzero'],
  quantum: ['Quântico', 'Fásico', 'Singular', 'Vazio', 'Espectral', 'Ressonante'],
};

const ARCHETYPE_NOUNS: Record<WeaponArchetype, string[]> = {
  pistol: ['Vipera', 'Revólver', 'Pistola', 'Lança-Faísca', 'Agulha', 'Ferrão'],
  smg: ['Enxame', 'Torrente', 'Ciclone', 'Metralha', 'Rajada', 'Fúria'],
  rifle: ['Carabina', 'Fuzil', 'Lança', 'Vanguarda', 'Valkíria', 'Sentinela'],
  shotgun: ['Trovão', 'Quebra-Casco', 'Dispersor', 'Impacto', 'Martelo', 'Triturador'],
  sniper: ['Horizonte', 'Espectro', 'Railgun', 'Vigia', 'Longo-Alcance', 'Eclipse'],
  launcher: ['Colosso', 'Devastador', 'Canhão', 'Morteiro', 'Cometa', 'Cataclismo'],
};

const MODEL_CODES = ['MK-I', 'MK-II', 'MK-III', 'X-7', 'V-9', 'Z-4', 'GT', 'PRO', 'PRIME', 'ALPHA'];

const LEGENDARY_PERKS: Array<{
  id: NonNullable<ProceduralWeapon['perkId']>;
  title: string;
  desc: string;
  flavor: string;
}> = [
  {
    id: 'double_tap',
    title: 'Disparo Duplo',
    desc: 'Cada gatilho dispara +1 projétil extra sem gastar munição adicional.',
    flavor: '"Dois sóis no mesmo céu."',
  },
  {
    id: 'ammo_recycle',
    title: 'Câmara Infinita',
    desc: '40% de chance de reciclar a munição de plasma no disparo.',
    flavor: '"A munição nunca acaba para quem mira bem."',
  },
  {
    id: 'crit_no_wear',
    title: 'Liga Estelar',
    desc: 'Desgaste reduzido pela metade e disparos críticos não desgastam a arma.',
    flavor: '"Forjada no núcleo de uma estrela de nêutrons."',
  },
  {
    id: 'explosive_rounds',
    title: 'Ogiva de Plasma',
    desc: 'Projéteis detonam em área (3,2m) atingindo inimigos próximos.',
    flavor: '"Quem precisa de precisão quando tudo explode?"',
  },
  {
    id: 'overcharge',
    title: 'Sobrecarga Quântica',
    desc: '+28% dano final e projéteis ultra-rápidos.',
    flavor: '"Atenção: não olhe diretamente para o cano."',
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export type WeaponDropSource = 'starter' | 'poi' | 'dungeon' | 'orbital' | 'enemy' | 'mech';

function pickRarity(source: WeaponDropSource, rng: () => number, bonusLuck = 0): WeaponRarity {
  if (source === 'starter') return 'common';
  const roll = Math.min(0.999, rng() + bonusLuck);
  if (source === 'dungeon') {
    if (roll > 0.86) return 'legendary';
    if (roll > 0.56) return 'epic';
    if (roll > 0.22) return 'rare';
    return 'uncommon';
  }
  if (source === 'orbital') {
    if (roll > 0.82) return 'legendary';
    if (roll > 0.5) return 'epic';
    if (roll > 0.18) return 'rare';
    return 'uncommon';
  }
  if (source === 'mech') {
    if (roll > 0.75) return 'legendary';
    if (roll > 0.42) return 'epic';
    return 'rare';
  }
  if (source === 'poi') {
    if (roll > 0.93) return 'legendary';
    if (roll > 0.75) return 'epic';
    if (roll > 0.44) return 'rare';
    if (roll > 0.15) return 'uncommon';
    return 'common';
  }
  // Standard enemy drop
  if (roll > 0.95) return 'legendary';
  if (roll > 0.82) return 'epic';
  if (roll > 0.55) return 'rare';
  if (roll > 0.22) return 'uncommon';
  return 'common';
}

function pickElementForPlanet(planetId: PlanetId, manufacturer: WeaponManufacturerId, rng: () => number): WeaponElement {
  const cfg = PLANETS[planetId];
  const biomes = cfg?.biomes ?? ['plains'];
  const elemChance = manufacturer === 'aether' ? 0.9 : 0.62;
  if (rng() > elemChance) return 'kinetic';

  const pool: WeaponElement[] = ['incendiary', 'shock', 'cryo', 'quantum'];
  if (biomes.includes('ashlands') || biomes.includes('dunes')) {
    pool.push('incendiary', 'incendiary');
  }
  if (biomes.includes('glacier')) {
    pool.push('cryo', 'cryo');
  }
  if (biomes.includes('crystal_grove')) {
    pool.push('quantum', 'quantum');
  }
  if (biomes.includes('highlands') || biomes.includes('canyon')) {
    pool.push('shock');
  }
  return pick(pool, rng);
}

export function generateProceduralWeapon(options: {
  planetId: PlanetId;
  source: WeaponDropSource;
  playerLevel: number;
  seed?: number;
  rarityBoost?: number;
}): ProceduralWeapon {
  const seed = (options.seed ?? Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  const rng = mulberry32(seed);
  const planetCfg = PLANETS[options.planetId];
  const planetName = planetCfg?.name ?? options.planetId;

  const rarity = pickRarity(options.source, rng, options.rarityBoost ?? 0);
  const manufacturers: WeaponManufacturerId[] = ['valkyr', 'hypernova', 'kodiak', 'aether', 'zirax', 'polaris'];
  const archetypes: WeaponArchetype[] = ['pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'launcher'];

  const manufacturer: WeaponManufacturerId =
    options.source === 'starter' ? 'polaris' : pick(manufacturers, rng);
  const archetype: WeaponArchetype =
    options.source === 'starter' ? 'pistol' : pick(archetypes, rng);
  const element: WeaponElement =
    options.source === 'starter' ? 'kinetic' : pickElementForPlanet(options.planetId, manufacturer, rng);

  const rMeta = WEAPON_RARITY_META[rarity];
  const mMeta = WEAPON_MANUFACTURER_META[manufacturer];
  const aMeta = WEAPON_ARCHETYPE_META[archetype];
  const eMeta = WEAPON_ELEMENT_META[element];

  const level = Math.max(1, Math.round(options.playerLevel));
  const levelScale = 1 + (level - 1) * 0.085;
  const rollJitter = () => 0.88 + rng() * 0.24;

  let pellets = aMeta.pellets;
  if (archetype === 'shotgun') {
    pellets = 4 + Math.floor(rng() * 4); // 4..7 pellets
    if (manufacturer === 'kodiak') pellets += 1;
  }

  let damage = aMeta.baseDamage * rMeta.damageMult * mMeta.damageMult * levelScale * rollJitter();
  if (element === 'incendiary') damage *= 1.12;
  if (element === 'quantum') damage *= 1.08;

  const fireCooldown = Math.max(
    0.095,
    Math.round((aMeta.baseCooldown / (mMeta.fireRateMult * (0.92 + rng() * 0.16))) * 1000) / 1000,
  );
  const projectileSpeed = Math.round(aMeta.baseSpeed * (0.92 + rng() * 0.2));
  const spread = Math.round(aMeta.baseSpread * (0.85 + rng() * 0.3) * 1000) / 1000;
  let splashRadius = aMeta.splashRadius;

  const baseCrit = archetype === 'sniper' ? 0.28 : 0.08;
  const critChance = Math.min(
    0.65,
    Math.round((baseCrit + mMeta.critBonus + (element === 'quantum' ? 0.14 : 0) + rng() * 0.06) * 100) / 100,
  );
  const critMult = archetype === 'sniper' ? 2.15 : 1.65;

  const maxDurability = Math.max(
    36,
    Math.round(aMeta.baseDurability * rMeta.durabilityMult * mMeta.durabilityMult * (0.9 + rng() * 0.22)),
  );
  let wearPerShot = 1;

  // Special perks on Epic & Legendary weapons
  let perkId: ProceduralWeapon['perkId'] = null;
  let perkTitle: string | null = null;
  let perkDesc: string | null = null;
  let flavorText: string | null = null;

  if (rarity === 'legendary' || (rarity === 'epic' && rng() < 0.65)) {
    const perk = pick(LEGENDARY_PERKS, rng);
    perkId = perk.id;
    perkTitle = perk.title;
    perkDesc = perk.desc;
    if (rarity === 'legendary') {
      flavorText = perk.flavor;
    }
    if (perkId === 'double_tap') {
      pellets += 1;
    } else if (perkId === 'crit_no_wear') {
      wearPerShot = 0.5;
    } else if (perkId === 'explosive_rounds') {
      splashRadius = Math.max(splashRadius, 3.2);
    } else if (perkId === 'overcharge') {
      damage *= 1.28;
    }
  }

  damage = Math.round(damage * 100) / 100;

  const adj = pick(PREFIX_ADJECTIVES[element], rng);
  const noun = pick(ARCHETYPE_NOUNS[archetype], rng);
  const code = pick(MODEL_CODES, rng);
  const name =
    options.source === 'starter'
      ? 'Pistola Polaris MK-I'
      : `${adj} ${noun} ${code}`;

  return {
    id: `wpn_${seed.toString(36)}_${Date.now().toString(36).slice(-4)}`,
    seed,
    name,
    manufacturer,
    archetype,
    rarity,
    element,
    level,
    damage,
    pellets,
    fireCooldown,
    projectileSpeed,
    spread,
    splashRadius,
    critChance,
    critMult,
    durability: maxDurability,
    maxDurability,
    wearPerShot,
    repairsUsed: 0,
    maxRepairs: MAX_WEAPON_REPAIRS,
    perkTitle,
    perkDesc,
    perkId,
    flavorText,
    foundPlanetId: options.planetId,
    foundPlanetName: planetName,
    foundAt: Date.now(),
    primaryColor: rMeta.color,
    boltColor: eMeta.color,
  };
}

export function computeWeaponDps(w: ProceduralWeapon): number {
  const expectedCritMult = 1 + w.critChance * (w.critMult - 1);
  const dps = (w.damage * w.pellets * expectedCritMult) / Math.max(0.08, w.fireCooldown);
  return Math.round(dps * 10) / 10;
}

export function getWeaponRepairCost(w: ProceduralWeapon): {
  titanium: number;
  crystal: number;
  titaniumBlock: typeof BlockId.TITANIUM_ORE;
  crystalBlock: typeof BlockId.ENERGY_CRYSTAL;
} {
  const rMeta = WEAPON_RARITY_META[w.rarity];
  const polarisDiscount = w.manufacturer === 'polaris' ? 0.75 : 1;
  return {
    titanium: Math.max(1, Math.round(rMeta.repairTitanium * polarisDiscount)),
    crystal: Math.max(1, Math.round(rMeta.repairCrystal * polarisDiscount)),
    titaniumBlock: BlockId.TITANIUM_ORE,
    crystalBlock: BlockId.ENERGY_CRYSTAL,
  };
}

export function getWeaponScrapYield(w: ProceduralWeapon): {
  titanium: number;
  crystal: number;
  credits: number;
} {
  const rMeta = WEAPON_RARITY_META[w.rarity];
  return {
    titanium: rMeta.scrapTitanium,
    crystal: rMeta.scrapCrystal,
    credits: rMeta.scrapCredits,
  };
}

export function getWeaponDurabilityPct(w: ProceduralWeapon): number {
  if (w.maxDurability <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((w.durability / w.maxDurability) * 100)));
}

export function sanitizeProceduralWeapon(raw: unknown): ProceduralWeapon | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.name !== 'string') return null;
  const maxDurability = Math.max(20, Math.min(400, Number(o.maxDurability) || 80));
  const durability = Math.max(0, Math.min(maxDurability, Number(o.durability) ?? maxDurability));
  const repairsUsed = Math.max(0, Math.min(MAX_WEAPON_REPAIRS, Math.trunc(Number(o.repairsUsed) || 0)));
  const rarity: WeaponRarity =
    o.rarity === 'uncommon' || o.rarity === 'rare' || o.rarity === 'epic' || o.rarity === 'legendary'
      ? o.rarity
      : 'common';
  const archetype: WeaponArchetype =
    o.archetype === 'smg' ||
    o.archetype === 'rifle' ||
    o.archetype === 'shotgun' ||
    o.archetype === 'sniper' ||
    o.archetype === 'launcher'
      ? o.archetype
      : 'pistol';
  const element: WeaponElement =
    o.element === 'incendiary' || o.element === 'shock' || o.element === 'cryo' || o.element === 'quantum'
      ? o.element
      : 'kinetic';
  const manufacturer: WeaponManufacturerId =
    o.manufacturer === 'valkyr' ||
    o.manufacturer === 'hypernova' ||
    o.manufacturer === 'kodiak' ||
    o.manufacturer === 'aether' ||
    o.manufacturer === 'zirax'
      ? o.manufacturer
      : 'polaris';

  return {
    id: o.id,
    seed: Number(o.seed) || 1,
    name: o.name.slice(0, 48),
    manufacturer,
    archetype,
    rarity,
    element,
    level: Math.max(1, Math.min(99, Math.trunc(Number(o.level) || 1))),
    damage: Math.max(0.2, Math.min(80, Number(o.damage) || 1.2)),
    pellets: Math.max(1, Math.min(10, Math.trunc(Number(o.pellets) || 1))),
    fireCooldown: Math.max(0.08, Math.min(2.5, Number(o.fireCooldown) || 0.28)),
    projectileSpeed: Math.max(18, Math.min(120, Number(o.projectileSpeed) || 40)),
    spread: Math.max(0, Math.min(0.25, Number(o.spread) || 0.015)),
    splashRadius: Math.max(0, Math.min(8, Number(o.splashRadius) || 0)),
    critChance: Math.max(0, Math.min(0.85, Number(o.critChance) || 0.08)),
    critMult: Math.max(1.2, Math.min(3.5, Number(o.critMult) || 1.65)),
    durability,
    maxDurability,
    wearPerShot: Math.max(0.25, Math.min(4, Number(o.wearPerShot) || 1)),
    repairsUsed,
    maxRepairs: MAX_WEAPON_REPAIRS,
    perkTitle: typeof o.perkTitle === 'string' ? o.perkTitle : null,
    perkDesc: typeof o.perkDesc === 'string' ? o.perkDesc : null,
    perkId:
      o.perkId === 'double_tap' ||
      o.perkId === 'ammo_recycle' ||
      o.perkId === 'crit_no_wear' ||
      o.perkId === 'explosive_rounds' ||
      o.perkId === 'overcharge'
        ? o.perkId
        : null,
    flavorText: typeof o.flavorText === 'string' ? o.flavorText : null,
    foundPlanetId: typeof o.foundPlanetId === 'string' ? o.foundPlanetId : 'kepler',
    foundPlanetName: typeof o.foundPlanetName === 'string' ? o.foundPlanetName : 'Akua-442 (Kepler)',
    foundAt: Number(o.foundAt) || Date.now(),
    primaryColor: typeof o.primaryColor === 'string' ? o.primaryColor : WEAPON_RARITY_META[rarity].color,
    boltColor: typeof o.boltColor === 'string' ? o.boltColor : WEAPON_ELEMENT_META[element].color,
  };
}

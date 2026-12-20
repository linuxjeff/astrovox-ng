import * as THREE from 'three';
import { ATLAS_COLS, ATLAS_ROWS } from './textures';
import {
  BIOMES,
  BiomeConfig,
  BiomeId,
  BLOCK_DEFS,
  BlockId,
  BlockIdValue,
  BlueprintItem,
  DungeonDefinition,
  getPlanetDungeonsAround,
  NearbyBuildableShip,
  PLANET_VILLAGES,
  PLANETS,
  PlanetConfig,
  PlanetId,
  SHIP_CLASS_SPECS,
  SHIP_PART_BLOCKS,
  ShipClass,
  ShipVoxel,
} from './types';

export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 80;

// Compact deterministic hash noise (fast on mobile & older CPUs)
function hash2(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const zf = smoothstep(z - zi);

  const a = hash2(xi, zi, seed);
  const b = hash2(xi + 1, zi, seed);
  const c = hash2(xi, zi + 1, seed);
  const d = hash2(xi + 1, zi + 1, seed);

  const u = a + (b - a) * xf;
  const v = c + (d - c) * xf;
  return u + (v - u) * zf;
}

function fbm2D(x: number, z: number, seed: number): number {
  return (
    valueNoise2D(x * 0.032, z * 0.032, seed) * 0.6 +
    valueNoise2D(x * 0.075, z * 0.075, seed + 17) * 0.28 +
    valueNoise2D(x * 0.16, z * 0.16, seed + 43) * 0.12
  );
}

function hash3(x: number, y: number, z: number, seed: number): number {
  let n =
    Math.imul(x, 374761393) +
    Math.imul(y, 1274126177) +
    Math.imul(z, 668265263) +
    Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const yf = smoothstep(y - yi);
  const zf = smoothstep(z - zi);

  const c000 = hash3(xi, yi, zi, seed);
  const c100 = hash3(xi + 1, yi, zi, seed);
  const c010 = hash3(xi, yi + 1, zi, seed);
  const c110 = hash3(xi + 1, yi + 1, zi, seed);
  const c001 = hash3(xi, yi, zi + 1, seed);
  const c101 = hash3(xi + 1, yi, zi + 1, seed);
  const c011 = hash3(xi, yi + 1, zi + 1, seed);
  const c111 = hash3(xi + 1, yi + 1, zi + 1, seed);

  const x00 = c000 + (c100 - c000) * xf;
  const x10 = c010 + (c110 - c010) * xf;
  const x01 = c001 + (c101 - c001) * xf;
  const x11 = c011 + (c111 - c011) * xf;

  const y0 = x00 + (x10 - x00) * yf;
  const y1 = x01 + (x11 - x01) * yf;
  return y0 + (y1 - y0) * zf;
}

export interface ChunkData {
  cx: number;
  cz: number;
  voxels: Uint8Array;
  /** Minecraft-style water fluid metadata: 0=none, 1..7=flowing, 8=source, 9=falling column */
  waterMeta: Uint8Array;
  opaqueMesh: THREE.Mesh | null;
  transparentMesh: THREE.Mesh | null;
  waterMesh: THREE.Mesh | null;
  dirty: boolean;
}

export interface VoxelHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  blockId: BlockIdValue;
  distance: number;
}

export interface ScannedShipStructure {
  coreX: number;
  coreY: number;
  coreZ: number;
  shipClass: ShipClass;
  worldPositions: Array<{ x: number; y: number; z: number; block: BlockIdValue }>;
  voxels: ShipVoxel[];
  thrusterCount: number;
  jumpDriveCount: number;
  cargoPodCount: number;
  hasO2Gen: boolean;
  hasSolar: boolean;
  hasCraftingBench: boolean;
  hasHydroponics: boolean;
  hasDoor: boolean;
  solarCount: number;
  coalGenCount: number;
  fissionCount: number;
  fusionCount: number;
  interiorWalkableCount: number;
  cargoCapacity: number;
  minThrusters: number;
  readyToMount: boolean;
}

export interface ScannedBlueprintStructure {
  blocks: BlueprintItem[];
  cost: Array<{ id: BlockIdValue; count: number }>;
  blockCount: number;
  shipClass?: ShipClass;
}

export interface DungeonLayout {
  id: string;
  centerX: number;
  centerZ: number;
  floorY: number;
  entranceX: number;
  entranceY: number;
  entranceZ: number;
  vaultX: number;
  vaultY: number;
  vaultZ: number;
}

interface FaceSpec {
  dir: [number, number, number];
  corners: [number, number, number][];
  tileSlot: 0 | 1 | 2; // top, side, bottom
  shade: number;
}

const FACES: FaceSpec[] = [
  // +Y Top
  {
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    tileSlot: 0,
    shade: 1.0,
  },
  // -Y Bottom
  {
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    tileSlot: 2,
    shade: 0.56,
  },
  // +X East
  {
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    tileSlot: 1,
    shade: 0.84,
  },
  // -X West
  {
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    tileSlot: 1,
    shade: 0.78,
  },
  // +Z South
  {
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    tileSlot: 1,
    shade: 0.9,
  },
  // -Z North
  {
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    tileSlot: 1,
    shade: 0.72,
  },
];

const UV_PAD = 0.004;

export class VoxelWorld {
  public planetId: PlanetId;
  public planet: PlanetConfig;
  public group: THREE.Group;
  private chunks = new Map<string, ChunkData>();
  private overrides = new Map<string, number>();
  private overridesByChunk = new Map<string, Map<string, number>>();
  private opaqueMaterial: THREE.MeshStandardMaterial;
  private transparentMaterial: THREE.MeshStandardMaterial;
  private waterMaterial: THREE.MeshStandardMaterial;
  private castShadows = true;
  /** Incremental Minecraft-style water simulation queue & tick timer */
  private waterQueue = new Set<string>();
  private waterTickAcc = 0;

  /** Cached positions of active functional blocks for fast survival & ship checks */
  public o2Generators = new Set<string>();
  public solarPanels = new Set<string>();
  public lamps = new Set<string>();
  public hoverCores = new Set<string>();
  public cockpits = new Set<string>();
  public largeCores = new Set<string>();
  public thrusters = new Set<string>();
  public jumpDrives = new Set<string>();
  public cargoPods = new Set<string>();
  public hydroponics = new Set<string>();
  public craftingBenches = new Set<string>();
  public storageCrates = new Set<string>();
  public waterPumps = new Set<string>();
  public windTurbines = new Set<string>();
  public coalGenerators = new Set<string>();
  public fissionReactors = new Set<string>();
  public fusionReactors = new Set<string>();
  public shipDoors = new Set<string>();
  public sprinklers = new Set<string>();
  public iridiumSprinklers = new Set<string>();
  public scarecrows = new Set<string>();
  public shippingBins = new Set<string>();
  public artisanKegs = new Set<string>();
  public cpuExtendersT2 = new Set<string>();
  public cpuExtendersT3 = new Set<string>();
  public cpuExtendersT4 = new Set<string>();
  public powerCapacitors = new Set<string>();
  public cargoExtenders = new Set<string>();
  public cloneChambers = new Set<string>();

  constructor(
    planetId: PlanetId,
    opaqueMaterial: THREE.MeshStandardMaterial,
    transparentMaterial: THREE.MeshStandardMaterial,
    waterMaterial: THREE.MeshStandardMaterial,
    castShadows: boolean,
  ) {
    this.planetId = planetId;
    this.planet = PLANETS[planetId];
    this.opaqueMaterial = opaqueMaterial;
    this.transparentMaterial = transparentMaterial;
    this.waterMaterial = waterMaterial;
    this.castShadows = castShadows;
    this.group = new THREE.Group();
    this.group.name = 'voxel-world';
  }

  public setShadowsEnabled(enabled: boolean) {
    this.castShadows = enabled;
    for (const chunk of this.chunks.values()) {
      if (chunk.opaqueMesh) {
        chunk.opaqueMesh.castShadow = enabled;
        chunk.opaqueMesh.receiveShadow = enabled;
      }
    }
  }

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private blockIndex(lx: number, y: number, lz: number): number {
    return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  }

  /** Sample macro planetary biome with smooth transition factor for height & tint blending */
  private sampleBiomeField(wx: number, wz: number): {
    primary: BiomeConfig;
    secondary: BiomeConfig;
    blend: number;
  } {
    const list = this.planet.biomes;
    const count = list.length;
    if (count <= 1) {
      const only = BIOMES[list[0] ?? 'plains'];
      return { primary: only, secondary: only, blend: 0 };
    }
    const seed = this.planet.seed;
    // Smooth warped climate field so each biome spans ~75-130 blocks cleanly
    const warpX = (valueNoise2D(wx * 0.011, wz * 0.011, seed + 2201) - 0.5) * 26;
    const warpZ = (valueNoise2D(wx * 0.011, wz * 0.011, seed + 2237) - 0.5) * 26;
    const raw = valueNoise2D((wx + warpX) * 0.0068, (wz + warpZ) * 0.0068, seed + 2293);
    const scaled = Math.max(0, Math.min(count - 1.0001, raw * count));
    const idx0 = Math.floor(scaled);
    const idx1 = Math.min(count - 1, idx0 + 1);
    const frac = scaled - idx0;
    // Concentrate blending near borders so biome cores feel distinct and transitions remain smooth
    const blend = smoothstep(Math.max(0, Math.min(1, (frac - 0.28) / 0.44)));
    return {
      primary: BIOMES[list[idx0] as BiomeId],
      secondary: BIOMES[list[idx1] as BiomeId],
      blend,
    };
  }

  public getBiomeAt(wx: number, wz: number): BiomeConfig {
    const sample = this.sampleBiomeField(wx, wz);
    return sample.blend >= 0.5 ? sample.secondary : sample.primary;
  }

  public getBiomeSurfaceTint(wx: number, wz: number): [number, number, number] {
    const { primary, secondary, blend } = this.sampleBiomeField(wx, wz);
    const pt = this.planet.surfaceTint;
    const bR = primary.surfaceTint[0] * (1 - blend) + secondary.surfaceTint[0] * blend;
    const bG = primary.surfaceTint[1] * (1 - blend) + secondary.surfaceTint[1] * blend;
    const bB = primary.surfaceTint[2] * (1 - blend) + secondary.surfaceTint[2] * blend;
    return [
      Math.min(1.25, pt[0] * 0.52 + bR * 0.52),
      Math.min(1.25, pt[1] * 0.52 + bG * 0.52),
      Math.min(1.25, pt[2] * 0.52 + bB * 0.52),
    ];
  }

  private getCraterInfo(wx: number, wz: number): { cx: number; cz: number; radius: number; dist: number } | null {
    const cellSize = 36;
    const cellX = Math.floor(wx / cellSize);
    const cellZ = Math.floor(wz / cellSize);
    const craterSeed = hash2(cellX, cellZ, this.planet.seed + 911);
    if (craterSeed <= 0.62) return null;
    const cx = (cellX + 0.22 + hash2(cellX, cellZ, this.planet.seed + 19) * 0.56) * cellSize;
    const cz = (cellZ + 0.22 + hash2(cellX, cellZ, this.planet.seed + 37) * 0.56) * cellSize;
    if (Math.hypot(cx - 4, cz - 4) <= 22) return null;
    const radius = 6.2 + (craterSeed - 0.62) * 18.0;
    const dist = Math.hypot(wx - cx, wz - cz);
    if (dist > radius * 1.32) return null;
    return { cx, cz, radius, dist };
  }

  public getTerrainHeight(wx: number, wz: number): number {
    const seed = this.planet.seed;
    const distFromSpawn = Math.hypot(wx - 4, wz - 4);
    const baseHeight = 14;

    const { primary, secondary, blend } = this.sampleBiomeField(wx, wz);
    const biomeHeightOffset = primary.heightOffset * (1 - blend) + secondary.heightOffset * blend;
    const biomeRoughness = primary.roughnessMult * (1 - blend) + secondary.roughnessMult * blend;

    // Multi-scale realistic planetary geology: sweeping continents + ridged mountains + rolling valleys
    const continental = valueNoise2D(wx * 0.0046, wz * 0.0046, seed + 101);
    const mediumHills = fbm2D(wx * 0.62, wz * 0.62, seed);
    const ridgeRaw = valueNoise2D(wx * 0.0155, wz * 0.0155, seed + 307);
    const ridge = Math.pow(1 - Math.abs(ridgeRaw * 2 - 1), 2.15);
    const detail = valueNoise2D(wx * 0.085, wz * 0.085, seed + 613);

    // Mountain amplitude scales smoothly with continental elevation & biome roughness
    const mountainMask = smoothstep(Math.max(0, Math.min(1, (continental - 0.34) / 0.44)));
    let h =
      baseHeight +
      biomeHeightOffset +
      (continental - 0.46) * 14 * biomeRoughness +
      (mediumHills - 0.5) * 9.0 * biomeRoughness +
      ridge * mountainMask * 19.5 * biomeRoughness +
      (detail - 0.5) * 2.1;

    // Terraced mesa / canyon carving inside Canyon biomes & low continental basins
    const isCanyon = primary.id === 'canyon' || secondary.id === 'canyon';
    if (isCanyon) {
      const canyonWeight =
        (primary.id === 'canyon' ? 1 - blend : 0) + (secondary.id === 'canyon' ? blend : 0);
      const gorgeRaw = Math.abs(valueNoise2D(wx * 0.022, wz * 0.022, seed + 1451) * 2 - 1);
      if (gorgeRaw < 0.24) {
        const carve = smoothstep((0.24 - gorgeRaw) / 0.24);
        h -= carve * 7.2 * canyonWeight;
      }
    } else if (continental < 0.32) {
      const basin = smoothstep((0.32 - continental) / 0.32);
      h -= basin * 3.8;
    }

    // Realistic planetary impact craters with concave bowl and raised ejecta rim
    const crater = this.getCraterInfo(wx, wz);
    if (crater) {
      const norm = crater.dist / crater.radius;
      if (norm < 1) {
        h -= (1 - norm * norm) * Math.min(6.2, crater.radius * 0.55);
      } else {
        const rim = Math.sin(((norm - 1) / 0.32) * Math.PI);
        h += rim * 2.15;
      }
    }

    // Gentle crash-landing impact basin around (4, 4) — always kept above planetary seaLevel
    const seaLevel = this.planet.seaLevel;
    if (distFromSpawn < 15) {
      const blendSpawn = smoothstep(Math.max(0, (distFromSpawn - 4.8) / 10.2));
      const minDry = seaLevel > 0 ? Math.max(11, seaLevel + 1) : 11;
      const crashFloor = distFromSpawn < 3.6 ? Math.max(10, minDry - 1) : minDry;
      h = crashFloor * (1 - blendSpawn) + h * blendSpawn;
    }

    // Keep the starter planetary village comfortably above sea level on oceanic worlds
    if (seaLevel > 0) {
      const starterVillage = PLANET_VILLAGES[this.planetId];
      const distVillage = Math.hypot(wx - starterVillage.x, wz - starterVillage.z);
      if (distVillage < 18) {
        const vBlend = smoothstep(Math.max(0, (distVillage - 9) / 9));
        const targetDry = Math.max(h, seaLevel + 1.5);
        h = targetDry * (1 - vBlend) + h * vBlend;
      }
    }

    return Math.max(4, Math.min(48, Math.round(h)));
  }

  /** Fast deterministic 3D cave test: winding tunnels + deep domed caverns + natural cave mouths */
  private isCaveAir(
    wx: number,
    y: number,
    wz: number,
    surfaceY: number,
    caveDensity: number,
    allowSurfaceBreach: boolean,
  ): boolean {
    if (y <= 1) return false; // Unbreakable bedrock floor
    if (!allowSurfaceBreach && y >= surfaceY - 1) return false;
    if (y > surfaceY) return false;

    const seed = this.planet.seed;

    // 1. Winding 3D spaghetti tunnel network (two-field intersection)
    const n1 = valueNoise3D(wx * 0.068, y * 0.095, wz * 0.068, seed + 5101) - 0.5;
    const n2 = valueNoise3D(wx * 0.068 + 19.3, y * 0.095 + 7.1, wz * 0.068 - 13.7, seed + 5209) - 0.5;
    const tunnelDistSq = n1 * n1 + n2 * n2;
    const tunnelRadiusSq = 0.0125 * caveDensity;
    if (tunnelDistSq < tunnelRadiusSq) {
      // Near surface only breach where natural hillside/canyon cave entrances occur
      if (y >= surfaceY - 2) {
        if (!allowSurfaceBreach) return false;
        const mouthField = valueNoise2D(wx * 0.024, wz * 0.024, seed + 5303);
        return mouthField > 0.62;
      }
      return true;
    }

    // 2. Deeper spacious underground caverns (cheese chambers)
    if (y >= 3 && y <= surfaceY - 4) {
      const chamber = valueNoise3D(wx * 0.044, y * 0.062, wz * 0.044, seed + 5417);
      const chamberThreshold = 0.775 - (caveDensity - 1.0) * 0.045;
      if (chamber > chamberThreshold) return true;
    }

    return false;
  }

  public getDungeonLayout(def: DungeonDefinition): DungeonLayout {
    const hallSurfaceY = this.getTerrainHeight(def.x, def.z);
    const entSurfaceY = this.getTerrainHeight(def.x, def.z + 14);
    const floorY = Math.max(2, Math.min(hallSurfaceY, entSurfaceY) - 6);
    const entranceY = Math.min(floorY + 8, Math.max(floorY + 2, entSurfaceY));
    return {
      id: def.id,
      centerX: def.x,
      centerZ: def.z,
      floorY,
      entranceX: def.x,
      entranceY,
      entranceZ: def.z + 14,
      vaultX: def.x,
      vaultY: floorY + 1,
      vaultZ: def.z - 9,
    };
  }

  private carveDungeonsInChunk(
    cx: number,
    cz: number,
    setLocal: (lx: number, y: number, lz: number, id: number) => void,
  ) {
    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;
    const dungeons = getPlanetDungeonsAround(this.planetId, baseWx + 8, baseWz + 8, 1);
    if (dungeons.length === 0) return;

    for (const def of dungeons) {
      // Quick AABB rejection against dungeon footprint (dx in [-8, 8], dz in [-12, 18])
      if (
        baseWx + CHUNK_SIZE - 1 < def.x - 8 ||
        baseWx > def.x + 8 ||
        baseWz + CHUNK_SIZE - 1 < def.z - 12 ||
        baseWz > def.z + 18
      ) {
        continue;
      }

      const layout = this.getDungeonLayout(def);
      const { floorY, entranceY } = layout;

      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = baseWx + lx;
        const dx = wx - def.x;
        if (dx < -8 || dx > 8) continue;

        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          const wz = baseWz + lz;
          const dz = wz - def.z;
          if (dz < -12 || dz > 18) continue;

          // 1. Main Guardian Hall: dx in [-7, 7], dz in [-6, 6]
          if (Math.abs(dx) <= 7 && Math.abs(dz) <= 6) {
            const isOuterWall = Math.abs(dx) === 7 || Math.abs(dz) === 6;
            const isSouthArch = dz === 6 && Math.abs(dx) <= 1;
            const isNorthArch = dz === -6 && Math.abs(dx) <= 1;

            // Reinforced floor & subfloor
            setLocal(lx, floorY - 1, lz, BlockId.ALIEN_ROCK);
            setLocal(lx, floorY, lz, (dx + dz) % 2 === 0 ? BlockId.BASE_HULL : BlockId.ALIEN_ROCK);

            // Ceiling
            setLocal(lx, floorY + 6, lz, BlockId.BASE_HULL);
            setLocal(lx, floorY + 7, lz, BlockId.ALIEN_ROCK);

            for (let y = floorY + 1; y <= floorY + 5; y++) {
              if (isOuterWall) {
                if ((isSouthArch || isNorthArch) && y <= floorY + 4) {
                  setLocal(lx, y, lz, BlockId.AIR);
                } else if (Math.abs(dx) === 7 && dz === 0 && y === floorY + 2) {
                  setLocal(lx, y, lz, BlockId.ENERGY_CRYSTAL);
                } else {
                  setLocal(lx, y, lz, y === floorY + 1 || y === floorY + 5 ? BlockId.BASE_HULL : BlockId.ALIEN_ROCK);
                }
              } else {
                // Interior columns with warm wall sconces
                const isPillar = Math.abs(dx) === 3 && Math.abs(dz) === 2;
                if (isPillar) {
                  setLocal(lx, y, lz, y === floorY + 3 ? BlockId.BASE_LAMP : BlockId.BASE_HULL);
                } else {
                  setLocal(lx, y, lz, BlockId.AIR);
                }
              }
            }
            continue;
          }

          // 2. Vault Reliquary Chamber: dx in [-4, 4], dz in [-12, -7]
          if (Math.abs(dx) <= 4 && dz >= -12 && dz <= -7) {
            const isVaultWall = Math.abs(dx) === 4 || dz === -12;
            setLocal(lx, floorY - 1, lz, BlockId.ALIEN_ROCK);
            setLocal(lx, floorY, lz, Math.abs(dx) <= 1 && dz >= -10 && dz <= -8 ? BlockId.GOLD_ORE : BlockId.BASE_HULL);
            setLocal(lx, floorY + 5, lz, BlockId.BASE_HULL);
            setLocal(lx, floorY + 6, lz, BlockId.ALIEN_ROCK);

            for (let y = floorY + 1; y <= floorY + 4; y++) {
              if (isVaultWall) {
                if ((Math.abs(dx) === 4 && dz === -9 && y === floorY + 2) || (dx === 0 && dz === -12 && y === floorY + 3)) {
                  setLocal(lx, y, lz, BlockId.BASE_LAMP);
                } else {
                  setLocal(lx, y, lz, BlockId.BASE_HULL);
                }
              } else {
                setLocal(lx, y, lz, BlockId.AIR);
              }
            }
            continue;
          }

          // 3. Walkable Descending Staircase Tunnel: dx in [-2, 2], dz in [7, 13]
          if (Math.abs(dx) <= 2 && dz >= 7 && dz <= 13) {
            const stepIndex = dz - 6; // 1..7
            const stepY = Math.min(entranceY, floorY + stepIndex);
            const isSideWall = Math.abs(dx) === 2;

            // Fill solid foundation under staircase so no gaps appear
            for (let y = Math.max(1, floorY - 1); y <= stepY; y++) {
              setLocal(lx, y, lz, y === stepY && !isSideWall ? BlockId.BASE_HULL : BlockId.ALIEN_ROCK);
            }

            if (isSideWall) {
              for (let y = stepY + 1; y <= stepY + 5; y++) {
                setLocal(lx, y, lz, dz === 10 && y === stepY + 2 ? BlockId.BASE_LAMP : BlockId.BASE_HULL);
              }
            } else {
              for (let y = stepY + 1; y <= stepY + 4; y++) {
                setLocal(lx, y, lz, BlockId.AIR);
              }
              if (dz <= 12) {
                setLocal(lx, stepY + 5, lz, BlockId.BASE_HULL);
              }
            }
            continue;
          }

          // 4. Surface Entrance Courtyard Pad: dx in [-2, 2], dz in [14, 17]
          if (Math.abs(dx) <= 2 && dz >= 14 && dz <= 17) {
            const localTerrain = this.getTerrainHeight(wx, wz);
            for (let y = Math.max(1, entranceY - 3); y <= entranceY; y++) {
              setLocal(lx, y, lz, y === entranceY ? BlockId.BASE_HULL : BlockId.ALIEN_ROCK);
            }
            const clearTop = Math.min(WORLD_HEIGHT - 2, Math.max(entranceY + 6, localTerrain + 3));
            for (let y = entranceY + 1; y <= clearTop; y++) {
              setLocal(lx, y, lz, BlockId.AIR);
            }
          }
        }
      }
    }
  }

  private generateChunk(cx: number, cz: number): ChunkData {
    const voxels = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
    const waterMeta = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;
    const seed = this.planet.seed;

    const setLocal = (lx: number, y: number, lz: number, id: number) => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= WORLD_HEIGHT) return;
      const idx = this.blockIndex(lx, y, lz);
      voxels[idx] = id;
      waterMeta[idx] = id === BlockId.WATER ? 8 : 0;
    };

    // Precompute heightmap + 1-block border to detect realistic cliff slopes
    const heights = new Int16Array((CHUNK_SIZE + 2) * (CHUNK_SIZE + 2));
    for (let lz = -1; lz <= CHUNK_SIZE; lz++) {
      for (let lx = -1; lx <= CHUNK_SIZE; lx++) {
        heights[(lz + 1) * (CHUNK_SIZE + 2) + (lx + 1)] = this.getTerrainHeight(baseWx + lx, baseWz + lz);
      }
    }
    const hAt = (lx: number, lz: number) => heights[(lz + 1) * (CHUNK_SIZE + 2) + (lx + 1)];

    const starterVillage = PLANET_VILLAGES[this.planetId];

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseWx + lx;
        const wz = baseWz + lz;
        const surfaceY = hAt(lx, lz);
        const biome = this.getBiomeAt(wx, wz);
        const slope = Math.max(
          Math.abs(surfaceY - hAt(lx - 1, lz)),
          Math.abs(surfaceY - hAt(lx + 1, lz)),
          Math.abs(surfaceY - hAt(lx, lz - 1)),
          Math.abs(surfaceY - hAt(lx, lz + 1)),
        );
        const isExposedCliff = slope >= 3 || surfaceY >= 33;
        const distSpawn = Math.hypot(wx - 4, wz - 4);
        const distStarterVillage = Math.hypot(wx - starterVillage.x, wz - starterVillage.z);
        const seaLevel = this.planet.seaLevel;
        const isSubmerged = seaLevel > 0 && surfaceY < seaLevel;
        const allowCaves = distSpawn > 14 && distStarterVillage > 14;
        const allowSurfaceBreach =
          allowCaves &&
          !isSubmerged &&
          surfaceY > seaLevel + 1 &&
          (biome.id === 'canyon' || biome.id === 'highlands' || slope >= 2 || surfaceY >= 16);

        let surfaceBreachedByCave = false;

        for (let y = 0; y <= surfaceY; y++) {
          // Keep at least a 2-block seabed crust under lakes/oceans so natural caves never create floating water ceilings
          const protectSeabed = isSubmerged && y >= surfaceY - 1;
          if (
            allowCaves &&
            !protectSeabed &&
            this.isCaveAir(wx, y, wz, surfaceY, biome.caveDensity, allowSurfaceBreach)
          ) {
            setLocal(lx, y, lz, BlockId.AIR);
            if (y === surfaceY) surfaceBreachedByCave = true;
            continue;
          }

          let block: number = BlockId.ALIEN_ROCK;
          if (y === surfaceY) {
            block = isExposedCliff ? BlockId.ALIEN_ROCK : BlockId.REGOLITH;
            if ((this.planetId === 'vespera' || this.planetId === 'solaris' || biome.magmaFloor) && surfaceY <= 10) {
              block = BlockId.MAGMA_ROCK;
            }
            if ((this.planetId === 'gliese' || this.planetId === 'nyx' || this.planetId === 'thalassa' || biome.id === 'glacier') && surfaceY <= 12) {
              block = BlockId.OXYGEN_ICE;
            }
          } else if (y >= surfaceY - (isExposedCliff ? 0 : 2)) {
            block = BlockId.REGOLITH;
          } else {
            const r = hash2(wx * 3 + y * 13, wz * 5 - y * 7, seed + 555);
            const goldBase = this.planetId === 'kronos' || this.planetId === 'solaris' ? 0.93 : 0.962;
            const goldThreshold = Math.max(0.89, goldBase - biome.goldBoost - (y <= 8 ? 0.015 : 0));
            const crystalBase =
              this.planetId === 'aether' || this.planetId === 'nyx' || this.planetId === 'thalassa' || biome.id === 'crystal_grove'
                ? 0.875
                : 0.915;
            const uraniumThreshold =
              y <= 11
                ? this.planetId === 'nyx' || this.planetId === 'kronos' || this.planetId === 'vespera'
                  ? 0.855
                  : 0.885
                : 1.1;
            if (r > goldThreshold) block = BlockId.GOLD_ORE;
            else if (r > crystalBase) block = BlockId.ENERGY_CRYSTAL;
            else if (r > uraniumThreshold) block = BlockId.URANIUM_ORE;
            else if (r > 0.835) block = BlockId.TITANIUM_ORE;
            else if (r > 0.785 && y >= 5) block = BlockId.COAL_ORE;
            else if ((this.planetId === 'gliese' || this.planetId === 'nyx' || this.planetId === 'thalassa' || biome.id === 'glacier') && r > 0.74) {
              block = BlockId.OXYGEN_ICE;
            } else if ((biome.magmaFloor || this.planetId === 'vespera' || this.planetId === 'solaris') && y <= 5 && r > 0.7) {
              block = BlockId.MAGMA_ROCK;
            }
          }
          setLocal(lx, y, lz, block);
        }

        // Enrich exposed cave ceilings & floors with bioluminescent crystals, magma fissures, or ice stalagmites
        if (allowCaves) {
          for (let y = 2; y <= surfaceY - 2; y++) {
            const cur = voxels[this.blockIndex(lx, y, lz)];
            if (cur === BlockId.AIR) continue;
            const above = voxels[this.blockIndex(lx, y + 1, lz)];
            const below = voxels[this.blockIndex(lx, y - 1, lz)];
            if (above === BlockId.AIR) {
              // Cave floor
              const floorRoll = hash3(wx, y, wz, seed + 6101);
              if ((biome.magmaFloor || this.planetId === 'vespera' || this.planetId === 'solaris') && y <= 6 && floorRoll > 0.78) {
                setLocal(lx, y, lz, BlockId.MAGMA_ROCK);
              } else if ((biome.id === 'glacier' || this.planetId === 'gliese' || this.planetId === 'thalassa') && floorRoll > 0.82) {
                setLocal(lx, y, lz, BlockId.OXYGEN_ICE);
              } else if (floorRoll > 0.945) {
                setLocal(lx, y + 1, lz, BlockId.ENERGY_CRYSTAL);
              } else if (floorRoll < 0.032) {
                setLocal(lx, y, lz, y <= 8 ? BlockId.URANIUM_ORE : BlockId.COAL_ORE);
              } else if (floorRoll < 0.062) {
                setLocal(lx, y, lz, y <= 8 ? BlockId.GOLD_ORE : BlockId.TITANIUM_ORE);
              }
            } else if (below === BlockId.AIR) {
              // Cave ceiling: glowing crystals for natural underground sightlines
              const ceilRoll = hash3(wx, y, wz, seed + 6217);
              const crystalCeilThresh = biome.id === 'crystal_grove' || this.planetId === 'verdantia' ? 0.92 : 0.962;
              if (ceilRoll > crystalCeilThresh) {
                setLocal(lx, y, lz, BlockId.ENERGY_CRYSTAL);
              }
            }
          }
        }

        // Natural planetary water system: surface lakes/rivers/seas + subterranean cave pools
        if (isSubmerged) {
          for (let y = seaLevel; y >= 1; y--) {
            const cur = voxels[this.blockIndex(lx, y, lz)];
            if (y > surfaceY || cur === BlockId.AIR) {
              setLocal(lx, y, lz, BlockId.WATER);
            } else {
              break;
            }
          }
        }
        if (allowCaves && seaLevel >= 8) {
          const caveWaterCap = Math.min(5, seaLevel - 4);
          for (let y = 2; y <= Math.min(caveWaterCap, surfaceY - 3); y++) {
            if (voxels[this.blockIndex(lx, y, lz)] === BlockId.AIR) {
              setLocal(lx, y, lz, BlockId.WATER);
            }
          }
        }

        if (surfaceBreachedByCave) continue;

        // Grounded Crashed Meteorite Deposits nestled inside planetary craters (ZERO floating objects in sky!)
        const crater = this.getCraterInfo(wx, wz);
        if (crater && crater.dist < 2.65) {
          const coreHeight = Math.max(1, Math.round(2.6 - crater.dist));
          for (let my = 0; my < coreHeight; my++) {
            const ty = surfaceY + my;
            if (ty >= WORLD_HEIGHT - 2) continue;
            const oreRoll = hash2(wx * 11 + ty, wz * 13 - ty, seed + 4099);
            let blk: number = BlockId.ASTEROID_STONE;
            if (oreRoll > 0.86) blk = BlockId.GOLD_ORE;
            else if (oreRoll > 0.66) blk = BlockId.ENERGY_CRYSTAL;
            else if (oreRoll > 0.44) blk = BlockId.TITANIUM_ORE;
            else if (oreRoll > 0.34) blk = BlockId.OXYGEN_ICE;
            setLocal(lx, ty, lz, blk);
          }
          continue;
        }

        // Grounded natural surface biome flora (food), ice (water), crystal spires & ore boulders (skip underwater)
        if (!isSubmerged && distSpawn > 9 && slope <= 2) {
          const featureRoll = hash2(wx, wz, seed + 888);
          const crystalCut = 1 - biome.crystalChance;
          if (featureRoll > crystalCut && surfaceY < 36) {
            const spireHeight = 2 + Math.floor(hash2(wx, wz, seed + 889) * (biome.id === 'crystal_grove' ? 3 : 2));
            const spireBlock =
              biome.id === 'glacier' || this.planetId === 'gliese'
                ? BlockId.OXYGEN_ICE
                : (biome.magmaFloor || this.planetId === 'vespera' || this.planetId === 'kronos' || this.planetId === 'solaris') &&
                    featureRoll > crystalCut + biome.crystalChance * 0.55
                  ? BlockId.GOLD_ORE
                  : BlockId.ENERGY_CRYSTAL;
            for (let sy = 1; sy <= spireHeight; sy++) {
              setLocal(lx, surfaceY + sy, lz, spireBlock);
            }
          } else if (featureRoll < 0.016 && surfaceY < 34) {
            setLocal(lx, surfaceY + 1, lz, biome.id === 'highlands' || biome.id === 'canyon' ? BlockId.GOLD_ORE : BlockId.TITANIUM_ORE);
          } else if (featureRoll >= 0.016 && featureRoll < 0.016 + biome.floraChance && surfaceY < 32) {
            setLocal(lx, surfaceY + 1, lz, BlockId.ALIEN_FLORA);
            if (biome.id === 'spore_forest' && hash2(wx, wz, seed + 899) > 0.62) {
              setLocal(lx, surfaceY + 2, lz, BlockId.ALIEN_FLORA);
            }
          } else if (
            featureRoll >= 0.016 + biome.floraChance &&
            featureRoll < 0.016 + biome.floraChance + biome.iceChance &&
            surfaceY < 32
          ) {
            setLocal(lx, surfaceY + 1, lz, BlockId.OXYGEN_ICE);
          }
        }
      }
    }

    // Raw Crash-Site Impact Crater in chunk (0,0) — zero pre-built base or ship blocks!
    if (cx === 0 && cz === 0) {
      for (let x = 1; x <= 7; x++) {
        for (let z = 1; z <= 7; z++) {
          const d = Math.hypot(x - 4, z - 4);
          if (d < 3.4) {
            setLocal(x, 10, z, BlockId.ALIEN_ROCK);
            for (let y = 11; y <= 15; y++) setLocal(x, y, z, BlockId.AIR);
          }
        }
      }
      // Natural grounded geological outcrops around crater rim
      const placeGrounded = (lx: number, lz: number, blk: number) => {
        const sy = hAt(lx, lz);
        setLocal(lx, sy + 1, lz, blk);
      };
      placeGrounded(1, 3, BlockId.ALIEN_ROCK);
      placeGrounded(1, 4, BlockId.ALIEN_ROCK);
      placeGrounded(2, 1, BlockId.TITANIUM_ORE);
      placeGrounded(3, 1, BlockId.TITANIUM_ORE);
      placeGrounded(7, 2, BlockId.ENERGY_CRYSTAL);
      placeGrounded(8, 5, BlockId.OXYGEN_ICE);
      placeGrounded(8, 6, BlockId.OXYGEN_ICE);
      placeGrounded(2, 8, BlockId.ALIEN_FLORA);
      placeGrounded(3, 9, BlockId.ALIEN_FLORA);
      placeGrounded(6, 8, BlockId.ALIEN_FLORA);
      placeGrounded(10, 3, BlockId.TITANIUM_ORE);
      placeGrounded(10, 4, BlockId.ENERGY_CRYSTAL);
      // Starter coal seam near spawn so players can build thermoelectric power early
      placeGrounded(5, 10, BlockId.COAL_ORE);
      placeGrounded(6, 10, BlockId.COAL_ORE);
      placeGrounded(5, 11, BlockId.COAL_ORE);
      // Grounded meteorite fragment near spawn for asteroid stone/ore discovery
      placeGrounded(12, 11, BlockId.ASTEROID_STONE);
      placeGrounded(13, 11, BlockId.ASTEROID_STONE);
      placeGrounded(12, 12, BlockId.TITANIUM_ORE);
    }

    // Carve deterministic underground dungeons for this planet before applying saved overrides
    this.carveDungeonsInChunk(cx, cz, setLocal);

    // Apply O(1) chunk-indexed saved/synced block overrides
    const waterOverrideCoords: Array<[number, number, number]> = [];
    const chunkOverrides = this.overridesByChunk.get(this.chunkKey(cx, cz));
    if (chunkOverrides) {
      for (const [key, blockId] of chunkOverrides) {
        const [oxStr, oyStr, ozStr] = key.split(',');
        const ox = Number(oxStr);
        const oy = Number(oyStr);
        const oz = Number(ozStr);
        const lx = ((ox % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((oz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        setLocal(lx, oy, lz, blockId);
        this.registerFunctionalBlock(ox, oy, oz, blockId);
        if (blockId === BlockId.WATER || blockId === BlockId.AIR) {
          waterOverrideCoords.push([ox, oy, oz]);
        }
      }
    }

    const chunk: ChunkData = {
      cx,
      cz,
      voxels,
      waterMeta,
      opaqueMesh: null,
      transparentMesh: null,
      waterMesh: null,
      dirty: true,
    };
    this.chunks.set(this.chunkKey(cx, cz), chunk);

    for (const [ox, oy, oz] of waterOverrideCoords) {
      this.enqueueWaterAround(ox, oy, oz);
    }

    // Wake up any unsupported/boundary water cells in this chunk (e.g. caves, dungeons, or legacy saves with air below/beside water)
    this.wakeUnstableWaterInChunk(chunk);

    return chunk;
  }

  private wakeUnstableWaterInChunk(chunk: ChunkData) {
    const baseWx = chunk.cx * CHUNK_SIZE;
    const baseWz = chunk.cz * CHUNK_SIZE;
    const voxels = chunk.voxels;
    for (let y = 1; y < WORLD_HEIGHT - 1; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          if (voxels[this.blockIndex(lx, y, lz)] !== BlockId.WATER) continue;
          const wx = baseWx + lx;
          const wz = baseWz + lz;
          // Water directly over AIR must always fall!
          if (voxels[this.blockIndex(lx, y - 1, lz)] === BlockId.AIR) {
            this.enqueueWaterCell(wx, y, wz);
            continue;
          }
          // Water horizontally adjacent to AIR inside loaded chunks must flow into it!
          if (
            (this.isChunkLoadedAt(wx + 1, wz) && this.getBlock(wx + 1, y, wz) === BlockId.AIR) ||
            (this.isChunkLoadedAt(wx - 1, wz) && this.getBlock(wx - 1, y, wz) === BlockId.AIR) ||
            (this.isChunkLoadedAt(wx, wz + 1) && this.getBlock(wx, y, wz + 1) === BlockId.AIR) ||
            (this.isChunkLoadedAt(wx, wz - 1) && this.getBlock(wx, y, wz - 1) === BlockId.AIR)
          ) {
            this.enqueueWaterCell(wx, y, wz);
          }
        }
      }
    }
  }

  private wakeBorderWaterBetweenChunks(cx: number, cz: number) {
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (!chunk) return;
    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;
    const voxels = chunk.voxels;
    for (let y = 1; y < WORLD_HEIGHT - 1; y++) {
      for (let i = 0; i < CHUNK_SIZE; i++) {
        const edges: Array<[number, number, number, number]> = [
          [0, i, -1, 0],
          [CHUNK_SIZE - 1, i, 1, 0],
          [i, 0, 0, -1],
          [i, CHUNK_SIZE - 1, 0, 1],
        ];
        for (const [lx, lz, dx, dz] of edges) {
          const cur = voxels[this.blockIndex(lx, y, lz)];
          const wx = baseWx + lx;
          const wz = baseWz + lz;
          const nx = wx + dx;
          const nz = wz + dz;
          if (!this.isChunkLoadedAt(nx, nz)) continue;
          const nb = this.getBlock(nx, y, nz);
          if (cur === BlockId.WATER && nb === BlockId.AIR) {
            this.enqueueWaterCell(wx, y, wz);
          } else if (cur === BlockId.AIR && nb === BlockId.WATER) {
            this.enqueueWaterCell(nx, y, nz);
          }
        }
      }
    }
  }

  private registerFunctionalBlock(x: number, y: number, z: number, blockId: number) {
    const key = `${x},${y},${z}`;
    this.o2Generators.delete(key);
    this.solarPanels.delete(key);
    this.lamps.delete(key);
    this.hoverCores.delete(key);
    this.cockpits.delete(key);
    this.largeCores.delete(key);
    this.thrusters.delete(key);
    this.jumpDrives.delete(key);
    this.cargoPods.delete(key);
    this.hydroponics.delete(key);
    this.craftingBenches.delete(key);
    this.storageCrates.delete(key);
    this.waterPumps.delete(key);
    this.windTurbines.delete(key);
    this.coalGenerators.delete(key);
    this.fissionReactors.delete(key);
    this.fusionReactors.delete(key);
    this.shipDoors.delete(key);
    this.sprinklers.delete(key);
    this.iridiumSprinklers.delete(key);
    this.scarecrows.delete(key);
    this.shippingBins.delete(key);
    this.artisanKegs.delete(key);
    this.cpuExtendersT2.delete(key);
    this.cpuExtendersT3.delete(key);
    this.cpuExtendersT4.delete(key);
    this.powerCapacitors.delete(key);
    this.cargoExtenders.delete(key);
    this.cloneChambers.delete(key);

    if (blockId === BlockId.O2_GENERATOR) this.o2Generators.add(key);
    else if (blockId === BlockId.SOLAR_PANEL) this.solarPanels.add(key);
    else if (blockId === BlockId.BASE_LAMP) this.lamps.add(key);
    else if (blockId === BlockId.HOVER_CORE) this.hoverCores.add(key);
    else if (blockId === BlockId.SHIP_COCKPIT) this.cockpits.add(key);
    else if (blockId === BlockId.SHIP_CORE_LARGE) this.largeCores.add(key);
    else if (blockId === BlockId.SHIP_THRUSTER) this.thrusters.add(key);
    else if (blockId === BlockId.JUMP_DRIVE) this.jumpDrives.add(key);
    else if (blockId === BlockId.CARGO_POD) this.cargoPods.add(key);
    else if (blockId === BlockId.HYDROPONICS) this.hydroponics.add(key);
    else if (blockId === BlockId.CRAFTING_BENCH) this.craftingBenches.add(key);
    else if (blockId === BlockId.STORAGE_CRATE) this.storageCrates.add(key);
    else if (blockId === BlockId.WATER_PUMP) this.waterPumps.add(key);
    else if (blockId === BlockId.WIND_TURBINE) this.windTurbines.add(key);
    else if (blockId === BlockId.COAL_GENERATOR) this.coalGenerators.add(key);
    else if (blockId === BlockId.FISSION_REACTOR) this.fissionReactors.add(key);
    else if (blockId === BlockId.FUSION_REACTOR) this.fusionReactors.add(key);
    else if (blockId === BlockId.SHIP_DOOR) this.shipDoors.add(key);
    else if (blockId === BlockId.SPRINKLER) this.sprinklers.add(key);
    else if (blockId === BlockId.IRIDIUM_SPRINKLER) this.iridiumSprinklers.add(key);
    else if (blockId === BlockId.SCARECROW) this.scarecrows.add(key);
    else if (blockId === BlockId.SHIPPING_BIN) this.shippingBins.add(key);
    else if (blockId === BlockId.ARTISAN_KEG) this.artisanKegs.add(key);
    else if (blockId === BlockId.CPU_EXTENDER_T2) this.cpuExtendersT2.add(key);
    else if (blockId === BlockId.CPU_EXTENDER_T3) this.cpuExtendersT3.add(key);
    else if (blockId === BlockId.CPU_EXTENDER_T4) this.cpuExtendersT4.add(key);
    else if (blockId === BlockId.POWER_CAPACITOR) this.powerCapacitors.add(key);
    else if (blockId === BlockId.CARGO_EXTENDER) this.cargoExtenders.add(key);
    else if (blockId === BlockId.CLONE_CHAMBER) this.cloneChambers.add(key);
  }

  /** Flood-fill connected ship-compatible blocks starting from an HV Core, SV Cockpit, or CV Bridge Core */
  public scanModularShipFromCore(coreX: number, coreY: number, coreZ: number): ScannedShipStructure | null {
    const coreBlock = this.getBlock(coreX, coreY, coreZ);
    let shipClass: ShipClass | null = null;
    if (coreBlock === BlockId.HOVER_CORE) shipClass = 'hover';
    else if (coreBlock === BlockId.SHIP_COCKPIT) shipClass = 'small';
    else if (coreBlock === BlockId.SHIP_CORE_LARGE) shipClass = 'large';
    if (!shipClass) return null;

    const spec = SHIP_CLASS_SPECS[shipClass];
    const isOtherCore = (blk: number) =>
      (blk === BlockId.HOVER_CORE || blk === BlockId.SHIP_COCKPIT || blk === BlockId.SHIP_CORE_LARGE) &&
      blk !== coreBlock;
    const half = spec.buildHalfExtent;

    const visited = new Set<string>();
    const queue: Array<[number, number, number]> = [[coreX, coreY, coreZ]];
    visited.add(`${coreX},${coreY},${coreZ}`);

    const worldPositions: Array<{ x: number; y: number; z: number; block: BlockIdValue }> = [];
    const voxels: ShipVoxel[] = [];

    let thrusterCount = 0;
    let jumpDriveCount = 0;
    let cargoPodCount = 0;
    let cargoExtenderCount = 0;
    let hasO2Gen = false;
    let hasSolar = false;
    let hasCraftingBench = false;
    let hasHydroponics = false;
    let hasDoor = false;
    let solarCount = 0;
    let coalGenCount = 0;
    let fissionCount = 0;
    let fusionCount = 0;

    const dirs: Array<[number, number, number]> = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];

    while (queue.length > 0 && worldPositions.length < spec.maxBlocks) {
      const [cx, cy, cz] = queue.shift()!;
      const blk = this.getBlock(cx, cy, cz);
      if (!SHIP_PART_BLOCKS.has(blk)) continue;
      if ((cx !== coreX || cy !== coreY || cz !== coreZ) && isOtherCore(blk)) continue;

      worldPositions.push({ x: cx, y: cy, z: cz, block: blk });
      voxels.push({ dx: cx - coreX, dy: cy - coreY, dz: cz - coreZ, block: blk });

      if (blk === BlockId.SHIP_THRUSTER) thrusterCount++;
      else if (blk === BlockId.JUMP_DRIVE) jumpDriveCount++;
      else if (blk === BlockId.CARGO_POD) cargoPodCount++;
      else if (blk === BlockId.CARGO_EXTENDER) cargoExtenderCount++;
      else if (blk === BlockId.O2_GENERATOR) hasO2Gen = true;
      else if (blk === BlockId.SOLAR_PANEL) {
        hasSolar = true;
        solarCount++;
      } else if (blk === BlockId.CRAFTING_BENCH) hasCraftingBench = true;
      else if (blk === BlockId.HYDROPONICS) hasHydroponics = true;
      else if (blk === BlockId.SHIP_DOOR) hasDoor = true;
      else if (blk === BlockId.COAL_GENERATOR) coalGenCount++;
      else if (blk === BlockId.FISSION_REACTOR) fissionCount++;
      else if (blk === BlockId.FUSION_REACTOR) fusionCount++;

      for (const [dx, dy, dz] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        const nz = cz + dz;
        if (
          Math.abs(nx - coreX) > half ||
          Math.abs(ny - coreY) > half ||
          Math.abs(nz - coreZ) > half
        ) {
          continue;
        }
        const nKey = `${nx},${ny},${nz}`;
        if (visited.has(nKey)) continue;
        const nBlk = this.getBlock(nx, ny, nz);
        if (SHIP_PART_BLOCKS.has(nBlk) && !isOtherCore(nBlk)) {
          visited.add(nKey);
          queue.push([nx, ny, nz]);
        }
      }
    }

    // Count walkable interior floor cells (solid floor block beneath 2 vertical non-solid cells inside ship bounds)
    let interiorWalkableCount = 0;
    const voxMap = new Map<string, number>();
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const v of voxels) {
      voxMap.set(`${v.dx},${v.dy},${v.dz}`, v.block);
      if (v.dx < minX) minX = v.dx;
      if (v.dx > maxX) maxX = v.dx;
      if (v.dy < minY) minY = v.dy;
      if (v.dy > maxY) maxY = v.dy;
      if (v.dz < minZ) minZ = v.dz;
      if (v.dz > maxZ) maxZ = v.dz;
    }
    const isSolidShipCell = (dx: number, dy: number, dz: number) => {
      const b = voxMap.get(`${dx},${dy},${dz}`);
      return b !== undefined && (BLOCK_DEFS[b]?.solid ?? false);
    };
    for (const v of voxels) {
      if (!(BLOCK_DEFS[v.block]?.solid ?? false)) continue;
      if (v.dx <= minX || v.dx >= maxX || v.dz <= minZ || v.dz >= maxZ) continue;
      if (!isSolidShipCell(v.dx, v.dy + 1, v.dz) && !isSolidShipCell(v.dx, v.dy + 2, v.dz)) {
        // Check if covered by roof or surrounded on at least 2 sides
        let hasRoof = false;
        for (let ry = v.dy + 3; ry <= maxY; ry++) {
          if (voxMap.has(`${v.dx},${ry},${v.dz}`)) {
            hasRoof = true;
            break;
          }
        }
        if (hasRoof) interiorWalkableCount++;
      }
    }

    const cargoCapacity = spec.baseCargo + cargoPodCount * spec.cargoPerPod + cargoExtenderCount * 35;
    return {
      coreX,
      coreY,
      coreZ,
      shipClass,
      worldPositions,
      voxels,
      thrusterCount,
      jumpDriveCount,
      cargoPodCount,
      hasO2Gen,
      hasSolar,
      hasCraftingBench,
      hasHydroponics,
      hasDoor,
      solarCount,
      coalGenCount,
      fissionCount,
      fusionCount,
      interiorWalkableCount,
      cargoCapacity,
      minThrusters: spec.minThrusters,
      readyToMount: thrusterCount >= spec.minThrusters,
    };
  }

  /** Locate the nearest unmounted voxel ship core (Small Cockpit or Large Bridge) within range */
  public findNearestBuildableShip(
    px: number,
    py: number,
    pz: number,
    maxDist = 8.5,
  ): NearbyBuildableShip | null {
    let bestCore: { x: number; y: number; z: number; distSq: number } | null = null;
    const maxSq = maxDist * maxDist;

    for (const set of [this.hoverCores, this.cockpits, this.largeCores]) {
      for (const key of set) {
        const [bx, by, bz] = key.split(',').map(Number);
        const dx = bx + 0.5 - px;
        const dy = by + 0.5 - py;
        const dz = bz + 0.5 - pz;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq <= maxSq && (!bestCore || dSq < bestCore.distSq)) {
          bestCore = { x: bx, y: by, z: bz, distSq: dSq };
        }
      }
    }

    if (!bestCore) return null;

    const scanned = this.scanModularShipFromCore(bestCore.x, bestCore.y, bestCore.z);
    if (!scanned) return null;

    return {
      coreX: scanned.coreX,
      coreY: scanned.coreY,
      coreZ: scanned.coreZ,
      shipClass: scanned.shipClass,
      blockCount: scanned.voxels.length,
      thrusterCount: scanned.thrusterCount,
      minThrusters: scanned.minThrusters,
      jumpDriveCount: scanned.jumpDriveCount,
      cargoPodCount: scanned.cargoPodCount,
      cargoCapacity: scanned.cargoCapacity,
      interiorWalkableCount: scanned.interiorWalkableCount,
      reactorCount: scanned.coalGenCount + scanned.fissionCount + scanned.fusionCount,
      readyToMount: scanned.readyToMount,
    };
  }

  /** Stamp an assembled modular ship's voxels back into the terrain for block-by-block editing */
  public stampModularShip(
    originX: number,
    originY: number,
    originZ: number,
    voxels: ShipVoxel[],
    onBlockSet?: (x: number, y: number, z: number, blockId: BlockIdValue) => void,
  ): { coreX: number; coreY: number; coreZ: number } {
    let minDy = Infinity;
    for (const v of voxels) {
      if (v.dy < minDy) minDy = v.dy;
    }
    const baseY = Math.max(2, Math.min(WORLD_HEIGHT - 12, originY - minDy));
    for (const v of voxels) {
      const bx = originX + v.dx;
      const by = baseY + v.dy;
      const bz = originZ + v.dz;
      this.setBlock(bx, by, bz, v.block, true);
      onBlockSet?.(bx, by, bz, v.block);
    }
    return { coreX: originX, coreY: baseY, coreZ: originZ };
  }

  /** Scan any connected player-built base or ship structure (SHIP_PART_BLOCKS) into a portable Custom Blueprint */
  public scanStructureForBlueprint(
    startX: number,
    startY: number,
    startZ: number,
    maxBlocks = 360,
  ): ScannedBlueprintStructure | null {
    const startBlk = this.getBlock(startX, startY, startZ);
    if (!SHIP_PART_BLOCKS.has(startBlk)) return null;

    const maxRadius = 18;
    const visited = new Set<string>([`${startX},${startY},${startZ}`]);
    const queue: Array<[number, number, number]> = [[startX, startY, startZ]];
    const found: Array<{ x: number; y: number; z: number; block: BlockIdValue }> = [];

    const dirs: Array<[number, number, number]> = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];

    let hasHoverCore = false;
    let hasSmallCore = false;
    let hasLargeCore = false;

    while (queue.length > 0 && found.length < maxBlocks) {
      const [cx, cy, cz] = queue.shift()!;
      const blk = this.getBlock(cx, cy, cz);
      if (!SHIP_PART_BLOCKS.has(blk)) continue;

      found.push({ x: cx, y: cy, z: cz, block: blk });
      if (blk === BlockId.HOVER_CORE) hasHoverCore = true;
      if (blk === BlockId.SHIP_COCKPIT) hasSmallCore = true;
      if (blk === BlockId.SHIP_CORE_LARGE) hasLargeCore = true;

      for (const [dx, dy, dz] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        const nz = cz + dz;
        if (
          Math.abs(nx - startX) > maxRadius ||
          Math.abs(ny - startY) > maxRadius ||
          Math.abs(nz - startZ) > maxRadius
        ) {
          continue;
        }
        const nKey = `${nx},${ny},${nz}`;
        if (visited.has(nKey)) continue;
        const nBlk = this.getBlock(nx, ny, nz);
        if (SHIP_PART_BLOCKS.has(nBlk)) {
          visited.add(nKey);
          queue.push([nx, ny, nz]);
        }
      }
    }

    if (found.length === 0) return null;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const counts = new Map<BlockIdValue, number>();

    for (const item of found) {
      if (item.x < minX) minX = item.x;
      if (item.x > maxX) maxX = item.x;
      if (item.y < minY) minY = item.y;
      if (item.z < minZ) minZ = item.z;
      if (item.z > maxZ) maxZ = item.z;
      counts.set(item.block, (counts.get(item.block) ?? 0) + 1);
    }

    const originX = Math.round((minX + maxX) * 0.5);
    const originZ = Math.round((minZ + maxZ) * 0.5);
    const blocks: BlueprintItem[] = found.map((item) => ({
      dx: item.x - originX,
      dy: item.y - minY,
      dz: item.z - originZ,
      block: item.block,
    }));

    const cost = Array.from(counts.entries())
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count);

    return {
      blocks,
      cost,
      blockCount: blocks.length,
      shipClass: hasLargeCore ? 'large' : hasSmallCore ? 'small' : hasHoverCore ? 'hover' : undefined,
    };
  }

  /** Locate the nearest artificial/constructed block near the player for 1-click Blueprint capture */
  public findNearestStructureBlock(
    px: number,
    py: number,
    pz: number,
    maxDist = 14,
  ): { x: number; y: number; z: number } | null {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const iz = Math.floor(pz);
    let best: { x: number; y: number; z: number; distSq: number } | null = null;
    const r = Math.ceil(maxDist);
    const maxSq = maxDist * maxDist;

    for (let dy = -6; dy <= 10; dy++) {
      const y = iy + dy;
      if (y < 1 || y >= WORLD_HEIGHT - 1) continue;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq > maxSq || (best && dSq >= best.distSq)) continue;
          const blk = this.getBlock(ix + dx, y, iz + dz);
          if (SHIP_PART_BLOCKS.has(blk)) {
            best = { x: ix + dx, y, z: iz + dz, distSq: dSq };
          }
        }
      }
    }
    return best ? { x: best.x, y: best.y, z: best.z } : null;
  }

  public getBlock(wx: number, wy: number, wz: number): BlockIdValue {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    if (iy < 0 || iy >= WORLD_HEIGHT) return BlockId.AIR;

    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (!chunk) {
      const key = `${ix},${iy},${iz}`;
      if (this.overrides.has(key)) return this.overrides.get(key) as BlockIdValue;
      return BlockId.AIR;
    }
    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.voxels[this.blockIndex(lx, iy, lz)] as BlockIdValue;
  }

  public isChunkLoadedAt(wx: number, wz: number): boolean {
    const cx = Math.floor(Math.floor(wx) / CHUNK_SIZE);
    const cz = Math.floor(Math.floor(wz) / CHUNK_SIZE);
    return this.chunks.has(this.chunkKey(cx, cz));
  }

  public isSolidAt(wx: number, wy: number, wz: number): boolean {
    const id = this.getBlock(wx, wy, wz);
    return BLOCK_DEFS[id]?.solid ?? false;
  }

  public isWaterAt(wx: number, wy: number, wz: number): boolean {
    return this.getBlock(wx, wy, wz) === BlockId.WATER;
  }

  public getWaterMeta(wx: number, wy: number, wz: number): number {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    if (iy < 0 || iy >= WORLD_HEIGHT) return 0;
    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const chunk = this.chunks.get(this.chunkKey(cx, cz));
    if (!chunk) return 0;
    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const idx = this.blockIndex(lx, iy, lz);
    if (chunk.voxels[idx] !== BlockId.WATER) return 0;
    return chunk.waterMeta[idx] || 8;
  }

  /** Compute Minecraft-style directional flow push vector for swimming & waterfalls */
  public getWaterFlowVector(wx: number, wy: number, wz: number): { x: number; y: number; z: number } {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    if (this.getBlock(ix, iy, iz) !== BlockId.WATER) {
      return { x: 0, y: 0, z: 0 };
    }
    const myMeta = this.getWaterMeta(ix, iy, iz);
    if (myMeta === 9) {
      // Falling waterfall column pulls downward gently while still allowing Space swim-up
      return { x: 0, y: -1.15, z: 0 };
    }
    const myLevel = myMeta >= 8 ? 8 : myMeta;
    let fx = 0;
    let fz = 0;
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dz] of dirs) {
      const nb = this.getBlock(ix + dx, iy, iz + dz);
      if (nb === BlockId.WATER) {
        const nMeta = this.getWaterMeta(ix + dx, iy, iz + dz);
        const nLevel = nMeta >= 8 ? 8 : nMeta;
        const diff = myLevel - nLevel;
        if (diff !== 0) {
          fx += dx * diff;
          fz += dz * diff;
        }
      } else if (nb === BlockId.AIR) {
        // Flowing toward an edge or drop-off
        if (this.getBlock(ix + dx, iy - 1, iz + dz) === BlockId.WATER) {
          fx += dx * 2;
          fz += dz * 2;
        }
      }
    }
    const len = Math.hypot(fx, fz);
    if (len > 0.001) {
      return { x: fx / len, y: 0, z: fz / len };
    }
    return { x: 0, y: 0, z: 0 };
  }

  private enqueueWaterCell(ix: number, iy: number, iz: number) {
    if (iy < 1 || iy >= WORLD_HEIGHT - 1) return;
    if (this.waterQueue.size > 24576) return;
    this.waterQueue.add(`${ix},${iy},${iz}`);
  }

  private enqueueWaterAround(ix: number, iy: number, iz: number) {
    this.enqueueWaterCell(ix, iy, iz);
    this.enqueueWaterCell(ix + 1, iy, iz);
    this.enqueueWaterCell(ix - 1, iy, iz);
    this.enqueueWaterCell(ix, iy + 1, iz);
    this.enqueueWaterCell(ix, iy - 1, iz);
    this.enqueueWaterCell(ix, iy, iz + 1);
    this.enqueueWaterCell(ix, iy, iz - 1);
  }

  /** Fast internal write for simulated water flow (does not pollute persistent overrides unless permanent source) */
  private setSimulatedWater(ix: number, iy: number, iz: number, meta: number, persistSource = false): boolean {
    if (iy < 1 || iy >= WORLD_HEIGHT - 1) return false;
    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const cKey = this.chunkKey(cx, cz);
    const chunk = this.chunks.get(cKey);
    if (!chunk) return false;

    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const idx = this.blockIndex(lx, iy, lz);
    const nextBlock = meta > 0 ? BlockId.WATER : BlockId.AIR;

    if (chunk.voxels[idx] === nextBlock && chunk.waterMeta[idx] === meta) return false;

    chunk.voxels[idx] = nextBlock;
    chunk.waterMeta[idx] = meta;
    chunk.dirty = true;

    if (persistSource && meta === 8) {
      const key = `${ix},${iy},${iz}`;
      this.overrides.set(key, BlockId.WATER);
      let bucket = this.overridesByChunk.get(cKey);
      if (!bucket) {
        bucket = new Map<string, number>();
        this.overridesByChunk.set(cKey, bucket);
      }
      bucket.set(key, BlockId.WATER);
    }

    if (lx === 0) this.markDirty(cx - 1, cz);
    else if (lx === CHUNK_SIZE - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    else if (lz === CHUNK_SIZE - 1) this.markDirty(cx, cz + 1);

    return true;
  }

  /** Bounded BFS (up to 4 blocks) to find shortest distance to a ledge drop-off, just like Minecraft water */
  private findDropoffDistance(startX: number, y: number, startZ: number, fromX: number, fromZ: number): number {
    if (y <= 1 || !this.isChunkLoadedAt(startX, startZ)) return 99;
    const b0 = this.getBlock(startX, y, startZ);
    if (b0 !== BlockId.AIR && b0 !== BlockId.WATER) return 99;
    const below0 = this.getBlock(startX, y - 1, startZ);
    if (below0 === BlockId.AIR || (below0 === BlockId.WATER && this.getWaterMeta(startX, y - 1, startZ) === 9)) {
      return 1;
    }

    const visited = new Set<string>([`${fromX},${fromZ}`, `${startX},${startZ}`]);
    const queue: Array<[number, number, number]> = [[startX, startZ, 1]];
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let head = 0;
    while (head < queue.length) {
      const [cx, cz, dist] = queue[head++];
      if (dist >= 4) continue;
      for (const [dx, dz] of dirs) {
        const nx = cx + dx;
        const nz = cz + dz;
        const k = `${nx},${nz}`;
        if (visited.has(k)) continue;
        visited.add(k);
        if (!this.isChunkLoadedAt(nx, nz)) continue;
        const nb = this.getBlock(nx, y, nz);
        if (nb !== BlockId.AIR && nb !== BlockId.WATER) continue;
        const nBelow = this.getBlock(nx, y - 1, nz);
        if (nBelow === BlockId.AIR || (nBelow === BlockId.WATER && this.getWaterMeta(nx, y - 1, nz) === 9)) {
          return dist + 1;
        }
        queue.push([nx, nz, dist + 1]);
      }
    }
    return 99;
  }

  /** Step Minecraft-style cellular voxel water simulation at ~11 ticks/sec with a frame-safe voxel budget */
  public stepWaterSimulation(dt: number) {
    if (this.waterQueue.size === 0) return;
    this.waterTickAcc += dt;
    const TICK_INTERVAL = 0.09;
    if (this.waterTickAcc < TICK_INTERVAL) return;
    this.waterTickAcc = Math.min(this.waterTickAcc - TICK_INTERVAL, TICK_INTERVAL);

    const MAX_CELLS_PER_TICK = 320;
    const batch: string[] = [];
    for (const key of this.waterQueue) {
      batch.push(key);
      this.waterQueue.delete(key);
      if (batch.length >= MAX_CELLS_PER_TICK) break;
    }

    const cardinals: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    for (const key of batch) {
      const parts = key.split(',');
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      const z = Number(parts[2]);
      if (y < 1 || y >= WORLD_HEIGHT - 1 || !this.isChunkLoadedAt(x, z)) continue;

      const curBlock = this.getBlock(x, y, z);
      if (curBlock !== BlockId.WATER) continue;

      let meta = this.getWaterMeta(x, y, z);
      const prevMeta = meta;
      const aboveIsWater = this.getBlock(x, y + 1, z) === BlockId.WATER;
      const belowBlock = this.getBlock(x, y - 1, z);
      const belowMeta = belowBlock === BlockId.WATER ? this.getWaterMeta(x, y - 1, z) : 0;
      const belowSolid = BLOCK_DEFS[belowBlock]?.solid ?? false;

      let adjSources = 0;
      let maxNeighborLevel = 0;
      for (const [dx, dz] of cardinals) {
        const nx = x + dx;
        const nz = z + dz;
        if (!this.isChunkLoadedAt(nx, nz)) continue;
        if (this.getBlock(nx, y, nz) === BlockId.WATER) {
          const nm = this.getWaterMeta(nx, y, nz);
          if (nm === 8) {
            adjSources++;
            if (8 > maxNeighborLevel) maxNeighborLevel = 8;
          } else if (nm === 9) {
            // Only grounded falling water feeds horizontal neighbors (prevents mid-air 2-wide waterfalls from locking when plugged!)
            const nBelow = this.getBlock(nx, y - 1, nz);
            const nBelowSolid = BLOCK_DEFS[nBelow]?.solid ?? false;
            const nBelowSource = nBelow === BlockId.WATER && this.getWaterMeta(nx, y - 1, nz) === 8;
            if ((nBelowSolid || nBelowSource) && 8 > maxNeighborLevel) {
              maxNeighborLevel = 8;
            }
          } else if (nm > maxNeighborLevel) {
            maxNeighborLevel = nm;
          }
        }
      }

      // 1. Recompute own level (unless already a permanent Source block = 8)
      if (meta !== 8) {
        // Classic Minecraft 2x2 / 2-adjacent infinite water source rule!
        if (adjSources >= 2 && (belowSolid || belowMeta === 8)) {
          meta = 8;
          if (this.setSimulatedWater(x, y, z, 8, true)) {
            this.enqueueWaterAround(x, y, z);
          }
        } else {
          const targetMeta = aboveIsWater ? 9 : maxNeighborLevel > 1 ? maxNeighborLevel - 1 : 0;
          if (targetMeta !== meta) {
            if (targetMeta <= 0) {
              // Source removed -> evaporate / drain downstream cleanly
              if (this.setSimulatedWater(x, y, z, 0, false)) {
                this.enqueueWaterAround(x, y, z);
              }
              continue;
            }
            meta = targetMeta;
            if (this.setSimulatedWater(x, y, z, meta, false)) {
              this.enqueueWaterAround(x, y, z);
            }
            // If receding/draining, wait for neighbors to drain before pushing outward again
            if (meta < prevMeta) continue;
          }
        }
      }

      // 2. Gravity first: fall straight down into AIR (or refresh falling water below)
      if (belowBlock === BlockId.AIR) {
        if (this.setSimulatedWater(x, y - 1, z, 9, false)) {
          this.enqueueWaterAround(x, y - 1, z);
        }
        // Re-check source blocks on ocean/lake lips on next tick once waterfall column is established
        if (meta === 8 && adjSources >= 1) {
          this.enqueueWaterCell(x, y, z);
        }
        continue;
      } else if (belowBlock === BlockId.WATER && belowMeta !== 8 && belowMeta !== 9) {
        // Convert flowing water below into a full falling waterfall column
        if (this.setSimulatedWater(x, y - 1, z, 9, false)) {
          this.enqueueWaterAround(x, y - 1, z);
        }
      }

      // 3. Horizontal spread when resting on solid/non-air ground, still water, or an ocean/lake lip source
      const belowNonAirSupport =
        belowSolid ||
        belowBlock !== BlockId.WATER ||
        belowMeta !== 9 ||
        (meta === 8 && adjSources >= 1);
      const effectiveLevel = meta >= 8 ? 8 : meta;
      if (!belowNonAirSupport || effectiveLevel <= 1) continue;

      const nextLevel = effectiveLevel - 1;

      // Minecraft slope-seeking: if a ledge/drop-off exists within 4 blocks, funnel toward shortest drop-off!
      let minDrop = 99;
      const dropDists: number[] = [99, 99, 99, 99];
      for (let i = 0; i < 4; i++) {
        const [dx, dz] = cardinals[i];
        const d = this.findDropoffDistance(x + dx, y, z + dz, x, z);
        dropDists[i] = d;
        if (d < minDrop) minDrop = d;
      }

      for (let i = 0; i < 4; i++) {
        if (minDrop <= 4 && dropDists[i] > minDrop) continue;
        const [dx, dz] = cardinals[i];
        const nx = x + dx;
        const nz = z + dz;
        if (!this.isChunkLoadedAt(nx, nz)) continue;
        const targetBlock = this.getBlock(nx, y, nz);
        if (targetBlock === BlockId.AIR) {
          if (this.setSimulatedWater(nx, y, nz, nextLevel, false)) {
            this.enqueueWaterAround(nx, y, nz);
          }
        } else if (targetBlock === BlockId.WATER) {
          const tMeta = this.getWaterMeta(nx, y, nz);
          if (tMeta !== 8 && tMeta !== 9 && tMeta < nextLevel) {
            if (this.setSimulatedWater(nx, y, nz, nextLevel, false)) {
              this.enqueueWaterAround(nx, y, nz);
            }
          }
        }
      }
    }
  }

  public isNearWater(wx: number, wy: number, wz: number, radius = 2.6): boolean {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    const r = Math.ceil(radius);
    const rSq = radius * radius;
    for (let dy = -2; dy <= 2; dy++) {
      const y = iy + dy;
      if (y < 0 || y >= WORLD_HEIGHT) continue;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const dSq = (ix + dx + 0.5 - wx) ** 2 + (y + 0.5 - wy) ** 2 + (iz + dz + 0.5 - wz) ** 2;
          if (dSq <= rSq && this.getBlock(ix + dx, y, iz + dz) === BlockId.WATER) {
            return true;
          }
        }
      }
    }
    return false;
  }

  public setBlock(wx: number, wy: number, wz: number, blockId: BlockIdValue, recordOverride = true): boolean {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    if (iy < 1 || iy >= WORLD_HEIGHT - 1) return false;

    const cx = Math.floor(ix / CHUNK_SIZE);
    const cz = Math.floor(iz / CHUNK_SIZE);
    const cKey = this.chunkKey(cx, cz);

    const key = `${ix},${iy},${iz}`;
    if (recordOverride) {
      this.overrides.set(key, blockId);
      let bucket = this.overridesByChunk.get(cKey);
      if (!bucket) {
        bucket = new Map<string, number>();
        this.overridesByChunk.set(cKey, bucket);
      }
      bucket.set(key, blockId);
    }
    this.registerFunctionalBlock(ix, iy, iz, blockId);

    const chunk = this.chunks.get(cKey);
    if (!chunk) return true;

    const lx = ((ix % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((iz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const idx = this.blockIndex(lx, iy, lz);
    const prevBlock = chunk.voxels[idx];
    const nextMeta = blockId === BlockId.WATER ? 8 : 0;
    if (prevBlock === blockId && chunk.waterMeta[idx] === nextMeta) return false;

    chunk.voxels[idx] = blockId;
    chunk.waterMeta[idx] = nextMeta;
    chunk.dirty = true;

    // Mark adjacent chunks dirty if modified on a chunk edge
    if (lx === 0) this.markDirty(cx - 1, cz);
    else if (lx === CHUNK_SIZE - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    else if (lz === CHUNK_SIZE - 1) this.markDirty(cx, cz + 1);

    // Wake up Minecraft-style water simulation if water was placed, removed, or an adjacent block changed
    if (
      blockId === BlockId.WATER ||
      prevBlock === BlockId.WATER ||
      blockId === BlockId.AIR ||
      this.getBlock(ix + 1, iy, iz) === BlockId.WATER ||
      this.getBlock(ix - 1, iy, iz) === BlockId.WATER ||
      this.getBlock(ix, iy + 1, iz) === BlockId.WATER ||
      this.getBlock(ix, iy - 1, iz) === BlockId.WATER ||
      this.getBlock(ix, iy, iz + 1) === BlockId.WATER ||
      this.getBlock(ix, iy, iz - 1) === BlockId.WATER
    ) {
      this.enqueueWaterAround(ix, iy, iz);
    }

    return true;
  }

  public applyBlockOverrides(entries: Array<[string, number]>) {
    for (const [key, blockId] of entries) {
      const [xStr, yStr, zStr] = key.split(',');
      const x = Number(xStr);
      const y = Number(yStr);
      const z = Number(zStr);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        this.setBlock(x, y, z, blockId as BlockIdValue, true);
      }
    }
  }

  public exportOverrides(): Array<[string, number]> {
    return Array.from(this.overrides.entries());
  }

  private markDirty(cx: number, cz: number) {
    const c = this.chunks.get(this.chunkKey(cx, cz));
    if (c) c.dirty = true;
  }

  /** Ensure chunks within renderRadius around (playerX, playerZ) exist and rebuild dirty ones */
  public updateAround(playerX: number, playerZ: number, renderRadius: number, maxRebuildsPerFrame = 3) {
    const pcx = Math.floor(playerX / CHUNK_SIZE);
    const pcz = Math.floor(playerZ / CHUNK_SIZE);

    // 1. Generate missing chunks in concentric rings
    for (let r = 0; r <= renderRadius; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const cx = pcx + dx;
          const cz = pcz + dz;
          const k = this.chunkKey(cx, cz);
          if (!this.chunks.has(k)) {
            this.generateChunk(cx, cz);
            this.wakeBorderWaterBetweenChunks(cx, cz);
            // Adjacent chunks may need border face reculling
            this.markDirty(cx + 1, cz);
            this.markDirty(cx - 1, cz);
            this.markDirty(cx, cz + 1);
            this.markDirty(cx, cz - 1);
          }
        }
      }
    }

    // 2. Unload far chunks to stay lightweight on mobile/low-RAM devices
    const unloadDist = renderRadius + 2;
    for (const [key, chunk] of this.chunks) {
      if (Math.abs(chunk.cx - pcx) > unloadDist || Math.abs(chunk.cz - pcz) > unloadDist) {
        this.disposeChunkMeshes(chunk);
        this.chunks.delete(key);
      }
    }

    // 3. Rebuild dirty chunks (closest first, capped per frame to prevent stutter)
    const dirtyChunks: ChunkData[] = [];
    for (const chunk of this.chunks.values()) {
      if (chunk.dirty && Math.abs(chunk.cx - pcx) <= renderRadius && Math.abs(chunk.cz - pcz) <= renderRadius) {
        dirtyChunks.push(chunk);
      }
    }

    dirtyChunks.sort(
      (a, b) =>
        Math.hypot(a.cx - pcx, a.cz - pcz) - Math.hypot(b.cx - pcx, b.cz - pcz),
    );

    const limit = Math.min(maxRebuildsPerFrame, dirtyChunks.length);
    for (let i = 0; i < limit; i++) {
      this.rebuildChunkMesh(dirtyChunks[i]);
    }
  }

  /** Synchronously build initial chunks around spawn so the opening frame is complete */
  public buildInitialChunks(centerX: number, centerZ: number, renderRadius: number) {
    this.updateAround(centerX, centerZ, renderRadius, 999);
  }

  private disposeChunkMeshes(chunk: ChunkData) {
    if (chunk.opaqueMesh) {
      this.group.remove(chunk.opaqueMesh);
      chunk.opaqueMesh.geometry.dispose();
      chunk.opaqueMesh = null;
    }
    if (chunk.transparentMesh) {
      this.group.remove(chunk.transparentMesh);
      chunk.transparentMesh.geometry.dispose();
      chunk.transparentMesh = null;
    }
    if (chunk.waterMesh) {
      this.group.remove(chunk.waterMesh);
      chunk.waterMesh.geometry.dispose();
      chunk.waterMesh = null;
    }
  }

  private getVoxelColorTint(blockId: number, wx: number, y: number, wz: number): [number, number, number] {
    if (blockId === BlockId.REGOLITH) {
      const base = this.getBiomeSurfaceTint(wx, wz);
      const macro = valueNoise2D(wx * 0.011, wz * 0.011, this.planet.seed + 701);
      const shift = 0.88 + macro * 0.22 + Math.min(0.1, Math.max(-0.08, (y - 12) * 0.0045));
      const warm = 0.94 + macro * 0.11;
      return [base[0] * shift * warm, base[1] * shift, base[2] * shift * (1.06 - macro * 0.1)];
    }
    if (blockId === BlockId.ALIEN_ROCK) {
      const { primary, secondary, blend } = this.sampleBiomeField(wx, wz);
      const pr = this.planet.rockTint;
      const bR = primary.rockTint[0] * (1 - blend) + secondary.rockTint[0] * blend;
      const bG = primary.rockTint[1] * (1 - blend) + secondary.rockTint[1] * blend;
      const bB = primary.rockTint[2] * (1 - blend) + secondary.rockTint[2] * blend;
      const strata = 0.9 + Math.sin(y * 0.62 + valueNoise2D(wx * 0.025, wz * 0.025, this.planet.seed + 733) * 2.2) * 0.09;
      return [
        (pr[0] * 0.56 + bR * 0.44) * strata,
        (pr[1] * 0.56 + bG * 0.44) * strata,
        (pr[2] * 0.56 + bB * 0.44) * strata,
      ];
    }
    return [1, 1, 1];
  }

  private rebuildChunkMesh(chunk: ChunkData) {
    this.disposeChunkMeshes(chunk);
    chunk.dirty = false;

    const opPos: number[] = [];
    const opNorm: number[] = [];
    const opUv: number[] = [];
    const opCol: number[] = [];
    const opIdx: number[] = [];

    const trPos: number[] = [];
    const trNorm: number[] = [];
    const trUv: number[] = [];
    const trCol: number[] = [];
    const trIdx: number[] = [];

    const wtPos: number[] = [];
    const wtNorm: number[] = [];
    const wtUv: number[] = [];
    const wtCol: number[] = [];
    const wtIdx: number[] = [];

    const baseWx = chunk.cx * CHUNK_SIZE;
    const baseWz = chunk.cz * CHUNK_SIZE;
    const seaLevel = this.planet.seaLevel;
    const waterTint = this.planet.waterTint;

    const isOpaqueSolid = (wx: number, wy: number, wz: number): boolean => {
      const id = this.getBlock(wx, wy, wz);
      if (id === BlockId.AIR) return false;
      const def = BLOCK_DEFS[id];
      return Boolean(def && def.solid && !def.transparent);
    };

    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const id = chunk.voxels[this.blockIndex(lx, y, lz)];
          if (id === BlockId.AIR) continue;
          const def = BLOCK_DEFS[id];
          if (!def) continue;

          const wx = baseWx + lx;
          const wz = baseWz + lz;

          if (id === BlockId.WATER) {
            const myMeta = chunk.waterMeta[this.blockIndex(lx, y, lz)] || 8;
            const aboveIsWater = this.getBlock(wx, y + 1, wz) === BlockId.WATER;
            const levelToHeight = (m: number): number => {
              if (m === 9) return 0.96;
              if (m === 8) return 0.88;
              return 0.14 + Math.max(1, Math.min(7, m)) * 0.095;
            };
            const sampleCornerHeight = (cxOff: number, czOff: number): number => {
              if (aboveIsWater) return 1.0;
              let sum = 0;
              let weight = 0;
              let hasSourceOrFall = myMeta >= 8;
              let hasFlowing = myMeta > 0 && myMeta < 8;
              for (let ox = 0; ox <= 1; ox++) {
                for (let oz = 0; oz <= 1; oz++) {
                  const sx = wx + cxOff - 1 + ox;
                  const sz = wz + czOff - 1 + oz;
                  if (!this.isChunkLoadedAt(sx, sz)) continue;
                  if (this.getBlock(sx, y + 1, sz) === BlockId.WATER) {
                    return 1.0;
                  }
                  const sb = this.getBlock(sx, y, sz);
                  if (sb === BlockId.WATER) {
                    const sm = this.getWaterMeta(sx, y, sz);
                    if (sm >= 8) {
                      hasSourceOrFall = true;
                      sum += levelToHeight(sm) * 10;
                      weight += 10;
                    } else {
                      hasFlowing = true;
                      sum += levelToHeight(sm);
                      weight += 1;
                    }
                  } else if (sb === BlockId.AIR && myMeta < 8) {
                    // Only taper shallow flowing stream edges; never pull calm source lakes into jagged spikes!
                    sum += 0.08 * 0.35;
                    weight += 0.35;
                  }
                }
              }
              if (hasSourceOrFall && !hasFlowing) {
                return levelToHeight(myMeta);
              }
              return weight > 0 ? Math.max(0.14, Math.min(1.0, sum / weight)) : levelToHeight(myMeta);
            };

            const h00 = sampleCornerHeight(0, 0);
            const h10 = sampleCornerHeight(1, 0);
            const h11 = sampleCornerHeight(1, 1);
            const h01 = sampleCornerHeight(0, 1);
            const myBaseTop = aboveIsWater ? 1.0 : levelToHeight(myMeta);

            const depthDrop = seaLevel > 0 ? Math.max(0, seaLevel - y) : 0;
            const depthShade = Math.max(0.56, 1.0 - depthDrop * 0.085);
            // Subtle white-water foam brightness on waterfalls and rapid streams
            const flowFoam = myMeta === 9 ? 1.14 : myMeta < 8 ? 1.06 : 1.0;

            for (let f = 0; f < 6; f++) {
              const face = FACES[f];
              const nx = wx + face.dir[0];
              const ny = y + face.dir[1];
              const nz = wz + face.dir[2];

              const neighborId = this.getBlock(nx, ny, nz);
              if (neighborId === BlockId.WATER) {
                // Skip top/bottom internal water faces; only render side water faces if this block is noticeably taller
                if (f === 0 || f === 1) continue;
                const nAboveWater = this.getBlock(nx, ny + 1, nz) === BlockId.WATER;
                const nTop = nAboveWater ? 1.0 : levelToHeight(this.getWaterMeta(nx, ny, nz));
                if (myBaseTop <= nTop + 0.03) continue;
              } else {
                const nDef = BLOCK_DEFS[neighborId];
                if (nDef && nDef.solid && !nDef.transparent) continue;
              }

              const baseVert = wtPos.length / 3;
              const faceShade = face.shade * depthShade * flowFoam * (f === 0 ? 1.08 : 0.94);

              for (let c = 0; c < 4; c++) {
                const corner = face.corners[c];
                let cy = 0;
                if (corner[1] === 1) {
                  if (corner[0] === 0 && corner[2] === 0) cy = h00;
                  else if (corner[0] === 1 && corner[2] === 0) cy = h10;
                  else if (corner[0] === 1 && corner[2] === 1) cy = h11;
                  else cy = h01;
                }
                const vx = wx + corner[0];
                const vy = y + cy;
                const vz = wz + corner[2];
                wtPos.push(vx, vy, vz);
                wtNorm.push(face.dir[0], face.dir[1], face.dir[2]);
                wtCol.push(
                  Math.min(1.28, waterTint[0] * faceShade),
                  Math.min(1.28, waterTint[1] * faceShade),
                  Math.min(1.28, waterTint[2] * faceShade),
                );
                if (f === 0 || f === 1) {
                  wtUv.push(vx * 0.25, vz * 0.25);
                } else if (f === 2 || f === 3) {
                  wtUv.push(vz * 0.25, vy * 0.25);
                } else {
                  wtUv.push(vx * 0.25, vy * 0.25);
                }
              }
              wtIdx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
            }
            continue;
          }

          const tint = this.getVoxelColorTint(id, wx, y, wz);

          const targetPos = def.transparent ? trPos : opPos;
          const targetNorm = def.transparent ? trNorm : opNorm;
          const targetUv = def.transparent ? trUv : opUv;
          const targetCol = def.transparent ? trCol : opCol;
          const targetIdx = def.transparent ? trIdx : opIdx;

          for (let f = 0; f < 6; f++) {
            const face = FACES[f];
            const nx = wx + face.dir[0];
            const ny = y + face.dir[1];
            const nz = wz + face.dir[2];

            const neighborId = this.getBlock(nx, ny, nz);
            if (def.transparent) {
              if (neighborId === id) continue; // Hide internal faces between glass/ice blocks
              const nDef = BLOCK_DEFS[neighborId];
              if (nDef && nDef.solid && !nDef.transparent) continue;
            } else {
              const nDef = BLOCK_DEFS[neighborId];
              if (nDef && nDef.solid && !nDef.transparent) continue;
            }

            const tileIdx = def.tiles[face.tileSlot];
            const col = tileIdx % ATLAS_COLS;
            const row = Math.floor(tileIdx / ATLAS_COLS);
            const u0 = col / ATLAS_COLS + UV_PAD;
            const u1 = (col + 1) / ATLAS_COLS - UV_PAD;
            // CanvasTexture flips Y by default, so row 0 is at v=1
            const v1 = 1 - row / ATLAS_ROWS - UV_PAD;
            const v0 = 1 - (row + 1) / ATLAS_ROWS + UV_PAD;

            const baseVert = targetPos.length / 3;
            const emissiveBoost = def.emissive ? 1.25 : 1.0;

            for (let c = 0; c < 4; c++) {
              const corner = face.corners[c];
              targetPos.push(wx + corner[0], y + corner[1], wz + corner[2]);
              targetNorm.push(face.dir[0], face.dir[1], face.dir[2]);

              // Simple fast ambient occlusion on top faces for crisp voxel depth
              let ao = 1.0;
              if (!def.emissive && f === 0) {
                const dx = corner[0] === 0 ? -1 : 1;
                const dz = corner[2] === 0 ? -1 : 1;
                const s1 = isOpaqueSolid(wx + dx, y + 1, wz) ? 1 : 0;
                const s2 = isOpaqueSolid(wx, y + 1, wz + dz) ? 1 : 0;
                const s3 = isOpaqueSolid(wx + dx, y + 1, wz + dz) ? 1 : 0;
                const occ = s1 && s2 ? 3 : s1 + s2 + s3;
                ao = 1 - occ * 0.14;
              }

              const shade = face.shade * ao * emissiveBoost;
              targetCol.push(
                Math.min(1.4, tint[0] * shade),
                Math.min(1.4, tint[1] * shade),
                Math.min(1.4, tint[2] * shade),
              );
            }

            targetUv.push(u0, v0, u1, v0, u1, v1, u0, v1);
            targetIdx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
          }
        }
      }
    }

    if (opPos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(opPos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(opNorm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(opUv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(opCol, 3));
      geo.setIndex(opIdx);
      geo.computeBoundingSphere();

      const mesh = new THREE.Mesh(geo, this.opaqueMaterial);
      mesh.castShadow = this.castShadows;
      mesh.receiveShadow = this.castShadows;
      chunk.opaqueMesh = mesh;
      this.group.add(mesh);
    }

    if (trPos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(trPos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(trNorm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(trUv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(trCol, 3));
      geo.setIndex(trIdx);
      geo.computeBoundingSphere();

      const mesh = new THREE.Mesh(geo, this.transparentMaterial);
      mesh.renderOrder = 2;
      chunk.transparentMesh = mesh;
      this.group.add(mesh);
    }

    if (wtPos.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(wtPos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(wtNorm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(wtUv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(wtCol, 3));
      geo.setIndex(wtIdx);
      geo.computeBoundingSphere();

      const mesh = new THREE.Mesh(geo, this.waterMaterial);
      mesh.renderOrder = 3;
      chunk.waterMesh = mesh;
      this.group.add(mesh);
    }
  }

  /** Fast 3D DDA voxel raycast — zero triangle overhead, super responsive on mobile & low-end PCs */
  public raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDistance = 7.5): VoxelHit | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x > 0 ? 1 : -1;
    const stepY = dir.y > 0 ? 1 : -1;
    const stepZ = dir.z > 0 ? 1 : -1;

    const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : 1e9;
    const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : 1e9;
    const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : 1e9;

    let tMaxX = dir.x !== 0 ? ((dir.x > 0 ? x + 1 - origin.x : origin.x - x) * tDeltaX) : 1e9;
    let tMaxY = dir.y !== 0 ? ((dir.y > 0 ? y + 1 - origin.y : origin.y - y) * tDeltaY) : 1e9;
    let tMaxZ = dir.z !== 0 ? ((dir.z > 0 ? z + 1 - origin.z : origin.z - z) * tDeltaZ) : 1e9;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let dist = 0;

    for (let i = 0; i < 48; i++) {
      if (dist > maxDistance) break;
      if (y >= 0 && y < WORLD_HEIGHT) {
        const blk = this.getBlock(x, y, z);
        if (blk !== BlockId.AIR && blk !== BlockId.WATER) {
          return { x, y, z, nx, ny, nz, blockId: blk, distance: dist };
        }
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          x += stepX;
          dist = tMaxX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          y += stepY;
          dist = tMaxY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }
    }
    return null;
  }

  /**
   * Exact 3D DDA voxel line-of-sight check between two world points.
   * Returns false if ANY solid block (terrain, cave ceiling, bunker/base wall) obstructs the segment.
   */
  public hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const totalDist = Math.hypot(dx, dy, dz);
    if (totalDist < 0.35) return true;

    const invDist = 1 / totalDist;
    const dirX = dx * invDist;
    const dirY = dy * invDist;
    const dirZ = dz * invDist;

    let x = Math.floor(from.x);
    let y = Math.floor(from.y);
    let z = Math.floor(from.z);
    const endX = Math.floor(to.x);
    const endY = Math.floor(to.y);
    const endZ = Math.floor(to.z);

    const stepX = dirX > 0 ? 1 : -1;
    const stepY = dirY > 0 ? 1 : -1;
    const stepZ = dirZ > 0 ? 1 : -1;

    const tDeltaX = dirX !== 0 ? Math.abs(1 / dirX) : 1e9;
    const tDeltaY = dirY !== 0 ? Math.abs(1 / dirY) : 1e9;
    const tDeltaZ = dirZ !== 0 ? Math.abs(1 / dirZ) : 1e9;

    let tMaxX = dirX !== 0 ? (dirX > 0 ? x + 1 - from.x : from.x - x) * tDeltaX : 1e9;
    let tMaxY = dirY !== 0 ? (dirY > 0 ? y + 1 - from.y : from.y - y) * tDeltaY : 1e9;
    let tMaxZ = dirZ !== 0 ? (dirZ > 0 ? z + 1 - from.z : from.z - z) * tDeltaZ : 1e9;

    const maxSteps = Math.min(200, Math.ceil(totalDist * 3) + 8);
    let dist = 0;

    for (let i = 0; i < maxSteps; i++) {
      if (dist >= totalDist - 0.12) return true;
      if (i > 0 && !(x === endX && y === endY && z === endZ)) {
        if (y >= 0 && y < WORLD_HEIGHT) {
          const cx = Math.floor(x / CHUNK_SIZE);
          const cz = Math.floor(z / CHUNK_SIZE);
          const chunk = this.chunks.get(this.chunkKey(cx, cz));
          if (chunk) {
            const lx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const lz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const blk = chunk.voxels[this.blockIndex(lx, y, lz)] as BlockIdValue;
            if (blk !== BlockId.AIR && BLOCK_DEFS[blk]?.solid) {
              return false;
            }
          } else {
            // Unloaded chunk fallback: treat anything at or below terrain height as solid ground
            if (y <= this.getTerrainHeight(x, z)) {
              return false;
            }
          }
        }
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          x += stepX;
          dist = tMaxX;
          tMaxX += tDeltaX;
        } else {
          z += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
        }
      } else if (tMaxY < tMaxZ) {
        y += stepY;
        dist = tMaxY;
        tMaxY += tDeltaY;
      } else {
        z += stepZ;
        dist = tMaxZ;
        tMaxZ += tDeltaZ;
      }
    }
    return true;
  }

  /** Detect whether a world coordinate is sheltered underground (cave, tunnel, or underground dungeon) */
  public isPointUnderground(wx: number, wy: number, wz: number): boolean {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    const surfaceY = this.getTerrainHeight(ix, iz);
    if (iy >= surfaceY) return false;
    const maxCheck = Math.min(WORLD_HEIGHT - 1, Math.max(surfaceY + 1, iy + 18));
    for (let y = iy + 2; y <= maxCheck; y++) {
      if (this.isSolidAt(ix, y, iz)) return true;
    }
    return false;
  }

  public isNearBlockSet(set: Set<string>, x: number, y: number, z: number, radius: number): boolean {
    const rSq = radius * radius;
    for (const key of set) {
      const [bx, by, bz] = key.split(',').map(Number);
      const dx = bx + 0.5 - x;
      const dy = by + 0.5 - y;
      const dz = bz + 0.5 - z;
      if (dx * dx + dy * dy + dz * dz <= rSq) return true;
    }
    return false;
  }

  /** Checks whether any natural BlockId.WATER voxel exists within integer Manhattan/Euclidean radius of (bx, by, bz) */
  public isWaterNearBlock(bx: number, by: number, bz: number, radius = 3): boolean {
    const rSq = radius * radius;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dy = -2; dy <= 1; dy++) {
          if (dx * dx + dy * dy + dz * dz > rSq) continue;
          if (this.getBlock(bx + dx, by + dy, bz + dz) === BlockId.WATER) {
            return true;
          }
        }
      }
    }
    return false;
  }

  public dispose() {
    this.waterQueue.clear();
    this.waterTickAcc = 0;
    for (const chunk of this.chunks.values()) {
      this.disposeChunkMeshes(chunk);
    }
    this.chunks.clear();
  }
}

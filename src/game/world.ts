import * as THREE from 'three';
import { ATLAS_COLS, ATLAS_ROWS } from './textures';
import {
  BLOCK_DEFS,
  BlockId,
  BlockIdValue,
  BlueprintItem,
  DungeonDefinition,
  getPlanetDungeons,
  NearbyBuildableShip,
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

export interface ChunkData {
  cx: number;
  cz: number;
  voxels: Uint8Array;
  opaqueMesh: THREE.Mesh | null;
  transparentMesh: THREE.Mesh | null;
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
  private castShadows = true;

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

  constructor(
    planetId: PlanetId,
    opaqueMaterial: THREE.MeshStandardMaterial,
    transparentMaterial: THREE.MeshStandardMaterial,
    castShadows: boolean,
  ) {
    this.planetId = planetId;
    this.planet = PLANETS[planetId];
    this.opaqueMaterial = opaqueMaterial;
    this.transparentMaterial = transparentMaterial;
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
    const baseHeight = 11;

    // Multi-scale realistic planetary geology: sweeping continents + ridged mountains + rolling valleys
    const continental = valueNoise2D(wx * 0.0046, wz * 0.0046, seed + 101);
    const mediumHills = fbm2D(wx * 0.62, wz * 0.62, seed);
    const ridgeRaw = valueNoise2D(wx * 0.0155, wz * 0.0155, seed + 307);
    const ridge = Math.pow(1 - Math.abs(ridgeRaw * 2 - 1), 2.15);
    const detail = valueNoise2D(wx * 0.085, wz * 0.085, seed + 613);

    // Mountain amplitude scales smoothly with continental elevation for natural plains & ranges
    const mountainMask = smoothstep(Math.max(0, Math.min(1, (continental - 0.36) / 0.44)));
    let h =
      baseHeight +
      (continental - 0.46) * 16 +
      (mediumHills - 0.5) * 9.5 +
      ridge * mountainMask * 20.5 +
      (detail - 0.5) * 2.1;

    // Gentle canyon/valley carving in low continental basins
    if (continental < 0.32) {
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

    // Gentle crash-landing impact basin around (4, 4)
    if (distFromSpawn < 13) {
      const blend = smoothstep(Math.max(0, (distFromSpawn - 4.8) / 8.2));
      const crashFloor = distFromSpawn < 3.6 ? baseHeight - 1 : baseHeight;
      h = crashFloor * (1 - blend) + h * blend;
    }

    return Math.max(3, Math.min(46, Math.round(h)));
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
    const dungeons = getPlanetDungeons(this.planetId);
    if (dungeons.length === 0) return;

    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;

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
    const baseWx = cx * CHUNK_SIZE;
    const baseWz = cz * CHUNK_SIZE;
    const seed = this.planet.seed;

    const setLocal = (lx: number, y: number, lz: number, id: number) => {
      if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= WORLD_HEIGHT) return;
      voxels[this.blockIndex(lx, y, lz)] = id;
    };

    // Precompute heightmap + 1-block border to detect realistic cliff slopes
    const heights = new Int16Array((CHUNK_SIZE + 2) * (CHUNK_SIZE + 2));
    for (let lz = -1; lz <= CHUNK_SIZE; lz++) {
      for (let lx = -1; lx <= CHUNK_SIZE; lx++) {
        heights[(lz + 1) * (CHUNK_SIZE + 2) + (lx + 1)] = this.getTerrainHeight(baseWx + lx, baseWz + lz);
      }
    }
    const hAt = (lx: number, lz: number) => heights[(lz + 1) * (CHUNK_SIZE + 2) + (lx + 1)];

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = baseWx + lx;
        const wz = baseWz + lz;
        const surfaceY = hAt(lx, lz);
        const slope = Math.max(
          Math.abs(surfaceY - hAt(lx - 1, lz)),
          Math.abs(surfaceY - hAt(lx + 1, lz)),
          Math.abs(surfaceY - hAt(lx, lz - 1)),
          Math.abs(surfaceY - hAt(lx, lz + 1)),
        );
        const isExposedCliff = slope >= 3 || surfaceY >= 31;

        for (let y = 0; y <= surfaceY; y++) {
          let block: number = BlockId.ALIEN_ROCK;
          if (y === surfaceY) {
            block = isExposedCliff ? BlockId.ALIEN_ROCK : BlockId.REGOLITH;
            if (this.planetId === 'vespera' && surfaceY <= 7) {
              block = BlockId.MAGMA_ROCK;
            }
            if ((this.planetId === 'gliese' || this.planetId === 'nyx') && surfaceY <= 8) {
              block = BlockId.OXYGEN_ICE;
            }
          } else if (y >= surfaceY - (isExposedCliff ? 0 : 2)) {
            block = BlockId.REGOLITH;
          } else {
            const r = hash2(wx * 3 + y * 13, wz * 5 - y * 7, seed + 555);
            const goldThreshold = this.planetId === 'kronos' ? 0.935 : 0.965;
            const crystalThreshold = this.planetId === 'aether' || this.planetId === 'nyx' ? 0.885 : 0.915;
            if (r > goldThreshold) block = BlockId.GOLD_ORE;
            else if (r > crystalThreshold) block = BlockId.ENERGY_CRYSTAL;
            else if (r > 0.84) block = BlockId.TITANIUM_ORE;
            else if ((this.planetId === 'gliese' || this.planetId === 'nyx') && r > 0.78) block = BlockId.OXYGEN_ICE;
          }
          setLocal(lx, y, lz, block);
        }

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

        // Grounded natural surface flora (food), ice (water), crystal outcrops & ore boulders
        const distSpawn = Math.hypot(wx - 4, wz - 4);
        if (distSpawn > 9 && slope <= 2) {
          const featureRoll = hash2(wx, wz, seed + 888);
          if (featureRoll > 0.988 && surfaceY < 32) {
            const spireHeight = 2 + Math.floor(hash2(wx, wz, seed + 889) * 2);
            const spireBlock =
              this.planetId === 'gliese'
                ? BlockId.OXYGEN_ICE
                : (this.planetId === 'vespera' || this.planetId === 'kronos') && featureRoll > 0.993
                  ? BlockId.GOLD_ORE
                  : BlockId.ENERGY_CRYSTAL;
            for (let sy = 1; sy <= spireHeight; sy++) {
              setLocal(lx, surfaceY + sy, lz, spireBlock);
            }
          } else if (featureRoll < 0.015 && surfaceY < 30) {
            setLocal(lx, surfaceY + 1, lz, BlockId.TITANIUM_ORE);
          } else if (
            featureRoll >= 0.015 &&
            featureRoll < (this.planetId === 'aether' ? 0.052 : 0.034) &&
            surfaceY < 28
          ) {
            setLocal(lx, surfaceY + 1, lz, BlockId.ALIEN_FLORA);
          } else if (featureRoll >= 0.034 && featureRoll < 0.046 && surfaceY < 28) {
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
      // Grounded meteorite fragment near spawn for asteroid stone/ore discovery
      placeGrounded(12, 11, BlockId.ASTEROID_STONE);
      placeGrounded(13, 11, BlockId.ASTEROID_STONE);
      placeGrounded(12, 12, BlockId.TITANIUM_ORE);
    }

    // Carve deterministic underground dungeons for this planet before applying saved overrides
    this.carveDungeonsInChunk(cx, cz, setLocal);

    // Apply O(1) chunk-indexed saved/synced block overrides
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
      }
    }

    const chunk: ChunkData = {
      cx,
      cz,
      voxels,
      opaqueMesh: null,
      transparentMesh: null,
      dirty: true,
    };
    this.chunks.set(this.chunkKey(cx, cz), chunk);
    return chunk;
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
    let hasO2Gen = false;
    let hasSolar = false;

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
      else if (blk === BlockId.O2_GENERATOR) hasO2Gen = true;
      else if (blk === BlockId.SOLAR_PANEL) hasSolar = true;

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

    const cargoCapacity = spec.baseCargo + cargoPodCount * spec.cargoPerPod;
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

  public isSolidAt(wx: number, wy: number, wz: number): boolean {
    const id = this.getBlock(wx, wy, wz);
    return BLOCK_DEFS[id]?.solid ?? false;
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
    if (chunk.voxels[idx] === blockId) return false;

    chunk.voxels[idx] = blockId;
    chunk.dirty = true;

    // Mark adjacent chunks dirty if modified on a chunk edge
    if (lx === 0) this.markDirty(cx - 1, cz);
    else if (lx === CHUNK_SIZE - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    else if (lz === CHUNK_SIZE - 1) this.markDirty(cx, cz + 1);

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
  }

  private getVoxelColorTint(blockId: number, wx: number, y: number, wz: number): [number, number, number] {
    if (blockId === BlockId.REGOLITH) {
      const base = this.planet.surfaceTint;
      const macro = valueNoise2D(wx * 0.011, wz * 0.011, this.planet.seed + 701);
      const shift = 0.88 + macro * 0.22 + Math.min(0.1, Math.max(-0.08, (y - 12) * 0.0045));
      const warm = 0.94 + macro * 0.11;
      return [base[0] * shift * warm, base[1] * shift, base[2] * shift * (1.06 - macro * 0.1)];
    }
    if (blockId === BlockId.ALIEN_ROCK) {
      const base = this.planet.rockTint;
      const strata = 0.9 + Math.sin(y * 0.62 + valueNoise2D(wx * 0.025, wz * 0.025, this.planet.seed + 733) * 2.2) * 0.09;
      return [base[0] * strata, base[1] * strata, base[2] * strata];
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

    const baseWx = chunk.cx * CHUNK_SIZE;
    const baseWz = chunk.cz * CHUNK_SIZE;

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
        if (blk !== BlockId.AIR) {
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

  public dispose() {
    for (const chunk of this.chunks.values()) {
      this.disposeChunkMeshes(chunk);
    }
    this.chunks.clear();
  }
}

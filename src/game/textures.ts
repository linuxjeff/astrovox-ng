import * as THREE from 'three';
import { BLOCK_DEFS, BlockIdValue } from './types';

export const ATLAS_COLS = 4;
export const ATLAS_ROWS = 6;
export const TILE_PX = 16;

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawTile(ctx: CanvasRenderingContext2D, tileIndex: number) {
  const col = tileIndex % ATLAS_COLS;
  const row = Math.floor(tileIndex / ATLAS_COLS);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;
  const rand = seededRand(tileIndex * 997 + 1337);

  const px = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };

  const fill = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox, oy, TILE_PX, TILE_PX);
  };

  const noisyFill = (baseR: number, baseG: number, baseB: number, variance: number, speckleChance = 0) => {
    for (let y = 0; y < TILE_PX; y++) {
      for (let x = 0; x < TILE_PX; x++) {
        let delta = (rand() - 0.5) * 2 * variance;
        if (speckleChance > 0 && rand() < speckleChance) {
          delta -= variance * 1.4;
        }
        const r = Math.max(0, Math.min(255, Math.round(baseR + delta)));
        const g = Math.max(0, Math.min(255, Math.round(baseG + delta)));
        const b = Math.max(0, Math.min(255, Math.round(baseB + delta)));
        px(x, y, `rgb(${r},${g},${b})`);
      }
    }
  };

  switch (tileIndex) {
    case 0: {
      noisyFill(214, 210, 204, 12, 0.08);
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.fillRect(ox + 2, oy + 4, 4, 2);
      ctx.fillRect(ox + 9, oy + 11, 4, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.11)';
      ctx.fillRect(ox + 2, oy + 3, 4, 1);
      ctx.fillRect(ox + 9, oy + 10, 4, 1);
      break;
    }
    case 1: {
      noisyFill(192, 188, 182, 12, 0.06);
      // Subtle horizontal sedimentary strata
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(ox, oy + 7, TILE_PX, 2);
      ctx.fillRect(ox, oy + 12, TILE_PX, 1);
      for (let x = 0; x < TILE_PX; x++) {
        const depth = 2 + Math.floor(rand() * 3);
        for (let y = 0; y < depth; y++) {
          const v = Math.round(216 + (rand() - 0.5) * 14);
          px(x, y, `rgb(${v},${v - 2},${v - 4})`);
        }
      }
      break;
    }
    case 2: {
      noisyFill(148, 150, 158, 15, 0.1);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(ox, oy + 4, TILE_PX, 1);
      ctx.fillRect(ox + 2, oy + 9, 10, 1);
      ctx.fillRect(ox + 5, oy + 13, 11, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(ox, oy + 3, TILE_PX, 1);
      break;
    }
    case 3: {
      noisyFill(105, 112, 126, 18, 0.1);
      const veins = [
        [2, 3], [3, 3], [3, 4],
        [10, 2], [11, 2], [11, 3], [12, 3],
        [5, 10], [6, 10], [6, 11], [7, 11],
        [12, 11], [13, 11], [12, 12],
      ];
      for (const [x, y] of veins) {
        px(x, y, '#dbeafe');
        if (y + 1 < TILE_PX) px(x, y + 1, '#93c5fd');
      }
      break;
    }
    case 4: {
      noisyFill(14, 116, 144, 24);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(ox + 4, oy + 3, 5, 6);
      ctx.fillRect(ox + 9, oy + 7, 4, 5);
      ctx.fillStyle = '#ecfeff';
      ctx.fillRect(ox + 5, oy + 4, 2, 3);
      ctx.fillRect(ox + 10, oy + 8, 2, 2);
      break;
    }
    case 5: {
      ctx.fillStyle = 'rgba(135, 215, 250, 0.72)';
      ctx.fillRect(ox, oy, TILE_PX, TILE_PX);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.fillRect(ox, oy, TILE_PX, 1);
      ctx.fillRect(ox, oy, 1, TILE_PX);
      ctx.fillRect(ox + 3, oy + 3, 4, 1);
      ctx.fillRect(ox + 4, oy + 4, 3, 1);
      ctx.fillRect(ox + 9, oy + 9, 4, 1);
      ctx.fillRect(ox + 10, oy + 10, 3, 1);
      break;
    }
    case 6: {
      fill('#cfd8e3');
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox, oy, TILE_PX, 1);
      ctx.fillRect(ox, oy + 15, TILE_PX, 1);
      ctx.fillRect(ox, oy, 1, TILE_PX);
      ctx.fillRect(ox + 15, oy, 1, TILE_PX);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(ox + 1, oy + 1, 14, 1);
      ctx.fillRect(ox + 1, oy + 1, 1, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox + 1, oy + 8, 14, 1);
      px(2, 2, '#64748b');
      px(13, 2, '#64748b');
      px(2, 13, '#64748b');
      px(13, 13, '#64748b');
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 2, oy + 11, 4, 1);
      break;
    }
    case 7: {
      ctx.clearRect(ox, oy, TILE_PX, TILE_PX);
      ctx.fillStyle = 'rgba(148, 226, 255, 0.24)';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      px(4, 3, 'rgba(255,255,255,0.7)');
      px(3, 4, 'rgba(255,255,255,0.7)');
      px(5, 3, 'rgba(255,255,255,0.45)');
      px(11, 11, 'rgba(255,255,255,0.5)');
      px(12, 10, 'rgba(255,255,255,0.5)');
      break;
    }
    case 8: {
      fill('#1e3a8a');
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#60a5fa';
      for (let i = 4; i < 15; i += 4) {
        ctx.fillRect(ox + i, oy + 1, 1, 14);
        ctx.fillRect(ox + 1, oy + i, 14, 1);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox, oy, TILE_PX, 1);
      ctx.fillRect(ox, oy + 15, TILE_PX, 1);
      ctx.fillRect(ox, oy, 1, TILE_PX);
      ctx.fillRect(ox + 15, oy, 1, TILE_PX);
      break;
    }
    case 9: {
      fill('#cbd5e1');
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(ox + 6, oy + 5, 4, 6);
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(ox + 7, oy + 6, 2, 3);
      break;
    }
    case 10: {
      fill('#94a3b8');
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox + 7, oy + 2, 2, 12);
      break;
    }
    case 11: {
      fill('#334155');
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox, oy, TILE_PX, 1);
      ctx.fillRect(ox, oy + 15, TILE_PX, 1);
      ctx.fillRect(ox, oy, 1, TILE_PX);
      ctx.fillRect(ox + 15, oy, 1, TILE_PX);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(ox + 2, oy + 2, 12, 7);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(ox + 3, oy + 3, 5, 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 3, oy + 11, 4, 2);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(ox + 9, oy + 11, 4, 2);
      break;
    }
    case 12: {
      fill('#1e293b');
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    }
    case 13: {
      noisyFill(36, 26, 30, 10);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(ox + 2, oy + 4, 5, 2);
      ctx.fillRect(ox + 6, oy + 5, 3, 4);
      ctx.fillRect(ox + 8, oy + 8, 6, 2);
      ctx.fillRect(ox + 3, oy + 11, 5, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ox + 3, oy + 4, 3, 1);
      ctx.fillRect(ox + 7, oy + 6, 1, 3);
      ctx.fillRect(ox + 10, oy + 8, 3, 1);
      break;
    }
    case 14: {
      noisyFill(96, 92, 96, 24, 0.22);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(ox + 3, oy + 3, 3, 3);
      ctx.fillRect(ox + 10, oy + 9, 4, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(ox + 3, oy + 2, 3, 1);
      ctx.fillRect(ox + 10, oy + 8, 4, 1);
      break;
    }
    case 15: {
      noisyFill(86, 78, 92, 18, 0.1);
      const nuggets = [
        [3, 2], [4, 2], [4, 3],
        [10, 4], [11, 4], [10, 5],
        [4, 10], [5, 10], [5, 11], [6, 11],
        [11, 11], [12, 11], [12, 12],
      ];
      for (const [x, y] of nuggets) {
        px(x, y, '#facc15');
        if (y + 1 < TILE_PX) px(x, y + 1, '#ca8a04');
      }
      break;
    }
    case 16: {
      // Alien Edible Flora (Bioluminescent Star Fungus)
      noisyFill(22, 101, 52, 22);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(ox + 2, oy + 2, 5, 5);
      ctx.fillRect(ox + 9, oy + 5, 5, 5);
      ctx.fillRect(ox + 4, oy + 10, 5, 4);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillRect(ox + 3, oy + 3, 2, 2);
      ctx.fillRect(ox + 10, oy + 6, 2, 2);
      ctx.fillStyle = '#a855f7';
      px(8, 2, '#c084fc');
      px(3, 8, '#c084fc');
      px(12, 12, '#c084fc');
      break;
    }
    case 17: {
      // Hydroponics Pod (Armored frame + lush green alien sprouts + blue water line)
      fill('#cbd5e1');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(ox + 2, oy + 11, 12, 3);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(ox + 3, oy + 4, 4, 7);
      ctx.fillRect(ox + 9, oy + 3, 4, 8);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(ox + 4, oy + 3, 2, 5);
      ctx.fillRect(ox + 10, oy + 2, 2, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(ox + 2, oy + 2, 12, 1);
      break;
    }
    case 18: {
      // Large Ship Command Bridge Core (armored dark slate + gold trim + wide cyan bridge viewport)
      fill('#1e293b');
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(ox + 2, oy + 3, 12, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 3, oy + 4, 10, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + 4, oy + 4, 4, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox + 3, oy + 11, 3, 2);
      ctx.fillRect(ox + 7, oy + 11, 2, 2);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(ox + 10, oy + 11, 3, 2);
      break;
    }
    case 19: {
      // Jump Drive Core (quantum violet/magenta coil inside armored frame)
      fill('#1e1b4b');
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 7, oy + 2, 2, 12);
      ctx.fillRect(ox + 2, oy + 7, 12, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    }
    case 20: {
      // Modular Cargo Pod (heavy ribbed steel shipping container with amber stripes)
      fill('#64748b');
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      ctx.fillStyle = '#94a3b8';
      for (let x = 3; x <= 11; x += 4) {
        ctx.fillRect(ox + x, oy + 3, 2, 10);
      }
      ctx.fillStyle = '#f97316';
      ctx.fillRect(ox + 2, oy + 6, 12, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox + 2, oy + 8, 12, 1);
      break;
    }
    case 21: {
      // Crafting Bench (sci-fi blueprint workbench with steel border, dark worktop & cyan schematic grid)
      fill('#334155');
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      // Blueprint grid lines
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(ox + 3, oy + 6, 10, 1);
      ctx.fillRect(ox + 3, oy + 10, 10, 1);
      ctx.fillRect(ox + 6, oy + 3, 1, 10);
      ctx.fillRect(ox + 10, oy + 3, 1, 10);
      // Glowing holographic gear & amber tools accent
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 4, oy + 4, 4, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 9, oy + 8, 4, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ox + 10, oy + 9, 2, 2);
      break;
    }
    case 22: {
      // Base Storage Crate (armored sci-fi chest with amber corner brackets and cyan digital latch)
      fill('#475569');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      // Lid seam
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 1, oy + 6, 14, 2);
      // Amber reinforcement corners
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 2, oy + 2, 3, 2);
      ctx.fillRect(ox + 11, oy + 2, 3, 2);
      ctx.fillRect(ox + 2, oy + 12, 3, 2);
      ctx.fillRect(ox + 11, oy + 12, 3, 2);
      // Digital lock clasp in the middle
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 6, oy + 5, 4, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 7, oy + 6, 2, 3);
      break;
    }
    case 23: {
      // Hover Vessel (HV) Repulsor Core — armored olive/slate shell with emerald repulsor stripes & cyan canopy
      fill('#1e293b');
      ctx.fillStyle = '#10b981';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      // Forward hover canopy glass
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(ox + 3, oy + 3, 10, 5);
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(ox + 4, oy + 4, 4, 2);
      // Bottom repulsor emitter bars
      ctx.fillStyle = '#34d399';
      ctx.fillRect(ox + 3, oy + 10, 4, 3);
      ctx.fillRect(ox + 9, oy + 10, 4, 3);
      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(ox + 4, oy + 11, 2, 1);
      ctx.fillRect(ox + 10, oy + 11, 2, 1);
      break;
    }
    default: {
      fill('#334155');
      break;
    }
  }
}

export interface VoxelAtlasResources {
  texture: THREE.CanvasTexture;
  opaqueMaterial: THREE.MeshStandardMaterial;
  transparentMaterial: THREE.MeshStandardMaterial;
  tilePreviews: Record<number, string>;
  dispose: () => void;
}

export function createVoxelAtlas(maxAnisotropy: number): VoxelAtlasResources {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_PX;
  canvas.height = ATLAS_ROWS * TILE_PX;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let i = 0; i < ATLAS_COLS * ATLAS_ROWS; i++) {
    drawTile(ctx, i);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;

  const opaqueMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.14,
  });

  const transparentMaterial = new THREE.MeshStandardMaterial({
    map: texture,
    vertexColors: true,
    transparent: true,
    opacity: 0.86,
    roughness: 0.2,
    metalness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const tilePreviews: Record<number, string> = {};
  const iconCanvas = document.createElement('canvas');
  iconCanvas.width = 32;
  iconCanvas.height = 32;
  const ictx = iconCanvas.getContext('2d')!;
  ictx.imageSmoothingEnabled = false;

  for (const def of Object.values(BLOCK_DEFS)) {
    if (def.id === 0) continue;
    const tileIdx = def.tiles[1];
    const col = tileIdx % ATLAS_COLS;
    const row = Math.floor(tileIdx / ATLAS_COLS);
    ictx.clearRect(0, 0, 32, 32);
    ictx.drawImage(canvas, col * TILE_PX, row * TILE_PX, TILE_PX, TILE_PX, 0, 0, 32, 32);
    tilePreviews[def.id as BlockIdValue] = iconCanvas.toDataURL();
  }

  return {
    texture,
    opaqueMaterial,
    transparentMaterial,
    tilePreviews,
    dispose: () => {
      texture.dispose();
      opaqueMaterial.dispose();
      transparentMaterial.dispose();
    },
  };
}

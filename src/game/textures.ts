import * as THREE from 'three';
import { BLOCK_DEFS, BlockIdValue } from './types';

export const ATLAS_COLS = 4;
export const ATLAS_ROWS = 12;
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
    case 24: {
      // Coal Ore (dark basalt + glossy jet-black anthracite seams)
      noisyFill(84, 86, 94, 16, 0.12);
      const seams = [
        [2, 2, 4, 3],
        [9, 3, 5, 3],
        [3, 8, 5, 4],
        [10, 10, 4, 4],
      ];
      for (const [sx, sy, sw, sh] of seams) {
        ctx.fillStyle = '#111827';
        ctx.fillRect(ox + sx, oy + sy, sw, sh);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(ox + sx, oy + sy, sw - 1, 1);
        px(sx + 1, sy + 1, '#4b5563');
      }
      break;
    }
    case 25: {
      // Uranium Ore (deep slate rock + glowing neon-lime radioactive crystal veins)
      noisyFill(66, 72, 82, 16, 0.1);
      const veins = [
        [2, 3], [3, 3], [3, 4], [4, 4],
        [10, 2], [11, 2], [11, 3], [12, 3],
        [4, 10], [5, 10], [5, 11], [6, 11],
        [11, 10], [12, 10], [12, 11], [13, 12],
      ];
      for (const [vx, vy] of veins) {
        px(vx, vy, '#a3e635');
        if (vy + 1 < TILE_PX) px(vx, vy + 1, '#4d7c0f');
      }
      px(3, 3, '#ecfccb');
      px(11, 2, '#ecfccb');
      px(5, 10, '#ecfccb');
      break;
    }
    case 26: {
      // Water Pump / Hydroelectric Turbine (steel housing + cyan pressurized water intake & impeller)
      fill('#334155');
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      // Blue hydro chamber
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      // Bronze/silver turbine cross impeller
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 7, oy + 3, 2, 10);
      ctx.fillRect(ox + 3, oy + 7, 10, 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    }
    case 27: {
      // Wind Turbine Pylon / Nacelle (clean white-silver aerospace housing + cyan accent & rotor hub)
      fill('#e2e8f0');
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox, oy, TILE_PX, 1);
      ctx.fillRect(ox, oy + 15, TILE_PX, 1);
      ctx.fillRect(ox, oy, 1, TILE_PX);
      ctx.fillRect(ox + 15, oy, 1, TILE_PX);
      // Vertical louver & cyan stripe
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(ox + 1, oy + 6, 14, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 2, oy + 6, 12, 1);
      // Rotor generator core
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox + 5, oy + 9, 6, 4);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(ox + 6, oy + 10, 4, 2);
      break;
    }
    case 28: {
      // Coal Thermoelectric Generator (dark heavy iron furnace + blazing orange firebox + steam pipe)
      fill('#1e293b');
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      // Top exhaust vents
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 3, oy + 3, 10, 2);
      // Blazing coal grate
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(ox + 3, oy + 6, 10, 6);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(ox + 4, oy + 7, 8, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 5, oy + 8, 6, 2);
      // Iron grate bars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ox + 6, oy + 6, 1, 6);
      ctx.fillRect(ox + 9, oy + 6, 1, 6);
      break;
    }
    case 29: {
      // Nuclear Fission Reactor (radiation yellow/black containment + glowing green Cherenkov rods)
      fill('#1e293b');
      // Hazard yellow & black border
      for (let i = 0; i < TILE_PX; i += 2) {
        const c = (i / 2) % 2 === 0 ? '#facc15' : '#0f172a';
        ctx.fillStyle = c;
        ctx.fillRect(ox + i, oy, 2, 2);
        ctx.fillRect(ox + i, oy + 14, 2, 2);
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox, oy + 2, 2, 12);
      ctx.fillRect(ox + 14, oy + 2, 2, 12);
      // Cherenkov green fuel rod core
      ctx.fillStyle = '#14532d';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(ox + 4, oy + 4, 2, 8);
      ctx.fillRect(ox + 7, oy + 4, 2, 8);
      ctx.fillRect(ox + 10, oy + 4, 2, 8);
      ctx.fillStyle = '#ecfccb';
      ctx.fillRect(ox + 7, oy + 5, 2, 6);
      break;
    }
    case 30: {
      // Nuclear Fusion Reactor (dark titanium tokamak casing + incandescent cyan-magenta plasma torus)
      fill('#0f172a');
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      // Magnetic containment ring
      ctx.fillStyle = '#701a75';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#d946ef';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      // Four magnetic field coils
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 7, oy + 2, 2, 2);
      ctx.fillRect(ox + 7, oy + 12, 2, 2);
      ctx.fillRect(ox + 2, oy + 7, 2, 2);
      ctx.fillRect(ox + 12, oy + 7, 2, 2);
      break;
    }
    case 31: {
      // Pressurized Ship Airlock Door (passable translucent cyan forcefield + heavy bulkhead frame)
      ctx.clearRect(ox, oy, TILE_PX, TILE_PX);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      // Horizontal laser energy scanlines
      ctx.fillStyle = 'rgba(103, 232, 249, 0.5)';
      ctx.fillRect(ox + 2, oy + 5, 12, 1);
      ctx.fillRect(ox + 2, oy + 8, 12, 1);
      ctx.fillRect(ox + 2, oy + 11, 12, 1);
      // Heavy metallic bulkhead door frame + amber caution markers
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 2, oy, 3, 1);
      ctx.fillRect(ox + 11, oy, 3, 1);
      ctx.fillRect(ox + 2, oy + 15, 3, 1);
      ctx.fillRect(ox + 11, oy + 15, 3, 1);
      break;
    }
    case 32: {
      // Tilled Farmland top: rich loamy soil with neat Stardew-style horizontal planting furrows
      noisyFill(96, 58, 34, 10, 0.08);
      for (let row = 1; row < TILE_PX; row += 4) {
        ctx.fillStyle = '#3f2312';
        ctx.fillRect(ox, oy + row, TILE_PX, 2);
        ctx.fillStyle = '#7c4a2a';
        ctx.fillRect(ox, oy + row + 2, TILE_PX, 1);
      }
      break;
    }
    case 33: {
      // Basic 3x3 Sprinkler: titanium irrigation block with glowing cyan cross nozzles
      fill('#334155');
      ctx.fillStyle = '#64748b';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 6, oy + 2, 4, 12);
      ctx.fillRect(ox + 2, oy + 6, 12, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      break;
    }
    case 34: {
      // Iridium 5x5 Sprinkler: purple iridium casing with diamond cyan hydro-jets
      fill('#3b0764');
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(ox + 2, oy + 2, 3, 3);
      ctx.fillRect(ox + 11, oy + 2, 3, 3);
      ctx.fillRect(ox + 2, oy + 11, 3, 3);
      ctx.fillRect(ox + 11, oy + 11, 3, 3);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(ox + 6, oy + 3, 4, 10);
      ctx.fillRect(ox + 3, oy + 6, 10, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    }
    case 35: {
      // Orbital Scarecrow: wooden post, burlap face, glowing eyes & golden straw hat
      fill('#78350f');
      // Straw hat rim
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ox + 1, oy + 1, 14, 3);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(ox + 3, oy, 10, 2);
      // Burlap face
      ctx.fillStyle = '#d6b48c';
      ctx.fillRect(ox + 3, oy + 4, 10, 7);
      // Glowing eyes & stitched smile
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 5, oy + 6, 2, 2);
      ctx.fillRect(ox + 9, oy + 6, 2, 2);
      ctx.fillStyle = '#38bdf8';
      px(5, 6, '#38bdf8');
      px(9, 6, '#38bdf8');
      ctx.fillStyle = '#451a03';
      ctx.fillRect(ox + 5, oy + 9, 6, 1);
      // Scarf & coat
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(ox + 2, oy + 11, 12, 2);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(ox + 3, oy + 13, 10, 3);
      break;
    }
    case 36: {
      // Stardew Shipping Bin: warm cedar crate slats with heavy dark trim & golden clasp
      fill('#92400e');
      ctx.fillStyle = '#78350f';
      ctx.fillRect(ox, oy, TILE_PX, 2);
      ctx.fillRect(ox, oy + 14, TILE_PX, 2);
      ctx.fillRect(ox, oy, 2, TILE_PX);
      ctx.fillRect(ox + 14, oy, 2, TILE_PX);
      // Horizontal plank seams
      ctx.fillStyle = '#b45309';
      ctx.fillRect(ox + 2, oy + 2, 12, 3);
      ctx.fillRect(ox + 2, oy + 6, 12, 3);
      ctx.fillRect(ox + 2, oy + 10, 12, 4);
      // Lid seam & gold latch
      ctx.fillStyle = '#451a03';
      ctx.fillRect(ox + 2, oy + 5, 12, 1);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ox + 6, oy + 4, 4, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ox + 7, oy + 5, 2, 1);
      break;
    }
    case 37: {
      // Artisan Keg / Preserves Barrel: oak vertical staves, iron hoops & brass tap
      fill('#7c2d12');
      for (let x = 1; x < TILE_PX - 1; x += 3) {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(ox + x, oy + 1, 2, 14);
      }
      // Iron barrel bands
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox, oy + 3, TILE_PX, 2);
      ctx.fillRect(ox, oy + 11, TILE_PX, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ox + 2, oy + 3, 2, 1);
      ctx.fillRect(ox + 12, oy + 11, 2, 1);
      // Brass spigot
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 6, oy + 7, 4, 3);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(ox + 7, oy + 8, 2, 1);
      break;
    }
    case 38: {
      // CPU Extender T2: brushed titanium chassis + cyan neural circuit core
      fill('#1e293b');
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      // Glowing cyan CPU die & traces
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      // Pins
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox + 7, oy + 1, 2, 2);
      ctx.fillRect(ox + 7, oy + 13, 2, 2);
      ctx.fillRect(ox + 1, oy + 7, 2, 2);
      ctx.fillRect(ox + 13, oy + 7, 2, 2);
      break;
    }
    case 39: {
      // CPU Extender T3: dark alloy casing + violet quantum matrix core
      fill('#1e1b4b');
      ctx.fillStyle = '#312e81';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 3, oy + 3, 10, 10);
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      ctx.fillStyle = '#f5d0fe';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      // Corner diagnostic nodes
      ctx.fillStyle = '#c084fc';
      px(2, 2, '#c084fc');
      px(13, 2, '#c084fc');
      px(2, 13, '#c084fc');
      px(13, 13, '#c084fc');
      break;
    }
    case 40: {
      // CPU Extender T4: obsidian armor + gold-amber hypercore bus
      fill('#1c1917');
      ctx.fillStyle = '#44403c';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ox + 5, oy + 5, 6, 6);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      // Quad power buses
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 2, oy + 7, 2, 2);
      ctx.fillRect(ox + 12, oy + 7, 2, 2);
      ctx.fillRect(ox + 7, oy + 2, 2, 2);
      ctx.fillRect(ox + 7, oy + 12, 2, 2);
      break;
    }
    case 41: {
      // Power Capacitor: industrial slate bank + twin emerald charge cells
      fill('#0f172a');
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(ox + 3, oy + 3, 4, 10);
      ctx.fillRect(ox + 9, oy + 3, 4, 10);
      // Glowing charge bars
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(ox + 4, oy + 4, 2, 8);
      ctx.fillRect(ox + 10, oy + 4, 2, 8);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(ox + 4, oy + 5, 2, 2);
      ctx.fillRect(ox + 10, oy + 5, 2, 2);
      // Top copper bus bar
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox + 3, oy + 1, 10, 2);
      break;
    }
    case 42: {
      // Cargo Extender: reinforced ribbed orange-steel logistics module
      fill('#334155');
      ctx.fillStyle = '#475569';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(ox + 2, oy + 3, 12, 10);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(ox + 3, oy + 4, 10, 2);
      ctx.fillRect(ox + 3, oy + 7, 10, 2);
      ctx.fillRect(ox + 3, oy + 10, 10, 2);
      // Center lock clasp
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    }
    case 43: {
      // Clone Chamber: reinforced white-slate medical pod with glowing cyan bio-cylinder & DNA rings
      fill('#1e293b');
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 1, oy, 14, 2);
      ctx.fillRect(ox + 1, oy + 14, 14, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox, oy + 2, 3, 12);
      ctx.fillRect(ox + 13, oy + 2, 3, 12);
      // Glowing cyan bio-regeneration glass tube
      ctx.fillStyle = '#083344';
      ctx.fillRect(ox + 3, oy + 2, 10, 12);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(ox + 4, oy + 3, 8, 10);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(ox + 6, oy + 3, 4, 10);
      // Horizontal scan rings & bright bio-core
      ctx.fillStyle = '#ecfeff';
      ctx.fillRect(ox + 5, oy + 5, 6, 1);
      ctx.fillRect(ox + 5, oy + 8, 6, 2);
      ctx.fillRect(ox + 5, oy + 11, 6, 1);
      // Medical status LEDs on frame
      px(1, 4, '#22c55e');
      px(14, 4, '#22c55e');
      px(1, 11, '#38bdf8');
      px(14, 11, '#38bdf8');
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
  waterTexture: THREE.CanvasTexture;
  waterMaterial: THREE.MeshStandardMaterial;
  tilePreviews: Record<number, string>;
  dispose: () => void;
}

function createProceduralWaterCanvas(): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const wctx = c.getContext('2d')!;

  // Tileable caustic & wave pattern (white/bright-cyan grayscale base so planet waterTint colors it cleanly)
  const img = wctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const wave1 = Math.sin(u * 2 + Math.cos(v * 2) * 0.9);
      const wave2 = Math.cos(v * 3 - Math.sin(u * 2 + v) * 0.85);
      const caustic = Math.pow(Math.max(0, (wave1 + wave2) * 0.5), 2.2);
      const shimmer = Math.sin(u * 4 + v * 3) * 0.08;
      const lum = Math.max(0.62, Math.min(1.0, 0.78 + caustic * 0.24 + shimmer));

      const r = Math.round(212 * lum + caustic * 42);
      const g = Math.round(244 * lum + caustic * 18);
      const b = Math.round(255 * lum);

      const idx = (y * size + x) * 4;
      data[idx] = Math.min(255, r);
      data[idx + 1] = Math.min(255, g);
      data[idx + 2] = Math.min(255, b);
      data[idx + 3] = 255;
    }
  }
  wctx.putImageData(img, 0, 0);

  // Subtle bright foam highlights that wrap seamlessly
  wctx.fillStyle = 'rgba(235, 252, 255, 0.34)';
  for (let i = 0; i < 6; i++) {
    const rx = (i * 19 + 5) % size;
    const ry = (i * 29 + 11) % size;
    wctx.fillRect(rx, ry, 7, 1);
    wctx.fillRect((rx + 2) % size, (ry + 1) % size, 4, 1);
  }
  return c;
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

  const waterCanvas = createProceduralWaterCanvas();
  const waterTexture = new THREE.CanvasTexture(waterCanvas);
  waterTexture.colorSpace = THREE.SRGBColorSpace;
  waterTexture.wrapS = THREE.RepeatWrapping;
  waterTexture.wrapT = THREE.RepeatWrapping;
  waterTexture.magFilter = THREE.LinearFilter;
  waterTexture.minFilter = THREE.LinearMipmapLinearFilter;
  waterTexture.anisotropy = Math.min(4, maxAnisotropy);
  waterTexture.needsUpdate = true;

  const waterMaterial = new THREE.MeshStandardMaterial({
    map: waterTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.76,
    roughness: 0.12,
    metalness: 0.18,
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
    ictx.clearRect(0, 0, 32, 32);
    if (def.id === 24) {
      // Dedicated tinted water icon preview
      ictx.drawImage(waterCanvas, 0, 0, waterCanvas.width, waterCanvas.height, 0, 0, 32, 32);
      ictx.fillStyle = 'rgba(14, 165, 233, 0.35)';
      ictx.fillRect(0, 0, 32, 32);
    } else {
      const tileIdx = def.tiles[1];
      const col = tileIdx % ATLAS_COLS;
      const row = Math.floor(tileIdx / ATLAS_COLS);
      ictx.drawImage(canvas, col * TILE_PX, row * TILE_PX, TILE_PX, TILE_PX, 0, 0, 32, 32);
    }
    tilePreviews[def.id as BlockIdValue] = iconCanvas.toDataURL();
  }

  return {
    texture,
    opaqueMaterial,
    transparentMaterial,
    waterTexture,
    waterMaterial,
    tilePreviews,
    dispose: () => {
      texture.dispose();
      opaqueMaterial.dispose();
      transparentMaterial.dispose();
      waterTexture.dispose();
      waterMaterial.dispose();
    },
  };
}

import type { BlockId as BlockIdMap, BlockIdValue, BlueprintDef, BlueprintItem, ShipClass } from './types';

export type BlueprintCategory = 'base' | ShipClass;

export interface BlueprintClassMeta {
  id: BlueprintCategory;
  label: string;
  shortLabel: string;
  accentColor: string;
  description: string;
}

export const BLUEPRINT_CLASS_ORDER: BlueprintCategory[] = ['base', 'hover', 'small', 'large'];

export const BLUEPRINT_CLASS_META: Record<BlueprintCategory, BlueprintClassMeta> = {
  base: {
    id: 'base',
    label: 'Bases & Estruturas',
    shortLabel: 'Bases',
    accentColor: '#34d399',
    description: 'Abrigos, fazendas, fortes e usinas de energia para superfície planetária.',
  },
  hover: {
    id: 'hover',
    label: 'Planadores (HV)',
    shortLabel: 'HV Planador',
    accentColor: '#22d3ee',
    description: 'Veículos terrestres planadores ágeis que flutuam sobre terreno e cânions.',
  },
  small: {
    id: 'small',
    label: 'Naves Pequenas (SV)',
    shortLabel: 'SV Pequena',
    accentColor: '#38bdf8',
    description: 'Caças, ônibus orbitais e exploradores leves para planeta, órbita e minhocas.',
  },
  large: {
    id: 'large',
    label: 'Naves Capitais (CV)',
    shortLabel: 'CV Capital',
    accentColor: '#fbbf24',
    description: 'Fragatas, cargueiros, arcas e encouraçados interestelares com interior caminhável.',
  },
};

export function getBlueprintCategory(bp: Pick<BlueprintDef, 'shipClass'>): BlueprintCategory {
  return bp.shipClass ?? 'base';
}

export function createFactoryBlueprints(BlockId: typeof BlockIdMap): BlueprintDef[] {
  /**
   * Helper to build clean, deduplicated voxel structures without accidental overlapping coordinates.
   * Later `set()` calls cleanly override earlier blocks at the same `(dx, dy, dz)`.
   */
  const buildVoxels = (
    painter: (set: (dx: number, dy: number, dz: number, block: BlockIdValue) => void) => void,
  ): BlueprintItem[] => {
    const map = new Map<string, BlueprintItem>();
    const set = (dx: number, dy: number, dz: number, block: BlockIdValue) => {
      const key = `${dx},${dy},${dz}`;
      if (block === BlockId.AIR) {
        map.delete(key);
        return;
      }
      map.set(key, { dx, dy, dz, block });
    };
    painter(set);
    return Array.from(map.values());
  };

  return [
  // =========================================================================
  // CLASSE 1: BASES & ESTRUTURAS (5 Blueprints)
  // =========================================================================
  {
    id: 'mini_base',
    name: 'Base 01: Módulo Habitável Compacto',
    description: 'Abrigo pressurizado 5×4×5 com vidro, farol, bancada, baú, painéis solares e gerador de O₂.',
    roleTag: 'Iniciante',
    cost: [
      { block: BlockId.BASE_HULL, count: 10 },
      { block: BlockId.SPACE_GLASS, count: 4 },
      { block: BlockId.O2_GENERATOR, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          set(x, 4, z, Math.abs(x) <= 1 && Math.abs(z) <= 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
          const edge = Math.abs(x) === 2 || Math.abs(z) === 2;
          if (edge) {
            for (let y = 1; y <= 3; y++) {
              if (z === 2 && x === 0 && (y === 1 || y === 2)) continue;
              const isWindow =
                y === 2 &&
                (Math.abs(x) <= 1 || Math.abs(z) <= 1) &&
                !(Math.abs(x) === 2 && Math.abs(z) === 2);
              set(x, y, z, isWindow ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
            }
          }
        }
      }
      set(-1, 1, -1, BlockId.O2_GENERATOR);
      set(1, 1, -1, BlockId.BASE_LAMP);
      set(-1, 1, 1, BlockId.CRAFTING_BENCH);
      set(1, 1, 1, BlockId.STORAGE_CRATE);
      set(-2, 5, -2, BlockId.SOLAR_PANEL);
      set(2, 5, -2, BlockId.SOLAR_PANEL);
    }),
  },
  {
    id: 'hybrid_power_plant',
    name: 'Base 02: Usina Híbrida (Energia & Água)',
    description: 'Plataforma energética com Painéis Solares, Turbina Eólica, Bomba Hidrelétrica e Gerador a Carvão.',
    roleTag: 'Energia',
    cost: [
      { block: BlockId.BASE_HULL, count: 8 },
      { block: BlockId.SOLAR_PANEL, count: 2 },
      { block: BlockId.WIND_TURBINE, count: 1 },
      { block: BlockId.WATER_PUMP, count: 1 },
      { block: BlockId.COAL_GENERATOR, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      for (let x = -1; x <= 1; x++) {
        for (let z = -1; z <= 1; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
        }
      }
      set(-1, 1, -1, BlockId.SOLAR_PANEL);
      set(1, 1, -1, BlockId.SOLAR_PANEL);
      set(0, 1, 0, BlockId.COAL_GENERATOR);
      set(-1, 1, 1, BlockId.WATER_PUMP);
      set(1, 1, 1, BlockId.BASE_HULL);
      set(1, 2, 1, BlockId.BASE_HULL);
      set(1, 3, 1, BlockId.WIND_TURBINE);
    }),
  },
  {
    id: 'greenhouse_farm_base',
    name: 'Base 03: Estufa & Fazenda Orbital',
    description: 'Estufa panorâmica 7×5×7 com Terra Arada, Aspersor de Irídio 5×5, Espantalho, Barris Artesanais e Caixa de Expedição.',
    roleTag: 'Fazendinha',
    cost: [
      { block: BlockId.BASE_HULL, count: 16 },
      { block: BlockId.SPACE_GLASS, count: 12 },
      { block: BlockId.IRIDIUM_SPRINKLER, count: 1 },
      { block: BlockId.SCARECROW, count: 1 },
      { block: BlockId.ARTISAN_KEG, count: 2 },
      { block: BlockId.SHIPPING_BIN, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      for (let x = -3; x <= 3; x++) {
        for (let z = -3; z <= 3; z++) {
          const isBorder = Math.abs(x) === 3 || Math.abs(z) === 3;
          const isPlot = Math.abs(x) <= 2 && Math.abs(z) <= 2 && !(x === 0 && z === 0);
          set(x, 0, z, isPlot ? BlockId.FARMLAND : BlockId.BASE_HULL);
          // Glass roof dome
          set(x, 4, z, Math.abs(x) <= 2 && Math.abs(z) <= 2 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
          if (isBorder) {
            for (let y = 1; y <= 3; y++) {
              if (z === 3 && x === 0 && (y === 1 || y === 2)) continue;
              const isCorner = Math.abs(x) === 3 && Math.abs(z) === 3;
              set(x, y, z, isCorner || y === 3 ? BlockId.BASE_HULL : BlockId.SPACE_GLASS);
            }
          }
        }
      }
      // Center Iridium Sprinkler + Scarecrow + Artisan station + Shipping Bin
      set(0, 0, 0, BlockId.BASE_HULL);
      set(0, 1, 0, BlockId.IRIDIUM_SPRINKLER);
      set(0, 1, -2, BlockId.SCARECROW);
      set(-2, 1, -2, BlockId.ARTISAN_KEG);
      set(2, 1, -2, BlockId.ARTISAN_KEG);
      set(-2, 1, 2, BlockId.SHIPPING_BIN);
      set(2, 1, 2, BlockId.HYDROPONICS);
      set(-3, 5, -3, BlockId.SOLAR_PANEL);
      set(3, 5, -3, BlockId.SOLAR_PANEL);
      set(0, 3, 2, BlockId.BASE_LAMP);
    }),
  },
  {
    id: 'orbital_fortress_bunker',
    name: 'Base 04: Forte Blindado & Torre de Vigia',
    description: 'Casamata militar 7×6×7 com Escotilhas pressurizadas, deck superior de tiro 360°, Bancada, Baús e Gerador de O₂.',
    roleTag: 'Defesa',
    cost: [
      { block: BlockId.BASE_HULL, count: 24 },
      { block: BlockId.SPACE_GLASS, count: 6 },
      { block: BlockId.SHIP_DOOR, count: 2 },
      { block: BlockId.O2_GENERATOR, count: 1 },
      { block: BlockId.STORAGE_CRATE, count: 2 },
      { block: BlockId.SOLAR_PANEL, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // Lower bunker 7x4x7
      for (let x = -3; x <= 3; x++) {
        for (let z = -3; z <= 3; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          set(x, 4, z, BlockId.BASE_HULL);
          const isWall = Math.abs(x) === 3 || Math.abs(z) === 3;
          if (isWall) {
            for (let y = 1; y <= 3; y++) {
              if (z === 3 && x === 0 && (y === 1 || y === 2)) {
                set(x, y, z, BlockId.SHIP_DOOR);
              } else {
                const slit = y === 2 && (Math.abs(x) === 1 || Math.abs(z) === 1) && !(Math.abs(x) === 3 && Math.abs(z) === 3);
                set(x, y, z, slit ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
              }
            }
          }
        }
      }
      // Upper crenellated watch parapet + central command lookout
      for (let x = -3; x <= 3; x++) {
        for (let z = -3; z <= 3; z++) {
          const isEdge = Math.abs(x) === 3 || Math.abs(z) === 3;
          if (isEdge && (Math.abs(x) + Math.abs(z)) % 2 === 0) {
            set(x, 5, z, BlockId.BASE_HULL);
          }
        }
      }
      set(-2, 1, -2, BlockId.O2_GENERATOR);
      set(2, 1, -2, BlockId.CRAFTING_BENCH);
      set(-2, 1, 0, BlockId.STORAGE_CRATE);
      set(2, 1, 0, BlockId.STORAGE_CRATE);
      set(0, 3, 0, BlockId.BASE_LAMP);
      set(-2, 5, -2, BlockId.SOLAR_PANEL);
      set(2, 5, -2, BlockId.SOLAR_PANEL);
      set(0, 5, 0, BlockId.BASE_LAMP);
    }),
  },
  {
    id: 'tokamak_fusion_plant',
    name: 'Base 05: Central Nuclear Fissão & Fusão',
    description: 'Complexo energético endgame 7×5×7 com Reator de Fissão, Reator de Fusão Tokamak, Bomba Hidrelétrica e tanque de água.',
    roleTag: 'Endgame · kW',
    cost: [
      { block: BlockId.BASE_HULL, count: 22 },
      { block: BlockId.FISSION_REACTOR, count: 1 },
      { block: BlockId.FUSION_REACTOR, count: 1 },
      { block: BlockId.WATER_PUMP, count: 1 },
      { block: BlockId.SOLAR_PANEL, count: 4 },
      { block: BlockId.SPACE_GLASS, count: 6 },
    ],
    blocks: buildVoxels((set) => {
      // Heavy containment platform 7x7
      for (let x = -3; x <= 3; x++) {
        for (let z = -3; z <= 3; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
        }
      }
      // Recessed cooling pool for Water Pump (2x2 water source)
      set(-2, 1, 1, BlockId.WATER);
      set(-1, 1, 1, BlockId.WATER);
      set(-2, 1, 2, BlockId.WATER);
      set(-1, 1, 2, BlockId.WATER);
      // Basin rim
      for (let x = -3; x <= 0; x++) {
        set(x, 1, 0, BlockId.BASE_HULL);
        set(x, 1, 3, BlockId.BASE_HULL);
      }
      set(-3, 1, 1, BlockId.BASE_HULL);
      set(-3, 1, 2, BlockId.BASE_HULL);
      set(0, 1, 1, BlockId.WATER_PUMP);
      set(0, 1, 2, BlockId.BASE_HULL);

      // Reactor containment hall on north side (z = -3..-1)
      for (let x = -3; x <= 3; x++) {
        for (let y = 1; y <= 3; y++) {
          set(x, y, -3, Math.abs(x) <= 1 && y === 2 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        }
      }
      for (let z = -3; z <= -1; z++) {
        for (let y = 1; y <= 3; y++) {
          set(-3, y, z, BlockId.BASE_HULL);
          set(3, y, z, BlockId.BASE_HULL);
        }
      }
      for (let x = -3; x <= 3; x++) {
        for (let z = -3; z <= -1; z++) {
          set(x, 4, z, Math.abs(x) <= 1 && z === -2 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        }
      }
      set(-1, 1, -2, BlockId.FISSION_REACTOR);
      set(1, 1, -2, BlockId.FUSION_REACTOR);
      set(2, 1, 1, BlockId.CRAFTING_BENCH);
      set(2, 1, 2, BlockId.STORAGE_CRATE);
      set(0, 3, -2, BlockId.BASE_LAMP);
      set(-3, 5, -3, BlockId.SOLAR_PANEL);
      set(-1, 5, -3, BlockId.SOLAR_PANEL);
      set(1, 5, -3, BlockId.SOLAR_PANEL);
      set(3, 5, -3, BlockId.SOLAR_PANEL);
    }),
  },

  // =========================================================================
  // CLASSE 2: VEÍCULOS PLANADORES — HV (5 Blueprints · max 56 blocos, ±5)
  // =========================================================================
  {
    id: 'hover_vessel',
    name: 'HV-01: Planador Explorador',
    description: 'Veículo terrestre planador equilibrado com 2 propulsores, cabine panorâmica e 1 Módulo de Carga (170 cap.).',
    shipClass: 'hover',
    roleTag: 'Equilibrado',
    cost: [
      { block: BlockId.HOVER_CORE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 2 },
      { block: BlockId.BASE_HULL, count: 5 },
      { block: BlockId.CARGO_POD, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      set(0, 0, -2, BlockId.BASE_HULL);
      set(0, 0, -1, BlockId.HOVER_CORE);
      set(0, 1, -1, BlockId.SPACE_GLASS);
      set(0, 0, 0, BlockId.CARGO_POD);
      set(-1, 0, 0, BlockId.BASE_HULL);
      set(1, 0, 0, BlockId.BASE_HULL);
      set(-1, 0, -1, BlockId.BASE_HULL);
      set(1, 0, -1, BlockId.BASE_HULL);
      set(-1, 0, 1, BlockId.SHIP_THRUSTER);
      set(1, 0, 1, BlockId.SHIP_THRUSTER);
      set(0, 0, 1, BlockId.BASE_LAMP);
    }),
  },
  {
    id: 'hv_scout_buggy',
    name: 'HV-02: Moto-Planador Batedor',
    description: 'Veículo planador ultraleve e econômico para exploração rápida de cavernas, POIs e fazendas (apenas 8 blocos!).',
    shipClass: 'hover',
    roleTag: 'Econômico',
    cost: [
      { block: BlockId.HOVER_CORE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 1 },
      { block: BlockId.BASE_HULL, count: 4 },
      { block: BlockId.SPACE_GLASS, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      set(0, 0, -2, BlockId.BASE_LAMP);
      set(0, 0, -1, BlockId.HOVER_CORE);
      set(0, 1, -1, BlockId.SPACE_GLASS);
      set(-1, 0, 0, BlockId.BASE_HULL);
      set(0, 0, 0, BlockId.BASE_HULL);
      set(1, 0, 0, BlockId.BASE_HULL);
      set(0, 0, 1, BlockId.BASE_HULL);
      set(0, 0, 2, BlockId.SHIP_THRUSTER);
    }),
  },
  {
    id: 'hv_cargo_hauler',
    name: 'HV-03: Caminhão Planador de Carga',
    description: 'Transporte pesado de mineração com 4 Módulos de Carga (+200 cap.), Baú, Painéis Solares e 3 propulsores.',
    shipClass: 'hover',
    roleTag: 'Carga Pesada',
    cost: [
      { block: BlockId.HOVER_CORE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 3 },
      { block: BlockId.CARGO_POD, count: 4 },
      { block: BlockId.BASE_HULL, count: 10 },
      { block: BlockId.SOLAR_PANEL, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // Wide flatbed chassis 3x5
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 2; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
        }
      }
      // Front cab
      set(0, 0, -2, BlockId.HOVER_CORE);
      set(-1, 1, -2, BlockId.SPACE_GLASS);
      set(0, 1, -2, BlockId.SPACE_GLASS);
      set(1, 1, -2, BlockId.SPACE_GLASS);
      // 4 Cargo Pods + Storage Crate + 2 Solar Panels
      set(-1, 1, 0, BlockId.CARGO_POD);
      set(1, 1, 0, BlockId.CARGO_POD);
      set(-1, 1, 1, BlockId.CARGO_POD);
      set(1, 1, 1, BlockId.CARGO_POD);
      set(0, 1, 0, BlockId.STORAGE_CRATE);
      set(0, 1, -1, BlockId.BASE_LAMP);
      set(-1, 2, 0, BlockId.SOLAR_PANEL);
      set(1, 2, 0, BlockId.SOLAR_PANEL);
      // 3 rear thrusters
      set(-1, 0, 3, BlockId.SHIP_THRUSTER);
      set(0, 0, 3, BlockId.SHIP_THRUSTER);
      set(1, 0, 3, BlockId.SHIP_THRUSTER);
    }),
  },
  {
    id: 'hv_armored_tank',
    name: 'HV-04: Tanque Planador Blindado',
    description: 'Blindado planetário de assalto com chassi largo reforçado, 4 propulsores, Gerador a Carvão e Gerador de O₂.',
    shipClass: 'hover',
    roleTag: 'Combate',
    cost: [
      { block: BlockId.HOVER_CORE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 4 },
      { block: BlockId.BASE_HULL, count: 16 },
      { block: BlockId.COAL_GENERATOR, count: 1 },
      { block: BlockId.O2_GENERATOR, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      // Heavy armored hull base 3x5 + side skirts
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 2; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
        }
      }
      for (let z = -1; z <= 2; z++) {
        set(-2, 0, z, BlockId.BASE_HULL);
        set(2, 0, z, BlockId.BASE_HULL);
      }
      set(0, 0, -2, BlockId.HOVER_CORE);
      // Upper armored glacis & turret
      set(0, 1, -3, BlockId.BASE_HULL); // front cannon barrel
      set(0, 1, -2, BlockId.BASE_HULL);
      set(-1, 1, -1, BlockId.SPACE_GLASS);
      set(0, 1, -1, BlockId.BASE_HULL);
      set(1, 1, -1, BlockId.SPACE_GLASS);
      set(0, 2, -1, BlockId.BASE_LAMP);
      set(-1, 1, 0, BlockId.O2_GENERATOR);
      set(0, 1, 0, BlockId.CARGO_POD);
      set(1, 1, 0, BlockId.COAL_GENERATOR);
      set(0, 1, 1, BlockId.BASE_HULL);
      // 4 rear thrusters
      set(-2, 0, 3, BlockId.SHIP_THRUSTER);
      set(-1, 0, 3, BlockId.SHIP_THRUSTER);
      set(1, 0, 3, BlockId.SHIP_THRUSTER);
      set(2, 0, 3, BlockId.SHIP_THRUSTER);
    }),
  },
  {
    id: 'hv_mobile_lab',
    name: 'HV-05: Laboratório Móvel Planador',
    description: 'Trailer científico completo de superfície: Bancada de Fabricação, Estufa Hidropônica, O₂, Baú, 2 Porões e Solares.',
    shipClass: 'hover',
    roleTag: 'Expedição',
    cost: [
      { block: BlockId.HOVER_CORE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 3 },
      { block: BlockId.BASE_HULL, count: 16 },
      { block: BlockId.CRAFTING_BENCH, count: 1 },
      { block: BlockId.HYDROPONICS, count: 1 },
      { block: BlockId.O2_GENERATOR, count: 1 },
      { block: BlockId.CARGO_POD, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // 3x5 floor (z = -2..2, core at z = -2 so rear thrusters at z = 3 have |dz| = 5 <= 5)
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 2; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
        }
      }
      set(0, 0, -2, BlockId.HOVER_CORE);
      set(-1, 1, -2, BlockId.SPACE_GLASS);
      set(0, 1, -2, BlockId.SPACE_GLASS);
      set(1, 1, -2, BlockId.SPACE_GLASS);
      // Lab modules
      set(-1, 1, -1, BlockId.CRAFTING_BENCH);
      set(1, 1, -1, BlockId.O2_GENERATOR);
      set(-1, 1, 0, BlockId.HYDROPONICS);
      set(1, 1, 0, BlockId.STORAGE_CRATE);
      set(-1, 1, 1, BlockId.CARGO_POD);
      set(1, 1, 1, BlockId.CARGO_POD);
      set(0, 1, 2, BlockId.BASE_LAMP);
      // Roof solar array
      for (let x = -1; x <= 1; x++) {
        set(x, 2, -1, x === 0 ? BlockId.SPACE_GLASS : BlockId.SOLAR_PANEL);
        set(x, 2, 0, x === 0 ? BlockId.SPACE_GLASS : BlockId.SOLAR_PANEL);
        set(x, 2, 1, BlockId.BASE_HULL);
      }
      // 3 rear thrusters
      set(-1, 0, 3, BlockId.SHIP_THRUSTER);
      set(0, 0, 3, BlockId.SHIP_THRUSTER);
      set(1, 0, 3, BlockId.SHIP_THRUSTER);
    }),
  },

  // =========================================================================
  // CLASSE 3: NAVES PEQUENAS — SV (5 Blueprints · max 110 blocos, ±6)
  // =========================================================================
  {
    id: 'small_modular_ship',
    name: 'SV-01: Nave Pequena Caminhável',
    description: 'Nave SV clássica com cabine interna caminhável, janelas panorâmicas, Escotilha traseira, O₂, Porão e 2 propulsores.',
    shipClass: 'small',
    roleTag: 'Equilibrada',
    cost: [
      { block: BlockId.SHIP_COCKPIT, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 2 },
      { block: BlockId.BASE_HULL, count: 14 },
      { block: BlockId.SPACE_GLASS, count: 5 },
      { block: BlockId.CARGO_POD, count: 1 },
      { block: BlockId.SHIP_DOOR, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 2; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const isRoofGlass = x === 0 && (z === -1 || z === 0);
          set(x, 3, z, isRoofGlass ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        }
      }
      set(0, 1, -2, BlockId.SHIP_COCKPIT);
      set(-1, 1, -2, BlockId.SPACE_GLASS);
      set(1, 1, -2, BlockId.SPACE_GLASS);
      set(-1, 2, -2, BlockId.SPACE_GLASS);
      set(0, 2, -2, BlockId.SPACE_GLASS);
      set(1, 2, -2, BlockId.SPACE_GLASS);
      for (let z = -1; z <= 1; z++) {
        set(-1, 1, z, z === 0 ? BlockId.CARGO_POD : BlockId.BASE_HULL);
        set(1, 1, z, z === 0 ? BlockId.O2_GENERATOR : BlockId.BASE_HULL);
        set(-1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      set(-1, 1, 2, BlockId.BASE_HULL);
      set(1, 1, 2, BlockId.BASE_HULL);
      set(-1, 2, 2, BlockId.BASE_HULL);
      set(1, 2, 2, BlockId.BASE_HULL);
      set(0, 1, 2, BlockId.SHIP_DOOR);
      set(0, 2, 2, BlockId.SHIP_DOOR);
      set(-2, 1, 0, BlockId.BASE_HULL);
      set(2, 1, 0, BlockId.BASE_HULL);
      set(-2, 1, 1, BlockId.BASE_HULL);
      set(2, 1, 1, BlockId.BASE_HULL);
      set(-2, 1, 2, BlockId.SHIP_THRUSTER);
      set(2, 1, 2, BlockId.SHIP_THRUSTER);
      set(0, 3, 1, BlockId.BASE_LAMP);
    }),
  },
  {
    id: 'sv_dart_interceptor',
    name: 'SV-02: Caça Interceptador Dardo',
    description: 'Caça orbital em asa-delta ultra veloz e barato com 4 propulsores, ideal para combate espacial e acesso rápido à órbita.',
    shipClass: 'small',
    roleTag: 'Caça Rápido',
    cost: [
      { block: BlockId.SHIP_COCKPIT, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 4 },
      { block: BlockId.BASE_HULL, count: 12 },
      { block: BlockId.SPACE_GLASS, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // Sleek fuselage nose to tail (z = -3..2)
      set(0, 0, -3, BlockId.BASE_HULL);
      set(0, 0, -2, BlockId.BASE_HULL);
      set(0, 1, -2, BlockId.SPACE_GLASS);
      set(0, 0, -1, BlockId.BASE_HULL);
      set(0, 1, -1, BlockId.SHIP_COCKPIT);
      set(0, 2, -1, BlockId.SPACE_GLASS);
      set(0, 0, 0, BlockId.BASE_HULL);
      set(0, 1, 0, BlockId.O2_GENERATOR);
      set(0, 0, 1, BlockId.BASE_HULL);
      set(0, 1, 1, BlockId.CARGO_POD);
      set(0, 2, 1, BlockId.BASE_LAMP);
      set(0, 0, 2, BlockId.SHIP_THRUSTER);
      set(0, 1, 2, BlockId.SHIP_THRUSTER);
      // Swept delta wings (x = ±1..±3)
      for (const s of [-1, 1]) {
        set(s * 1, 0, 0, BlockId.BASE_HULL);
        set(s * 1, 0, 1, BlockId.BASE_HULL);
        set(s * 2, 0, 1, BlockId.BASE_HULL);
        set(s * 3, 0, 2, BlockId.BASE_HULL);
        set(s * 2, 0, 2, BlockId.SHIP_THRUSTER);
      }
    }),
  },
  {
    id: 'sv_orbital_shuttle',
    name: 'SV-03: Ônibus Orbital de Tripulação',
    description: 'Transporte orbital de passageiros e suprimentos com cabine caminhável, Escotilha, 2 Porões, O₂, Solares e 3 propulsores.',
    shipClass: 'small',
    roleTag: 'Transporte',
    cost: [
      { block: BlockId.SHIP_COCKPIT, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 3 },
      { block: BlockId.BASE_HULL, count: 16 },
      { block: BlockId.SPACE_GLASS, count: 6 },
      { block: BlockId.CARGO_POD, count: 2 },
      { block: BlockId.SHIP_DOOR, count: 2 },
      { block: BlockId.SOLAR_PANEL, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // 3x5 shuttle body (walkable x=0, y=1..2, z=-1..1)
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 2; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const roof =
            Math.abs(x) === 1 && z === 0
              ? BlockId.SOLAR_PANEL
              : x === 0 && z === -1
                ? BlockId.SPACE_GLASS
                : BlockId.BASE_HULL;
          set(x, 3, z, roof);
        }
      }
      // Cockpit nose
      set(0, 1, -2, BlockId.SHIP_COCKPIT);
      set(-1, 1, -2, BlockId.SPACE_GLASS);
      set(1, 1, -2, BlockId.SPACE_GLASS);
      set(-1, 2, -2, BlockId.SPACE_GLASS);
      set(0, 2, -2, BlockId.SPACE_GLASS);
      set(1, 2, -2, BlockId.SPACE_GLASS);
      // Side walls with 2 Cargo Pods + O2 + Crafting Bench
      set(-1, 1, -1, BlockId.CARGO_POD);
      set(1, 1, -1, BlockId.O2_GENERATOR);
      set(-1, 1, 0, BlockId.CARGO_POD);
      set(1, 1, 0, BlockId.CRAFTING_BENCH);
      set(-1, 1, 1, BlockId.BASE_HULL);
      set(1, 1, 1, BlockId.BASE_HULL);
      for (let z = -1; z <= 1; z++) {
        set(-1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Rear bulkhead + Airlock + 3 Thrusters
      set(-1, 1, 2, BlockId.BASE_HULL);
      set(1, 1, 2, BlockId.BASE_HULL);
      set(-1, 2, 2, BlockId.BASE_HULL);
      set(1, 2, 2, BlockId.BASE_HULL);
      set(0, 1, 2, BlockId.SHIP_DOOR);
      set(0, 2, 2, BlockId.SHIP_DOOR);
      set(-1, 1, 3, BlockId.SHIP_THRUSTER);
      set(1, 1, 3, BlockId.SHIP_THRUSTER);
      set(0, 3, 2, BlockId.SHIP_THRUSTER);
      set(0, 3, 1, BlockId.BASE_LAMP);
    }),
  },
  {
    id: 'sv_wormhole_explorer',
    name: 'SV-04: Explorador de Minhoca (Salto)',
    description: 'Nave SV científica caminhável equipada com Motor de Salto, Estufa, Carvão, O₂ e 4 propulsores — pronta para saltos locais e Buracos de Minhoca!',
    shipClass: 'small',
    roleTag: 'Buraco Negro',
    cost: [
      { block: BlockId.SHIP_COCKPIT, count: 1 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 4 },
      { block: BlockId.BASE_HULL, count: 18 },
      { block: BlockId.HYDROPONICS, count: 1 },
      { block: BlockId.COAL_GENERATOR, count: 1 },
      { block: BlockId.SHIP_DOOR, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // 3x6 walkable long-range explorer (x=-1..1, z=-2..3)
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 3; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const isRoofWindow = x === 0 && (z === -1 || z === 1);
          set(x, 3, z, isRoofWindow ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        }
      }
      // Panoramic cockpit (z = -2)
      set(0, 1, -2, BlockId.SHIP_COCKPIT);
      set(-1, 1, -2, BlockId.SPACE_GLASS);
      set(1, 1, -2, BlockId.SPACE_GLASS);
      set(-1, 2, -2, BlockId.SPACE_GLASS);
      set(0, 2, -2, BlockId.SPACE_GLASS);
      set(1, 2, -2, BlockId.SPACE_GLASS);
      // Interior modules along walls (z = -1..2)
      set(-1, 1, -1, BlockId.O2_GENERATOR);
      set(1, 1, -1, BlockId.HYDROPONICS);
      set(-1, 1, 0, BlockId.CARGO_POD);
      set(1, 1, 0, BlockId.STORAGE_CRATE);
      set(-1, 1, 1, BlockId.JUMP_DRIVE);
      set(1, 1, 1, BlockId.COAL_GENERATOR);
      set(-1, 1, 2, BlockId.BASE_HULL);
      set(1, 1, 2, BlockId.BASE_HULL);
      for (let z = -1; z <= 2; z++) {
        set(-1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Rear airlock (z = 3)
      set(-1, 1, 3, BlockId.BASE_HULL);
      set(1, 1, 3, BlockId.BASE_HULL);
      set(-1, 2, 3, BlockId.BASE_HULL);
      set(1, 2, 3, BlockId.BASE_HULL);
      set(0, 1, 3, BlockId.SHIP_DOOR);
      set(0, 2, 3, BlockId.SHIP_DOOR);
      set(0, 3, 2, BlockId.BASE_LAMP);
      // Twin sensor wings + 4 thrusters
      for (const sx of [-2, 2]) {
        set(sx, 1, 0, BlockId.BASE_HULL);
        set(sx, 1, 1, BlockId.BASE_HULL);
        set(sx, 1, 2, BlockId.BASE_HULL);
        set(sx, 1, 3, BlockId.SHIP_THRUSTER);
        set(sx, 2, 3, BlockId.SHIP_THRUSTER);
      }
    }),
  },
  {
    id: 'sv_heavy_gunship',
    name: 'SV-05: Corveta Pesada de Assalto',
    description: 'Nave SV de combate pesado com 6 propulsores, Motor de Salto, Reator de Fissão, 2 Porões, O₂ e interior caminhável blindado.',
    shipClass: 'small',
    roleTag: 'Assalto Pesado',
    cost: [
      { block: BlockId.SHIP_COCKPIT, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 6 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.FISSION_REACTOR, count: 1 },
      { block: BlockId.CARGO_POD, count: 2 },
      { block: BlockId.BASE_HULL, count: 22 },
      { block: BlockId.SHIP_DOOR, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // Heavy gunship core 3x6
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 3; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          set(x, 3, z, BlockId.BASE_HULL);
        }
      }
      // Armored nose & cockpit
      set(0, 1, -3, BlockId.BASE_HULL);
      set(0, 1, -2, BlockId.SHIP_COCKPIT);
      set(-1, 1, -2, BlockId.BASE_HULL);
      set(1, 1, -2, BlockId.BASE_HULL);
      set(-1, 2, -2, BlockId.SPACE_GLASS);
      set(0, 2, -2, BlockId.SPACE_GLASS);
      set(1, 2, -2, BlockId.SPACE_GLASS);
      // Heavy side modules
      set(-1, 1, -1, BlockId.CARGO_POD);
      set(1, 1, -1, BlockId.O2_GENERATOR);
      set(-1, 1, 0, BlockId.CARGO_POD);
      set(1, 1, 0, BlockId.CRAFTING_BENCH);
      set(-1, 1, 1, BlockId.JUMP_DRIVE);
      set(1, 1, 1, BlockId.FISSION_REACTOR);
      set(-1, 1, 2, BlockId.BASE_HULL);
      set(1, 1, 2, BlockId.BASE_HULL);
      for (let z = -1; z <= 2; z++) {
        set(-1, 2, z, BlockId.BASE_HULL);
        set(1, 2, z, BlockId.BASE_HULL);
      }
      // Rear hatch
      set(-1, 1, 3, BlockId.BASE_HULL);
      set(1, 1, 3, BlockId.BASE_HULL);
      set(-1, 2, 3, BlockId.BASE_HULL);
      set(1, 2, 3, BlockId.BASE_HULL);
      set(0, 1, 3, BlockId.SHIP_DOOR);
      set(0, 2, 3, BlockId.SHIP_DOOR);
      set(0, 3, 0, BlockId.BASE_LAMP);
      // Heavy armored weapon pods + 6 thrusters
      for (const sx of [-2, 2]) {
        set(sx, 1, -1, BlockId.BASE_HULL);
        set(sx, 1, 0, BlockId.BASE_HULL);
        set(sx, 1, 1, BlockId.BASE_HULL);
        set(sx, 1, 2, BlockId.BASE_HULL);
        set(sx, 2, 1, BlockId.BASE_HULL);
        set(sx, 2, 2, BlockId.BASE_HULL);
        set(sx, 1, 3, BlockId.SHIP_THRUSTER);
        set(sx, 2, 3, BlockId.SHIP_THRUSTER);
        set(sx * 1.5 > 0 ? 3 : -3, 1, 2, BlockId.BASE_HULL);
        set(sx * 1.5 > 0 ? 3 : -3, 1, 3, BlockId.SHIP_THRUSTER);
      }
    }),
  },

  // =========================================================================
  // CLASSE 4: NAVES CAPITAIS — CV (5 Blueprints · max 340 blocos, ±10)
  // =========================================================================
  {
    id: 'large_modular_ship',
    name: 'CV-01: Fragata Capital Caminhável',
    description: 'Nave Capital CV equilibrada 5×7 com Ponte Panorâmica, Bancada, Estufa, Porão, Fissão, Motor de Salto e 4 propulsores.',
    shipClass: 'large',
    roleTag: 'Equilibrada',
    cost: [
      { block: BlockId.SHIP_CORE_LARGE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 4 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.CARGO_POD, count: 2 },
      { block: BlockId.BASE_HULL, count: 28 },
      { block: BlockId.SPACE_GLASS, count: 8 },
      { block: BlockId.SHIP_DOOR, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      for (let x = -2; x <= 2; x++) {
        for (let z = -3; z <= 3; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const isSkyLight = Math.abs(x) <= 1 && (z === -1 || z === 1);
          const isSolar = Math.abs(x) === 2 && (z === -1 || z === 1);
          set(x, 3, z, isSkyLight ? BlockId.SPACE_GLASS : isSolar ? BlockId.SOLAR_PANEL : BlockId.BASE_HULL);
        }
      }
      for (let x = -2; x <= 2; x++) {
        set(x, 1, -3, x === 0 ? BlockId.SHIP_CORE_LARGE : Math.abs(x) === 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(x, 2, -3, Math.abs(x) <= 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      for (let z = -2; z <= 2; z++) {
        let leftBlock: BlockIdValue = BlockId.BASE_HULL;
        let rightBlock: BlockIdValue = BlockId.BASE_HULL;
        if (z === -1) {
          leftBlock = BlockId.CRAFTING_BENCH;
          rightBlock = BlockId.O2_GENERATOR;
        } else if (z === 0) {
          leftBlock = BlockId.CARGO_POD;
          rightBlock = BlockId.HYDROPONICS;
        } else if (z === 1) {
          leftBlock = BlockId.CARGO_POD;
          rightBlock = BlockId.STORAGE_CRATE;
        } else if (z === 2) {
          leftBlock = BlockId.JUMP_DRIVE;
          rightBlock = BlockId.FISSION_REACTOR;
        }
        set(-2, 1, z, leftBlock);
        set(2, 1, z, rightBlock);
        const sideWindow = z === -1 || z === 0;
        set(-2, 2, z, sideWindow ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(2, 2, z, sideWindow ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      for (let x = -2; x <= 2; x++) {
        if (x === 0) {
          set(0, 1, 3, BlockId.SHIP_DOOR);
          set(0, 2, 3, BlockId.SHIP_DOOR);
        } else {
          set(x, 1, 3, BlockId.BASE_HULL);
          set(x, 2, 3, x === -1 || x === 1 ? BlockId.BASE_LAMP : BlockId.BASE_HULL);
        }
      }
      for (const sx of [-3, 3]) {
        set(sx, 1, 0, BlockId.BASE_HULL);
        set(sx, 1, 1, BlockId.BASE_HULL);
        set(sx, 1, 2, BlockId.BASE_HULL);
        set(sx, 1, 3, BlockId.SHIP_THRUSTER);
        set(sx, 2, 3, BlockId.SHIP_THRUSTER);
      }
    }),
  },
  {
    id: 'cv_light_corvette',
    name: 'CV-02: Corveta Interestelar Compacta',
    description: 'A Nave Capital CV mais acessível para iniciar saltos interestelares rapidamente! Interior 3×6, Motor de Salto, O₂, Bancada e 3 propulsores.',
    shipClass: 'large',
    roleTag: '1ª Capital',
    cost: [
      { block: BlockId.SHIP_CORE_LARGE, count: 1 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 3 },
      { block: BlockId.BASE_HULL, count: 18 },
      { block: BlockId.SPACE_GLASS, count: 5 },
      { block: BlockId.SHIP_DOOR, count: 2 },
    ],
    blocks: buildVoxels((set) => {
      // Compact 3x6 walkable CV (x=-1..1, z=-2..3)
      for (let x = -1; x <= 1; x++) {
        for (let z = -2; z <= 3; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const roof =
            x === 0 && (z === -1 || z === 0)
              ? BlockId.SPACE_GLASS
              : Math.abs(x) === 1 && z === 1
                ? BlockId.SOLAR_PANEL
                : BlockId.BASE_HULL;
          set(x, 3, z, roof);
        }
      }
      // Front bridge (z = -2)
      set(0, 1, -2, BlockId.SHIP_CORE_LARGE);
      set(-1, 1, -2, BlockId.SPACE_GLASS);
      set(1, 1, -2, BlockId.SPACE_GLASS);
      set(-1, 2, -2, BlockId.SPACE_GLASS);
      set(0, 2, -2, BlockId.SPACE_GLASS);
      set(1, 2, -2, BlockId.SPACE_GLASS);
      // Side walls with essential interstellar gear
      set(-1, 1, -1, BlockId.CRAFTING_BENCH);
      set(1, 1, -1, BlockId.O2_GENERATOR);
      set(-1, 1, 0, BlockId.CARGO_POD);
      set(1, 1, 0, BlockId.STORAGE_CRATE);
      set(-1, 1, 1, BlockId.JUMP_DRIVE);
      set(1, 1, 1, BlockId.COAL_GENERATOR);
      set(-1, 1, 2, BlockId.BASE_HULL);
      set(1, 1, 2, BlockId.BASE_HULL);
      for (let z = -1; z <= 2; z++) {
        set(-1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(1, 2, z, z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Rear airlock + 3 thrusters
      set(-1, 1, 3, BlockId.BASE_HULL);
      set(1, 1, 3, BlockId.BASE_HULL);
      set(-1, 2, 3, BlockId.BASE_HULL);
      set(1, 2, 3, BlockId.BASE_HULL);
      set(0, 1, 3, BlockId.SHIP_DOOR);
      set(0, 2, 3, BlockId.SHIP_DOOR);
      set(0, 3, 2, BlockId.BASE_LAMP);
      set(-2, 1, 2, BlockId.BASE_HULL);
      set(2, 1, 2, BlockId.BASE_HULL);
      set(-2, 1, 3, BlockId.SHIP_THRUSTER);
      set(2, 1, 3, BlockId.SHIP_THRUSTER);
      set(0, 3, 3, BlockId.SHIP_THRUSTER);
    }),
  },
  {
    id: 'cv_merchant_freighter',
    name: 'CV-03: Cargueiro Mercante Orion',
    description: 'Colosso comercial para rotas NMS com 8 Módulos de Carga (+800 cap.), 4 Baús, Fissão, Motor de Salto e 6 propulsores.',
    shipClass: 'large',
    roleTag: 'Comércio NMS',
    cost: [
      { block: BlockId.SHIP_CORE_LARGE, count: 1 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.SHIP_THRUSTER, count: 6 },
      { block: BlockId.CARGO_POD, count: 8 },
      { block: BlockId.STORAGE_CRATE, count: 4 },
      { block: BlockId.BASE_HULL, count: 34 },
      { block: BlockId.FISSION_REACTOR, count: 1 },
    ],
    blocks: buildVoxels((set) => {
      // 5-wide x 9-long freighter deck (x=-2..2, z=-4..4)
      for (let x = -2; x <= 2; x++) {
        for (let z = -4; z <= 4; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const isSky = Math.abs(x) <= 1 && (z === -2 || z === 0 || z === 2);
          const isSolar = Math.abs(x) === 2 && (z === -2 || z === 2);
          set(x, 3, z, isSky ? BlockId.SPACE_GLASS : isSolar ? BlockId.SOLAR_PANEL : BlockId.BASE_HULL);
        }
      }
      // Front bridge wall (z = -4)
      for (let x = -2; x <= 2; x++) {
        set(x, 1, -4, x === 0 ? BlockId.SHIP_CORE_LARGE : Math.abs(x) === 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(x, 2, -4, Math.abs(x) <= 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Long cargo bay side walls (z = -3..3)
      for (let z = -3; z <= 3; z++) {
        let lb: BlockIdValue = BlockId.BASE_HULL;
        let rb: BlockIdValue = BlockId.BASE_HULL;
        if (z === -3) {
          lb = BlockId.CRAFTING_BENCH;
          rb = BlockId.O2_GENERATOR;
        } else if (z === -2 || z === -1 || z === 0 || z === 1) {
          lb = BlockId.CARGO_POD;
          rb = BlockId.CARGO_POD;
        } else if (z === 2) {
          lb = BlockId.STORAGE_CRATE;
          rb = BlockId.STORAGE_CRATE;
        } else if (z === 3) {
          lb = BlockId.JUMP_DRIVE;
          rb = BlockId.FISSION_REACTOR;
        }
        set(-2, 1, z, lb);
        set(2, 1, z, rb);
        set(-2, 2, z, z === -2 || z === 0 ? BlockId.STORAGE_CRATE : BlockId.BASE_HULL);
        set(2, 2, z, z === -2 || z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Rear bulkhead + Airlock (z = 4)
      for (let x = -2; x <= 2; x++) {
        if (x === 0) {
          set(0, 1, 4, BlockId.SHIP_DOOR);
          set(0, 2, 4, BlockId.SHIP_DOOR);
        } else {
          set(x, 1, 4, BlockId.BASE_HULL);
          set(x, 2, 4, Math.abs(x) === 1 ? BlockId.BASE_LAMP : BlockId.BASE_HULL);
        }
      }
      // Twin massive side engine pods with 6 thrusters
      for (const sx of [-3, 3]) {
        for (let z = -1; z <= 3; z++) {
          set(sx, 1, z, BlockId.BASE_HULL);
          if (z >= 1) set(sx, 2, z, BlockId.BASE_HULL);
        }
        set(sx, 0, 4, BlockId.SHIP_THRUSTER);
        set(sx, 1, 4, BlockId.SHIP_THRUSTER);
        set(sx, 2, 4, BlockId.SHIP_THRUSTER);
      }
    }),
  },
  {
    id: 'cv_mobile_farm_ark',
    name: 'CV-04: Arca Biológica & Colônia Estelar',
    description: 'Nave-colônia autossuficiente com domo panorâmico, 6 Estufas Hidropônicas, 2 O₂, Reator de Fusão Tokamak, Motor de Salto e 6 propulsores.',
    shipClass: 'large',
    roleTag: 'Colônia & Fusão',
    cost: [
      { block: BlockId.SHIP_CORE_LARGE, count: 1 },
      { block: BlockId.JUMP_DRIVE, count: 1 },
      { block: BlockId.FUSION_REACTOR, count: 1 },
      { block: BlockId.HYDROPONICS, count: 6 },
      { block: BlockId.SHIP_THRUSTER, count: 6 },
      { block: BlockId.BASE_HULL, count: 32 },
      { block: BlockId.SPACE_GLASS, count: 14 },
    ],
    blocks: buildVoxels((set) => {
      // 5x9 biodome ark (x=-2..2, z=-4..4)
      for (let x = -2; x <= 2; x++) {
        for (let z = -4; z <= 4; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const isDomeGlass = Math.abs(x) <= 1 && z >= -2 && z <= 2;
          const isSolar = Math.abs(x) === 2 && (z === -2 || z === 0 || z === 2);
          set(x, 3, z, isDomeGlass ? BlockId.SPACE_GLASS : isSolar ? BlockId.SOLAR_PANEL : BlockId.BASE_HULL);
        }
      }
      // Front bridge (z = -4)
      for (let x = -2; x <= 2; x++) {
        set(x, 1, -4, x === 0 ? BlockId.SHIP_CORE_LARGE : Math.abs(x) === 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(x, 2, -4, Math.abs(x) <= 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Biodome side walls (z = -3..3)
      for (let z = -3; z <= 3; z++) {
        let lb: BlockIdValue = BlockId.BASE_HULL;
        let rb: BlockIdValue = BlockId.BASE_HULL;
        if (z === -3) {
          lb = BlockId.O2_GENERATOR;
          rb = BlockId.O2_GENERATOR;
        } else if (z === -2 || z === -1 || z === 0) {
          lb = BlockId.HYDROPONICS;
          rb = BlockId.HYDROPONICS;
        } else if (z === 1) {
          lb = BlockId.CRAFTING_BENCH;
          rb = BlockId.STORAGE_CRATE;
        } else if (z === 2) {
          lb = BlockId.CARGO_POD;
          rb = BlockId.CARGO_POD;
        } else if (z === 3) {
          lb = BlockId.JUMP_DRIVE;
          rb = BlockId.FUSION_REACTOR;
        }
        set(-2, 1, z, lb);
        set(2, 1, z, rb);
        const panoramic = z >= -2 && z <= 1;
        set(-2, 2, z, panoramic ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(2, 2, z, panoramic ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Rear airlock (z = 4)
      for (let x = -2; x <= 2; x++) {
        if (x === 0) {
          set(0, 1, 4, BlockId.SHIP_DOOR);
          set(0, 2, 4, BlockId.SHIP_DOOR);
        } else {
          set(x, 1, 4, BlockId.BASE_HULL);
          set(x, 2, 4, Math.abs(x) === 1 ? BlockId.BASE_LAMP : BlockId.BASE_HULL);
        }
      }
      // Twin smooth Ark nacelles + 6 thrusters
      for (const sx of [-3, 3]) {
        set(sx, 1, 0, BlockId.BASE_HULL);
        set(sx, 1, 1, BlockId.BASE_HULL);
        set(sx, 1, 2, BlockId.BASE_HULL);
        set(sx, 1, 3, BlockId.BASE_HULL);
        set(sx, 2, 2, BlockId.BASE_HULL);
        set(sx, 2, 3, BlockId.BASE_HULL);
        set(sx, 1, 4, BlockId.SHIP_THRUSTER);
        set(sx, 2, 4, BlockId.SHIP_THRUSTER);
        set(sx > 0 ? 4 : -4, 1, 3, BlockId.BASE_HULL);
        set(sx > 0 ? 4 : -4, 1, 4, BlockId.SHIP_THRUSTER);
      }
    }),
  },
  {
    id: 'cv_singularity_dreadnought',
    name: 'CV-05: Encouraçado da Singularidade',
    description: 'Nave-mãe de elite para Buracos Negros e Fronteira Externa: 2 Reatores de Fusão Tokamak (+35% em BH), 2 Motores de Salto, 4 Porões e 8 propulsores!',
    shipClass: 'large',
    roleTag: 'Elite · Buraco Negro',
    cost: [
      { block: BlockId.SHIP_CORE_LARGE, count: 1 },
      { block: BlockId.JUMP_DRIVE, count: 2 },
      { block: BlockId.FUSION_REACTOR, count: 2 },
      { block: BlockId.SHIP_THRUSTER, count: 8 },
      { block: BlockId.CARGO_POD, count: 4 },
      { block: BlockId.BASE_HULL, count: 42 },
      { block: BlockId.SPACE_GLASS, count: 10 },
    ],
    blocks: buildVoxels((set) => {
      // Main dreadnought armored core 5x11 (x=-2..2, z=-5..5)
      for (let x = -2; x <= 2; x++) {
        for (let z = -5; z <= 5; z++) {
          set(x, 0, z, BlockId.BASE_HULL);
          const isRoofGlass = x === 0 && (z === -2 || z === 0 || z === 2);
          set(x, 3, z, isRoofGlass ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        }
      }
      // Reinforced tapered bow prow (z = -6)
      set(-1, 1, -6, BlockId.BASE_HULL);
      set(0, 1, -6, BlockId.BASE_HULL);
      set(1, 1, -6, BlockId.BASE_HULL);
      set(0, 0, -6, BlockId.BASE_HULL);
      // Front armored command bridge (z = -5)
      for (let x = -2; x <= 2; x++) {
        set(x, 1, -5, x === 0 ? BlockId.SHIP_CORE_LARGE : Math.abs(x) === 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(x, 2, -5, Math.abs(x) <= 1 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Upper command conning tower (y = 4, z = -3..-1)
      for (let x = -1; x <= 1; x++) {
        for (let z = -3; z <= -1; z++) {
          set(x, 4, z, z === -3 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        }
      }
      set(0, 5, -2, BlockId.BASE_LAMP);
      // Full elite interior modules along side bulkheads (z = -4..4)
      for (let z = -4; z <= 4; z++) {
        let lb: BlockIdValue = BlockId.BASE_HULL;
        let rb: BlockIdValue = BlockId.BASE_HULL;
        if (z === -3) {
          lb = BlockId.CRAFTING_BENCH;
          rb = BlockId.O2_GENERATOR;
        } else if (z === -2) {
          lb = BlockId.HYDROPONICS;
          rb = BlockId.HYDROPONICS;
        } else if (z === -1 || z === 0) {
          lb = BlockId.CARGO_POD;
          rb = BlockId.CARGO_POD;
        } else if (z === 1) {
          lb = BlockId.STORAGE_CRATE;
          rb = BlockId.STORAGE_CRATE;
        } else if (z === 2) {
          lb = BlockId.JUMP_DRIVE;
          rb = BlockId.JUMP_DRIVE;
        } else if (z === 3) {
          lb = BlockId.FUSION_REACTOR;
          rb = BlockId.FUSION_REACTOR;
        }
        set(-2, 1, z, lb);
        set(2, 1, z, rb);
        set(-2, 2, z, z === -2 || z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
        set(2, 2, z, z === -2 || z === 0 ? BlockId.SPACE_GLASS : BlockId.BASE_HULL);
      }
      // Rear armored bulkhead + Airlock (z = 5)
      for (let x = -2; x <= 2; x++) {
        if (x === 0) {
          set(0, 1, 5, BlockId.SHIP_DOOR);
          set(0, 2, 5, BlockId.SHIP_DOOR);
        } else {
          set(x, 1, 5, BlockId.BASE_HULL);
          set(x, 2, 5, Math.abs(x) === 1 ? BlockId.BASE_LAMP : BlockId.BASE_HULL);
        }
      }
      // Twin massive armored wing sponsons + 8 Thrusters (4 per side)
      for (const sx of [-3, 3]) {
        const outerX = sx > 0 ? 4 : -4;
        for (let z = -1; z <= 4; z++) {
          set(sx, 1, z, BlockId.BASE_HULL);
          set(sx, 2, z, BlockId.BASE_HULL);
        }
        for (let z = 1; z <= 4; z++) {
          set(outerX, 1, z, BlockId.BASE_HULL);
          set(outerX, 2, z, BlockId.BASE_HULL);
        }
        set(sx, 1, 5, BlockId.SHIP_THRUSTER);
        set(sx, 2, 5, BlockId.SHIP_THRUSTER);
        set(outerX, 1, 5, BlockId.SHIP_THRUSTER);
        set(outerX, 2, 5, BlockId.SHIP_THRUSTER);
      }
    }),
  },
  ];
}

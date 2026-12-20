import React from 'react';
import {
  Atom,
  BatteryCharging,
  Droplets,
  Flame,
  Fuel,
  Sun,
  Thermometer,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { BlockId, HudSnapshot, SignalGroupId } from '../game/types';
import { EngineeringTelemetryPanel } from './EngineeringTelemetryPanel';

interface PowerGridModalProps {
  hud: HudSnapshot;
  onLoadFuel: (kind: 'coal' | 'uranium' | 'deuterium') => void;
  onRunElectrolyzer: (output: 'water' | 'energy_cell' | 'orbital_fuel') => void;
  onToggleSignalGroup?: (target: 'ship' | 'base', group: SignalGroupId) => void;
  onOpenCraft: () => void;
  onClose: () => void;
}

function formatTimer(seconds: number): string {
  if (seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2, '0')}s` : `${s}s`;
}

export const PowerGridModal: React.FC<PowerGridModalProps> = ({
  hud,
  onLoadFuel,
  onRunElectrolyzer,
  onToggleSignalGroup,
  onOpenCraft,
  onClose,
}) => {
  const pg = hud.powerGrid;
  const coalCount = hud.inventory[BlockId.COAL_ORE] || 0;
  const uraniumCount = hud.inventory[BlockId.URANIUM_ORE] || 0;
  const iceCount = hud.inventory[BlockId.OXYGEN_ICE] || 0;
  const batteryPct = Math.min(100, Math.round((pg.batteryKwh / Math.max(1, pg.maxBatteryKwh)) * 100));

  const sources = [
    {
      id: 'solar',
      title: 'Energia Solar',
      icon: <Sun className="h-4 w-4 text-amber-300" />,
      units: pg.solarPanelsCount,
      kw: pg.solarKw,
      accent: 'border-amber-400/25 bg-amber-500/8',
      status:
        pg.solarPanelsCount === 0
          ? 'Sem Painéis Solares instalados'
          : `Eficiência solar atual: ${pg.sunEfficiencyPct}%`,
      extra: null as React.ReactNode,
    },
    {
      id: 'wind',
      title: 'Energia Eólica',
      icon: <Wind className="h-4 w-4 text-sky-300" />,
      units: pg.windTurbinesCount,
      kw: pg.windKw,
      accent: 'border-sky-400/25 bg-sky-500/8',
      status:
        pg.windTurbinesCount === 0
          ? 'Sem Turbinas Eólicas instaladas'
          : pg.windSpeedPct === 0
            ? 'Sem vento no vácuo orbital'
            : `Vento atmosférico: ${pg.windSpeedPct}% (24h em céu aberto)`,
      extra: null as React.ReactNode,
    },
    {
      id: 'hydro',
      title: 'Hidrelétrica & Água',
      icon: <Droplets className="h-4 w-4 text-cyan-300" />,
      units: pg.waterPumpsCount,
      kw: pg.hydroKw,
      accent: 'border-cyan-400/25 bg-cyan-500/8',
      status:
        pg.waterPumpsCount === 0
          ? 'Instale Bombas Hidrelétricas junto a água'
          : pg.waterSupplyActive
            ? 'Fluxo hídrico ativo: resfria Fissão + gera vapor'
            : 'Bomba fora d’água — posicione a até 3 blocos de água',
      extra: null as React.ReactNode,
    },
    {
      id: 'coal',
      title: 'Termoelétrica a Carvão',
      icon: <Flame className="h-4 w-4 text-orange-300" />,
      units: pg.coalGensCount,
      kw: pg.coalKw,
      accent: 'border-orange-400/25 bg-orange-500/8',
      status:
        pg.coalGensCount === 0
          ? 'Sem Geradores a Carvão na rede'
          : pg.coalSteamBoost
            ? `Ciclo a Vapor (+30%) · Queima: ${formatTimer(pg.coalFuelSec)}`
            : `Combustível: ${formatTimer(pg.coalFuelSec)} (conecte água p/ +30%)`,
      extra: (
        <button
          onClick={() => onLoadFuel('coal')}
          className="mt-2.5 w-full rounded-lg border border-orange-400/40 bg-orange-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-orange-100 hover:bg-orange-500/30 transition cursor-pointer"
        >
          Abastecer Carvão (2× · você tem {coalCount})
        </button>
      ),
    },
    {
      id: 'fission',
      title: 'Nuclear de Fissão',
      icon: <Thermometer className="h-4 w-4 text-lime-300" />,
      units: pg.fissionReactorsCount,
      kw: pg.fissionKw,
      accent: 'border-lime-400/25 bg-lime-500/8',
      status:
        pg.fissionReactorsCount === 0
          ? 'Sem Reatores de Fissão instalados'
          : `${pg.fissionTempC}°C · ${pg.fissionWaterCooled ? 'Resfriado a Água (100%)' : 'Sem água: 60% potência'} · ${formatTimer(pg.uraniumFuelSec)}`,
      extra: (
        <button
          onClick={() => onLoadFuel('uranium')}
          className="mt-2.5 w-full rounded-lg border border-lime-400/40 bg-lime-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-lime-100 hover:bg-lime-500/30 transition cursor-pointer"
        >
          Carregar Urânio (1× · você tem {uraniumCount})
        </button>
      ),
    },
    {
      id: 'fusion',
      title: 'Nuclear de Fusão Tokamak',
      icon: <Atom className="h-4 w-4 text-fuchsia-300" />,
      units: pg.fusionReactorsCount,
      kw: pg.fusionKw,
      accent: 'border-fuchsia-400/30 bg-fuchsia-500/10',
      status:
        pg.fusionReactorsCount === 0
          ? 'Sem Reatores de Fusão instalados'
          : pg.fusionIgnited
            ? `Plasma estável (+350 kW/un.) · Deutério: ${formatTimer(pg.deuteriumWaterSec)}`
            : `Aguardando Água/Deutério (${formatTimer(pg.deuteriumWaterSec)})`,
      extra: (
        <button
          onClick={() => onLoadFuel('deuterium')}
          className="mt-2.5 w-full rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-fuchsia-100 hover:bg-fuchsia-500/30 transition cursor-pointer"
        >
          Injetar Água/Deutério (Água: {hud.waterCount} · Gelo: {iceCount})
        </button>
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-cyan-400/30 bg-[#071022] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15">
              <Zap className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white">
                Central de Energia &amp; Rede Hídrica ({pg.context === 'ship' ? 'A Bordo da Nave' : 'Base Planetária'})
              </h2>
              <p className="text-xs text-slate-400">
                Solar · Eólica · Hidrelétrica · Carvão · Fissão Nuclear · Fusão Tokamak
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onOpenCraft();
              }}
              className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/25 transition cursor-pointer"
            >
              Fabricar Usinas (C)
            </button>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-5 space-y-4">
          {/* Summary telemetry strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Geração Total</div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                +{pg.totalGenerationKw} kW
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Demanda / Saldo</div>
              <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-base font-semibold text-slate-300">-{pg.totalDemandKw} kW</span>
                <span className={`text-sm font-bold ${pg.netKw >= 0 ? 'text-cyan-300' : 'text-rose-400'}`}>
                  ({pg.netKw >= 0 ? `+${pg.netKw}` : pg.netKw} kW)
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400">
                <span>Bateria da Rede</span>
                <span className="font-mono text-cyan-300 tabular-nums">{batteryPct}%</span>
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-white tabular-nums">
                {pg.batteryKwh} / {pg.maxBatteryKwh} kWh
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full bg-cyan-400" style={{ width: `${batteryPct}%` }} />
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Circuito de Água</div>
              <div className={`mt-1 text-sm font-bold ${pg.waterSupplyActive ? 'text-cyan-300' : 'text-amber-300'}`}>
                {pg.waterSupplyActive ? 'Água Pressurizada OK' : 'Sem Bombeamento'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {pg.waterSupplyActive ? 'Vapor +30% & Refrigeração' : 'Instale Bomba na água'}
              </div>
            </div>
          </div>

          {pg.gridStats && (
            <EngineeringTelemetryPanel
              stats={pg.gridStats}
              compact
              onToggleSignalGroup={
                onToggleSignalGroup
                  ? (group) => onToggleSignalGroup(pg.context, group)
                  : undefined
              }
            />
          )}

          {/* 6 Power Source Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sources.map((src) => (
              <div key={src.id} className={`flex flex-col justify-between rounded-xl border p-3.5 ${src.accent}`}>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      {src.icon}
                      <span>{src.title}</span>
                    </div>
                    <span className="rounded-md bg-slate-950/75 px-2 py-0.5 font-mono text-xs font-bold text-cyan-200 tabular-nums">
                      +{src.kw} kW
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-300">
                    Unidades ativas: <span className="font-mono font-bold text-white tabular-nums">{src.units}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300/90">{src.status}</p>
                </div>
                {src.extra}
              </div>
            ))}
          </div>

          {/* Electrolyzer & Water Processing Station */}
          <div className="rounded-xl border border-cyan-500/30 bg-slate-900/90 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BatteryCharging className="h-4 w-4 text-cyan-300" />
                <h3 className="text-sm font-bold text-white">Eletrolisador &amp; Refinaria Hídrica</h3>
              </div>
              <span className="text-xs text-slate-400">
                Converte energia armazenada (kWh) + água em suprimentos e combustível de hidrogênio
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                onClick={() => onRunElectrolyzer('water')}
                className="flex items-center justify-between rounded-xl border border-cyan-400/30 bg-cyan-500/12 px-3.5 py-2.5 text-left hover:bg-cyan-500/22 transition cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-cyan-100">Purificar Água (+2)</div>
                  <div className="text-[11px] text-slate-400">12 kWh + Bomba/Gelo</div>
                </div>
                <Droplets className="h-4 w-4 text-cyan-300" />
              </button>
              <button
                onClick={() => onRunElectrolyzer('energy_cell')}
                className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/12 px-3.5 py-2.5 text-left hover:bg-amber-500/22 transition cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-amber-100">Célula de Energia (+1)</div>
                  <div className="text-[11px] text-slate-400">18 kWh da Bateria</div>
                </div>
                <Zap className="h-4 w-4 text-amber-300" />
              </button>
              <button
                onClick={() => onRunElectrolyzer('orbital_fuel')}
                className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-2.5 text-left hover:bg-emerald-500/22 transition cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-emerald-100">Hidrogênio Orbital (+1)</div>
                  <div className="text-[11px] text-slate-400">24 kWh + Água/Bomba</div>
                </div>
                <Fuel className="h-4 w-4 text-emerald-300" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

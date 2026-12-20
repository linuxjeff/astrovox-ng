import React from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Gauge,
  Power,
  Scale,
  Zap,
} from 'lucide-react';
import { SIGNAL_GROUP_META, SignalGroupId } from '../game/gridSystems';
import type { GridStats } from '../game/types';

interface EngineeringTelemetryPanelProps {
  stats: GridStats;
  onToggleSignalGroup?: (group: SignalGroupId) => void;
  compact?: boolean;
}

function formatMass(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(2)} t`;
  return `${Math.round(kg)} kg`;
}

function formatKn(newtons: number): string {
  return `${(newtons / 1000).toFixed(1)} kN`;
}

export const EngineeringTelemetryPanel: React.FC<EngineeringTelemetryPanelProps> = ({
  stats,
  onToggleSignalGroup,
  compact = false,
}) => {
  const isBase = stats.structureClass === 'BA';
  const isHover = stats.structureClass === 'HV';
  const cpuPct = Math.round(stats.efficiencyCPU * 100);
  const cpuFillPct = Math.min(100, Math.round(stats.cpuRatio * 100));
  const powerLoadPct = Math.min(999, Math.round(stats.powerLoadRatio * 100));
  const batPct = Math.min(100, Math.round((stats.batteryKwh / Math.max(1, stats.maxBatteryKwh)) * 100));
  const volPct = Math.min(100, Math.round(stats.cargoVolumeRatio * 100));

  const visibleGroups: SignalGroupId[] = isBase
    ? ['production', 'lifeSupport', 'lights']
    : isHover
      ? ['thrusters', 'production', 'lifeSupport', 'lights']
      : ['thrusters', 'production', 'lifeSupport', 'lights', 'warp'];

  const powerBadgeClass =
    stats.powerState === 'blackout'
      ? 'bg-rose-950/90 border-rose-500/70 text-rose-200'
      : stats.powerState === 'redline'
        ? 'bg-amber-950/90 border-amber-500/70 text-amber-200'
        : 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200';

  const powerStateLabel =
    stats.powerState === 'blackout'
      ? 'BLACKOUT'
      : stats.powerState === 'redline'
        ? 'REDLINE'
        : 'NORMAL';

  const twrColor =
    stats.gravityMps2 <= 0.01
      ? 'text-sky-300'
      : isHover
        ? stats.thrustToWeightRatio >= 1.1
          ? 'text-emerald-300'
          : stats.thrustToWeightRatio >= 0.72
            ? 'text-amber-300'
            : 'text-rose-400'
        : stats.thrustToWeightRatio >= 1.25
          ? 'text-emerald-300'
          : stats.thrustToWeightRatio >= 1.0
            ? 'text-amber-300'
            : 'text-rose-400';

  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0b1222] p-3.5 sm:p-4 space-y-3">
      {/* Diagnostic Header / Bottleneck Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="font-display text-xs sm:text-sm font-bold text-slate-100">
            Engenharia &amp; Telemetria — {stats.classLabel}
          </span>
        </div>

        {stats.bottlenecks.length === 0 ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/75 border border-emerald-500/45 text-[11px] font-semibold text-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Sistemas Nominais (100%)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/80 border border-amber-500/60 text-[11px] font-semibold text-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            Limitado por: {stats.bottlenecks.join(' · ')}
          </span>
        )}
      </div>

      {/* 3 Telemetry Pillars: CPU | Mass & Volume | Energy & Capacitors */}
      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-3' : 'lg:grid-cols-3'} gap-3`}>
        {/* 1. CPU & Tiers */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
              <Cpu className="w-3.5 h-3.5 text-sky-400" />
              CPU · Tier {stats.cpuTier}
            </span>
            <span
              className={`font-mono-num text-xs font-bold ${
                !stats.cpuEnabled
                  ? 'text-slate-400'
                  : cpuPct >= 100
                    ? 'text-emerald-300'
                    : cpuPct >= 75
                      ? 'text-amber-300'
                      : 'text-rose-400'
              }`}
            >
              {stats.cpuEnabled ? `${cpuPct}% ef.` : 'Livre (Off)'}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-300">
            <span>
              {stats.cpuUsed.toLocaleString('pt-BR')} / {stats.cpuLimit.toLocaleString('pt-BR')} pts
            </span>
            <span className="text-slate-400">{Math.round(stats.cpuRatio * 100)}%</span>
          </div>

          <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-[width] duration-150 ${
                !stats.cpuEnabled
                  ? 'bg-slate-600'
                  : stats.cpuRatio <= 1
                    ? 'bg-sky-400'
                    : stats.cpuRatio <= 1.35
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
              }`}
              style={{ width: `${cpuFillPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px] font-mono-num text-slate-400 pt-0.5">
            <span>T2: {stats.extendersIntact[2]}/{stats.extendersRequired[2]}</span>
            <span>T3: {stats.extendersIntact[3]}/{stats.extendersRequired[3]}</span>
            <span>T4: {stats.extendersIntact[4]}/{stats.extendersRequired[4]}</span>
          </div>

          {stats.cpuFallbackActive && (
            <div className="text-[10.5px] text-amber-300 bg-amber-950/50 border border-amber-500/40 rounded-md px-2 py-1">
              Fallback ativo: T{stats.installedHighestTier} → T{stats.cpuTier} (extensor incompleto ou avariado)
            </div>
          )}
        </div>

        {/* 2. Mass, Volume & Gravity TWR */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
              <Scale className="w-3.5 h-3.5 text-orange-400" />
              Massa &amp; Volume
            </span>
            <span className="font-mono-num text-xs font-bold text-slate-200">
              {formatMass(stats.totalMassKg)}
            </span>
          </div>

          <div className="text-[11px] font-mono-num text-slate-400 flex items-center justify-between">
            <span>Estrut.: {formatMass(stats.structuralMassKg)}</span>
            <span>Carga: {formatMass(stats.cargoMassKg)}</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-300">
              <span>Volume</span>
              <span>
                {stats.cargoVolumeUsedL.toLocaleString('pt-BR')} / {stats.cargoVolumeMaxL.toLocaleString('pt-BR')} L
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
              <div
                className={`h-full transition-[width] duration-150 ${
                  volPct > 95 ? 'bg-rose-500' : volPct > 75 ? 'bg-amber-400' : 'bg-orange-400'
                }`}
                style={{ width: `${volPct}%` }}
              />
            </div>
          </div>

          {!isBase ? (
            <div className="flex items-center justify-between text-[10.5px] font-mono-num pt-0.5">
              <span className="text-slate-400">
                {stats.gravityMps2 <= 0.01
                  ? 'Zero-G · Inércia'
                  : `Grav. ${stats.gravityG.toFixed(2)}g · ${formatKn(stats.effectiveThrustN)}/${formatKn(stats.weightN)}`}
              </span>
              <span className={`font-bold ${twrColor}`}>
                {stats.gravityMps2 <= 0.01
                  ? `Acel ${Math.round(stats.accelMult * 100)}%`
                  : `TWR ${stats.thrustToWeightRatio.toFixed(2)}`}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-400 pt-0.5">
              <span>Produção / Bancadas</span>
              <span className="text-emerald-300 font-bold">
                {Math.round(stats.productionSpeedMult * 100)}%
              </span>
            </div>
          )}
        </div>

        {/* 3. Energy, Load Ratio & Capacitors */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Energia &amp; Carga
            </span>
            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-mono-num font-bold ${powerBadgeClass}`}>
              {powerStateLabel} · {powerLoadPct}%
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-300">
            <span>Demanda: {stats.powerDemandKw} kW</span>
            <span className="text-emerald-300">Cap.: {stats.powerCapacityKw} kW</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-300">
              <span className="flex items-center gap-1">
                <BatteryCharging className="w-3 h-3 text-emerald-400" />
                Capacitores
              </span>
              <span>
                {Math.round(stats.batteryKwh)}/{Math.round(stats.maxBatteryKwh)} kWh ({batPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
              <div
                className={`h-full transition-[width] duration-150 ${
                  batPct < 20 ? 'bg-rose-500' : batPct < 50 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${batPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[10.5px] font-mono-num text-slate-400 pt-0.5">
            {stats.dynamicThrusterKw > 0 ? (
              <span>Motores: +{stats.dynamicThrusterKw} kW</span>
            ) : (
              <span>Motores: 0 kW</span>
            )}
            <span className={stats.netChargeKw >= 0 ? 'text-cyan-300' : 'text-amber-300'}>
              {stats.netChargeKw >= 0 ? `+${stats.netChargeKw} kW recarga` : `${stats.netChargeKw} kW surto`}
            </span>
          </div>
        </div>
      </div>

      {/* Signal Groups (Device Power/CPU Standby Switches) */}
      {onToggleSignalGroup && (
        <div className="pt-1 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Power className="w-3.5 h-3.5 text-cyan-400" />
              Grupos de Sinal (Economia de Energia &amp; CPU)
            </span>
            {stats.shedGroups.length > 0 && (
              <span className="text-[10.5px] text-rose-300 font-medium">
                Corte automático: {stats.shedGroups.map((g) => SIGNAL_GROUP_META[g].shortLabel).join(', ')}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleGroups.map((group) => {
              const meta = SIGNAL_GROUP_META[group];
              const isOn = stats.signalGroups[group];
              const isShed = stats.shedGroups.includes(group);
              return (
                <button
                  key={group}
                  type="button"
                  title={meta.description}
                  onClick={() => onToggleSignalGroup(group)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isShed
                      ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                      : isOn
                        ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-100 hover:bg-cyan-900/60'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isShed ? 'bg-rose-400' : isOn ? 'bg-emerald-400' : 'bg-slate-600'
                    }`}
                  />
                  <span>{meta.shortLabel}</span>
                  <span className="font-mono-num text-[10px] opacity-80">
                    {isShed ? 'CORTE' : isOn ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

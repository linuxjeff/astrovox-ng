import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Boxes,
  DoorOpen,
  Flame,
  Footprints,
  Hammer,
  Map as MapIcon,
  Rocket,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  BLOCK_DEFS,
  BlockIdValue,
  NearbyBuildableShip,
  SHIP_CLASS_SPECS,
  ShipSummaryHud,
  SignalGroupId,
} from '../game/types';
import { EngineeringTelemetryPanel } from './EngineeringTelemetryPanel';

interface ShipModalProps {
  activeShip: ShipSummaryHud | null;
  nearbyBuildableShip: NearbyBuildableShip | null;
  inShipInterior: boolean;
  inventory: Record<number, number>;
  orbitalFuelCells: number;
  jumpFuelCells: number;
  tilePreviews: Record<number, string>;
  onMountNearbyShip: () => void;
  onEnterShipInterior: () => void;
  onOpenPowerGrid: () => void;
  onDismantleShip: () => void;
  onRefuelOrbital: () => void;
  onRefuelJump: () => void;
  onTransferToShip: (blockId: BlockIdValue, amount: number) => void;
  onTransferFromShip: (blockId: BlockIdValue, amount: number) => void;
  onToggleSignalGroup?: (group: SignalGroupId) => void;
  onOpenCraft: () => void;
  onOpenMap: () => void;
  onClose: () => void;
}

export const ShipModal: React.FC<ShipModalProps> = ({
  activeShip,
  nearbyBuildableShip,
  inShipInterior,
  inventory,
  orbitalFuelCells,
  jumpFuelCells,
  tilePreviews,
  onMountNearbyShip,
  onEnterShipInterior,
  onOpenPowerGrid,
  onDismantleShip,
  onRefuelOrbital,
  onRefuelJump,
  onTransferToShip,
  onTransferFromShip,
  onToggleSignalGroup,
  onOpenCraft,
  onOpenMap,
  onClose,
}) => {
  const playerBlocks = Object.values(BLOCK_DEFS).filter(
    (b) => b.id !== 0 && (inventory[b.id] || 0) > 0,
  );
  const shipCargoBlocks = activeShip
    ? Object.values(BLOCK_DEFS).filter((b) => b.id !== 0 && (activeShip.cargo[b.id] || 0) > 0)
    : [];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/75">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Rocket className="w-5 h-5 text-amber-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              {activeShip
                ? `Hangar e Porão — ${SHIP_CLASS_SPECS[activeShip.shipClass].name} Modular`
                : 'Hangar Modular — Construção de Naves'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!activeShip ? (
            <div className="space-y-4">
              {nearbyBuildableShip && (
                <div className="p-4 rounded-xl bg-sky-950/40 border border-sky-500/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-sky-200">
                      {SHIP_CLASS_SPECS[nearbyBuildableShip.shipClass].name} detectada no terreno!
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {nearbyBuildableShip.blockCount} blocos · {nearbyBuildableShip.thrusterCount}/
                      {nearbyBuildableShip.minThrusters} Motor(es) Comum(ns) ·{' '}
                      {nearbyBuildableShip.jumpDriveCount > 0 ? 'Motor de Salto OK' : 'Sem Motor de Salto'} · Carga{' '}
                      {nearbyBuildableShip.cargoCapacity}
                      {nearbyBuildableShip.interiorWalkableCount > 0
                        ? ` · Interior ${nearbyBuildableShip.interiorWalkableCount}m²`
                        : ''}
                      {nearbyBuildableShip.reactorCount > 0
                        ? ` · ${nearbyBuildableShip.reactorCount} Reator(es)`
                        : ''}
                    </p>
                    {nearbyBuildableShip.gridStats && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/40 text-sky-200">
                          CPU T{nearbyBuildableShip.gridStats.cpuTier} ({nearbyBuildableShip.gridStats.cpuUsed}/{nearbyBuildableShip.gridStats.cpuLimit} · {Math.round(nearbyBuildableShip.gridStats.efficiencyCPU * 100)}%)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-orange-500/40 text-orange-200">
                          Massa {(nearbyBuildableShip.gridStats.totalMassKg / 1000).toFixed(2)} t · TWR {nearbyBuildableShip.gridStats.thrustToWeightRatio.toFixed(2)}
                        </span>
                        {nearbyBuildableShip.gridStats.primaryBottleneck && (
                          <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-amber-200">
                            {nearbyBuildableShip.gridStats.primaryBottleneck}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!nearbyBuildableShip.readyToMount}
                    onClick={() => {
                      onMountNearbyShip();
                      onClose();
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold shrink-0 whitespace-nowrap ${
                      nearbyBuildableShip.readyToMount
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {nearbyBuildableShip.readyToMount
                      ? 'Montar e Embarcar (F)'
                      : `Faltam ${Math.max(0, nearbyBuildableShip.minThrusters - nearbyBuildableShip.thrusterCount)} Motor(es)`}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-xl bg-[#0f172a] border border-emerald-500/45 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-emerald-300">
                      Planador (HV)
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-400">Até 56 bl.</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Construa com <strong>Núcleo Planador (HV)</strong> + <strong>1+ Motor Comum</strong>.
                    Desliza sobre terrenos planetários com <strong>canhões de plasma</strong> e alto porão.
                    Não sai da atmosfera.
                  </p>
                  <div className="pt-1 text-[11px] font-mono-num text-slate-400 space-y-0.5">
                    <div>Carga Base: 120 (+60/Módulo)</div>
                    <div>Tanque Orbital: 140 · Superfície</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#0f172a] border border-sky-500/45 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-sky-300">
                      Nave Pequena (SV)
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-400">Até 110 bl.</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Construa com <strong>Cabine de Nave Pequena</strong> + <strong>1+ Motor Comum</strong>.
                    Rompe a atmosfera para a <strong>Órbita Espacial Real</strong>, permite{' '}
                    <strong>cabine caminhável</strong> com Porta Pressurizada e salta no sistema.
                  </p>
                  <div className="pt-1 text-[11px] font-mono-num text-slate-400 space-y-0.5">
                    <div>Carga Base: 80 (+40/Módulo)</div>
                    <div>Tanque Orbital: 100 · Salto: 4</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#0f172a] border border-amber-500/45 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-sm text-amber-300">
                      Nave Capital (CV)
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-400">Até 340 bl.</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Construa com <strong>Ponte de Nave Grande</strong> + <strong>2+ Motores Comuns</strong>.
                    Monte <strong>corredores caminháveis</strong> com Bancada, Hidropônica e{' '}
                    <strong>Reator Nuclear a bordo</strong> para saltos entre sistemas estelares!
                  </p>
                  <div className="pt-1 text-[11px] font-mono-num text-slate-400 space-y-0.5">
                    <div>Carga Base: 260 (+90/Módulo)</div>
                    <div>Tanque Orbital: 240 · Salto: 12</div>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-300">
                  Monte sua nave bloco a bloco com Casco, Vidro, <strong>Porta Pressurizada</strong>,
                  Motores, Bancada e Reatores — depois pressione <strong>X</strong> para andar dentro dela
                  ou use um chassi caminhável na aba <strong>Projetos</strong> da Bancada (C).
                </p>
                <button
                  type="button"
                  onClick={onOpenCraft}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Hammer className="w-4 h-4" />
                  Abrir Bancada (C)
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Active Ship Overview & Quick Actions */}
              {(() => {
                const spec = SHIP_CLASS_SPECS[activeShip.shipClass];
                const orbitalPct = Math.min(
                  100,
                  Math.round((activeShip.orbitalFuel / Math.max(1, activeShip.maxOrbitalFuel)) * 100),
                );
                const jumpPct = Math.min(
                  100,
                  Math.round((activeShip.jumpFuel / Math.max(1, activeShip.maxJumpFuel)) * 100),
                );
                const cargoPct = Math.min(
                  100,
                  Math.round((activeShip.cargoUsed / Math.max(1, activeShip.cargoCapacity)) * 100),
                );

                return (
                  <>
                    <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                              activeShip.shipClass === 'large'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                                : activeShip.shipClass === 'hover'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/50'
                            }`}
                          >
                            {spec.name}
                          </span>
                          <span className="font-mono-num text-xs text-slate-300">
                            {activeShip.blockCount}/{spec.maxBlocks} blocos
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="font-mono-num text-xs text-sky-300">
                            {activeShip.thrusterCount} Motor(es) Comum(ns)
                          </span>
                          <span className="text-slate-600">·</span>
                          <span
                            className={`font-mono-num text-xs ${
                              activeShip.shipClass === 'hover'
                                ? 'text-emerald-300'
                                : activeShip.jumpDriveCount > 0
                                  ? 'text-purple-300'
                                  : 'text-rose-400'
                            }`}
                          >
                            {activeShip.shipClass === 'hover'
                              ? 'Repulsor de Superfície'
                              : activeShip.jumpDriveCount > 0
                                ? `${activeShip.jumpDriveCount} Motor(es) de Salto`
                                : 'Sem Motor de Salto'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400">
                          Alcance: <span className="text-slate-200">{spec.rangeLabel}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-mono-num text-cyan-300 flex items-center gap-1">
                            <Footprints className="w-3 h-3" />
                            {activeShip.interiorWalkableCount > 0
                              ? `Interior Caminhável (${activeShip.interiorWalkableCount}m²)`
                              : 'Convés Externo'}
                          </span>
                          {activeShip.hasDoor && (
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-cyan-500/40 text-[11px] text-cyan-200 flex items-center gap-1">
                              <DoorOpen className="w-3 h-3 text-cyan-400" />
                              Escotilha
                            </span>
                          )}
                          {activeShip.hasCraftingBench && (
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-[11px] text-amber-200 flex items-center gap-1">
                              <Hammer className="w-3 h-3 text-amber-400" />
                              Bancada a Bordo
                            </span>
                          )}
                          {activeShip.reactorCount > 0 && (
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-fuchsia-500/45 text-[11px] font-mono-num text-fuchsia-200 flex items-center gap-1">
                              <Atom className="w-3 h-3 text-fuchsia-400" />
                              {activeShip.reactorCount} Reator(es) (+{activeShip.shipPowerKw} kW)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (!inShipInterior) onEnterShipInterior();
                            onClose();
                          }}
                          className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Footprints className="w-3.5 h-3.5" />
                          {inShipInterior ? 'Continuar a Bordo' : 'Andar Dentro (X)'}
                        </button>
                        <button
                          type="button"
                          onClick={onOpenPowerGrid}
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/50 text-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Zap className="w-3.5 h-3.5 text-amber-400" />
                          Energia (P)
                        </button>
                        <button
                          type="button"
                          onClick={onOpenMap}
                          className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <MapIcon className="w-3.5 h-3.5" />
                          Mapa Estelar (M)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDismantleShip();
                            onClose();
                          }}
                          className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Wrench className="w-3.5 h-3.5 text-amber-400" />
                          Desmontar p/ Editar Blocos
                        </button>
                      </div>
                    </div>

                    {/* Empyrion-Style Engineering Telemetry (CPU, Mass/Volume, TWR, Power & Signal Groups) */}
                    {activeShip.gridStats && (
                      <EngineeringTelemetryPanel
                        stats={activeShip.gridStats}
                        onToggleSignalGroup={onToggleSignalGroup}
                      />
                    )}

                    {/* Dual Engine Fuel Systems */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {/* Orbital Fuel (Common Engine) */}
                      <div className="p-4 rounded-xl bg-[#0f172a] border border-sky-500/35 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Flame className="w-4 h-4 text-sky-400" />
                            <div>
                              <div className="text-xs font-bold text-slate-100">
                                Motor Comum — Combustível Orbital
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Usado apenas para voar no planeta e em órbita
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-sky-300">
                            {activeShip.orbitalFuel}/{activeShip.maxOrbitalFuel}
                          </span>
                        </div>

                        <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className={`h-full transition-[width] duration-150 ${
                              orbitalPct < 20 ? 'bg-rose-500' : 'bg-sky-400'
                            }`}
                            style={{ width: `${orbitalPct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="font-mono-num text-[11px] text-slate-300">
                            Células na mochila: <strong className="text-sky-300">×{orbitalFuelCells}</strong>
                          </span>
                          {orbitalFuelCells > 0 ? (
                            <button
                              type="button"
                              disabled={activeShip.orbitalFuel >= activeShip.maxOrbitalFuel}
                              onClick={onRefuelOrbital}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                                activeShip.orbitalFuel >= activeShip.maxOrbitalFuel
                                  ? 'bg-slate-800 text-slate-500 cursor-default'
                                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                              }`}
                            >
                              Abastecer (+50)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onOpenCraft}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Fabricar em C
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Jump Fuel (Jump Drive) */}
                      <div className="p-4 rounded-xl bg-[#0f172a] border border-purple-500/35 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-purple-400" />
                            <div>
                              <div className="text-xs font-bold text-slate-100">
                                Motor de Salto — Combustível de Salto
                              </div>
                              <div className="text-[11px] text-slate-400">
                                1 carga (mesmo sistema) · 3 cargas (entre sistemas)
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-purple-300">
                            {activeShip.jumpFuel}/{activeShip.maxJumpFuel}
                          </span>
                        </div>

                        <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-purple-400 transition-[width] duration-150"
                            style={{ width: `${jumpPct}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="font-mono-num text-[11px] text-slate-300">
                            Células na mochila: <strong className="text-purple-300">×{jumpFuelCells}</strong>
                          </span>
                          {activeShip.jumpDriveCount <= 0 ? (
                            <span className="text-[11px] font-semibold text-rose-400">
                              Instale Motor de Salto
                            </span>
                          ) : jumpFuelCells > 0 ? (
                            <button
                              type="button"
                              disabled={activeShip.jumpFuel >= activeShip.maxJumpFuel}
                              onClick={onRefuelJump}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                                activeShip.jumpFuel >= activeShip.maxJumpFuel
                                  ? 'bg-slate-800 text-slate-500 cursor-default'
                                  : 'bg-purple-500 hover:bg-purple-400 text-slate-950 cursor-pointer'
                              }`}
                            >
                              Carregar (+2)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onOpenCraft}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Fabricar em C
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Cargo Hold Management */}
                    <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Boxes className="w-4 h-4 text-orange-400" />
                          <span className="text-sm font-bold text-slate-100">
                            Porão de Carga da {spec.name}
                          </span>
                          <span className="text-xs text-slate-400">
                            ({activeShip.cargoPodCount} Módulo(s) de Carga acoplado(s))
                          </span>
                        </div>
                        <span className="font-mono-num text-xs font-bold text-orange-300">
                          {activeShip.cargoUsed} / {activeShip.cargoCapacity} itens
                        </span>
                      </div>

                      <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-[width] duration-150 ${
                            cargoPct >= 95 ? 'bg-rose-500' : 'bg-orange-400'
                          }`}
                          style={{ width: `${cargoPct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                        {/* Player Backpack -> Ship Cargo */}
                        <div className="rounded-lg bg-[#070b16] border border-slate-800 p-3 space-y-2">
                          <div className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                            <span>Sua Mochila</span>
                            <span className="text-[11px] text-slate-500">Enviar ao porão →</span>
                          </div>
                          {playerBlocks.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center">
                              Nenhum bloco na mochila.
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                              {playerBlocks.map((def) => {
                                const qty = inventory[def.id] || 0;
                                return (
                                  <div
                                    key={def.id}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-800 text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {tilePreviews[def.id] && (
                                        <img
                                          src={tilePreviews[def.id]}
                                          alt={def.shortName}
                                          className="w-6 h-6 [image-rendering:pixelated] shrink-0"
                                        />
                                      )}
                                      <span className="text-slate-100 truncate">{def.shortName}</span>
                                      <span className="font-mono-num text-sky-300 shrink-0">×{qty}</span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => onTransferToShip(def.id, 1)}
                                        className="px-2 py-1 rounded bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-200 font-mono-num text-[10px] font-bold cursor-pointer"
                                      >
                                        +1
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onTransferToShip(def.id, qty)}
                                        className="px-2 py-1 rounded bg-sky-950 hover:bg-sky-500 hover:text-slate-950 text-sky-300 text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                      >
                                        Tudo
                                        <ArrowRight className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Ship Cargo -> Player Backpack */}
                        <div className="rounded-lg bg-[#070b16] border border-slate-800 p-3 space-y-2">
                          <div className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                            <span>Porão da Nave</span>
                            <span className="text-[11px] text-slate-500">← Retirar p/ mochila</span>
                          </div>
                          {shipCargoBlocks.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center">
                              Porão vazio. Guarde minérios e blocos aqui para grandes viagens.
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                              {shipCargoBlocks.map((def) => {
                                const qty = activeShip.cargo[def.id] || 0;
                                return (
                                  <div
                                    key={def.id}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-800 text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {tilePreviews[def.id] && (
                                        <img
                                          src={tilePreviews[def.id]}
                                          alt={def.shortName}
                                          className="w-6 h-6 [image-rendering:pixelated] shrink-0"
                                        />
                                      )}
                                      <span className="text-slate-100 truncate">{def.shortName}</span>
                                      <span className="font-mono-num text-orange-300 shrink-0">×{qty}</span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => onTransferFromShip(def.id, 1)}
                                        className="px-2 py-1 rounded bg-slate-800 hover:bg-orange-400 hover:text-slate-950 text-slate-200 font-mono-num text-[10px] font-bold cursor-pointer"
                                      >
                                        -1
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onTransferFromShip(def.id, qty)}
                                        className="px-2 py-1 rounded bg-orange-950 hover:bg-orange-400 hover:text-slate-950 text-orange-300 text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                      >
                                        <ArrowLeft className="w-3 h-3" />
                                        Tudo
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                );
              })()}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

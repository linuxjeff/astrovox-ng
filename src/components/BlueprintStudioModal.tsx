import React, { useState } from 'react';
import { Layers, Plus, Rocket, Sparkles, Trash2, Wrench, X } from 'lucide-react';
import {
  BLOCK_DEFS,
  CustomBlueprint,
  GameMode,
  NearbyBuildableShip,
  SHIP_CLASS_SPECS,
  ShipSummaryHud,
} from '../game/types';

interface BlueprintStudioModalProps {
  gameMode: GameMode;
  customBlueprints: CustomBlueprint[];
  inventory: Record<number, number>;
  activeShip: ShipSummaryHud | null;
  nearbyBuildableShip: NearbyBuildableShip | null;
  onSaveActiveShip: (name: string) => void;
  onSaveStructure: (name: string) => void;
  onDeployBlueprint: (id: string) => void;
  onDeleteBlueprint: (id: string) => void;
  onClose: () => void;
}

export const BlueprintStudioModal: React.FC<BlueprintStudioModalProps> = ({
  gameMode,
  customBlueprints,
  inventory,
  activeShip,
  nearbyBuildableShip,
  onSaveActiveShip,
  onSaveStructure,
  onDeployBlueprint,
  onDeleteBlueprint,
  onClose,
}) => {
  const [name, setName] = useState('');
  const isCreative = gameMode === 'creative';
  const hasShipToCapture = Boolean(activeShip || nearbyBuildableShip);

  const handleSaveShip = () => {
    onSaveActiveShip(name || (activeShip?.shipClass === 'large' ? 'Nave Grande Custom' : 'Nave Pequena Custom'));
    setName('');
  };

  const handleSaveStructure = () => {
    onSaveStructure(name || 'Base Espacial Custom');
    setName('');
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-sky-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              Estúdio de Blueprints (Naves e Bases)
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
          {/* Capture Creation Box */}
          <div className="p-4 rounded-xl bg-[#0f172a] border border-sky-500/35 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-200">
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Salvar sua criação para usar no Modo Sobrevivência</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  isCreative
                    ? 'bg-purple-950 text-purple-200 border border-purple-500/40'
                    : 'bg-amber-950 text-amber-200 border border-amber-500/40'
                }`}
              >
                {isCreative ? 'Modo Criativo' : 'Modo Sobrevivência'}
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Construa qualquer nave modular ou base bloco por bloco, dê um nome abaixo e salve como
              Blueprint. No Modo Sobrevivência, ele aparece em <strong className="text-slate-200">Bancada (C) → Projetos</strong>{' '}
              com a lista exata de blocos necessários.
            </p>

            <input
              type="text"
              maxLength={32}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do Blueprint (ex: Cruzador Alfa, Base Lunar...)"
              className="w-full px-3 py-2 text-sm bg-[#060a14] border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!hasShipToCapture}
                onClick={handleSaveShip}
                className={`py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  hasShipToCapture
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Rocket className="w-4 h-4" />
                {activeShip
                  ? `Salvar ${SHIP_CLASS_SPECS[activeShip.shipClass].name}`
                  : nearbyBuildableShip
                    ? `Salvar ${SHIP_CLASS_SPECS[nearbyBuildableShip.shipClass].name} Próxima`
                    : 'Sem Nave Montada / Próxima'}
              </button>

              <button
                type="button"
                onClick={handleSaveStructure}
                className="py-2.5 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Capturar Estrutura / Base na Mira
              </button>
            </div>
          </div>

          {/* Saved Custom Blueprints Library */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold text-slate-300">
                Seus Blueprints Salvos ({customBlueprints.length})
              </h3>
              <span className="text-[11px] text-slate-500">
                Compartilhados entre Criativo e Sobrevivência
              </span>
            </div>

            {customBlueprints.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#0b1222] border border-slate-800 text-center space-y-1.5">
                <Wrench className="w-6 h-6 text-slate-500 mx-auto" />
                <p className="text-xs text-slate-300 font-medium">
                  Nenhum Blueprint personalizado salvo ainda.
                </p>
                <p className="text-[11px] text-slate-500">
                  Monte sua nave ou base usando blocos estruturais (Casco, Vidro, Cabine, Motores, O₂) e clique em capturar acima.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {customBlueprints.map((bp) => {
                  const canAfford =
                    isCreative || bp.cost.every((c) => (inventory[c.block] || 0) >= c.count);
                  return (
                    <div
                      key={bp.id}
                      className="p-3.5 rounded-lg bg-[#0f172a] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {bp.shipClass ? (
                            <Rocket
                              className={`w-4 h-4 shrink-0 ${
                                bp.shipClass === 'large' ? 'text-amber-400' : 'text-sky-400'
                              }`}
                            />
                          ) : (
                            <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                          <span className="text-sm font-semibold text-slate-100 truncate">
                            {bp.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono-num text-slate-300">
                            {bp.blocks.length} blocos
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{bp.description}</p>
                        <div className="flex flex-wrap gap-2.5 mt-2 text-[11px] font-mono-num">
                          {bp.cost.slice(0, 8).map((c) => {
                            const have = inventory[c.block] || 0;
                            const ok = isCreative || have >= c.count;
                            return (
                              <span
                                key={c.block}
                                className={ok ? 'text-emerald-400' : 'text-rose-400'}
                              >
                                {BLOCK_DEFS[c.block]?.shortName || 'Bloco'}:{' '}
                                {isCreative ? `×${c.count}` : `${have}/${c.count}`}
                              </span>
                            );
                          })}
                          {bp.cost.length > 8 && (
                            <span className="text-slate-500">+{bp.cost.length - 8} tipos</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            onDeployBlueprint(bp.id);
                            onClose();
                          }}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${
                            canAfford
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isCreative ? 'Posicionar Grátis' : 'Construir'}
                        </button>
                        <button
                          type="button"
                          aria-label="Excluir Blueprint"
                          onClick={() => onDeleteBlueprint(bp.id)}
                          className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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
    </div>
  );
};

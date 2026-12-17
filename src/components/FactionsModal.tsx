import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Coins,
  Flag,
  Hammer,
  Pickaxe,
  Shield,
  Skull,
  Sparkles,
  Sprout,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveMission,
  getMissionTemplatesForFaction,
  getStandingTier,
  HUMAN_FACTION_IDS,
  HUMAN_FACTIONS,
  HumanFactionId,
  MAX_ACTIVE_MISSIONS,
  MISSION_TEMPLATE_BY_ID,
  MissionCategory,
  PIRATE_FACTION,
  StandingMap,
} from '../game/factions';

interface FactionsModalProps {
  open: boolean;
  standings: StandingMap;
  activeMissions: ActiveMission[];
  completedMissionsCount: number;
  currentControllingFaction: HumanFactionId;
  onAcceptMission: (templateId: string) => void;
  onAbandonMission: (instanceId: string) => void;
  onClaimMission: (instanceId: string) => void;
  onClose: () => void;
}

const CATEGORIES: Array<'Todas' | MissionCategory> = [
  'Todas',
  'Combate',
  'Mineração',
  'Comércio',
  'Colônia',
  'Exploração',
  'Engenharia',
];

const CATEGORY_ICON: Record<MissionCategory, React.ReactNode> = {
  Combate: <Swords className="w-3.5 h-3.5" />,
  Mineração: <Pickaxe className="w-3.5 h-3.5" />,
  Comércio: <Coins className="w-3.5 h-3.5" />,
  Colônia: <Sprout className="w-3.5 h-3.5" />,
  Exploração: <Compass className="w-3.5 h-3.5" />,
  Engenharia: <Hammer className="w-3.5 h-3.5" />,
};

const DIFFICULTY_BADGE: Record<string, string> = {
  Fácil: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Média: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  Difícil: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  Elite: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/30',
};

export const FactionsModal: React.FC<FactionsModalProps> = ({
  open,
  standings,
  activeMissions,
  completedMissionsCount,
  currentControllingFaction,
  onAcceptMission,
  onAbandonMission,
  onClaimMission,
  onClose,
}) => {
  const [selectedFaction, setSelectedFaction] = useState<HumanFactionId>(currentControllingFaction);
  const [tab, setTab] = useState<'missions' | 'active'>('missions');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | MissionCategory>('Todas');

  const factionDef = HUMAN_FACTIONS[selectedFaction];
  const factionStanding = standings[selectedFaction] ?? 0;
  const standingTier = getStandingTier(factionStanding);

  const readyCount = useMemo(
    () => activeMissions.filter((m) => m.progress >= m.targetCount).length,
    [activeMissions],
  );

  const templates = useMemo(() => {
    const list = getMissionTemplatesForFaction(selectedFaction);
    if (categoryFilter === 'Todas') return list;
    return list.filter((m) => m.category === categoryFilter);
  }, [selectedFaction, categoryFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-3 md:p-5 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl border border-slate-700/80 bg-[#0b1220] text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-900/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/35 flex items-center justify-center">
              <Flag className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wide text-white">
                DIPLOMACIA GALÁCTICA & MISSÕES
              </h2>
              <p className="text-[11px] text-slate-400">
                4 Facções Humanas (80 tipos de missões) · {activeMissions.length}/{MAX_ACTIVE_MISSIONS} ativas ·{' '}
                {completedMissionsCount} concluídas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('missions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                tab === 'missions'
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                  : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              Missões (20 / Facção)
            </button>
            <button
              type="button"
              onClick={() => setTab('active')}
              className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                tab === 'active'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              Diário Ativo ({activeMissions.length})
              {readyCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500 text-slate-950">
                  {readyCount} pronta{readyCount > 1 ? 's' : ''}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
              title="Fechar (J / Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Human Factions Cards + Pirate Permanent Enemy Strip */}
        <div className="px-5 pt-3.5 pb-3 border-b border-slate-800/90 bg-slate-900/40 space-y-2.5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {HUMAN_FACTION_IDS.map((fId) => {
              const f = HUMAN_FACTIONS[fId];
              const pts = standings[fId] ?? 0;
              const tier = getStandingTier(pts);
              const isSelected = selectedFaction === fId;
              const isController = currentControllingFaction === fId;
              const barPct = Math.round(((pts + 100) / 200) * 100);
              return (
                <button
                  key={fId}
                  type="button"
                  onClick={() => {
                    setSelectedFaction(fId);
                    setTab('missions');
                  }}
                  className={`text-left p-2.5 rounded-lg border transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/95 border-sky-400/70 shadow-lg shadow-sky-950/40'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: f.color }}
                      />
                      <span className="text-xs font-bold text-white truncate">{f.shortName}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{f.code}</span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${tier.bgClass}`}>
                      {tier.label}
                    </span>
                    <span
                      className="text-xs font-mono font-bold"
                      style={{ color: pts < 0 ? '#f87171' : pts > 0 ? '#34d399' : '#cbd5e1' }}
                    >
                      {pts > 0 ? `+${pts}` : pts}
                    </span>
                  </div>

                  {/* Standing bar (-100..+100 with neutral center tick) */}
                  <div className="mt-2 relative h-1.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: tier.color,
                      }}
                    />
                    <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-white/40" />
                  </div>

                  {isController && (
                    <div className="mt-1.5 text-[10px] text-sky-300/90 flex items-center gap-1">
                      <Shield className="w-3 h-3 shrink-0" />
                      Controla este sistema
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Pirates Warning Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-red-500/35 bg-red-950/30">
            <div className="flex items-center gap-2.5">
              <Skull className="w-4 h-4 text-red-400 shrink-0" />
              <div className="text-xs">
                <span className="font-bold text-red-300">{PIRATE_FACTION.name} (PIR)</span>
                <span className="text-slate-300 ml-2">
                  Inimigos permanentes de todos (jogador e 4 facções humanas). Sem diplomacia · Nunca aparecem no planeta inicial Akua-442.
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-300 border border-red-500/40">
              Hostil Permanente
            </span>
          </div>
        </div>

        {/* Main Body */}
        {tab === 'missions' ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Selected Faction Details & Category Filters */}
            <div className="px-5 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-900/25">
              <div className="max-w-xl">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: factionDef.color }}
                  />
                  <h3 className="text-sm font-bold text-white">{factionDef.name}</h3>
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${standingTier.bgClass}`}>
                    {standingTier.label} ({factionStanding >= 0 ? `+${factionStanding}` : factionStanding})
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{factionDef.description}</p>
                <div className="text-[11px] text-slate-300 mt-1 flex flex-wrap gap-3">
                  <span>
                    Compra no mercado:{' '}
                    <strong className={standingTier.buyDiscount >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                      {standingTier.buyDiscount > 0
                        ? `-${Math.round(standingTier.buyDiscount * 100)}%`
                        : standingTier.buyDiscount < 0
                          ? `+${Math.round(Math.abs(standingTier.buyDiscount) * 100)}%`
                          : 'Padrão'}
                    </strong>
                  </span>
                  <span>
                    Venda no mercado:{' '}
                    <strong className={standingTier.sellBonus >= 0 ? 'text-emerald-300' : 'text-red-300'}>
                      {standingTier.sellBonus > 0
                        ? `+${Math.round(standingTier.sellBonus * 100)}%`
                        : standingTier.sellBonus < 0
                          ? `-${Math.round(Math.abs(standingTier.sellBonus) * 100)}%`
                          : 'Padrão'}
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    Dica: Abater piratas no sistema dá +6 rep.; atacar patrulhas humanas reduz reputação.
                  </span>
                </div>
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                        : 'bg-slate-800/60 text-slate-400 border-slate-700/70 hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* 20 Mission Types Grid */}
            <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
              {templates.map((tpl) => {
                const active = activeMissions.find((m) => m.templateId === tpl.id);
                const isComplete = Boolean(active && active.progress >= active.targetCount);
                const pct = active ? Math.min(100, Math.round((active.progress / active.targetCount) * 100)) : 0;
                return (
                  <div
                    key={tpl.id}
                    className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 transition ${
                      isComplete
                        ? 'bg-emerald-950/30 border-emerald-500/50'
                        : active
                          ? 'bg-sky-950/25 border-sky-500/40'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-slate-400 text-[10px] font-mono">
                            #{String(tpl.typeIndex).padStart(2, '0')}
                          </span>
                          <span className="text-sky-300">{CATEGORY_ICON[tpl.category]}</span>
                          <h4 className="text-xs font-bold text-white truncate">{tpl.title}</h4>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${
                            DIFFICULTY_BADGE[tpl.difficulty]
                          }`}
                        >
                          {tpl.difficulty}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300/90 mt-1.5 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>

                    {active && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Progresso</span>
                          <span className="font-mono font-semibold text-sky-300">
                            {active.progress} / {active.targetCount} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isComplete ? 'bg-emerald-400' : 'bg-sky-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-emerald-300 font-semibold">+{tpl.rewardStanding} Rep</span>
                        <span className="text-amber-300">+{tpl.rewardCredits} CR</span>
                        <span className="text-fuchsia-300 flex items-center gap-0.5">
                          <Sparkles className="w-3 h-3" />+{tpl.rewardAngelitas}
                        </span>
                      </div>

                      {isComplete && active ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(active.instanceId)}
                          className="px-3 py-1 rounded-md text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition cursor-pointer flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Resgatar
                        </button>
                      ) : active ? (
                        <button
                          type="button"
                          onClick={() => onAbandonMission(active.instanceId)}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-red-950/70 text-slate-300 hover:text-red-300 border border-slate-700 transition cursor-pointer"
                        >
                          Abandonar
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={activeMissions.length >= MAX_ACTIVE_MISSIONS}
                          onClick={() => onAcceptMission(tpl.id)}
                          className="px-3 py-1 rounded-md text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/45 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          Aceitar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Active Missions Journal Tab */
          <div className="flex-1 overflow-y-auto p-5">
            {activeMissions.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-slate-800 rounded-xl p-6">
                <Flag className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-300">Nenhuma missão ativa no momento</p>
                <p className="text-xs text-slate-400 mt-1 max-w-md">
                  Escolha uma das 4 facções humanas acima e aceite até {MAX_ACTIVE_MISSIONS} missões simultâneas para ganhar reputação, Créditos e Angelitas.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('missions')}
                  className="mt-3 px-4 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30 cursor-pointer"
                >
                  Explorar 80 tipos de missões
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeMissions.map((m) => {
                  const tpl = MISSION_TEMPLATE_BY_ID[m.templateId];
                  if (!tpl) return null;
                  const f = HUMAN_FACTIONS[m.factionId];
                  const isComplete = m.progress >= m.targetCount;
                  const pct = Math.min(100, Math.round((m.progress / m.targetCount) * 100));
                  return (
                    <div
                      key={m.instanceId}
                      className={`p-4 rounded-lg border flex flex-col justify-between gap-3 ${
                        isComplete
                          ? 'bg-emerald-950/35 border-emerald-500/50'
                          : 'bg-slate-900/75 border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold"
                            style={{ color: f.color }}
                          >
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: f.color }} />
                            {f.name}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{tpl.category}</span>
                        </div>
                        <h4 className="text-sm font-bold text-white mt-1">{tpl.title}</h4>
                        <p className="text-xs text-slate-300 mt-1">{tpl.description}</p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-mono">
                          <span className="text-slate-400">Progresso</span>
                          <span className={isComplete ? 'text-emerald-300 font-bold' : 'text-sky-300'}>
                            {m.progress} / {m.targetCount} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isComplete ? 'bg-emerald-400' : 'bg-sky-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                        <div className="flex items-center gap-2.5 text-xs font-mono">
                          <span className="text-emerald-300 font-semibold">+{tpl.rewardStanding} Rep</span>
                          <span className="text-amber-300">+{tpl.rewardCredits} CR</span>
                          <span className="text-fuchsia-300">+{tpl.rewardAngelitas} Ang.</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isComplete ? (
                            <button
                              type="button"
                              onClick={() => onClaimMission(m.instanceId)}
                              className="px-3 py-1.5 rounded-md text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Resgatar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAbandonMission(m.instanceId)}
                              className="p-1.5 rounded-md bg-slate-800 hover:bg-red-950/70 text-slate-400 hover:text-red-300 border border-slate-700 cursor-pointer"
                              title="Abandonar missão"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  Gift,
  Layers,
  Pin,
  Shield,
  Sparkles,
  Sprout,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { BUBBLE_DEFS, BUBBLE_ORDER, type BubbleId } from '../game/synergies';
import type { TutorialActionTarget } from '../game/tutorials';
import { HudSnapshot } from '../game/types';

interface TutorialsModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
  onPinQuest: (questId: string | null) => void;
  onRunAction: (target: TutorialActionTarget) => void;
  onOpenEcosystem: () => void;
}

type FilterMode = 'guided' | BubbleId;

const BUBBLE_ICONS: Record<BubbleId, React.ComponentType<{ className?: string }>> = {
  survival_farm: Sprout,
  industry_power: Zap,
  combat_loot: Shield,
  diplomacy_economy: Users,
  ships_galaxy: Compass,
};

export const TutorialsModal: React.FC<TutorialsModalProps> = ({
  hud,
  onClose,
  onClaimQuest,
  onPinQuest,
  onRunAction,
  onOpenEcosystem,
}) => {
  const [filter, setFilter] = useState<FilterMode>('guided');
  const tut = hud.tutorials;

  const visibleQuests =
    filter === 'guided'
      ? tut.quests
      : tut.quests.filter((q) => q.def.bubbleId === filter).sort((a, b) => a.def.stepInBubble - b.def.stepInBubble);

  const overallPct = Math.round((tut.claimedCount / Math.max(1, tut.totalCount)) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 backdrop-blur-md p-3 md:p-6">
      <div className="relative flex flex-col w-full max-w-6xl max-h-[92vh] rounded-2xl border border-amber-400/35 bg-slate-950/96 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold tracking-wide text-white">
                  JORNADA DO PIONEIRO · MISSÕES TUTORIAIS
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  Tecla F1
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Aprenda jogando! 15 missões guiadas cobrindo todas as 5 Bolhas — conclua objetivos e resgate recompensas iniciais.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="px-3.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 flex items-center gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Progresso</div>
                <div className="text-sm font-bold text-amber-300 tabular-nums">
                  {tut.claimedCount}/{tut.totalCount} ({overallPct}%)
                </div>
              </div>
              <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>

            <button
              onClick={onOpenEcosystem}
              className="px-3 py-2 rounded-lg bg-cyan-950/75 hover:bg-cyan-900/85 border border-cyan-500/40 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5 transition cursor-pointer"
              title="Ver como as 5 Bolhas se interligam (Y)"
            >
              <Layers className="w-3.5 h-3.5" />
              Mapa das Bolhas (Y)
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
              title="Fechar (Esc / F1)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chapter Tabs: Guided Linear Flow + 5 Bubbles */}
        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-900/55 flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            onClick={() => setFilter('guided')}
            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition cursor-pointer ${
              filter === 'guided'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            Jornada Guiada (1–15)
            {tut.claimableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold font-mono-num">
                {tut.claimableCount}!
              </span>
            )}
          </button>

          {BUBBLE_ORDER.map((bId) => {
            const def = BUBBLE_DEFS[bId];
            const prog = tut.byBubble[bId];
            const Icon = BUBBLE_ICONS[bId];
            const isSelected = filter === bId;
            return (
              <button
                key={bId}
                onClick={() => setFilter(bId)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
                style={isSelected ? { borderColor: def.color } : undefined}
              >
                <span style={{ color: def.color }} className="shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span>
                  B{def.order} · {def.shortName}
                </span>
                <span className="text-[10px] font-mono-num text-slate-400">
                  {prog.claimedCount}/{prog.totalCount}
                </span>
                {prog.claimableCount > 0 && (
                  <span className="px-1 py-0.5 leading-none rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 text-[9px] font-bold font-mono-num">
                    +{prog.claimableCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mission List */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto overscroll-contain p-5 pb-8 space-y-3.5">
          {tut.allCompleted && (
            <div className="rounded-xl border border-emerald-400/50 bg-emerald-950/35 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-emerald-200">
                    Jornada do Pioneiro 100% Concluída!
                  </div>
                  <p className="text-xs text-slate-300">
                    Você dominou todas as 5 Bolhas do ecossistema ASTROVOX NG. Agora explore as 1.024 estrelas e maximize suas sinergias em (Y)!
                  </p>
                </div>
              </div>
            </div>
          )}

          {visibleQuests.map((q) => {
            const { def } = q;
            const bubble = BUBBLE_DEFS[def.bubbleId];
            const isPinned = tut.activeQuestId === def.id && !q.claimed;

            return (
              <div
                key={def.id}
                className={`rounded-xl border p-4 transition ${
                  q.claimable
                    ? 'bg-emerald-950/30 border-emerald-400/70 shadow-lg shadow-emerald-950/40'
                    : q.claimed
                      ? 'bg-slate-900/45 border-slate-800/80 opacity-80'
                      : isPinned
                        ? 'bg-slate-900/95 border-amber-400/60'
                        : 'bg-slate-900/75 border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono-num font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300">
                        Missão #{def.guidedOrder}
                      </span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded border"
                        style={{
                          color: bubble.color,
                          borderColor: `${bubble.color}55`,
                          backgroundColor: bubble.bgTint,
                        }}
                      >
                        Bolha {bubble.order} · {bubble.shortName} ({def.stepInBubble}/3)
                      </span>
                      {isPinned && !q.claimable && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                          ATIVA NO HUD
                        </span>
                      )}
                      {q.claimable && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500 text-slate-950">
                          PRONTA PARA RESGATAR!
                        </span>
                      )}
                      {q.claimed && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-emerald-300 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Concluída
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white">{def.title}</h3>
                    <p className="text-xs text-slate-300">{def.shortObjective}</p>
                  </div>

                  {/* Right side controls */}
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {!q.claimed && (
                      <button
                        onClick={() => onPinQuest(isPinned ? null : def.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                          isPinned
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                            : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                        title="Fixar esta missão tutorial no topo da tela"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        {isPinned ? 'Fixada' : 'Rastrear'}
                      </button>
                    )}

                    {q.claimable ? (
                      <button
                        onClick={() => onClaimQuest(def.id)}
                        className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-md transition cursor-pointer"
                      >
                        <Gift className="w-4 h-4" />
                        Resgatar Recompensa
                      </button>
                    ) : !q.claimed ? (
                      <button
                        onClick={() => onRunAction(def.actionTarget)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {def.actionLabel}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Progress Bar + Live Sub-Objective Counters */}
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${q.progressPct}%`,
                          backgroundColor: q.completed ? '#4ade80' : bubble.color,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-300 shrink-0">
                      {q.progressLabel} ({q.progressPct}%)
                    </span>
                  </div>

                  {q.subSteps.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {q.subSteps.map((step) => (
                        <div
                          key={step.id}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1.5 ${
                            step.done
                              ? 'bg-emerald-950/55 border-emerald-500/45 text-emerald-200'
                              : step.current > 0
                                ? 'bg-amber-950/45 border-amber-500/40 text-amber-200'
                                : 'bg-slate-950/80 border-slate-800 text-slate-300'
                          }`}
                        >
                          {step.done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                step.current > 0 ? 'bg-amber-400' : 'bg-slate-600'
                              }`}
                            />
                          )}
                          <span>{step.label}</span>
                          <span className="font-mono-num font-bold">
                            {step.current}/{step.target}
                            {step.unit ?? ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Step-by-step How-To + Bubble Lesson + Rewards */}
                {!q.claimed && (
                  <div className="mt-3.5 grid grid-cols-1 lg:grid-cols-3 gap-3">
                    <div className="lg:col-span-2 rounded-lg bg-slate-950/75 border border-slate-800/90 p-3 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Passo a Passo — Como Jogar
                      </div>
                      <ol className="space-y-1 text-xs text-slate-300 list-decimal list-inside">
                        {def.howToSteps.map((step, i) => (
                          <li key={i} className="leading-snug">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="rounded-lg bg-slate-950/75 border border-slate-800/90 p-3 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
                          Conexão Entre Bolhas
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug">
                          {def.bubbleLesson}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                          Recompensa ao Concluir
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {def.reward.credits > 0 && (
                            <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/35 text-amber-200 font-mono-num">
                              +{def.reward.credits} CR
                            </span>
                          )}
                          {def.reward.xp > 0 && (
                            <span className="px-2 py-0.5 rounded bg-sky-950/70 border border-sky-500/35 text-sky-200 font-mono-num">
                              +{def.reward.xp} XP
                            </span>
                          )}
                          {def.reward.factionStanding && def.reward.factionId && (
                            <span className="px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/35 text-purple-200 font-mono-num">
                              +{def.reward.factionStanding} Rep.
                            </span>
                          )}
                          {def.reward.specialItems?.map((it) => (
                            <span
                              key={it.id}
                              className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/35 text-emerald-200"
                            >
                              {it.label}
                            </span>
                          ))}
                          {def.reward.blocks?.map((bl) => (
                            <span
                              key={bl.blockId}
                              className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/35 text-emerald-200"
                            >
                              {bl.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-transparent" />
        </div>
      </div>
    </div>
  );
};

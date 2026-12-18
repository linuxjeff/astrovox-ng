import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Compass,
  ExternalLink,
  Layers,
  Link2,
  Shield,
  Sparkles,
  Sprout,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BUBBLE_DEFS,
  BUBBLE_ORDER,
  type BubbleId,
} from '../game/synergies';
import { HudSnapshot } from '../game/types';

interface EcosystemModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onJumpToBubble: (bubbleId: BubbleId) => void;
  onOpenTutorials?: () => void;
}

const BUBBLE_ICONS: Record<BubbleId, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  survival_farm: Sprout,
  industry_power: Zap,
  combat_loot: Shield,
  diplomacy_economy: Users,
  ships_galaxy: Compass,
};

export const EcosystemModal: React.FC<EcosystemModalProps> = ({
  hud,
  onClose,
  onJumpToBubble,
  onOpenTutorials,
}) => {
  const [selectedId, setSelectedId] = useState<BubbleId>('survival_farm');
  const eco = hud.ecosystem;
  const selectedDef = BUBBLE_DEFS[selectedId];
  const selectedLive = eco.bubbles[selectedId];

  const incomingLinks = eco.links.filter((l) => l.to === selectedId);
  const outgoingLinks = eco.links.filter((l) => l.from === selectedId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 md:p-6">
      <div className="relative flex flex-col w-full max-w-6xl max-h-[92vh] rounded-2xl border border-cyan-500/30 bg-slate-950/95 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-cyan-950/35 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center">
              <Layers className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-wide text-white">
                  ECOSSISTEMA DAS 5 BOLHAS &amp; SINERGIAS
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  Tecla Y
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Todas as mecânicas separadas em 5 bolhas balanceadas e interdependentes — cada bolha fortalece e alimenta as outras.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-4 px-3.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80">
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Harmonia Geral</div>
                <div className="text-base font-bold text-cyan-300 tabular-nums">
                  {eco.overallHarmonyPct}%
                </div>
              </div>
              <div className="h-7 w-px bg-slate-700" />
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Conexões Ativas</div>
                <div className="text-base font-bold text-emerald-300 tabular-nums">
                  {eco.activeLinksCount}/{eco.totalLinksCount}
                </div>
              </div>
            </div>

            {onOpenTutorials && (
              <button
                onClick={onOpenTutorials}
                className="px-3 py-2 rounded-lg bg-amber-950/75 hover:bg-amber-900/85 border border-amber-400/45 text-xs font-semibold text-amber-200 transition cursor-pointer"
                title="Abrir Missões Tutoriais por Bolha (F1)"
              >
                Tutoriais (F1) · {hud.tutorials.claimedCount}/{hud.tutorials.totalCount}
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition"
              title="Fechar (Esc / Y)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 5 Interactive Bubble Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {BUBBLE_ORDER.map((bId) => {
              const def = BUBBLE_DEFS[bId];
              const live = eco.bubbles[bId];
              const Icon = BUBBLE_ICONS[bId];
              const isSelected = bId === selectedId;
              return (
                <button
                  key={bId}
                  onClick={() => setSelectedId(bId)}
                  className={`group text-left rounded-xl p-3.5 border transition-all flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-slate-900/95 shadow-lg scale-[1.01]'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-600 hover:bg-slate-900/80'
                  }`}
                  style={
                    isSelected
                      ? { borderColor: def.color, boxShadow: `0 0 24px -8px ${def.color}` }
                      : undefined
                  }
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: def.color }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        Bolha {def.order}
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-950/80 border border-slate-700 text-slate-300">
                        {def.hotkey}
                      </span>
                    </div>

                    <div>
                      <div className="text-sm font-bold text-white leading-tight">
                        {def.shortName}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {def.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{live.tierLabel}</span>
                      <span className="font-bold tabular-nums" style={{ color: def.color }}>
                        {live.scorePct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${live.scorePct}%`, backgroundColor: def.color }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-400 truncate" title={live.keyMetric}>
                      {live.keyMetric}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Bubble Deep Inspector */}
          <div
            className="rounded-2xl border p-4 md:p-5 bg-slate-900/80 space-y-4"
            style={{ borderColor: `${selectedDef.color}55` }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-base md:text-lg font-bold"
                    style={{ color: selectedDef.color }}
                  >
                    {selectedDef.name}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-700 text-slate-300">
                    Patrona: {selectedDef.factionPatron}
                  </span>
                </div>
                <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-4xl leading-relaxed">
                  {selectedDef.summary}
                </p>
              </div>

              <button
                onClick={() => onJumpToBubble(selectedId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-slate-950 transition hover:brightness-110 shrink-0"
                style={{ backgroundColor: selectedDef.color }}
              >
                Abrir Painel ({selectedDef.hotkey})
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {/* Included Mechanics + Next Step */}
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Mecânicas nesta Bolha
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {selectedDef.mechanics.map((m, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: selectedDef.color }}
                      />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Próximo Passo Recomendado
                  </div>
                  <p className="text-xs text-slate-300 leading-snug">
                    {selectedLive.nextStepHint}
                  </p>
                </div>
              </div>

              {/* Incoming Dependencies */}
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Recebe Bônus De ({incomingLinks.length})
                </div>
                {incomingLinks.length === 0 ? (
                  <p className="text-xs text-slate-500">Nenhuma entrada direta.</p>
                ) : (
                  <div className="space-y-2">
                    {incomingLinks.map((lnk) => {
                      const src = BUBBLE_DEFS[lnk.from];
                      return (
                        <div
                          key={lnk.id}
                          className={`rounded-lg p-2.5 border text-xs ${
                            lnk.active
                              ? 'bg-emerald-950/25 border-emerald-500/35'
                              : 'bg-slate-900/70 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold" style={{ color: src.color }}>
                              Bolha {src.order} · {src.shortName}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                lnk.active ? 'text-emerald-300' : 'text-slate-400'
                              }`}
                            >
                              {lnk.liveValue}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                            {lnk.mechanism}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Outgoing Feeds */}
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Alimenta &amp; Desbloqueia ({outgoingLinks.length})
                </div>
                {outgoingLinks.length === 0 ? (
                  <p className="text-xs text-slate-500">Nenhuma saída direta.</p>
                ) : (
                  <div className="space-y-2">
                    {outgoingLinks.map((lnk) => {
                      const dst = BUBBLE_DEFS[lnk.to];
                      return (
                        <div
                          key={lnk.id}
                          className={`rounded-lg p-2.5 border text-xs ${
                            lnk.active
                              ? 'bg-emerald-950/25 border-emerald-500/35'
                              : 'bg-slate-900/70 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold" style={{ color: dst.color }}>
                              → Bolha {dst.order} · {dst.shortName}
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                lnk.active ? 'text-emerald-300' : 'text-slate-400'
                              }`}
                            >
                              {lnk.liveValue}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                            {lnk.mechanism}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Complete Live 10-Link Interdependency Matrix */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Matriz Viva de Interdependências Entre as 5 Bolhas ({eco.activeLinksCount}/{eco.totalLinksCount} Ativas)
                </h3>
              </div>
              <span className="text-[11px] text-slate-400">
                Cada nova mecânica adicionada ao jogo deve ser encaixada em 1 bolha e conectada a pelo menos 1 entrada e 1 saída.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {eco.links.map((lnk) => {
                const fromDef = BUBBLE_DEFS[lnk.from];
                const toDef = BUBBLE_DEFS[lnk.to];
                const isRelated = lnk.from === selectedId || lnk.to === selectedId;
                return (
                  <div
                    key={lnk.id}
                    className={`rounded-xl p-3 border transition ${
                      lnk.active
                        ? 'bg-emerald-950/20 border-emerald-500/35'
                        : 'bg-slate-900/60 border-slate-800'
                    } ${isRelated ? 'ring-1 ring-cyan-400/40' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold flex-wrap">
                        {lnk.active ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <CircleDashed className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span style={{ color: fromDef.color }}>B{fromDef.order}</span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span style={{ color: toDef.color }}>B{toDef.order}</span>
                        <span className="text-slate-100">{lnk.title}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                          lnk.active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-slate-950 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {lnk.liveValue}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
                      {lnk.mechanism}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

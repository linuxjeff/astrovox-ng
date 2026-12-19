import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Cpu,
  Crosshair,
  GitBranch,
  Heart,
  Lock,
  Pickaxe,
  RotateCcw,
  Shield,
  Sparkles,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ANGELITA_XP_VALUE,
  BASE_JETPACK_DURATION_SEC,
  GameMode,
  getLevelBonuses,
  getLevelRankTitle,
  getSkillBonuses,
  RECIPES,
  SKILL_BRANCH_META,
  SKILL_TREE,
  SkillBranchId,
  TECH_TREE,
} from '../game/types';

export type ProgressionTab = 'skills' | 'tech' | 'xp';

interface LevelBenchModalProps {
  gameMode: GameMode;
  playerLevel: number;
  playerXp: number;
  xpToNextLevel: number;
  skillPointsAvailable: number;
  unlockedSkills: string[];
  unlockedTechs: string[];
  angelitas: number;
  initialTab?: ProgressionTab;
  onConvertAngelitas: (count: number) => void;
  onUnlockSkill: (skillId: string) => void;
  onResetSkills: () => void;
  onUnlockTech: (techId: string) => void;
  onClose: () => void;
}

const BRANCH_ORDER: SkillBranchId[] = ['survival', 'mining', 'combat'];

export const LevelBenchModal: React.FC<LevelBenchModalProps> = ({
  gameMode,
  playerLevel,
  playerXp,
  xpToNextLevel,
  skillPointsAvailable,
  unlockedSkills,
  unlockedTechs,
  angelitas,
  initialTab = 'skills',
  onConvertAngelitas,
  onUnlockSkill,
  onResetSkills,
  onUnlockTech,
  onClose,
}) => {
  const [tab, setTab] = useState<ProgressionTab>(initialTab);
  const [techFilter, setTechFilter] = useState<'all' | 'gear' | 'base' | 'ship'>('all');

  const isCreative = gameMode === 'creative';
  const rank = getLevelRankTitle(playerLevel);
  const levelBonuses = getLevelBonuses(playerLevel);
  const nextBonuses = getLevelBonuses(playerLevel + 1);
  const skillBonuses = getSkillBonuses(unlockedSkills);
  const xpPct = Math.min(100, Math.round((playerXp / Math.max(1, xpToNextLevel)) * 100));

  const visibleTechs =
    techFilter === 'all' ? TECH_TREE : TECH_TREE.filter((t) => t.category === techFilter);

  const renderBranchIcon = (branch: SkillBranchId) => {
    if (branch === 'survival') return <Shield className="w-4 h-4 text-sky-400 shrink-0" />;
    if (branch === 'mining') return <Pickaxe className="w-4 h-4 text-amber-400 shrink-0" />;
    return <Crosshair className="w-4 h-4 text-rose-400 shrink-0" />;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-black/75">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#080d1a] border border-fuchsia-500/45 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Award className="w-5 h-5 text-fuchsia-400 shrink-0" />
            <h2 className="font-display font-bold text-base text-slate-100 truncate">
              Evolução, Árvore de Habilidades & Tecnologias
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

        {/* Compact Summary Telemetry Strip */}
        <div className="px-5 py-3 bg-[#060a14] border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-[200px]">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg text-white">Nível {playerLevel}</span>
                <span className="text-[11px] font-semibold text-fuchsia-300 uppercase tracking-wider">
                  {rank}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="w-36 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-fuchsia-400 transition-[width] duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-[10px] text-slate-400">
                  {playerXp}/{xpToNextLevel} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div
              className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-mono-num font-bold ${
                skillPointsAvailable > 0 || isCreative
                  ? 'bg-sky-950/60 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5 text-sky-400" />
              {isCreative ? 'Pts: ∞' : `${skillPointsAvailable} Ponto(s)`}
            </div>

            <div className="px-3 py-1.5 rounded-lg bg-fuchsia-950/50 border border-fuchsia-500/45 text-fuchsia-200 font-mono-num font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
              {angelitas} Angelitas
            </div>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-5 pt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('skills')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'skills'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              Árvore de Habilidades
              {skillPointsAvailable > 0 && !isCreative && (
                <span
                  className={`font-mono-num text-[10px] px-1.5 py-0.2 rounded ${
                    tab === 'skills'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-sky-500/25 text-sky-200'
                  }`}
                >
                  +{skillPointsAvailable}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('tech')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'tech'
                  ? 'bg-fuchsia-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              Tecnologias ({isCreative ? TECH_TREE.length : unlockedTechs.length}/{TECH_TREE.length})
            </button>

            <button
              type="button"
              onClick={() => setTab('xp')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === 'xp'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Transmutar XP
            </button>
          </div>

          {tab === 'skills' && unlockedSkills.length > 0 && (
            <button
              type="button"
              onClick={onResetSkills}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Resetar Habilidades
            </button>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* TAB 1: SKILL TREE */}
          {tab === 'skills' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-[#0d1527] border border-slate-800 text-xs text-slate-300">
                <span>
                  Ganhe <strong>1 Ponto de Habilidade</strong> a cada nível alcançado (transmutando
                  Angelitas em XP).
                </span>
                <span className="text-rose-300 flex items-center gap-1 text-[11px] font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  Cada morte regride 1 nível
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {BRANCH_ORDER.map((branchId) => {
                  const meta = SKILL_BRANCH_META[branchId];
                  const nodes = SKILL_TREE.filter((s) => s.branch === branchId).sort(
                    (a, b) => a.tier - b.tier,
                  );

                  return (
                    <div
                      key={branchId}
                      className="rounded-xl bg-[#0b1222] border border-slate-800 p-3.5 flex flex-col"
                    >
                      <div className="pb-2.5 mb-2 border-b border-slate-800">
                        <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-100">
                          {renderBranchIcon(branchId)}
                          <span>{meta.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{meta.subtitle}</p>
                      </div>

                      <div className="flex flex-col">
                        {nodes.map((node, idx) => {
                          const unlocked = unlockedSkills.includes(node.id);
                          const prereqMet =
                            !node.requiresSkillId || unlockedSkills.includes(node.requiresSkillId);
                          const levelMet = isCreative || playerLevel >= node.minLevel;
                          const pointsMet = isCreative || skillPointsAvailable >= node.pointCost;
                          const canUnlock = !unlocked && prereqMet && levelMet && pointsMet;
                          const prevUnlocked =
                            idx === 0 || unlockedSkills.includes(nodes[idx - 1].id);

                          return (
                            <React.Fragment key={node.id}>
                              {idx > 0 && (
                                <div className="flex justify-center py-0.5">
                                  <div
                                    className="w-0.5 h-4 transition-colors"
                                    style={{
                                      backgroundColor: unlocked
                                        ? meta.color
                                        : prevUnlocked
                                          ? 'rgba(148, 163, 184, 0.5)'
                                          : 'rgba(51, 65, 85, 0.5)',
                                    }}
                                  />
                                </div>
                              )}
                              <div
                                className={`p-3 rounded-lg border transition-colors ${
                                  unlocked
                                    ? 'bg-emerald-950/35 border-emerald-500/60'
                                    : canUnlock
                                      ? 'bg-[#101c33] border-sky-400/65'
                                      : 'bg-[#080d19] border-slate-800/90 opacity-85'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                                      <span
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{
                                          backgroundColor: unlocked ? '#34d399' : meta.color,
                                        }}
                                      />
                                      <span className="truncate">{node.name}</span>
                                    </div>
                                    <div className="mt-1 text-[11px] font-semibold text-sky-300">
                                      {node.effectSummary}
                                    </div>
                                    <p className="mt-0.5 text-[10.5px] text-slate-400 leading-snug">
                                      {node.description}
                                    </p>
                                  </div>
                                  <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 shrink-0">
                                    Nv.{node.minLevel}
                                  </span>
                                </div>

                                <div className="mt-2.5 flex items-center justify-between gap-2">
                                  {unlocked ? (
                                    <span className="w-full py-1.5 rounded bg-emerald-950 border border-emerald-500/45 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1">
                                      <Check className="w-3.5 h-3.5" />
                                      Habilidade Ativa
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!canUnlock}
                                      onClick={() => onUnlockSkill(node.id)}
                                      className={`w-full py-1.5 px-2.5 rounded text-[11px] font-bold flex items-center justify-center gap-1 whitespace-nowrap ${
                                        canUnlock
                                          ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                                          : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                                      }`}
                                    >
                                      {!prereqMet ? (
                                        <>
                                          <Lock className="w-3 h-3" />
                                          Requer anterior
                                        </>
                                      ) : !levelMet ? (
                                        <>
                                          <Lock className="w-3 h-3" />
                                          Requer Nível {node.minLevel}
                                        </>
                                      ) : !pointsMet ? (
                                        'Sem pontos disponíveis'
                                      ) : (
                                        `Desbloquear (${node.pointCost} pt)`
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: ANGELITA TECHNOLOGIES */}
          {tab === 'tech' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-300">
                  Pesquise tecnologias avançadas usando <strong className="text-fuchsia-300">Angelitas</strong>{' '}
                  para liberar melhorias, módulos de base e naves na Bancada de Fabricação (C).
                </p>
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'Todas' },
                      { id: 'gear', label: 'Ferramentas' },
                      { id: 'base', label: 'Base' },
                      { id: 'ship', label: 'Naves' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTechFilter(f.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        techFilter === f.id
                          ? 'bg-fuchsia-500 text-slate-950'
                          : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleTechs.map((tech) => {
                  const unlocked = isCreative || unlockedTechs.includes(tech.id);
                  const missingReqs = tech.requiresTechIds
                    .filter((rid) => !unlockedTechs.includes(rid))
                    .map((rid) => TECH_TREE.find((t) => t.id === rid)?.name ?? rid);
                  const prereqsMet = isCreative || missingReqs.length === 0;
                  const canAfford = isCreative || angelitas >= tech.angelitaCost;
                  const canUnlock = !unlocked && prereqsMet && canAfford;

                  const recipeNames = tech.unlocksRecipeIds.map(
                    (rid) => RECIPES.find((r) => r.id === rid)?.name ?? rid,
                  );

                  return (
                    <div
                      key={tech.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                        unlocked
                          ? 'bg-emerald-950/25 border-emerald-500/50'
                          : canUnlock
                            ? 'bg-fuchsia-950/25 border-fuchsia-500/60'
                            : 'bg-[#0b1222] border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-fuchsia-300 shrink-0">
                                Tier {tech.tier}
                              </span>
                              <h3 className="text-sm font-display font-bold text-slate-100 truncate">
                                {tech.name}
                              </h3>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">{tech.description}</p>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-fuchsia-300 shrink-0 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
                            {tech.angelitaCost}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {recipeNames.map((name) => (
                            <span
                              key={name}
                              className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-[10.5px] text-slate-200"
                            >
                              {name}
                            </span>
                          ))}
                        </div>

                        {!unlocked && missingReqs.length > 0 && (
                          <div className="mt-2 text-[11px] text-amber-300/90 flex items-center gap-1">
                            <Lock className="w-3 h-3 shrink-0" />
                            Requer: {missingReqs.join(' + ')}
                          </div>
                        )}
                      </div>

                      {unlocked ? (
                        <div className="py-1.5 px-3 rounded-lg bg-emerald-950 border border-emerald-500/45 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          Tecnologia Desbloqueada
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canUnlock}
                          onClick={() => onUnlockTech(tech.id)}
                          className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            canUnlock
                              ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {!prereqsMet ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              Pré-requisito pendente
                            </>
                          ) : !canAfford ? (
                            `Faltam ${tech.angelitaCost - angelitas} Angelita(s)`
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              Pesquisar ({tech.angelitaCost} Angelitas)
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 3: ANGELITA TO XP TRANSMUTATION & COMBINED ATTRIBUTES */}
          {tab === 'xp' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Converter Angelitas em Experiência
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Cada <strong>1 Angelita</strong> gera{' '}
                    <span className="text-fuchsia-300 font-mono-num font-bold">
                      +{ANGELITA_XP_VALUE} XP
                    </span>
                    . Subir de nível concede <strong>+1 Ponto de Habilidade</strong> e melhora seus
                    atributos. Atenção: cada morte em Sobrevivência regride 1 nível.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={angelitas < 1}
                    onClick={() => onConvertAngelitas(1)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold flex flex-col items-center gap-0.5 ${
                      angelitas >= 1
                        ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Usar 1 Angelita</span>
                    <span className="font-mono-num text-[11px]">+{ANGELITA_XP_VALUE} XP</span>
                  </button>

                  <button
                    type="button"
                    disabled={angelitas < 5}
                    onClick={() => onConvertAngelitas(5)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold flex flex-col items-center gap-0.5 ${
                      angelitas >= 5
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Usar 5 Angelitas</span>
                    <span className="font-mono-num text-[11px]">+{ANGELITA_XP_VALUE * 5} XP</span>
                  </button>

                  <button
                    type="button"
                    disabled={angelitas < 1}
                    onClick={() => onConvertAngelitas(angelitas)}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold flex flex-col items-center gap-0.5 ${
                      angelitas >= 1
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Usar Todas ({angelitas})</span>
                    <span className="font-mono-num text-[11px]">
                      +{angelitas * ANGELITA_XP_VALUE} XP
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  Atributos Totais (Nível {playerLevel} + Habilidades Ativas → Próximo Nível)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                    <div>
                      <div className="text-slate-400 text-[11px]">Vida Máxima</div>
                      <div className="font-mono-num font-bold text-slate-100">
                        {levelBonuses.maxHealth + skillBonuses.bonusHealth} →{' '}
                        <span className="text-emerald-400">
                          {nextBonuses.maxHealth + skillBonuses.bonusHealth}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                    <Wind className="w-4 h-4 text-sky-400 shrink-0" />
                    <div>
                      <div className="text-slate-400 text-[11px]">Oxigênio Bônus</div>
                      <div className="font-mono-num font-bold text-slate-100">
                        +{levelBonuses.bonusOxygen + skillBonuses.bonusOxygen} →{' '}
                        <span className="text-emerald-400">
                          +{nextBonuses.bonusOxygen + skillBonuses.bonusOxygen}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                    <Pickaxe className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-slate-400 text-[11px]">Velocidade Extrator</div>
                      <div className="font-mono-num font-bold text-slate-100">
                        {Math.round(levelBonuses.miningSpeedMult * skillBonuses.miningSpeedMult * 100)}% →{' '}
                        <span className="text-emerald-400">
                          {Math.round(nextBonuses.miningSpeedMult * skillBonuses.miningSpeedMult * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                    <Crosshair className="w-4 h-4 text-orange-400 shrink-0" />
                    <div>
                      <div className="text-slate-400 text-[11px]">Dano de Combate</div>
                      <div className="font-mono-num font-bold text-slate-100">
                        {Math.round(levelBonuses.weaponDamageMult * skillBonuses.weaponDamageMult * 100)}% →{' '}
                        <span className="text-emerald-400">
                          {Math.round(nextBonuses.weaponDamageMult * skillBonuses.weaponDamageMult * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5 sm:col-span-2">
                    <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-slate-400 text-[11px]">
                        Jetpack Planetário / Booster Espacial (+0.4s/nível · +Armaduras)
                      </div>
                      <div className="font-mono-num font-bold text-slate-100">
                        {(
                          BASE_JETPACK_DURATION_SEC +
                          levelBonuses.bonusJetpackSec +
                          skillBonuses.bonusJetpackSec
                        ).toFixed(1)}
                        s →{' '}
                        <span className="text-emerald-400">
                          {(
                            BASE_JETPACK_DURATION_SEC +
                            nextBonuses.bonusJetpackSec +
                            skillBonuses.bonusJetpackSec
                          ).toFixed(1)}
                          s
                        </span>
                        <span className="text-[10px] font-normal text-sky-300 ml-2">
                          (Infinito no espaço · Ctrl/LT ativa Booster)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

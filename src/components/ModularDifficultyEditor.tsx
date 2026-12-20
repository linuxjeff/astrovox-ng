import React, { useState } from 'react';
import { Lock, Shield, Skull, SlidersHorizontal } from 'lucide-react';
import {
  DeathPenaltyMode,
  detectDifficultyPreset,
  DIFFICULTY_PRESETS,
  DIFFICULTY_SETTINGS,
  EnemyAggressionMode,
  ModularDifficultyConfig,
} from '../game/types';

interface ModularDifficultyEditorProps {
  value: ModularDifficultyConfig;
  onChange: (next: ModularDifficultyConfig) => void;
  variant?: 'title' | 'pause';
  compact?: boolean;
}

const DRAIN_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 0, label: 'Off' },
  { val: 0.5, label: '0.5x' },
  { val: 1.0, label: '1x' },
  { val: 1.5, label: '1.5x' },
  { val: 2.0, label: '2x' },
];

const DAMAGE_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 0.5, label: '0.5x' },
  { val: 1.0, label: '1x' },
  { val: 1.5, label: '1.5x' },
  { val: 2.0, label: '2x' },
];

const HEALTH_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 0.6, label: '0.6x' },
  { val: 1.0, label: '1x' },
  { val: 1.5, label: '1.5x' },
  { val: 2.0, label: '2x' },
];

const RATE_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 0.75, label: '0.75x' },
  { val: 1.0, label: '1x' },
  { val: 1.5, label: '1.5x' },
  { val: 2.0, label: '2x' },
];

const CPU_MULT_OPTIONS: Array<{ val: number; label: string }> = [
  { val: 0.75, label: '0.75x' },
  { val: 1.0, label: '1x' },
  { val: 1.5, label: '1.5x' },
  { val: 2.0, label: '2x' },
];

const AGGRESSION_OPTIONS: Array<{ val: EnemyAggressionMode; label: string }> = [
  { val: 'passive', label: 'Pacíficos' },
  { val: 'neutral', label: 'Neutros' },
  { val: 'aggressive', label: 'Agressivos' },
];

const DEATH_OPTIONS: Array<{ val: DeathPenaltyMode; label: string }> = [
  { val: 'keep', label: 'Manter Itens' },
  { val: 'tomb_permanent', label: 'Túmulo ∞' },
  { val: 'tomb_timed', label: 'Túmulo 24m' },
];

function numEq(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.01;
}

export const ModularDifficultyEditor: React.FC<ModularDifficultyEditorProps> = ({
  value,
  onChange,
  variant = 'title',
  compact = false,
}) => {
  const activePreset = detectDifficultyPreset(value);
  const [modularOpen, setModularOpen] = useState(activePreset === 'custom');
  const isTitle = variant === 'title';
  const isPause = variant === 'pause';

  const patch = (partial: Partial<ModularDifficultyConfig>) => {
    onChange({ ...value, ...partial });
  };

  const applyPreset = (preset: 'light' | 'balanced' | 'hard') => {
    setModularOpen(false);
    onChange({ ...DIFFICULTY_PRESETS[preset], permadeath: value.permadeath });
  };

  const btnBase = isTitle
    ? 'border transition-colors cursor-pointer whitespace-nowrap font-semibold'
    : 'rounded border transition-colors cursor-pointer whitespace-nowrap font-semibold';

  const activeBtn = isTitle
    ? 'bg-[#f1f5f9] text-[#050811] border-white'
    : 'bg-sky-400 text-slate-950 border-sky-300';

  const idleBtn = isTitle
    ? 'bg-[#0d1424] text-slate-300 border-slate-700/90 hover:text-white hover:border-slate-500'
    : 'bg-[#0b1222] text-slate-400 border-slate-800 hover:text-slate-100 hover:border-slate-600';

  const rowText = compact ? 'text-[10px]' : 'text-[11px]';
  const btnPad = compact ? 'py-1 px-1 text-[10px]' : 'py-1 px-1.5 text-[10.5px]';

  const deathSummary =
    value.deathPenalty === 'keep'
      ? 'Mantém inventário'
      : value.deathPenalty === 'tomb_timed'
        ? 'Túmulo 24 min'
        : 'Túmulo permanente';

  const isModularSelected = modularOpen || activePreset === 'custom';

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {/* Header + Difficulty Presets */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            Dificuldade
          </span>
          <span className="text-[10px] font-mono-num text-amber-300 truncate">
            {DIFFICULTY_SETTINGS[activePreset].label} ·{' '}
            {value.permadeath ? (
              <span className="text-rose-400">Morte Permanente</span>
            ) : (
              deathSummary
            )}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {(['light', 'balanced', 'hard'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`${btnBase} py-1.5 px-1.5 text-[11px] ${
                !modularOpen && activePreset === preset ? activeBtn : idleBtn
              }`}
            >
              {DIFFICULTY_SETTINGS[preset].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setModularOpen(true)}
            className={`${btnBase} py-1.5 px-1.5 text-[11px] flex items-center justify-center gap-1 ${
              isModularSelected ? activeBtn : idleBtn
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            Modular
          </button>
        </div>

        {!modularOpen && (
          <p className="mt-1.5 text-[10.5px] text-slate-400 leading-relaxed">
            {DIFFICULTY_SETTINGS[activePreset].description}
          </p>
        )}
      </div>

      {/* Individual Modular Controls — visible only when Modular is selected */}
      {modularOpen && (
        <div
          className={`border ${
            isTitle ? 'border-slate-700/80 bg-[#090f1d]' : 'rounded-lg border-slate-800 bg-[#070c18]'
          } p-2.5 space-y-2`}
        >
          {/* Survival Drains */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-sky-300 font-medium shrink-0`}>Consumo de O₂</span>
              <div className="grid grid-cols-5 gap-1 w-[198px]">
                {DRAIN_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ o2DrainMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.o2DrainMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-emerald-300 font-medium shrink-0`}>Consumo de Fome</span>
              <div className="grid grid-cols-5 gap-1 w-[198px]">
                {DRAIN_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ hungerDrainMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.hungerDrainMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-cyan-300 font-medium shrink-0`}>Consumo de Sede</span>
              <div className="grid grid-cols-5 gap-1 w-[198px]">
                {DRAIN_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ thirstDrainMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.thirstDrainMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800/90 pt-2 space-y-1.5">
            {/* Combat */}
            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-rose-300 font-medium shrink-0`}>Dano Inimigo</span>
              <div className="grid grid-cols-4 gap-1 w-[198px]">
                {DAMAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ enemyDamageMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.enemyDamageMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-orange-300 font-medium shrink-0`}>Vida Inimiga</span>
              <div className="grid grid-cols-4 gap-1 w-[198px]">
                {HEALTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ enemyHealthMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.enemyHealthMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-slate-300 font-medium shrink-0`}>Comportamento</span>
              <div className="grid grid-cols-3 gap-1 w-[198px]">
                {AGGRESSION_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ enemyAggression: opt.val })}
                    className={`${btnBase} ${btnPad} ${
                      value.enemyAggression === opt.val ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800/90 pt-2 space-y-1.5">
            {/* Progression & Penalties */}
            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-amber-300 font-medium shrink-0`}>Mineração</span>
              <div className="grid grid-cols-4 gap-1 w-[198px]">
                {RATE_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ miningSpeedMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.miningSpeedMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-purple-300 font-medium shrink-0`}>Recompensas</span>
              <div className="grid grid-cols-4 gap-1 w-[198px]">
                {RATE_OPTIONS.map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patch({ lootMult: opt.val })}
                    className={`${btnBase} ${btnPad} font-mono-num ${
                      numEq(value.lootMult, opt.val) ? activeBtn : idleBtn
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className={`${rowText} text-slate-300 font-medium shrink-0`}>Ao Morrer</span>
                <div
                  className={`grid grid-cols-3 gap-1 w-[198px] ${
                    value.permadeath ? 'opacity-45 pointer-events-none' : ''
                  }`}
                >
                  {DEATH_OPTIONS.map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      disabled={value.permadeath}
                      onClick={() => patch({ deathPenalty: opt.val })}
                      className={`${btnBase} ${btnPad} ${
                        value.deathPenalty === opt.val ? activeBtn : idleBtn
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {value.permadeath && (
                <div className="text-[10px] text-rose-300/90 text-right">
                  Substituído pela Morte Permanente
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-slate-300 font-medium shrink-0`}>Procurado Zirax</span>
              <div className="grid grid-cols-2 gap-1 w-[198px]">
                <button
                  type="button"
                  onClick={() => patch({ wantedEnabled: true })}
                  className={`${btnBase} ${btnPad} ${value.wantedEnabled ? activeBtn : idleBtn}`}
                >
                  Ativado
                </button>
                <button
                  type="button"
                  onClick={() => patch({ wantedEnabled: false })}
                  className={`${btnBase} ${btnPad} ${!value.wantedEnabled ? activeBtn : idleBtn}`}
                >
                  Desativado
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800/90 pt-2 space-y-1.5">
            {/* Empyrion Engineering Rules: CPU & Mass/Volume */}
            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-sky-300 font-medium shrink-0`}>Sistema de CPU</span>
              <div className="grid grid-cols-2 gap-1 w-[198px]">
                <button
                  type="button"
                  onClick={() => patch({ cpuEnabled: true })}
                  className={`${btnBase} ${btnPad} ${value.cpuEnabled ? activeBtn : idleBtn}`}
                >
                  Ativado
                </button>
                <button
                  type="button"
                  onClick={() => patch({ cpuEnabled: false })}
                  className={`${btnBase} ${btnPad} ${!value.cpuEnabled ? activeBtn : idleBtn}`}
                >
                  Desativado
                </button>
              </div>
            </div>

            {value.cpuEnabled && (
              <div className="flex items-center justify-between gap-2">
                <span className={`${rowText} text-cyan-300 font-medium shrink-0`}>Limite de CPU</span>
                <div className="grid grid-cols-4 gap-1 w-[198px]">
                  {CPU_MULT_OPTIONS.map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => patch({ cpuLimitMult: opt.val })}
                      className={`${btnBase} ${btnPad} font-mono-num ${
                        numEq(value.cpuLimitMult, opt.val) ? activeBtn : idleBtn
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className={`${rowText} text-orange-300 font-medium shrink-0`}>Peso &amp; Volume</span>
              <div className="grid grid-cols-2 gap-1 w-[198px]">
                <button
                  type="button"
                  onClick={() => patch({ massVolumeEnabled: true })}
                  className={`${btnBase} ${btnPad} ${value.massVolumeEnabled ? activeBtn : idleBtn}`}
                >
                  Ativado
                </button>
                <button
                  type="button"
                  onClick={() => patch({ massVolumeEnabled: false })}
                  className={`${btnBase} ${btnPad} ${!value.massVolumeEnabled ? activeBtn : idleBtn}`}
                >
                  Desativado
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Independent Permadeath Option (applies to any difficulty) */}
      <div
        className={`border ${
          isTitle ? '' : 'rounded-lg'
        } px-2.5 py-2 flex items-center justify-between gap-2.5 transition-colors ${
          value.permadeath
            ? 'border-rose-500/70 bg-rose-950/35'
            : isTitle
              ? 'border-slate-700/80 bg-[#090f1d]'
              : 'border-slate-800 bg-[#070c18]'
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Skull
              className={`w-3.5 h-3.5 shrink-0 ${
                value.permadeath ? 'text-rose-400' : 'text-slate-400'
              }`}
            />
            <span
              className={`text-[11px] font-semibold ${
                value.permadeath ? 'text-rose-200' : 'text-slate-200'
              }`}
            >
              Morte Permanente
            </span>
            {isPause && (
              <span className="inline-flex items-center gap-0.5 text-[9.5px] text-slate-400">
                <Lock className="w-2.5 h-2.5" />
                Fixo
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
            {isPause
              ? 'Definida ao iniciar a expedição.'
              : 'Independente da dificuldade: se morrer, o save é apagado.'}
          </p>
        </div>

        <button
          type="button"
          disabled={isPause}
          onClick={() => {
            if (!isPause) patch({ permadeath: !value.permadeath });
          }}
          className={`${btnBase} py-1 px-2.5 text-[10.5px] shrink-0 ${
            isPause ? 'opacity-65 cursor-not-allowed' : ''
          } ${
            value.permadeath
              ? 'bg-rose-500 text-white border-rose-400 hover:bg-rose-400'
              : idleBtn
          }`}
        >
          {value.permadeath ? 'Ativada' : 'Desativada'}
        </button>
      </div>
    </div>
  );
};

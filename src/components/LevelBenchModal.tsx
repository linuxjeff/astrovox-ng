import React from 'react';
import { Award, Crosshair, Heart, Pickaxe, Sparkles, Wind, X } from 'lucide-react';
import {
  ANGELITA_XP_VALUE,
  getLevelBonuses,
  getLevelRankTitle,
} from '../game/types';

interface LevelBenchModalProps {
  playerLevel: number;
  playerXp: number;
  xpToNextLevel: number;
  angelitas: number;
  onConvertAngelitas: (count: number) => void;
  onClose: () => void;
}

export const LevelBenchModal: React.FC<LevelBenchModalProps> = ({
  playerLevel,
  playerXp,
  xpToNextLevel,
  angelitas,
  onConvertAngelitas,
  onClose,
}) => {
  const rank = getLevelRankTitle(playerLevel);
  const bonuses = getLevelBonuses(playerLevel);
  const nextBonuses = getLevelBonuses(playerLevel + 1);
  const xpPct = Math.min(100, Math.round((playerXp / Math.max(1, xpToNextLevel)) * 100));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-xl max-h-[88vh] flex flex-col bg-[#080d1a] border border-fuchsia-500/45 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-fuchsia-400" />
            <h2 className="font-display font-bold text-base text-slate-100">
              Bancada de Leveis — Transmutação de Angelitas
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
          {/* Level & XP Header */}
          <div className="p-4 rounded-xl bg-[#0f172a] border border-fuchsia-500/35 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-fuchsia-300 font-semibold uppercase tracking-wider">
                  {rank}
                </div>
                <div className="font-display font-bold text-2xl text-slate-100">
                  Nível {playerLevel}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-400">Angelitas na Mochila</div>
                <div className="font-mono-num text-xl font-bold text-fuchsia-300 flex items-center justify-end gap-1.5">
                  <Sparkles className="w-4 h-4 text-fuchsia-400" />
                  {angelitas}
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-mono-num text-slate-300 mb-1">
                <span>Experiência (XP)</span>
                <span>
                  {playerXp} / {xpToNextLevel} XP ({xpPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-fuchsia-500 transition-[width] duration-200"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Convert Angelitas to XP Controls */}
          <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Converter Angelitas em Experiência
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cada <strong>1 Angelita</strong> gera{' '}
                <span className="text-fuchsia-300 font-mono-num font-bold">+{ANGELITA_XP_VALUE} XP</span>.
                Encontre Angelitas derrotando Drones Vigias ou saqueando Caixas de Loot pelo planeta.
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

          {/* Passive Attributes Scaling with Level */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Atributos da Evolução (Atual → Nível {playerLevel + 1})
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                <div>
                  <div className="text-slate-400 text-[11px]">Vida Máxima</div>
                  <div className="font-mono-num font-bold text-slate-100">
                    {bonuses.maxHealth} → <span className="text-emerald-400">{nextBonuses.maxHealth}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                <Wind className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div className="text-slate-400 text-[11px]">Oxigênio Bônus</div>
                  <div className="font-mono-num font-bold text-slate-100">
                    +{bonuses.bonusOxygen} →{' '}
                    <span className="text-emerald-400">+{nextBonuses.bonusOxygen}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                <Pickaxe className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="text-slate-400 text-[11px]">Velocidade Extrator</div>
                  <div className="font-mono-num font-bold text-slate-100">
                    {Math.round(bonuses.miningSpeedMult * 100)}% →{' '}
                    <span className="text-emerald-400">
                      {Math.round(nextBonuses.miningSpeedMult * 100)}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#0f172a] border border-slate-800 flex items-center gap-2.5">
                <Crosshair className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <div className="text-slate-400 text-[11px]">Dano de Combate</div>
                  <div className="font-mono-num font-bold text-slate-100">
                    {Math.round(bonuses.weaponDamageMult * 100)}% →{' '}
                    <span className="text-emerald-400">
                      {Math.round(nextBonuses.weaponDamageMult * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

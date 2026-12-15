import React, { useEffect, useState } from 'react';
import { Play, Users, User, Cpu, Compass, Sparkles, Shield, Clock, RotateCcw } from 'lucide-react';
import pkg from '../../package.json';
import { getAutoSaveSummary } from '../game/engine';
import {
  DAY_CYCLE_PRESETS,
  DEFAULT_DAY_CYCLE_MINUTES,
  DIFFICULTY_SETTINGS,
  DifficultyLevel,
  GameMode,
  PLANETS,
  QUALITY_SETTINGS,
  QualityPreset,
} from '../game/types';

interface TitleScreenProps {
  defaultName: string;
  defaultRoom: string;
  quality: QualityPreset;
  onChangeQuality: (q: QualityPreset) => void;
  onStart: (opts: {
    playerName: string;
    roomCode: string;
    online: boolean;
    gameMode: GameMode;
    difficulty: DifficultyLevel;
    dayCycleMinutes: number;
  }) => void;
  onContinue: (opts: { online: boolean; roomCode: string }) => void;
}

function loadSavedStartSettings(): { difficulty: DifficultyLevel; dayCycleMinutes: number } {
  try {
    const raw = localStorage.getItem('astrovox_settings_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        difficulty:
          parsed.difficulty === 'light' || parsed.difficulty === 'balanced' || parsed.difficulty === 'hard'
            ? parsed.difficulty
            : 'balanced',
        dayCycleMinutes:
          typeof parsed.dayCycleMinutes === 'number' &&
          parsed.dayCycleMinutes >= 2 &&
          parsed.dayCycleMinutes <= 60
            ? Math.round(parsed.dayCycleMinutes)
            : DEFAULT_DAY_CYCLE_MINUTES,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { difficulty: 'balanced', dayCycleMinutes: DEFAULT_DAY_CYCLE_MINUTES };
}

function formatSavedDateTime(ts: number): string {
  const d = new Date(ts);
  const dd = d.getDate().toString().padStart(2, '0');
  const mo = (d.getMonth() + 1).toString().padStart(2, '0');
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${dd}/${mo} ${hh}:${mm}`;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  defaultName,
  defaultRoom,
  quality,
  onChangeQuality,
  onStart,
  onContinue,
}) => {
  const initialSettings = loadSavedStartSettings();
  const savedExpedition = getAutoSaveSummary();
  const [playerName, setPlayerName] = useState(savedExpedition?.playerName || defaultName);
  const [roomCode, setRoomCode] = useState(defaultRoom);
  const [online, setOnline] = useState(true);
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialSettings.difficulty);
  const [dayCycleMinutes, setDayCycleMinutes] = useState<number>(initialSettings.dayCycleMinutes);

  const handleLaunch = () => {
    onStart({
      playerName: playerName.trim() || 'Explorador',
      roomCode: roomCode.trim().toUpperCase() || 'ALPHA-01',
      online,
      gameMode,
      difficulty,
      dayCycleMinutes,
    });
  };

  const handleContinue = () => {
    onContinue({
      online,
      roomCode: roomCode.trim().toUpperCase() || 'ALPHA-01',
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') {
        if (e.code === 'Enter') handleLaunch();
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleLaunch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7 pointer-events-none overflow-y-auto">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5 w-full max-w-6xl mx-auto">
        <div className="pointer-events-auto max-w-md">
          <svg
            viewBox="0 0 360 72"
            className="w-60 sm:w-80 h-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]"
            role="img"
            aria-label="ASTROVOX"
          >
            <defs>
              <linearGradient id="av-accent" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            <g transform="translate(6, 10)">
              <polygon points="24,2 46,14 24,26 2,14" fill="#38bdf8" />
              <polygon points="2,14 24,26 24,50 2,38" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
              <polygon points="46,14 24,26 24,50 46,38" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
              <polygon points="24,10 34,15.5 24,21 14,15.5" fill="#e0f2fe" />
            </g>
            <text
              x="64"
              y="47"
              fill="#f8fafc"
              fontFamily="Oxanium, sans-serif"
              fontWeight="700"
              fontSize="42"
              letterSpacing="3"
            >
              ASTRO<tspan fill="url(#av-accent)">VOX</tspan>
            </text>
            <rect x="65" y="56" width="128" height="2.5" fill="url(#av-accent)" rx="1" />
          </svg>

          <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            Sobreviva em exoplanetas imensos, colete Angelitas para evoluir na Bancada de Leveis,
            negocie em Vilas Coloniais e Estações Orbitais e construa naves modulares.
          </p>
        </div>

        {/* Compact Launch Panel — solid rgba surface (no backdrop-blur over WebGL) */}
        <div className="pointer-events-auto w-full max-w-md bg-[#080d1a]/92 border border-slate-700/80 rounded-xl p-4 sm:p-5 shadow-2xl">
          <div className="space-y-3">
            {savedExpedition && (
              <div className="p-3 rounded-lg bg-sky-950/55 border border-sky-400/55 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-display font-bold text-sky-200 tracking-wide uppercase">
                    Auto-Save Encontrado
                  </span>
                  <span className="font-mono-num text-slate-300">
                    {formatSavedDateTime(savedExpedition.savedAt)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-semibold text-white">{savedExpedition.playerName}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-sky-300">
                    {PLANETS[savedExpedition.planetId]?.name || savedExpedition.planetId}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-num text-amber-300">
                    Nv.{savedExpedition.playerLevel} · {savedExpedition.credits} CR
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleContinue}
                  className="w-full py-2 px-3 rounded-lg bg-sky-400 hover:bg-sky-300 active:scale-[0.99] text-slate-950 font-display font-bold text-xs tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Continuar Expedição Salva
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Nome do Astronauta
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Ex: Comandante Luna"
                  className="w-full px-3 py-1.5 text-sm bg-[#0f172a] border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">
                  Modo de Jogo
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#0f172a] border border-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setGameMode('survival')}
                    className={`flex items-center justify-center gap-1 py-1 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      gameMode === 'survival'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Compass className="w-3 h-3" />
                    Sobrev.
                  </button>
                  <button
                    type="button"
                    onClick={() => setGameMode('creative')}
                    className={`flex items-center justify-center gap-1 py-1 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      gameMode === 'creative'
                        ? 'bg-purple-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    Criativo
                  </button>
                </div>
              </div>
            </div>

            {/* Difficulty Selection (Leve / Equilibrado / Alto) */}
            {gameMode === 'survival' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-sky-400" />
                    Dificuldade
                  </span>
                  <span className="text-[10px] font-mono-num text-amber-300">
                    Túmulo: {DIFFICULTY_SETTINGS[difficulty].tombLabel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0f172a] border border-slate-800 rounded-lg">
                  {(['light', 'balanced', 'hard'] as DifficultyLevel[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        difficulty === d
                          ? d === 'hard'
                            ? 'bg-rose-500 text-slate-950'
                            : d === 'light'
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-sky-400 text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {DIFFICULTY_SETTINGS[d].label}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10px] text-slate-400">
                  {DIFFICULTY_SETTINGS[difficulty].description}
                </p>
              </div>
            )}

            {/* Day/Night Cycle Duration (Default: 24 minutes) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  Ciclo de Dia e Noite
                </span>
                <span className="text-xs font-mono-num font-bold text-amber-300">
                  {dayCycleMinutes} min {dayCycleMinutes === 24 ? '(Padrão)' : ''}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#0f172a] border border-slate-800 rounded-lg mb-1.5">
                {DAY_CYCLE_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDayCycleMinutes(min)}
                    className={`py-1 rounded text-[11px] font-mono-num font-semibold cursor-pointer ${
                      dayCycleMinutes === min
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={2}
                max={60}
                step={1}
                value={dayCycleMinutes}
                onChange={(e) => setDayCycleMinutes(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>

            {/* Session + Room */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0f172a] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setOnline(true)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  online ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Co-op Online
              </button>
              <button
                type="button"
                onClick={() => setOnline(false)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  !online ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Solo Local
              </button>
            </div>

            {online && (
              <input
                type="text"
                maxLength={14}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="Código da Sala (ex: ALPHA-01)"
                className="w-full px-3 py-1.5 text-xs font-mono-num uppercase bg-[#0f172a] border border-slate-700 rounded-lg text-sky-300 placeholder-slate-500 focus:outline-none focus:border-sky-400"
              />
            )}

            {/* Graphics Quality */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-slate-400" />
                  Otimização Gráfica
                </span>
                <span className="text-[10px] text-slate-400">
                  {quality === 'low' ? 'Celulares / PCs antigos' : quality === 'medium' ? 'Padrão' : 'Máximo'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0f172a] border border-slate-800 rounded-lg">
                {(['low', 'medium', 'high'] as QualityPreset[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeQuality(q)}
                    className={`py-1 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      quality === q
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {QUALITY_SETTINGS[q].label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLaunch}
              className={`w-full py-2.5 px-4 rounded-lg active:scale-[0.99] text-slate-950 font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer whitespace-nowrap ${
                gameMode === 'creative'
                  ? 'bg-purple-400 hover:bg-purple-300'
                  : 'bg-amber-500 hover:bg-amber-400'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              {savedExpedition
                ? gameMode === 'creative'
                  ? 'Nova Expedição (Criativo)'
                  : 'Nova Expedição (Sobrevivência)'
                : gameMode === 'creative'
                  ? 'Abrir Modo Criativo'
                  : 'Iniciar Sobrevivência'}
            </button>
          </div>
        </div>
      </div>

      {/* Single flat control hint line at bottom */}
      <div className="w-full text-center pointer-events-none mt-3">
        <p className="inline-block px-4 py-1.5 rounded-lg bg-[#060a14]/82 border border-slate-800/80 text-xs text-slate-300">
          WASD Mover · E Interagir/Comércio/Túmulo · L Bancada de Leveis · C Bancada · N Blueprints · B Nave · M Mapa
        </p>
      </div>

      <span className="fixed bottom-2.5 right-3.5 text-[11px] font-mono-num text-slate-400/65 select-none pointer-events-none">
        v{pkg.version}
      </span>
    </div>
  );
};

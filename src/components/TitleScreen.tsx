import React, { useEffect, useState } from 'react';
import {
  Play,
  Users,
  User,
  Cpu,
  Compass,
  Sparkles,
  Clock,
  RotateCcw,
  X,
  Keyboard,
  Dices,
  FolderOpen,
  Trash2,
  Copy,
  Pencil,
  Check,
  Skull,
  Search,
  Plus,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import pkg from '../../package.json';
import { useFullscreen } from '../hooks/useFullscreen';
import {
  deleteSaveSlot,
  duplicateSaveSlot,
  listSavedExpeditions,
  renameSaveSlot,
} from '../game/engine';
import {
  AutoSaveSummary,
  DAY_CYCLE_PRESETS,
  DEFAULT_DAY_CYCLE_MINUTES,
  DEFAULT_MODULAR_DIFFICULTY,
  detectDifficultyPreset,
  DIFFICULTY_SETTINGS,
  DifficultyLevel,
  GameMode,
  generateRandomGalaxySeed,
  ModularDifficultyConfig,
  normalizeModularDifficulty,
  PLANETS,
  QUALITY_SETTINGS,
  QualityPreset,
} from '../game/types';
import { AudioSettings } from '../game/audio';
import { ModularDifficultyEditor } from './ModularDifficultyEditor';
import { AudioMixerPanel } from './VolumeMenuModal';

interface TitleScreenProps {
  defaultName: string;
  defaultRoom: string;
  quality: QualityPreset;
  audio: AudioSettings;
  onChangeQuality: (q: QualityPreset) => void;
  onToggleMute: () => void;
  onChangeMasterVolume: (vol: number) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onToggleSfx: () => void;
  onChangeSfxVolume: (vol: number) => void;
  onTestSfx: () => void;
  onResetAudio: () => void;
  onStart: (opts: {
    saveName?: string;
    playerName: string;
    roomCode: string;
    online: boolean;
    gameMode: GameMode;
    difficulty: DifficultyLevel;
    modularDifficulty?: ModularDifficultyConfig;
    dayCycleMinutes: number;
    galaxySeed?: string;
  }) => void;
  onContinue: (opts: { saveId?: string; online: boolean; roomCode: string }) => void;
}

type MenuPanel = 'none' | 'new' | 'saves' | 'settings' | 'crew' | 'controls';
type MenuItemId = 'continue' | 'saves' | 'new' | 'settings' | 'crew' | 'controls';

function loadSavedStartSettings(): {
  modularDifficulty: ModularDifficultyConfig;
  dayCycleMinutes: number;
} {
  try {
    const raw = localStorage.getItem('astrovox_settings_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      const fallbackDiff: DifficultyLevel =
        parsed.difficulty === 'light' ||
        parsed.difficulty === 'balanced' ||
        parsed.difficulty === 'hard' ||
        parsed.difficulty === 'custom'
          ? parsed.difficulty
          : 'balanced';
      const modularDifficulty = normalizeModularDifficulty(
        parsed.modularDifficulty,
        fallbackDiff,
      );
      return {
        modularDifficulty,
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
  return {
    modularDifficulty: { ...DEFAULT_MODULAR_DIFFICULTY },
    dayCycleMinutes: DEFAULT_DAY_CYCLE_MINUTES,
  };
}

function persistStartSettings(
  modularDifficulty: ModularDifficultyConfig,
  dayCycleMinutes: number,
) {
  try {
    const difficulty = detectDifficultyPreset(modularDifficulty);
    localStorage.setItem(
      'astrovox_settings_v1',
      JSON.stringify({ difficulty, modularDifficulty, dayCycleMinutes }),
    );
  } catch {
    // ignore storage errors
  }
}

function formatSavedDateTime(ts: number): string {
  const d = new Date(ts);
  const dd = d.getDate().toString().padStart(2, '0');
  const mo = (d.getMonth() + 1).toString().padStart(2, '0');
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${dd}/${mo} ${hh}:${mm}`;
}

const STAR_POINTS: Array<{ x: number; y: number; r: number; o: number }> = [
  { x: 4, y: 8, r: 1.1, o: 0.7 },
  { x: 9, y: 22, r: 0.8, o: 0.45 },
  { x: 14, y: 12, r: 1.3, o: 0.8 },
  { x: 18, y: 34, r: 0.9, o: 0.5 },
  { x: 23, y: 18, r: 0.7, o: 0.4 },
  { x: 27, y: 7, r: 1.2, o: 0.65 },
  { x: 32, y: 28, r: 0.8, o: 0.45 },
  { x: 37, y: 15, r: 1.0, o: 0.6 },
  { x: 43, y: 9, r: 1.4, o: 0.75 },
  { x: 48, y: 24, r: 0.8, o: 0.4 },
  { x: 54, y: 14, r: 0.9, o: 0.5 },
  { x: 7, y: 66, r: 1.1, o: 0.55 },
  { x: 12, y: 78, r: 0.8, o: 0.45 },
  { x: 19, y: 86, r: 1.2, o: 0.7 },
  { x: 25, y: 71, r: 0.9, o: 0.5 },
  { x: 31, y: 91, r: 1.0, o: 0.6 },
  { x: 38, y: 79, r: 0.8, o: 0.4 },
  { x: 44, y: 88, r: 1.3, o: 0.7 },
  { x: 52, y: 82, r: 0.9, o: 0.45 },
  { x: 6, y: 44, r: 0.8, o: 0.4 },
  { x: 29, y: 54, r: 1.0, o: 0.5 },
  { x: 41, y: 63, r: 0.7, o: 0.35 },
  { x: 58, y: 6, r: 1.1, o: 0.6 },
  { x: 63, y: 92, r: 0.9, o: 0.45 },
];

const CONTROL_ITEMS: Array<{ key: string; desc: string }> = [
  { key: 'WASD', desc: 'Movimentação e voo direcional' },
  { key: 'Espaço / Shift', desc: 'Pular, Jetpack e Correr' },
  { key: 'Botão Esq. / Dir.', desc: 'Minerar ou Atirar / Posicionar ou Interagir' },
  { key: 'E', desc: 'Interagir com Bancadas, Baús, Vendedores e Cofres' },
  { key: 'Tab / R', desc: 'Alternar Extrator e Arma / Recarregar Célula' },
  { key: 'Q / V', desc: 'Beber Água Purificada / Comer Ração Espacial' },
  { key: 'F / O', desc: 'Pilotar ou Sair da Nave / Órbita e Reentrada' },
  { key: 'I / C / M', desc: 'Inventário / Fabricação / Mapa Planetário e Estelar' },
  { key: 'B / N / L / T', desc: 'Nave / Blueprints / Bancada de Leveis / Co-op' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  defaultName,
  defaultRoom,
  quality,
  audio,
  onChangeQuality,
  onToggleMute,
  onChangeMasterVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleSfx,
  onChangeSfxVolume,
  onTestSfx,
  onResetAudio,
  onStart,
  onContinue,
}) => {
  const initialSettings = loadSavedStartSettings();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [savedGames, setSavedGames] = useState<AutoSaveSummary[]>(() => listSavedExpeditions());
  const savedExpedition = savedGames[0] ?? null;

  const [saveName, setSaveName] = useState('');
  const [playerName, setPlayerName] = useState(savedExpedition?.playerName || defaultName);
  const [roomCode, setRoomCode] = useState(defaultRoom);
  const [online, setOnline] = useState(true);
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [modularDifficulty, setModularDifficulty] = useState<ModularDifficultyConfig>(
    initialSettings.modularDifficulty,
  );
  const [dayCycleMinutes, setDayCycleMinutes] = useState<number>(initialSettings.dayCycleMinutes);
  const [galaxySeed, setGalaxySeed] = useState<string>(() => generateRandomGalaxySeed());

  const [selectedMenu, setSelectedMenu] = useState<MenuItemId>(savedExpedition ? 'continue' : 'new');
  const [activePanel, setActivePanel] = useState<MenuPanel>('none');

  // Saved games drawer UI state
  const [saveSearch, setSaveSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const menuItems: Array<{ id: MenuItemId; label: string; disabled?: boolean }> = [
    {
      id: 'continue',
      label: 'CONTINUAR',
      disabled: !savedExpedition,
    },
    {
      id: 'saves',
      label: 'JOGOS SALVOS',
      disabled: savedGames.length === 0,
    },
    { id: 'new', label: 'NOVO JOGO' },
    { id: 'settings', label: 'CONFIGURAÇÕES' },
    { id: 'crew', label: 'TRIPULAÇÃO CO-OP' },
    { id: 'controls', label: 'CONTROLES' },
  ];

  const handleLaunch = () => {
    const difficulty = detectDifficultyPreset(modularDifficulty);
    persistStartSettings(modularDifficulty, dayCycleMinutes);
    onStart({
      saveName: saveName.trim() || undefined,
      playerName: playerName.trim() || 'Explorador',
      roomCode: roomCode.trim().toUpperCase() || 'ALPHA-01',
      online,
      gameMode,
      difficulty,
      modularDifficulty,
      dayCycleMinutes,
      galaxySeed: galaxySeed.trim() || undefined,
    });
  };

  const handleContinue = (saveId?: string) => {
    const targetId = saveId || savedExpedition?.id;
    if (!targetId) return;
    onContinue({
      saveId: targetId,
      online,
      roomCode: roomCode.trim().toUpperCase() || 'ALPHA-01',
    });
  };

  const handleDeleteSave = async (id: string) => {
    const updated = await deleteSaveSlot(id);
    setSavedGames(updated);
    setConfirmDeleteId(null);
    if (renamingId === id) setRenamingId(null);
    if (updated.length === 0) {
      setSelectedMenu('new');
      if (activePanel === 'saves') setActivePanel('none');
    }
  };

  const handleDuplicateSave = async (id: string) => {
    const updated = await duplicateSaveSlot(id);
    if (updated) setSavedGames(updated);
  };

  const handleConfirmRename = async (id: string) => {
    const clean = renameDraft.trim();
    if (clean) {
      const updated = await renameSaveSlot(id, clean);
      setSavedGames(updated);
    }
    setRenamingId(null);
    setRenameDraft('');
  };

  const activateMenuItem = (id: MenuItemId) => {
    setSelectedMenu(id);
    if (id === 'continue') {
      if (savedExpedition) handleContinue(savedExpedition.id);
      return;
    }
    if (id === 'saves') {
      if (savedGames.length > 0) {
        setConfirmDeleteId(null);
        setRenamingId(null);
        setActivePanel((prev) => (prev === 'saves' ? 'none' : 'saves'));
      }
      return;
    }
    if (id === 'new') {
      setActivePanel((prev) => (prev === 'new' ? 'none' : 'new'));
      return;
    }
    if (id === 'settings') {
      setActivePanel((prev) => (prev === 'settings' ? 'none' : 'settings'));
      return;
    }
    if (id === 'crew') {
      setActivePanel((prev) => (prev === 'crew' ? 'none' : 'crew'));
      return;
    }
    if (id === 'controls') {
      setActivePanel((prev) => (prev === 'controls' ? 'none' : 'controls'));
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') {
        if (e.code === 'Enter' && activePanel === 'new') {
          e.preventDefault();
          handleLaunch();
        } else if (e.code === 'Escape') {
          (document.activeElement as HTMLElement)?.blur();
        }
        return;
      }

      if (e.code === 'Escape' && activePanel !== 'none') {
        e.preventDefault();
        setActivePanel('none');
        return;
      }

      const enabledItems = menuItems.filter((item) => !item.disabled);
      const currentIdx = Math.max(
        0,
        enabledItems.findIndex((item) => item.id === selectedMenu),
      );

      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        const next = enabledItems[(currentIdx + 1) % enabledItems.length];
        setSelectedMenu(next.id);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        const prev = enabledItems[(currentIdx - 1 + enabledItems.length) % enabledItems.length];
        setSelectedMenu(prev.id);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (activePanel === 'new') {
          handleLaunch();
        } else {
          activateMenuItem(selectedMenu);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleModularDifficultyChange = (next: ModularDifficultyConfig) => {
    setModularDifficulty(next);
    persistStartSettings(next, dayCycleMinutes);
  };

  const handleDayCycleChange = (next: number) => {
    setDayCycleMinutes(next);
    persistStartSettings(modularDifficulty, next);
  };

  return (
    <div className="fixed inset-0 z-20 overflow-hidden bg-[#010308] text-slate-100 select-none">
      {/* Starfield-Inspired Orbital Eclipse & Sunrise Horizon Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Deep space base + subtle midnight atmospheric scatter */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 52%, rgba(186, 224, 255, 0.24) 0%, rgba(45, 92, 152, 0.22) 26%, rgba(8, 18, 38, 0.55) 54%, rgba(1, 3, 8, 0.98) 82%)',
          }}
        />

        {/* Crisp distant starfield */}
        <svg
          className="absolute inset-0 w-full h-full opacity-90"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {STAR_POINTS.map((s, idx) => (
            <circle key={idx} cx={s.x} cy={s.y} r={s.r * 0.14} fill="#e2eeff" opacity={s.o} />
          ))}
        </svg>

        {/* Massive right-side planetary curvature & atmospheric horizon rim */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="av-planet-body" cx="40%" cy="46%" r="65%">
              <stop offset="0%" stopColor="#02050c" />
              <stop offset="58%" stopColor="#071327" />
              <stop offset="86%" stopColor="#26456b" />
              <stop offset="96%" stopColor="#8bb5db" />
              <stop offset="100%" stopColor="#e6f2ff" />
            </radialGradient>
            <radialGradient id="av-sun-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="22%" stopColor="#f3f8ff" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#a8d1f5" stopOpacity="0.52" />
              <stop offset="76%" stopColor="#3b6ea5" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#050b18" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="av-horizon-rim" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.2" />
              <stop offset="42%" stopColor="#dbeafe" stopOpacity="0.85" />
              <stop offset="56%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="78%" stopColor="#93c5fd" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id="av-anamorphic" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="24%" stopColor="#60a5fa" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.48" />
              <stop offset="80%" stopColor="#ffffff" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="av-right-sky-bloom" cx="84%" cy="52%" r="48%">
              <stop offset="0%" stopColor="#d8ecff" stopOpacity="0.92" />
              <stop offset="32%" stopColor="#6f9bc4" stopOpacity="0.58" />
              <stop offset="68%" stopColor="#26476d" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#02050c" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft right-side sunlit space haze */}
          <rect x="0" y="0" width="1600" height="900" fill="url(#av-right-sky-bloom)" />

          {/* Dark exoplanet curvature spanning from top-center-right to bottom-right */}
          <circle cx="380" cy="495" r="895" fill="url(#av-planet-body)" />
          <circle
            cx="380"
            cy="495"
            r="895"
            fill="none"
            stroke="url(#av-horizon-rim)"
            strokeWidth="3.2"
          />

          {/* Horizontal subtle anamorphic flare slicing behind ASTROVOX NG */}
          <rect x="120" y="447" width="1460" height="5" fill="url(#av-anamorphic)" />
          <rect x="260" y="443" width="1320" height="13" fill="url(#av-anamorphic)" opacity="0.26" />

          {/* Radiant orbital sunrise flare on the right horizon */}
          <circle cx="1310" cy="470" r="360" fill="url(#av-sun-core)" />
          <circle cx="1318" cy="468" r="145" fill="#ffffff" opacity="0.72" />
        </svg>

        {/* Left vignette so the vertical menu always has ultra-crisp contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(1,3,8,0.88) 0%, rgba(1,3,8,0.34) 36%, rgba(1,3,8,0) 64%)',
          }}
        />
      </div>

      {/* CENTERPIECE: Orbital Ring + Wide-Tracked ASTROVOX NG Wordmark */}
      <div
        className={`absolute inset-0 pointer-events-none flex items-center justify-center transition-opacity duration-200 ${
          activePanel !== 'none' ? 'opacity-20 lg:opacity-30' : 'opacity-100'
        }`}
      >
        <div className="relative flex items-center justify-center px-6">
          {/* Thin luminous orbital ring with masked horizontal pass-through */}
          <svg
            viewBox="0 0 360 360"
            className="w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 drop-shadow-[0_0_24px_rgba(186,230,253,0.32)]"
            aria-hidden="true"
          >
            <defs>
              <mask id="av-ring-cut">
                <rect x="0" y="0" width="360" height="360" fill="white" />
                <rect x="0" y="146" width="360" height="68" fill="black" />
              </mask>
            </defs>
            <circle
              cx="180"
              cy="180"
              r="146"
              fill="none"
              stroke="#eef6ff"
              strokeWidth="4.2"
              mask="url(#av-ring-cut)"
            />
            {/* Tiny constellation accent notch at the top apex */}
            <polygon points="180,26 184,34 180,42 176,34" fill="#f8fafc" opacity="0.92" />
          </svg>

          {/* Wide-tracked ASTROVOX NG title crossing the orbital ring */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <h1
              className="font-display font-medium text-white uppercase whitespace-nowrap text-xl sm:text-3xl md:text-[2.45rem] leading-none drop-shadow-[0_2px_22px_rgba(147,197,253,0.55)]"
              style={{ letterSpacing: '0.38em', paddingLeft: '0.38em' }}
            >
              ASTROVOX{' '}
              <span className="text-sky-200 font-semibold">NG</span>
            </h1>
          </div>
        </div>
      </div>

      {/* TOP-RIGHT WELCOME / EXPEDITION CARD (Starfield-style) */}
      <aside className="hidden md:flex absolute top-6 right-6 lg:top-8 lg:right-10 z-20 w-[360px] lg:w-[410px] bg-[#080d17]/92 border border-slate-500/35 shadow-2xl overflow-hidden">
        {/* Left Key Art Panel (bespoke orbital voxel explorer SVG art) */}
        <div className="relative w-[132px] lg:w-[150px] shrink-0 bg-[#050914] overflow-hidden border-r border-slate-700/60">
          <svg
            viewBox="0 0 180 200"
            className="w-full h-full object-cover block"
            role="img"
            aria-label="Arte orbital ASTROVOX NG"
          >
            <defs>
              <linearGradient id="card-sky" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#071326" />
                <stop offset="55%" stopColor="#122b4d" />
                <stop offset="100%" stopColor="#1e1b2e" />
              </linearGradient>
              <radialGradient id="card-glow" cx="50%" cy="62%" r="55%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
                <stop offset="38%" stopColor="#ea580c" stopOpacity="0.55" />
                <stop offset="72%" stopColor="#38bdf8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#050914" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="card-beam" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
                <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <rect width="180" height="200" fill="url(#card-sky)" />
            <circle cx="90" cy="126" r="92" fill="url(#card-glow)" />

            {/* Orbital rings */}
            <circle cx="90" cy="86" r="56" fill="none" stroke="#93c5fd" strokeOpacity="0.35" strokeWidth="1.2" />
            <ellipse
              cx="90"
              cy="154"
              rx="105"
              ry="42"
              fill="#0b1220"
              stroke="#fb923c"
              strokeOpacity="0.7"
              strokeWidth="2"
            />

            {/* Central vertical launch spire / spaceship silhouette */}
            <rect x="87" y="14" width="6" height="142" fill="url(#card-beam)" />
            <polygon points="90,34 102,94 90,104 78,94" fill="#f8fafc" />
            <polygon points="90,54 112,118 90,108 68,118" fill="#38bdf8" opacity="0.85" />

            {/* Isometric floating voxel relics flanking the spire */}
            <g transform="translate(36, 72) scale(0.72)">
              <polygon points="0,-20 20,-8 0,4 -20,-8" fill="#38bdf8" />
              <polygon points="-20,-8 0,4 0,24 -20,12" fill="#0f172a" stroke="#7dd3fc" strokeWidth="1.4" />
              <polygon points="20,-8 0,4 0,24 20,12" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.4" />
            </g>
            <g transform="translate(144, 64) scale(0.58)">
              <polygon points="0,-20 20,-8 0,4 -20,-8" fill="#fbbf24" />
              <polygon points="-20,-8 0,4 0,24 -20,12" fill="#1e293b" stroke="#fde68a" strokeWidth="1.4" />
              <polygon points="20,-8 0,4 0,24 20,12" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
            </g>

            {/* Constellation stripe accent at bottom */}
            <rect x="0" y="192" width="45" height="8" fill="#38bdf8" />
            <rect x="45" y="192" width="45" height="8" fill="#f59e0b" />
            <rect x="90" y="192" width="45" height="8" fill="#ef4444" />
            <rect x="135" y="192" width="45" height="8" fill="#a855f7" />
          </svg>
        </div>

        {/* Right Copy Column */}
        <div className="p-4 flex flex-col justify-between min-w-0 flex-1">
          <div>
            <h2 className="font-display font-bold text-xs tracking-[0.16em] text-white uppercase">
              BEM-VINDO AO ASTROVOX NG
            </h2>
            <p className="mt-2 text-[11.5px] leading-relaxed text-slate-300">
              Explore exoplanetas em voxel, enfrente guardiões em masmorras subterrâneas e construa
              naves modulares para viajar entre sistemas estelares.
            </p>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-700/60 text-[10.5px] text-slate-400 font-mono-num truncate">
            {savedExpedition ? (
              <span>
                {savedGames.length} {savedGames.length === 1 ? 'save' : 'saves'} · Último: {savedExpedition.name}
              </span>
            ) : (
              <span>Auto-save ativo · Saves ilimitados · Solo e Co-op</span>
            )}
          </div>
        </div>
      </aside>

      {/* LEFT-SIDE VERTICAL COMMAND MENU (Exact Starfield Menu Rhythm) */}
      <nav
        aria-label="Menu principal"
        className="absolute left-6 sm:left-12 lg:left-16 top-1/2 -translate-y-1/2 z-20 w-52 sm:w-56"
      >
        <div className="border border-slate-600/40 bg-[#12161f]/86 divide-y divide-black/55 shadow-2xl">
          {menuItems.map((item) => {
            const isSelected = selectedMenu === item.id;
            const isActiveDrawer =
              (item.id === 'saves' && activePanel === 'saves') ||
              (item.id === 'new' && activePanel === 'new') ||
              (item.id === 'settings' && activePanel === 'settings') ||
              (item.id === 'crew' && activePanel === 'crew') ||
              (item.id === 'controls' && activePanel === 'controls');

            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onMouseEnter={() => {
                  if (!item.disabled) setSelectedMenu(item.id);
                }}
                onFocus={() => {
                  if (!item.disabled) setSelectedMenu(item.id);
                }}
                onClick={() => activateMenuItem(item.id)}
                className={`w-full px-3.5 py-2.5 text-left font-display text-xs tracking-[0.14em] uppercase transition-colors duration-100 flex items-center justify-between whitespace-nowrap focus:outline-none ${
                  item.disabled
                    ? 'bg-[#10141c]/75 text-slate-500 cursor-not-allowed'
                    : isSelected
                      ? 'bg-[#f1f5f9] text-[#050811] font-bold cursor-pointer'
                      : isActiveDrawer
                        ? 'bg-[#1f2c42]/95 text-sky-200 border-l-2 border-sky-400 font-semibold cursor-pointer'
                        : 'bg-[#1a202c]/82 text-slate-200 font-medium cursor-pointer'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'continue' && savedExpedition && (
                  <span
                    className={`font-mono-num text-[10px] tracking-normal ${
                      isSelected ? 'text-slate-700' : 'text-sky-300'
                    }`}
                  >
                    {formatSavedDateTime(savedExpedition.savedAt)}
                  </span>
                )}
                {item.id === 'saves' && savedGames.length > 0 && (
                  <span
                    className={`font-mono-num text-[10px] tracking-normal px-1.5 py-0.5 ${
                      isSelected
                        ? 'bg-slate-900/15 text-slate-900'
                        : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {savedGames.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Quiet auto-save summary anchored absolutely below menu so hovering CONTINUAR never shifts menu layout */}
        {savedExpedition && selectedMenu === 'continue' && activePanel === 'none' && (
          <div className="absolute top-full left-0 right-0 mt-2.5 px-3 py-2 bg-[#0a101d]/92 border border-slate-700/70 text-[11px] text-slate-300 space-y-0.5 pointer-events-none shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-white truncate">{savedExpedition.name}</span>
              <span className="font-mono-num text-[10px] text-amber-300 shrink-0">
                {DIFFICULTY_SETTINGS[savedExpedition.difficulty]?.label ?? 'Normal'}
              </span>
            </div>
            <div className="font-mono-num text-[10px] text-sky-300 truncate">
              {savedExpedition.planetName || PLANETS[savedExpedition.planetId]?.name || savedExpedition.planetId} · Nv.{savedExpedition.playerLevel} · {savedExpedition.credits} CR
            </div>
            {savedExpedition.modularDifficulty?.permadeath && (
              <div className="font-mono-num text-[10px] font-semibold text-rose-400">
                Morte Permanente ativa
              </div>
            )}
            {savedExpedition.galaxySeed && (
              <div className="font-mono-num text-[10px] text-slate-400 truncate">
                Seed: {savedExpedition.galaxySeed}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* INTERACTIVE SIDE PANEL (Opens cleanly beside left menu when user selects an option) */}
      {activePanel !== 'none' && (
        <div className="absolute inset-y-0 left-6 right-6 sm:left-[296px] lg:left-[332px] sm:right-10 z-30 flex items-center justify-center sm:justify-start pointer-events-none">
          <div
            className={`pointer-events-auto w-full ${
              activePanel === 'new' || activePanel === 'saves' || activePanel === 'settings'
                ? 'max-w-lg'
                : 'max-w-md'
            } max-h-[86vh] overflow-y-auto bg-[#070b15]/95 border border-slate-600/60 shadow-2xl p-5 space-y-4`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
              <h3 className="font-display font-bold text-sm tracking-[0.16em] text-white uppercase flex items-center gap-2">
                {activePanel === 'saves' && (
                  <>
                    <FolderOpen className="w-4 h-4 text-sky-400" />
                    Jogos Salvos ({savedGames.length})
                  </>
                )}
                {activePanel === 'new' && 'Nova Expedição'}
                {activePanel === 'settings' && 'Configurações'}
                {activePanel === 'crew' && 'Tripulação & Co-op'}
                {activePanel === 'controls' && 'Controles de Voo e Exploração'}
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                aria-label="Fechar painel"
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePanel === 'saves' && (
              <div className="space-y-3">
                {savedGames.length >= 5 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={saveSearch}
                      onChange={(e) => setSaveSearch(e.target.value)}
                      placeholder="Filtrar por nome, astronauta, planeta ou seed..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0d1424] border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                )}

                <div className="space-y-2 max-h-[56vh] overflow-y-auto pr-0.5">
                  {savedGames
                    .filter((s) => {
                      const q = saveSearch.trim().toLowerCase();
                      if (!q) return true;
                      const planetLabel = (s.planetName || PLANETS[s.planetId]?.name || s.planetId).toLowerCase();
                      return (
                        s.name.toLowerCase().includes(q) ||
                        s.playerName.toLowerCase().includes(q) ||
                        planetLabel.includes(q) ||
                        (s.galaxySeed || '').toLowerCase().includes(q)
                      );
                    })
                    .map((save) => {
                      const isPermadeath = Boolean(save.modularDifficulty?.permadeath);
                      const isRenaming = renamingId === save.id;
                      const isConfirmingDelete = confirmDeleteId === save.id;
                      const planetLabel = save.planetName || PLANETS[save.planetId]?.name || save.planetId;

                      return (
                        <div
                          key={save.id}
                          className={`border p-3 space-y-2 transition-colors ${
                            isPermadeath
                              ? 'border-rose-500/45 bg-[#110c17]'
                              : 'border-slate-700/80 bg-[#0b1221]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              {isRenaming ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    maxLength={36}
                                    autoFocus
                                    value={renameDraft}
                                    onChange={(e) => setRenameDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') void handleConfirmRename(save.id);
                                      if (e.key === 'Escape') setRenamingId(null);
                                    }}
                                    className="flex-1 min-w-0 px-2 py-1 text-xs bg-[#060a14] border border-sky-400 text-white focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void handleConfirmRename(save.id)}
                                    title="Salvar nome"
                                    className="p-1.5 bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRenamingId(null)}
                                    title="Cancelar"
                                    className="p-1.5 bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="font-display font-bold text-xs text-white truncate">
                                  {save.name}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold border border-slate-700 bg-slate-900/90 text-slate-300">
                                {save.gameMode === 'creative' ? 'Criativo' : 'Sobrevivência'}
                              </span>
                              {save.gameMode === 'survival' && (
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold border border-amber-500/40 bg-amber-950/40 text-amber-300">
                                  {DIFFICULTY_SETTINGS[save.difficulty]?.label ?? 'Normal'}
                                </span>
                              )}
                              {isPermadeath && (
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold border border-rose-500/50 bg-rose-950/60 text-rose-300 inline-flex items-center gap-1">
                                  <Skull className="w-2.5 h-2.5" />
                                  Morte Perm.
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-[10.5px] font-mono-num text-slate-300 space-y-0.5">
                            <div className="text-sky-300 truncate">
                              {save.playerName} · {planetLabel} · Nv.{save.playerLevel} · {save.credits} CR
                            </div>
                            <div className="flex items-center justify-between gap-2 text-slate-400">
                              <span className="truncate">Seed: {save.galaxySeed || 'ASTROVOX-CLASSICO'}</span>
                              <span className="shrink-0">{formatSavedDateTime(save.savedAt)}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                            <button
                              type="button"
                              onClick={() => handleContinue(save.id)}
                              className="px-3 py-1.5 bg-[#f1f5f9] hover:bg-white text-[#050811] font-display font-bold text-[11px] tracking-[0.12em] uppercase inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              Carregar
                            </button>

                            <div className="flex items-center gap-1">
                              {isConfirmingDelete ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteSave(save.id)}
                                    className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-semibold cursor-pointer"
                                  >
                                    Confirmar exclusão
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10.5px] font-semibold cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    title="Renomear save"
                                    onClick={() => {
                                      setConfirmDeleteId(null);
                                      setRenamingId(save.id);
                                      setRenameDraft(save.name);
                                    }}
                                    className="p-1.5 border border-slate-700/80 bg-[#0d1424] hover:border-slate-500 text-slate-300 hover:text-white cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  {!isPermadeath && (
                                    <button
                                      type="button"
                                      title="Duplicar save"
                                      onClick={() => void handleDuplicateSave(save.id)}
                                      className="p-1.5 border border-slate-700/80 bg-[#0d1424] hover:border-sky-400/70 text-slate-300 hover:text-sky-200 cursor-pointer"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    title="Excluir save"
                                    onClick={() => {
                                      setRenamingId(null);
                                      setConfirmDeleteId(save.id);
                                    }}
                                    className="p-1.5 border border-slate-700/80 bg-[#0d1424] hover:border-rose-500/70 text-slate-400 hover:text-rose-300 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMenu('new');
                    setActivePanel('new');
                  }}
                  className="w-full py-2 px-4 bg-[#11192b] hover:bg-[#192540] border border-sky-400/50 text-sky-200 font-display font-semibold text-xs tracking-[0.12em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Criar Nova Expedição
                </button>
              </div>
            )}

            {activePanel === 'new' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Nome do Save
                    </label>
                    <input
                      type="text"
                      maxLength={36}
                      value={saveName}
                      onChange={(e) => setSaveName(e.target.value)}
                      placeholder="Ex: Base Kepler, Hardcore 1"
                      className="w-full px-3 py-2 text-sm bg-[#0d1424] border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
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
                      className="w-full px-3 py-2 text-sm bg-[#0d1424] border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                      <Dices className="w-3.5 h-3.5 text-sky-400" />
                      Seed da Galáxia
                    </label>
                    <span className="text-[10px] text-slate-500">vazio = aleatória</span>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={24}
                      value={galaxySeed}
                      onChange={(e) => setGalaxySeed(e.target.value.toUpperCase())}
                      placeholder="Ex: ORION-4821 ou qualquer texto"
                      className="flex-1 min-w-0 px-3 py-2 text-xs font-mono-num uppercase bg-[#0d1424] border border-slate-700 text-sky-200 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => setGalaxySeed(generateRandomGalaxySeed())}
                      title="Gerar nova seed aleatória"
                      className="px-3 py-2 text-xs font-semibold bg-[#0d1424] hover:bg-[#162238] border border-slate-700 hover:border-sky-400/70 text-sky-300 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      Aleatória
                    </button>
                  </div>
                  <p className="mt-1 text-[10.5px] text-slate-400 leading-snug">
                    Define toda a galáxia: 1.024 estrelas, planetas, terreno, vilas e masmorras. Use a mesma seed para repetir o universo.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Modo de Jogo
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGameMode('survival')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        gameMode === 'survival'
                          ? 'bg-[#f1f5f9] text-[#050811] border-white'
                          : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" />
                      Sobrevivência
                    </button>
                    <button
                      type="button"
                      onClick={() => setGameMode('creative')}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        gameMode === 'creative'
                          ? 'bg-[#f1f5f9] text-[#050811] border-white'
                          : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Criativo
                    </button>
                  </div>
                </div>

                {gameMode === 'survival' && (
                  <ModularDifficultyEditor
                    value={modularDifficulty}
                    onChange={handleModularDifficultyChange}
                    variant="title"
                    compact
                  />
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Ciclo de Dia e Noite
                    </span>
                    <span className="text-xs font-mono-num font-bold text-slate-200">
                      {dayCycleMinutes} min
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 mb-1.5">
                    {DAY_CYCLE_PRESETS.map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => handleDayCycleChange(min)}
                        className={`py-1 text-[11px] font-mono-num font-semibold border cursor-pointer ${
                          dayCycleMinutes === min
                            ? 'bg-[#f1f5f9] text-[#050811] border-white'
                            : 'bg-[#0d1424] text-slate-400 border-slate-700 hover:text-white'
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
                    onChange={(e) => handleDayCycleChange(Number(e.target.value))}
                    className="w-full accent-sky-300 cursor-pointer h-1.5 bg-slate-800"
                  />
                </div>

                <div className="pt-1 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleLaunch}
                    className="w-full py-2.5 px-4 bg-[#f1f5f9] hover:bg-white text-[#050811] font-display font-bold text-xs tracking-[0.15em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {gameMode === 'creative' ? 'Iniciar Modo Criativo' : 'Iniciar Sobrevivência'}
                  </button>

                  {savedGames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (savedGames.length > 1) {
                          setSelectedMenu('saves');
                          setActivePanel('saves');
                        } else if (savedExpedition) {
                          handleContinue(savedExpedition.id);
                        }
                      }}
                      className="w-full py-2 px-4 bg-[#11192b] hover:bg-[#192540] border border-sky-400/50 text-sky-200 font-display font-semibold text-xs tracking-[0.12em] uppercase flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {savedGames.length > 1 ? (
                        <>
                          <FolderOpen className="w-3.5 h-3.5" />
                          Ver Jogos Salvos ({savedGames.length})
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          Continuar: {savedExpedition?.name}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}

            {activePanel === 'settings' && (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-sky-400" />
                      Qualidade Gráfica
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {quality === 'low'
                        ? 'Celulares / PCs leves'
                        : quality === 'medium'
                          ? 'Equilibrado'
                          : 'Máxima fidelidade'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['low', 'medium', 'high'] as QualityPreset[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onChangeQuality(q)}
                        className={`py-2 px-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          quality === q
                            ? 'bg-[#f1f5f9] text-[#050811] border-white'
                            : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                        }`}
                      >
                        {QUALITY_SETTINGS[q].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                      {isFullscreen ? (
                        <Minimize2 className="w-3.5 h-3.5 text-sky-400" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                      )}
                      Modo de Tela
                    </span>
                    <span className="text-[11px] font-mono-num text-slate-400">
                      {isFullscreen ? 'Tela Inteira (F11)' : 'Janela (F11)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (isFullscreen) void toggleFullscreen();
                      }}
                      className={`py-2 px-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                        !isFullscreen
                          ? 'bg-[#f1f5f9] text-[#050811] border-white'
                          : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      Janela
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isFullscreen) void toggleFullscreen();
                      }}
                      className={`py-2 px-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                        isFullscreen
                          ? 'bg-[#f1f5f9] text-[#050811] border-white'
                          : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      Tela Inteira
                    </button>
                  </div>
                </div>

                <AudioMixerPanel
                  audio={audio}
                  onToggleMute={onToggleMute}
                  onChangeMasterVolume={onChangeMasterVolume}
                  onToggleMusic={onToggleMusic}
                  onChangeMusicVolume={onChangeMusicVolume}
                  onToggleSfx={onToggleSfx}
                  onChangeSfxVolume={onChangeSfxVolume}
                  onTestSfx={onTestSfx}
                  onResetDefaults={onResetAudio}
                  variant="title"
                />

                <ModularDifficultyEditor
                  value={modularDifficulty}
                  onChange={handleModularDifficultyChange}
                  variant="title"
                />

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Duração do Dia e Noite
                    </span>
                    <span className="text-xs font-mono-num font-bold text-slate-200">
                      {dayCycleMinutes} min
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={60}
                    step={1}
                    value={dayCycleMinutes}
                    onChange={(e) => handleDayCycleChange(Number(e.target.value))}
                    className="w-full accent-sky-300 cursor-pointer h-1.5 bg-slate-800"
                  />
                </div>
              </div>
            )}

            {activePanel === 'crew' && (
              <div className="space-y-4">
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
                    className="w-full px-3 py-2 text-sm bg-[#0d1424] border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-slate-300 mb-1.5">
                    Sessão de Rede
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOnline(true)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        online
                          ? 'bg-[#f1f5f9] text-[#050811] border-white'
                          : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      Co-op Online
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnline(false)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        !online
                          ? 'bg-[#f1f5f9] text-[#050811] border-white'
                          : 'bg-[#0d1424] text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      Solo Local
                    </button>
                  </div>
                </div>

                {online && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Código da Sala Cooperativa
                    </label>
                    <input
                      type="text"
                      maxLength={14}
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                      placeholder="ALPHA-01"
                      className="w-full px-3 py-2 text-xs font-mono-num uppercase bg-[#0d1424] border border-slate-700 text-sky-300 placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                )}

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Compartilhe o mesmo código de sala com amigos para explorar planetas, limpar
                  masmorras e construir bases juntos.
                </p>
              </div>
            )}

            {activePanel === 'controls' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Keyboard className="w-3.5 h-3.5 text-sky-400" />
                  Atalhos principais do teclado e mouse
                </div>
                <div className="divide-y divide-slate-800 border border-slate-800 bg-[#0b1120]">
                  {CONTROL_ITEMS.map((item) => (
                    <div
                      key={item.key}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-mono-num font-bold text-sky-300 shrink-0">
                        {item.key}
                      </span>
                      <span className="text-slate-300 text-right">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT STUDIO / EDITION MARK (Starfield bottom-left signature) */}
      <div className="absolute bottom-5 left-6 sm:bottom-7 sm:left-12 lg:left-16 z-20 pointer-events-none flex items-center gap-2.5 opacity-85">
        <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
          <polygon points="18,3 32,11 18,19 4,11" fill="#e2e8f0" />
          <polygon points="4,11 18,19 18,33 4,25" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.2" />
          <polygon points="32,11 18,19 18,33 32,25" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
        </svg>
        <div className="leading-tight">
          <div className="font-display font-bold text-xs tracking-[0.22em] text-slate-100 uppercase">
            ASTROVOX NG
          </div>
          <div className="font-mono-num text-[9px] tracking-[0.2em] text-slate-400 uppercase">
            VOXEL SPACE STUDIOS
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT VERSION & QUIET KEY HINT */}
      <div className="absolute bottom-5 right-6 sm:bottom-7 sm:right-10 z-20 pointer-events-none flex items-center gap-3 text-[11px] font-mono-num text-slate-400/80">
        <span className="hidden sm:inline">↑↓ Navegar · Enter Confirmar</span>
        <span>
          v
          {(
            window.ASTROVOX_DESKTOP?.version ||
            (typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '') ||
            pkg.version
          )
            .trim()
            .replace(/^v/i, '')}
        </span>
      </div>
    </div>
  );
};

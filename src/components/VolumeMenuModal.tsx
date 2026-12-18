import React from 'react';
import { Music, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { AudioSettings } from '../game/audio';

export interface AudioMixerPanelProps {
  audio: AudioSettings;
  onToggleMute: () => void;
  onChangeMasterVolume: (vol: number) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onToggleSfx: () => void;
  onChangeSfxVolume: (vol: number) => void;
  onTestSfx?: () => void;
  onResetDefaults?: () => void;
  compact?: boolean;
  variant?: 'modal' | 'title' | 'pause';
}

export const AudioMixerPanel: React.FC<AudioMixerPanelProps> = ({
  audio,
  onToggleMute,
  onChangeMasterVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleSfx,
  onChangeSfxVolume,
  onTestSfx,
  onResetDefaults,
  compact = false,
  variant = 'modal',
}) => {
  const masterPct = Math.round(audio.masterVolume * 100);
  const musicPct = Math.round(audio.musicVolume * 100);
  const sfxPct = Math.round(audio.sfxVolume * 100);

  const cardClass =
    variant === 'title'
      ? 'p-3 bg-[#0d1424] border border-slate-700/80 space-y-3'
      : 'p-3 rounded-lg bg-[#0f172a] border border-slate-800 space-y-3';

  return (
    <div className={cardClass}>
      {/* Header row with quick global mute + test button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {audio.muted ? (
            <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
          )}
          <span className="text-xs font-semibold text-slate-100 truncate">
            Mixer de Áudio e Volume
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onTestSfx && (
            <button
              type="button"
              onClick={onTestSfx}
              disabled={audio.muted || !audio.sfxEnabled || audio.masterVolume <= 0 || audio.sfxVolume <= 0}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-[10px] font-semibold text-sky-300 cursor-pointer transition-colors"
            >
              Testar
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
              audio.muted
                ? 'bg-rose-500/20 border border-rose-500/60 text-rose-300 hover:bg-rose-500/30'
                : 'bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30'
            }`}
          >
            {audio.muted ? 'Mudo' : 'Som Ativo'}
          </button>
        </div>
      </div>

      {/* 1. Master Volume */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-200 font-medium">
            <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            Volume Geral
          </span>
          <span className="font-mono-num text-sky-300 font-semibold">
            {audio.muted ? '0%' : `${masterPct}%`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Volume Geral"
          value={audio.muted ? 0 : masterPct}
          onChange={(e) => onChangeMasterVolume(Number(e.target.value) / 100)}
          className="w-full accent-sky-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
        />
      </div>

      {/* 2. Symphonic Music Volume */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-200 font-medium">
            <Music className="w-3.5 h-3.5 text-amber-400" />
            Música Sinfônica
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMusic}
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                audio.musicEnabled
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {audio.musicEnabled ? 'Ligada' : 'Desligada'}
            </button>
            <span className="font-mono-num text-amber-300 font-semibold w-8 text-right">
              {audio.musicEnabled ? `${musicPct}%` : '0%'}
            </span>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Volume da Música Sinfônica"
          value={audio.musicEnabled ? musicPct : 0}
          onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
          className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
        />
      </div>

      {/* 3. Sound Effects (SFX) Volume */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-200 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            Efeitos Sonoros (SFX)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSfx}
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                audio.sfxEnabled
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {audio.sfxEnabled ? 'Ligado' : 'Desligado'}
            </button>
            <span className="font-mono-num text-emerald-300 font-semibold w-8 text-right">
              {audio.sfxEnabled ? `${sfxPct}%` : '0%'}
            </span>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Volume dos Efeitos Sonoros"
          value={audio.sfxEnabled ? sfxPct : 0}
          onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
          onMouseUp={() => onTestSfx?.()}
          onTouchEnd={() => onTestSfx?.()}
          className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
        />
      </div>

      {!compact && onResetDefaults && (
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onResetDefaults}
            className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Restaurar padrão
          </button>
        </div>
      )}
    </div>
  );
};

interface VolumeMenuModalProps extends Omit<AudioMixerPanelProps, 'compact' | 'variant'> {
  inDangerMusic?: boolean;
  onClose: () => void;
}

export const VolumeMenuModal: React.FC<VolumeMenuModalProps> = ({
  audio,
  inDangerMusic = false,
  onToggleMute,
  onChangeMasterVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onToggleSfx,
  onChangeSfxVolume,
  onTestSfx,
  onResetDefaults,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-md bg-[#080d1a] border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-slate-100 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-sky-400" />
              Controle de Volume
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Ajuste o volume geral, a trilha sinfônica e os efeitos sonoros em tempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar controle de volume"
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {inDangerMusic && audio.musicEnabled && !audio.muted && (
            <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/50 text-[11px] text-rose-200 flex items-center justify-between">
              <span className="font-semibold">Trilha de Perigo Ativa</span>
              <span className="text-rose-300/80">Combate detectado</span>
            </div>
          )}

          <AudioMixerPanel
            audio={audio}
            onToggleMute={onToggleMute}
            onChangeMasterVolume={onChangeMasterVolume}
            onToggleMusic={onToggleMusic}
            onChangeMusicVolume={onChangeMusicVolume}
            onToggleSfx={onToggleSfx}
            onChangeSfxVolume={onChangeSfxVolume}
            onTestSfx={onTestSfx}
            onResetDefaults={onResetDefaults}
            variant="modal"
          />

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
            >
              Voltar ao Jogo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

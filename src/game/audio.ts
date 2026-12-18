import { MusicMood, SymphonicMusicEngine } from './music';

const AUDIO_MUTED_STORAGE_KEY = 'astrovox_audio_muted';
const MASTER_VOLUME_STORAGE_KEY = 'astrovox_master_volume';
const SFX_ENABLED_STORAGE_KEY = 'astrovox_sfx_enabled';
const SFX_VOLUME_STORAGE_KEY = 'astrovox_sfx_volume';
const MUSIC_ENABLED_STORAGE_KEY = 'astrovox_music_enabled';
const MUSIC_VOLUME_STORAGE_KEY = 'astrovox_music_volume';

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
}

export class SpaceAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private masterVolume = 0.85;
  private sfxEnabled = true;
  private sfxVolume = 0.85;
  private jetGain: GainNode | null = null;
  private jetFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastStepTime = 0;
  private lastMineTick = 0;
  private lastPreviewTick = 0;
  private music = new SymphonicMusicEngine();

  constructor() {
    try {
      const savedMuted = window.localStorage.getItem(AUDIO_MUTED_STORAGE_KEY);
      if (savedMuted === 'true') {
        this.muted = true;
        this.music.setMuted(true);
      }

      const savedMaster = window.localStorage.getItem(MASTER_VOLUME_STORAGE_KEY);
      if (savedMaster !== null) {
        const parsed = Number(savedMaster);
        if (Number.isFinite(parsed)) {
          this.masterVolume = Math.max(0, Math.min(1, parsed));
        }
      }

      const savedSfxEnabled = window.localStorage.getItem(SFX_ENABLED_STORAGE_KEY);
      if (savedSfxEnabled === 'false') {
        this.sfxEnabled = false;
      }

      const savedSfxVol = window.localStorage.getItem(SFX_VOLUME_STORAGE_KEY);
      if (savedSfxVol !== null) {
        const parsed = Number(savedSfxVol);
        if (Number.isFinite(parsed)) {
          this.sfxVolume = Math.max(0, Math.min(1, parsed));
        }
      }

      const savedEnabled = window.localStorage.getItem(MUSIC_ENABLED_STORAGE_KEY);
      if (savedEnabled === 'false') {
        this.music.setEnabled(false);
      }

      const savedVol = window.localStorage.getItem(MUSIC_VOLUME_STORAGE_KEY);
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (Number.isFinite(parsed)) {
          this.music.setVolume(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this.muted && !allowWhenMuted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.buildNoiseBuffer(this.ctx);

      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : this.masterVolume;
      master.connect(this.ctx.destination);
      this.masterGain = master;

      const sfx = this.ctx.createGain();
      sfx.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
      sfx.connect(master);
      this.sfxGain = sfx;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.music.attach(this.ctx, this.noiseBuffer, this.masterGain);
    return this.ctx;
  }

  private getSfxBus(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || !this.sfxEnabled || this.masterVolume <= 0.001 || this.sfxVolume <= 0.001) {
      return null;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    return { ctx, out: this.sfxGain };
  }

  private applyBusGains() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, t, 0.03);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, t, 0.03);
    }
    if ((this.muted || !this.sfxEnabled) && this.jetGain) {
      this.jetGain.gain.setTargetAtTime(0, t, 0.04);
    }
  }

  private buildNoiseBuffer(ctx: AudioContext) {
    const length = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public unlock() {
    this.ensureContext(true);
    this.applyBusGains();
  }

  public getSettings(): AudioSettings {
    return {
      muted: this.muted,
      masterVolume: this.masterVolume,
      musicEnabled: this.music.isEnabled(),
      musicVolume: this.music.getVolume(),
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
    };
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    this.music.setMuted(m);
    if (!m) {
      this.ensureContext(true);
    }
    this.applyBusGains();
    try {
      window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, String(m));
    } catch {
      // ignore
    }
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMasterVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.masterVolume = clamped;
    if (clamped > 0 && this.muted) {
      this.muted = false;
      this.music.setMuted(false);
      try {
        window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, 'false');
      } catch {
        // ignore
      }
    }
    this.ensureContext(true);
    this.applyBusGains();
    try {
      window.localStorage.setItem(MASTER_VOLUME_STORAGE_KEY, clamped.toFixed(2));
    } catch {
      // ignore
    }
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (enabled && !this.muted) {
      this.ensureContext(true);
    }
    this.applyBusGains();
    try {
      window.localStorage.setItem(SFX_ENABLED_STORAGE_KEY, String(enabled));
    } catch {
      // ignore
    }
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.sfxVolume = clamped;
    if (clamped > 0 && !this.sfxEnabled) {
      this.sfxEnabled = true;
      try {
        window.localStorage.setItem(SFX_ENABLED_STORAGE_KEY, 'true');
      } catch {
        // ignore
      }
    }
    this.ensureContext(true);
    this.applyBusGains();
    try {
      window.localStorage.setItem(SFX_VOLUME_STORAGE_KEY, clamped.toFixed(2));
    } catch {
      // ignore
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.music.setEnabled(enabled);
    if (enabled && !this.muted) {
      this.ensureContext(true);
    }
    try {
      window.localStorage.setItem(MUSIC_ENABLED_STORAGE_KEY, String(enabled));
    } catch {
      // ignore
    }
  }

  public isMusicEnabled(): boolean {
    return this.music.isEnabled();
  }

  public setMusicVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    if (clamped > 0 && !this.music.isEnabled()) {
      this.music.setEnabled(true);
      try {
        window.localStorage.setItem(MUSIC_ENABLED_STORAGE_KEY, 'true');
      } catch {
        // ignore
      }
    }
    this.music.setVolume(clamped);
    this.ensureContext(true);
    try {
      window.localStorage.setItem(MUSIC_VOLUME_STORAGE_KEY, clamped.toFixed(2));
    } catch {
      // ignore
    }
  }

  public getMusicVolume(): number {
    return this.music.getVolume();
  }

  public updateMusicState(mood: MusicMood, pausedDuck = false) {
    this.music.setState(mood, pausedDuck);
  }

  public getMusicMood(): MusicMood {
    return this.music.getMood();
  }

  /** Soft sci-fi preview chime for the Volume Settings menu */
  public playVolumeTest() {
    const now = performance.now();
    if (now - this.lastPreviewTick < 150) return;
    this.lastPreviewTick = now;

    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [523.25, 783.99].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playWaterSplash(soft = false) {
    const bus = this.getSfxBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(soft ? 720 : 1050, t);
    filter.frequency.exponentialRampToValueAtTime(soft ? 320 : 420, t + 0.22);
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(soft ? 0.07 : 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t);
    src.stop(t + 0.26);
  }

  public playMineTick() {
    const now = performance.now();
    if (now - this.lastMineTick < 110) return;
    this.lastMineTick = now;

    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 + Math.random() * 90, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.06);

    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  public playBlockBreak(isCrystal = false) {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    // Crunchy low burst
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isCrystal ? 1400 : 520, t);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(t);
      src.stop(t + 0.15);
    }

    // Harmonic chime for ores/crystals
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCrystal ? 'sine' : 'square';
    osc.frequency.setValueAtTime(isCrystal ? 680 : 180, t);
    osc.frequency.exponentialRampToValueAtTime(isCrystal ? 1240 : 92, t + 0.14);
    gain.gain.setValueAtTime(isCrystal ? 0.09 : 0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  public playBlockPlace() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  public playFootstep() {
    const now = performance.now();
    if (now - this.lastStepTime < 310) return;
    this.lastStepTime = now;
    const bus = this.getSfxBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380 + Math.random() * 140;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.04, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(t);
    src.stop(t + 0.065);
  }

  public setThrustIntensity(intensity: number, isShip = false) {
    if (this.muted || !this.sfxEnabled || intensity <= 0.01) {
      if (this.jetGain && this.ctx) {
        this.jetGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
      return;
    }

    const bus = this.getSfxBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;

    if (!this.jetGain || !this.jetFilter) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start();

      this.jetFilter = filter;
      this.jetGain = gain;
    }

    const t = ctx.currentTime;
    this.jetFilter.frequency.setTargetAtTime(isShip ? 210 + intensity * 260 : 420 + intensity * 280, t, 0.08);
    this.jetGain.gain.setTargetAtTime(Math.min(0.11, intensity * (isShip ? 0.09 : 0.065)), t, 0.06);
  }

  public playCraft() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playWarp() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.45);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.85);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, t);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.92);
  }

  public playHit() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  public playLaserZap() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(860, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.11);
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playDrink() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [360, 480, 620].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, t + 0.07);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playEat() {
    const bus = this.getSfxBus();
    if (!bus || !this.noiseBuffer) return;
    const { ctx, out } = bus;
    for (let i = 0; i < 3; i++) {
      const t = ctx.currentTime + i * 0.1;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 820 + i * 160;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(t);
      src.stop(t + 0.08);
    }
  }

  public playCrashAlarm() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.setValueAtTime(460, t + 0.14);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  public playImpactBoom() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    // Deep sub-bass thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.65);
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.75);

    // Debris explosion noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.8);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      src.start(t);
      src.stop(t + 0.9);
    }
  }

  public playShipComplete() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public playBlasterShot(tier = 1) {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    // Punchy plasma crack
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tier >= 2 ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(tier >= 2 ? 780 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.13);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.16);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1100;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.08, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      src.start(t);
      src.stop(t + 0.09);
    }
  }

  public playCellReload() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [320, 480, 720].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playLootOpen() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playTierDeny() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.setValueAtTime(125, t + 0.06);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /** Sci-fi life-support O2 low warning (crisp dual/triple high-tech chirp) */
  public playOxygenAlert(critical = false) {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const beeps = critical ? [980, 740, 980] : [860, 640];
    const step = critical ? 0.12 : 0.15;
    beeps.forEach((freq, i) => {
      const t = ctx.currentTime + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = critical ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t + 0.09);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = critical ? 1350 : 1050;
      filter.Q.value = 1.4;

      gain.gain.setValueAtTime(critical ? 0.12 : 0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  /** Distinct hydration sensor warning (resonant descending water-drop sonar pulse) */
  public playThirstAlert(critical = false) {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const count = critical ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const t = ctx.currentTime + i * 0.17;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(critical ? 640 : 540, t);
      osc.frequency.exponentialRampToValueAtTime(critical ? 280 : 320, t + 0.13);
      gain.gain.setValueAtTime(critical ? 0.11 : 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.145);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.155);
    }
  }

  /** Distinct bio-monitor hunger warning (low stomach rumble + soft amber bio-chime) */
  public playHungerAlert(critical = false) {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    // Low bio-rumble pulse
    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'triangle';
    low.frequency.setValueAtTime(135, t);
    low.frequency.exponentialRampToValueAtTime(78, t + 0.28);
    lowGain.gain.setValueAtTime(critical ? 0.13 : 0.095, t);
    lowGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    low.connect(lowGain);
    lowGain.connect(out);
    low.start(t);
    low.stop(t + 0.31);

    // Distinct mid-low double beep
    const notes = critical ? [360, 260, 220] : [330, 250];
    notes.forEach((freq, i) => {
      const nt = t + 0.08 + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, nt);
      gain.gain.setValueAtTime(critical ? 0.095 : 0.07, nt);
      gain.gain.exponentialRampToValueAtTime(0.001, nt + 0.11);
      osc.connect(gain);
      gain.connect(out);
      osc.start(nt);
      osc.stop(nt + 0.12);
    });
  }

  /** Atmospheric chord when entering an underground dungeon */
  public playDungeonEnter() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [146.83, 220.0, 261.63].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /** Triumphant fanfare when unlocking/claiming a Dungeon Vault */
  public playDungeonUnlock() {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.105, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public dispose() {
    this.music.dispose();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.jetGain = null;
      this.jetFilter = null;
    }
  }
}

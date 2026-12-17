import {
  DEFAULT_AMBIENT_TRACK,
  DEFAULT_LOSE_SOUND_EFFECT,
  DEFAULT_UI_SOUND_EFFECT,
  DEFAULT_WIN_SOUND_EFFECT,
  normalizeAmbientMusicTrack,
  normalizeLoseSoundEffect,
  normalizeUiSoundEffect,
  normalizeWinSoundEffect,
  type AmbientMusicTrackId,
  type LoseSoundEffectId,
  type UiSoundEffectId,
  type WinSoundEffectId,
} from '../logic/audioPresets';

type AudioChannel = 'sfx' | 'music';

class SoundEffectsManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private sfxVolume = 0.8;
  private musicEnabled = true;
  private musicVolume = 0.7;
  private winEffect: WinSoundEffectId = DEFAULT_WIN_SOUND_EFFECT;
  private loseEffect: LoseSoundEffectId = DEFAULT_LOSE_SOUND_EFFECT;
  private uiEffect: UiSoundEffectId = DEFAULT_UI_SOUND_EFFECT;
  private ambientTrack: AmbientMusicTrackId = DEFAULT_AMBIENT_TRACK;
  private musicListeners = new Set<(effectiveVolume: number) => void>();

  private musicMasterGain: GainNode | null = null;
  private ambientTimer: ReturnType<typeof setInterval> | null = null;
  private activeAmbientTrack: AmbientMusicTrackId = 'off';
  private ambientStep = 0;
  private unlockListenerAttached = false;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public setAudioSettings(opts: {
    soundEnabled: boolean;
    sfxVolume: number;
    musicEnabled: boolean;
    musicVolume: number;
    winSoundEffect?: WinSoundEffectId;
    loseSoundEffect?: LoseSoundEffectId;
    uiSoundEffect?: UiSoundEffectId;
    ambientTrack?: AmbientMusicTrackId;
  }) {
    this.enabled = opts.soundEnabled;
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume / 100));
    this.musicEnabled = opts.musicEnabled;
    this.musicVolume = Math.max(0, Math.min(1, opts.musicVolume / 100));
    if (opts.winSoundEffect !== undefined) {
      this.winEffect = normalizeWinSoundEffect(opts.winSoundEffect);
    }
    if (opts.loseSoundEffect !== undefined) {
      this.loseEffect = normalizeLoseSoundEffect(opts.loseSoundEffect);
    }
    if (opts.uiSoundEffect !== undefined) {
      this.uiEffect = normalizeUiSoundEffect(opts.uiSoundEffect);
    }
    if (opts.ambientTrack !== undefined) {
      this.ambientTrack = normalizeAmbientMusicTrack(opts.ambientTrack);
    }

    this.syncMusicGainNode();
    this.reconcileAmbientLoop();
    this.notifyMusicListeners();
  }

  public getEffectiveSfxVolume(): number {
    return this.enabled ? this.sfxVolume : 0;
  }

  public getEffectiveMusicVolume(): number {
    return this.musicEnabled ? this.musicVolume : 0;
  }

  public subscribeMusicVolume(listener: (effectiveVolume: number) => void): () => void {
    this.musicListeners.add(listener);
    listener(this.getEffectiveMusicVolume());
    return () => {
      this.musicListeners.delete(listener);
    };
  }

  private notifyMusicListeners() {
    const effective = this.getEffectiveMusicVolume();
    for (const listener of this.musicListeners) {
      listener(effective);
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getContext(channel: AudioChannel = 'sfx'): AudioContext | null {
    const effective =
      channel === 'music' ? this.getEffectiveMusicVolume() : this.getEffectiveSfxVolume();
    if (effective <= 0) return null;
    return this.ensureAudioContext();
  }

  private getMusicBus(ctx: AudioContext): GainNode {
    if (!this.musicMasterGain || this.musicMasterGain.context !== ctx) {
      this.musicMasterGain = ctx.createGain();
      this.musicMasterGain.gain.setValueAtTime(this.getEffectiveMusicVolume(), ctx.currentTime);
      this.musicMasterGain.connect(ctx.destination);
    }
    return this.musicMasterGain;
  }

  private syncMusicGainNode() {
    if (!this.ctx || !this.musicMasterGain) return;
    const effective = this.getEffectiveMusicVolume();
    try {
      this.musicMasterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.08);
    } catch {
      this.musicMasterGain.gain.value = effective;
    }
  }

  private attachUnlockListener() {
    if (this.unlockListenerAttached || typeof window === 'undefined') return;
    this.unlockListenerAttached = true;
    const unlock = () => {
      this.unlockListenerAttached = false;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (this.ambientTrack !== 'off' && this.getEffectiveMusicVolume() > 0) {
        const ctx = this.ensureAudioContext();
        if (ctx) {
          ctx
            .resume()
            .then(() => this.reconcileAmbientLoop())
            .catch(() => {});
        }
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private stopAmbientLoop() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    this.activeAmbientTrack = 'off';
  }

  private reconcileAmbientLoop() {
    const effective = this.getEffectiveMusicVolume();
    if (this.ambientTrack === 'off' || effective <= 0) {
      this.stopAmbientLoop();
      return;
    }

    if (!this.ctx && typeof navigator !== 'undefined') {
      const userActivation = (
        navigator as Navigator & {
          userActivation?: { hasBeenActive?: boolean; isActive?: boolean };
        }
      ).userActivation;
      if (userActivation && !userActivation.hasBeenActive && !userActivation.isActive) {
        this.attachUnlockListener();
        return;
      }
    }

    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      this.attachUnlockListener();
    }

    if (this.ambientTimer && this.activeAmbientTrack === this.ambientTrack) {
      return;
    }

    this.stopAmbientLoop();
    this.activeAmbientTrack = this.ambientTrack;
    this.ambientStep = 0;

    const intervalMs = this.getAmbientStepIntervalMs(this.ambientTrack);
    this.playAmbientStep(this.ambientTrack);
    this.ambientTimer = setInterval(() => {
      if (this.ambientTrack === 'off' || this.getEffectiveMusicVolume() <= 0) {
        this.stopAmbientLoop();
        return;
      }
      this.playAmbientStep(this.ambientTrack);
    }, intervalMs);
  }

  public resumeAmbientOnGesture() {
    if (this.ambientTrack !== 'off' && this.getEffectiveMusicVolume() > 0) {
      this.reconcileAmbientLoop();
    }
  }

  private getAmbientStepIntervalMs(track: AmbientMusicTrackId): number {
    switch (track) {
      case 'neon-synth':
        return 1450;
      case 'oasis-harp':
        return 1750;
      case 'lofi-drift':
        return 2050;
      case 'cosmic-drone':
        return 2600;
      case 'lounge-pad':
      default:
        return 2200;
    }
  }

  private playAmbientNote(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    const ctx = this.ctx;
    if (!ctx || this.getEffectiveMusicVolume() <= 0) return;
    const bus = this.getMusicBus(ctx);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const attack = Math.min(0.35, duration * 0.25);
    gain.gain.setValueAtTime(0.0004, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playAmbientStep(track: AmbientMusicTrackId) {
    if (!this.ctx || this.ctx.state === 'suspended') return;
    const step = this.ambientStep++;

    if (track === 'lounge-pad') {
      const chords = [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [146.83, 220.0, 261.63, 349.23], // Dm7
        [116.54, 174.61, 220.0, 293.66], // Bbmaj7
        [130.81, 196.0, 233.08, 329.63], // C7
      ];
      const chord = chords[step % chords.length];
      chord.forEach((f, idx) => {
        this.playAmbientNote(f, 2.35, idx === 0 ? 'sine' : 'triangle', 0.032, idx * 0.06);
      });
      return;
    }

    if (track === 'neon-synth') {
      const arps = [
        [220.0, 261.63, 329.63, 440.0], // Am
        [174.61, 220.0, 261.63, 349.23], // F
        [130.81, 196.0, 261.63, 329.63], // C
        [196.0, 246.94, 293.66, 392.0], // G
      ];
      const pat = arps[step % arps.length];
      this.playAmbientNote(pat[0] / 2, 1.35, 'triangle', 0.04, 0);
      pat.forEach((f, idx) => {
        this.playAmbientNote(f, 0.42, 'sine', 0.035, idx * 0.32);
      });
      return;
    }

    if (track === 'oasis-harp') {
      // Persian Hijaz / Dastgah-flavored gentle plucked harp notes
      const phrases = [
        [293.66, 311.13, 369.99, 440.0], // D - Eb - F# - A
        [392.0, 369.99, 311.13, 293.66], // G - F# - Eb - D
        [293.66, 392.0, 466.16, 440.0], // D - G - Bb - A
        [349.23, 311.13, 293.66, 220.0], // F - Eb - D - A3
      ];
      const notes = phrases[step % phrases.length];
      this.playAmbientNote(146.83, 1.85, 'sine', 0.032, 0);
      notes.forEach((f, idx) => {
        this.playAmbientNote(f, 0.72, 'triangle', 0.036, idx * 0.38);
      });
      return;
    }

    if (track === 'lofi-drift') {
      const chords = [
        [164.81, 246.94, 293.66, 369.99], // Em9
        [110.0, 196.0, 277.18, 329.63], // A13
        [146.83, 220.0, 261.63, 329.63], // Dm9
        [196.0, 246.94, 293.66, 369.99], // Gmaj7
      ];
      const chord = chords[step % chords.length];
      chord.forEach((f, idx) => {
        this.playAmbientNote(f, 2.0, 'sine', 0.033, idx * 0.08);
      });
      this.playAmbientNote(chord[3] * 2, 0.45, 'sine', 0.02, 0.95);
      return;
    }

    if (track === 'cosmic-drone') {
      const pads = [
        [130.81, 196.0, 293.66, 392.0], // C5 + 9
        [110.0, 164.81, 246.94, 329.63], // Asus2
        [146.83, 220.0, 329.63, 440.0], // Dsus2
      ];
      const pad = pads[step % pads.length];
      pad.forEach((f, idx) => {
        this.playAmbientNote(f, 2.8, 'sine', idx === 0 ? 0.042 : 0.024, idx * 0.14);
      });
    }
  }

  public playTone(
    freq: number,
    duration = 0.08,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    channel: AudioChannel = 'sfx'
  ) {
    const ctx = this.getContext(channel);
    if (!ctx) return;

    const scale =
      channel === 'music' ? this.getEffectiveMusicVolume() : this.getEffectiveSfxVolume();
    const scaledVolume = Math.max(0.0001, volume * scale);
    if (scaledVolume <= 0.00015) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(scaledVolume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(overrideId?: UiSoundEffectId) {
    const id = overrideId ?? this.uiEffect;
    switch (id) {
      case 'silent':
        return;
      case 'crystal':
        this.playTone(987.77, 0.055, 'sine', 0.05, 0, 'sfx');
        this.playTone(1318.51, 0.045, 'sine', 0.03, 0.02, 'sfx');
        return;
      case 'retro-bit':
        this.playTone(720, 0.035, 'square', 0.04, 0, 'sfx');
        this.playTone(960, 0.035, 'square', 0.03, 0.025, 'sfx');
        return;
      case 'wooden':
        this.playTone(260, 0.045, 'triangle', 0.08, 0, 'sfx');
        this.playTone(190, 0.04, 'sine', 0.05, 0.015, 'sfx');
        return;
      case 'chime-tap':
        this.playTone(1174.66, 0.06, 'sine', 0.045, 0, 'sfx');
        this.playTone(1567.98, 0.05, 'sine', 0.03, 0.025, 'sfx');
        return;
      case 'classic':
      default:
        this.playTone(540, 0.045, 'triangle', 0.06, 0, 'sfx');
    }
  }

  public previewUiEffect(id?: UiSoundEffectId) {
    this.click(id);
  }

  public cardFlip() {
    this.playTone(380, 0.06, 'sine', 0.07);
    this.playTone(520, 0.05, 'triangle', 0.05, 0.03);
  }

  public diceRoll() {
    this.playTone(220, 0.04, 'square', 0.04, 0);
    this.playTone(310, 0.04, 'square', 0.04, 0.05);
    this.playTone(260, 0.05, 'square', 0.04, 0.1);
  }

  public success() {
    this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.09, 0.16);
  }

  public error() {
    this.playTone(210, 0.12, 'sawtooth', 0.06, 0);
    this.playTone(170, 0.16, 'sawtooth', 0.06, 0.1);
  }

  public trickSweep() {
    this.playTone(440, 0.08, 'sine', 0.07, 0);
    this.playTone(587.33, 0.1, 'triangle', 0.08, 0.06);
    this.playTone(783.99, 0.14, 'triangle', 0.08, 0.12);
  }

  public hitImpact() {
    this.playTone(150, 0.09, 'sawtooth', 0.09, 0);
    this.playTone(95, 0.14, 'triangle', 0.1, 0.04);
  }

  public nightBell() {
    this.playTone(329.63, 0.25, 'sine', 0.06, 0);
    this.playTone(246.94, 0.35, 'sine', 0.05, 0.14);
  }

  public gavel() {
    this.playTone(190, 0.08, 'triangle', 0.09, 0);
    this.playTone(140, 0.1, 'triangle', 0.08, 0.09);
  }

  public micTone(active: boolean) {
    if (active) {
      this.playTone(620, 0.05, 'sine', 0.06, 0);
      this.playTone(840, 0.07, 'sine', 0.07, 0.05);
    } else {
      this.playTone(640, 0.05, 'sine', 0.06, 0);
      this.playTone(440, 0.07, 'sine', 0.06, 0.05);
    }
  }

  public previewSfx() {
    this.playTone(587.33, 0.07, 'triangle', 0.08, 0, 'sfx');
    this.playTone(880, 0.12, 'triangle', 0.09, 0.06, 'sfx');
  }

  public previewMusic(trackId?: AmbientMusicTrackId) {
    const id = trackId ?? (this.ambientTrack === 'off' ? 'lounge-pad' : this.ambientTrack);
    switch (id) {
      case 'neon-synth':
        this.playTone(220.0, 0.16, 'triangle', 0.08, 0, 'music');
        this.playTone(261.63, 0.16, 'sine', 0.08, 0.12, 'music');
        this.playTone(329.63, 0.18, 'sine', 0.08, 0.24, 'music');
        this.playTone(440.0, 0.28, 'triangle', 0.09, 0.36, 'music');
        return;
      case 'oasis-harp':
        this.playTone(293.66, 0.18, 'triangle', 0.08, 0, 'music');
        this.playTone(311.13, 0.18, 'triangle', 0.08, 0.14, 'music');
        this.playTone(369.99, 0.2, 'sine', 0.08, 0.28, 'music');
        this.playTone(440.0, 0.3, 'triangle', 0.09, 0.42, 'music');
        return;
      case 'lofi-drift':
        this.playTone(164.81, 0.26, 'sine', 0.08, 0, 'music');
        this.playTone(246.94, 0.26, 'sine', 0.07, 0.1, 'music');
        this.playTone(369.99, 0.34, 'triangle', 0.07, 0.22, 'music');
        return;
      case 'cosmic-drone':
        this.playTone(130.81, 0.36, 'sine', 0.09, 0, 'music');
        this.playTone(196.0, 0.36, 'sine', 0.07, 0.14, 'music');
        this.playTone(293.66, 0.42, 'sine', 0.07, 0.28, 'music');
        return;
      case 'lounge-pad':
      default:
        this.playTone(261.63, 0.24, 'sine', 0.09, 0, 'music');
        this.playTone(329.63, 0.24, 'triangle', 0.08, 0.12, 'music');
        this.playTone(392.0, 0.32, 'sine', 0.09, 0.24, 'music');
    }
  }

  public playWinEffect(overrideId?: WinSoundEffectId) {
    const id = overrideId ?? this.winEffect;
    switch (id) {
      case 'silent':
        return;
      case 'chime':
        this.playTone(783.99, 0.12, 'sine', 0.08, 0, 'sfx');
        this.playTone(987.77, 0.12, 'sine', 0.08, 0.07, 'sfx');
        this.playTone(1174.66, 0.14, 'sine', 0.09, 0.14, 'sfx');
        this.playTone(1567.98, 0.28, 'sine', 0.09, 0.21, 'sfx');
        return;
      case 'arcade':
        this.playTone(523.25, 0.07, 'square', 0.05, 0, 'sfx');
        this.playTone(659.25, 0.07, 'square', 0.05, 0.07, 'sfx');
        this.playTone(783.99, 0.07, 'square', 0.05, 0.14, 'sfx');
        this.playTone(1046.5, 0.18, 'square', 0.06, 0.21, 'sfx');
        return;
      case 'royal':
        this.playTone(392.0, 0.14, 'triangle', 0.09, 0, 'sfx');
        this.playTone(493.88, 0.14, 'triangle', 0.09, 0.11, 'sfx');
        this.playTone(587.33, 0.16, 'triangle', 0.09, 0.22, 'sfx');
        this.playTone(783.99, 0.32, 'triangle', 0.1, 0.33, 'sfx');
        return;
      case 'level-up':
        this.playTone(440.0, 0.07, 'triangle', 0.08, 0, 'sfx');
        this.playTone(554.37, 0.07, 'triangle', 0.08, 0.06, 'sfx');
        this.playTone(659.25, 0.07, 'triangle', 0.08, 0.12, 'sfx');
        this.playTone(880.0, 0.09, 'triangle', 0.09, 0.18, 'sfx');
        this.playTone(1108.73, 0.22, 'sine', 0.09, 0.25, 'sfx');
        return;
      case 'santoor':
        this.playTone(587.33, 0.14, 'triangle', 0.08, 0, 'sfx');
        this.playTone(622.25, 0.14, 'sine', 0.08, 0.08, 'sfx');
        this.playTone(739.99, 0.15, 'triangle', 0.08, 0.16, 'sfx');
        this.playTone(880.0, 0.28, 'sine', 0.09, 0.24, 'sfx');
        return;
      case 'cyber-win':
        this.playTone(329.63, 0.09, 'sawtooth', 0.04, 0, 'sfx');
        this.playTone(493.88, 0.1, 'triangle', 0.07, 0.07, 'sfx');
        this.playTone(659.25, 0.12, 'triangle', 0.08, 0.14, 'sfx');
        this.playTone(987.77, 0.26, 'sine', 0.09, 0.22, 'sfx');
        return;
      case 'fanfare':
      default:
        this.playTone(523.25, 0.1, 'triangle', 0.08, 0, 'sfx');
        this.playTone(659.25, 0.1, 'triangle', 0.08, 0.08, 'sfx');
        this.playTone(783.99, 0.11, 'triangle', 0.09, 0.16, 'sfx');
        this.playTone(1046.5, 0.24, 'triangle', 0.1, 0.24, 'sfx');
    }
  }

  public playLoseEffect(overrideId?: LoseSoundEffectId) {
    const id = overrideId ?? this.loseEffect;
    switch (id) {
      case 'silent':
        return;
      case 'buzz':
        this.playTone(185, 0.11, 'sawtooth', 0.06, 0, 'sfx');
        this.playTone(145, 0.18, 'sawtooth', 0.06, 0.13, 'sfx');
        return;
      case 'soft-sigh':
        this.playTone(392.0, 0.14, 'sine', 0.07, 0, 'sfx');
        this.playTone(349.23, 0.16, 'sine', 0.06, 0.12, 'sfx');
        this.playTone(293.66, 0.24, 'sine', 0.05, 0.24, 'sfx');
        return;
      case 'arcade-over':
        this.playTone(440, 0.09, 'square', 0.05, 0, 'sfx');
        this.playTone(392, 0.09, 'square', 0.05, 0.1, 'sfx');
        this.playTone(329.63, 0.09, 'square', 0.05, 0.2, 'sfx');
        this.playTone(261.63, 0.24, 'square', 0.05, 0.3, 'sfx');
        return;
      case 'gong':
        this.playTone(130.81, 0.45, 'triangle', 0.1, 0, 'sfx');
        this.playTone(196.0, 0.35, 'sine', 0.06, 0.02, 'sfx');
        this.playTone(98.0, 0.55, 'sine', 0.09, 0.05, 'sfx');
        return;
      case 'power-down':
        this.playTone(520, 0.07, 'square', 0.05, 0, 'sfx');
        this.playTone(380, 0.08, 'square', 0.05, 0.07, 'sfx');
        this.playTone(240, 0.1, 'square', 0.05, 0.15, 'sfx');
        this.playTone(120, 0.22, 'sawtooth', 0.05, 0.24, 'sfx');
        return;
      case 'raindrop':
        this.playTone(493.88, 0.14, 'sine', 0.06, 0, 'sfx');
        this.playTone(369.99, 0.22, 'sine', 0.05, 0.15, 'sfx');
        return;
      case 'trombone':
      default:
        this.playTone(293.66, 0.14, 'triangle', 0.08, 0, 'sfx');
        this.playTone(277.18, 0.14, 'triangle', 0.08, 0.13, 'sfx');
        this.playTone(261.63, 0.14, 'triangle', 0.08, 0.26, 'sfx');
        this.playTone(220.0, 0.28, 'sawtooth', 0.06, 0.39, 'sfx');
    }
  }

  public previewWinEffect(id?: WinSoundEffectId) {
    this.playWinEffect(id);
  }

  public previewLoseEffect(id?: LoseSoundEffectId) {
    this.playLoseEffect(id);
  }

  public playMelodySequence(notes: { freq: number; dur: number }[], onDone?: () => void) {
    const ctx = this.getContext('music');
    if (!ctx) {
      if (onDone) setTimeout(onDone, 300);
      return;
    }
    let offset = 0;
    for (const note of notes) {
      if (note.freq > 0) {
        this.playTone(note.freq, note.dur * 0.9, 'triangle', 0.1, offset, 'music');
      }
      offset += note.dur;
    }
    if (onDone) {
      setTimeout(onDone, offset * 1000 + 80);
    }
  }
}

export const soundFx = new SoundEffectsManager();

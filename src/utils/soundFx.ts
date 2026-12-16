import {
  DEFAULT_LOSE_SOUND_EFFECT,
  DEFAULT_WIN_SOUND_EFFECT,
  normalizeLoseSoundEffect,
  normalizeWinSoundEffect,
  type LoseSoundEffectId,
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
  private musicListeners = new Set<(effectiveVolume: number) => void>();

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

  private getContext(channel: AudioChannel = 'sfx'): AudioContext | null {
    const effective =
      channel === 'music' ? this.getEffectiveMusicVolume() : this.getEffectiveSfxVolume();
    if (effective <= 0 || typeof window === 'undefined') return null;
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

  public click() {
    this.playTone(540, 0.045, 'triangle', 0.06);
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

  public previewMusic() {
    this.playTone(261.63, 0.24, 'sine', 0.09, 0, 'music');
    this.playTone(329.63, 0.24, 'triangle', 0.08, 0.12, 'music');
    this.playTone(392.0, 0.32, 'sine', 0.09, 0.24, 'music');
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

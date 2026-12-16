import { soundFx } from './soundFx';

interface VoiceProfile {
  pitch: number;
  rate: number;
}

const SPEAKER_PROFILES: Record<string, VoiceProfile> = {
  راوی: { pitch: 0.78, rate: 0.95 },
  آرمان: { pitch: 0.9, rate: 1.04 },
  سارا: { pitch: 1.24, rate: 1.06 },
  کیان: { pitch: 0.84, rate: 1.0 },
  پویا: { pitch: 1.04, rate: 1.08 },
  نیلوفر: { pitch: 1.18, rate: 1.02 },
  شما: { pitch: 1.0, rate: 1.05 },
};

class MafiaVoiceEngine {
  private enabled = true;
  private queue: Array<{ speaker: string; text: string; onStart?: () => void; onEnd?: () => void }> = [];
  private speaking = false;
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  public stopAll() {
    this.queue = [];
    this.speaking = false;
    if (this.fallbackTimer) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel error
      }
    }
  }

  public speak(speaker: string, text: string, onStart?: () => void, onEnd?: () => void) {
    if (!this.enabled) {
      onEnd?.();
      return;
    }
    this.queue.push({ speaker, text, onStart, onEnd });
    if (!this.speaking) {
      this.flushNext();
    }
  }

  private flushNext() {
    const next = this.queue.shift();
    if (!next) {
      this.speaking = false;
      return;
    }

    this.speaking = true;
    next.onStart?.();

    const profile = SPEAKER_PROFILES[next.speaker] || { pitch: 1.0, rate: 1.02 };
    // Play crisp subtle radio cue per speaker so table always feels audibly alive
    soundFx.playTone(Math.round(320 * profile.pitch), 0.055, 'sine', 0.035);

    const estimatedMs = Math.min(3400, Math.max(1200, next.text.length * 48));

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(next.text);
        const voices = window.speechSynthesis.getVoices();
        const faVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fa'));
        if (faVoice) utter.voice = faVoice;
        utter.lang = faVoice?.lang || 'fa-IR';
        utter.pitch = profile.pitch;
        utter.rate = profile.rate;

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (this.fallbackTimer) {
            clearTimeout(this.fallbackTimer);
            this.fallbackTimer = null;
          }
          next.onEnd?.();
          this.flushNext();
        };

        utter.onend = finish;
        utter.onerror = finish;
        this.fallbackTimer = setTimeout(finish, estimatedMs + 600);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback to timed visual speaking pulse
      }
    }

    this.fallbackTimer = setTimeout(() => {
      next.onEnd?.();
      this.flushNext();
    }, estimatedMs);
  }
}

export const mafiaVoice = new MafiaVoiceEngine();

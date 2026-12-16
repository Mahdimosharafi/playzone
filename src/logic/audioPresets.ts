export type WinSoundEffectId =
  | 'fanfare'
  | 'chime'
  | 'arcade'
  | 'royal'
  | 'silent';

export type LoseSoundEffectId =
  | 'trombone'
  | 'buzz'
  | 'soft-sigh'
  | 'arcade-over'
  | 'silent';

export interface SoundEffectPreset<T extends string> {
  id: T;
  label: string;
  description: string;
}

export const DEFAULT_WIN_SOUND_EFFECT: WinSoundEffectId = 'fanfare';
export const DEFAULT_LOSE_SOUND_EFFECT: LoseSoundEffectId = 'trombone';

export const WIN_SOUND_PRESETS: SoundEffectPreset<WinSoundEffectId>[] = [
  {
    id: 'fanfare',
    label: 'شیپور پیروزی (کلاسیک)',
    description: 'آکورد صعودی و پرانرژی برای جشن برد',
  },
  {
    id: 'chime',
    label: 'زنگ طلایی',
    description: 'ملودی زنگوله‌ای شفاف و درخشان',
  },
  {
    id: 'arcade',
    label: 'آرکید رترو',
    description: 'افکت کلاسیک ۸-بیتی عبور از مرحله',
  },
  {
    id: 'royal',
    label: 'تاج پادشاهی',
    description: 'نوای باشکوه و عمیق قهرمانی',
  },
  {
    id: 'silent',
    label: 'بدون صدا',
    description: 'پخش نشدن افکت هنگام برد',
  },
];

export const LOSE_SOUND_PRESETS: SoundEffectPreset<LoseSoundEffectId>[] = [
  {
    id: 'trombone',
    label: 'سقوط کلاسیک',
    description: 'ریتم نزولی کلاسیک باخت',
  },
  {
    id: 'buzz',
    label: 'هشدار کوتاه',
    description: 'دو بوق کوتاه و بم',
  },
  {
    id: 'soft-sigh',
    label: 'نغمه ملایم',
    description: 'صدای آرام و غیرآزاردهنده پایان دست',
  },
  {
    id: 'arcade-over',
    label: 'گیم‌اور رترو',
    description: 'افکت ۸-بیتی اتمام بازی',
  },
  {
    id: 'silent',
    label: 'بدون صدا',
    description: 'پخش نشدن افکت هنگام باخت',
  },
];

export function normalizeWinSoundEffect(
  value: unknown,
  fallback: WinSoundEffectId = DEFAULT_WIN_SOUND_EFFECT
): WinSoundEffectId {
  return WIN_SOUND_PRESETS.some((p) => p.id === value)
    ? (value as WinSoundEffectId)
    : fallback;
}

export function normalizeLoseSoundEffect(
  value: unknown,
  fallback: LoseSoundEffectId = DEFAULT_LOSE_SOUND_EFFECT
): LoseSoundEffectId {
  return LOSE_SOUND_PRESETS.some((p) => p.id === value)
    ? (value as LoseSoundEffectId)
    : fallback;
}

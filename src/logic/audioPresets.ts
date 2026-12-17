export type WinSoundEffectId =
  | 'fanfare'
  | 'chime'
  | 'arcade'
  | 'royal'
  | 'level-up'
  | 'santoor'
  | 'cyber-win'
  | 'silent';

export type LoseSoundEffectId =
  | 'trombone'
  | 'buzz'
  | 'soft-sigh'
  | 'arcade-over'
  | 'gong'
  | 'power-down'
  | 'raindrop'
  | 'silent';

export type UiSoundEffectId =
  | 'classic'
  | 'crystal'
  | 'retro-bit'
  | 'wooden'
  | 'chime-tap'
  | 'silent';

export type AmbientMusicTrackId =
  | 'off'
  | 'lounge-pad'
  | 'neon-synth'
  | 'oasis-harp'
  | 'lofi-drift'
  | 'cosmic-drone';

export interface SoundEffectPreset<T extends string> {
  id: T;
  label: string;
  description: string;
}

export interface AmbientMusicTrack<T extends string = AmbientMusicTrackId> {
  id: T;
  label: string;
  mood: string;
  bpmLabel: string;
}

export const DEFAULT_WIN_SOUND_EFFECT: WinSoundEffectId = 'fanfare';
export const DEFAULT_LOSE_SOUND_EFFECT: LoseSoundEffectId = 'trombone';
export const DEFAULT_UI_SOUND_EFFECT: UiSoundEffectId = 'classic';
export const DEFAULT_AMBIENT_TRACK: AmbientMusicTrackId = 'off';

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
    id: 'level-up',
    label: 'جهش قهرمانی',
    description: 'پاساژ سریع و هیجان‌انگیز لول‌آپ',
  },
  {
    id: 'santoor',
    label: 'نوای سنتور',
    description: 'ملودی زهی شفاف با حال‌وهوای ایرانی',
  },
  {
    id: 'cyber-win',
    label: 'پیروزی نئونی',
    description: 'آکورد سینتی‌سایزر مدرن و فضایی',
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
    id: 'gong',
    label: 'گونگ عمیق',
    description: 'ضربه بم و سنگین پایان نبرد',
  },
  {
    id: 'power-down',
    label: 'افت انرژی',
    description: 'خاموش شدن سریع دستگاه آرکید',
  },
  {
    id: 'raindrop',
    label: 'قطره آرام',
    description: 'دو نت ظریف و سبک بدون استرس',
  },
  {
    id: 'silent',
    label: 'بدون صدا',
    description: 'پخش نشدن افکت هنگام باخت',
  },
];

export const UI_SOUND_PRESETS: SoundEffectPreset<UiSoundEffectId>[] = [
  {
    id: 'classic',
    label: 'پاپ کلاسیک',
    description: 'کلیک استاندارد و متعادل',
  },
  {
    id: 'crystal',
    label: 'کریستال شفاف',
    description: 'تپ ظریف و زلال شیشه‌ای',
  },
  {
    id: 'retro-bit',
    label: 'رترو ۸-بیت',
    description: 'کلیک پیکسلی کنسولی',
  },
  {
    id: 'wooden',
    label: 'تپ چوبی',
    description: 'ضربه نرم مهره چوبی',
  },
  {
    id: 'chime-tap',
    label: 'زنگوله ظریف',
    description: 'نت شاد و کوتاه دکمه‌ها',
  },
  {
    id: 'silent',
    label: 'بی‌صدا',
    description: 'حذف صدای کلیک دکمه‌ها',
  },
];

export const AMBIENT_MUSIC_TRACKS: AmbientMusicTrack[] = [
  {
    id: 'off',
    label: 'خاموش',
    mood: 'بدون موسیقی پس‌زمینه',
    bpmLabel: 'سکوت',
  },
  {
    id: 'lounge-pad',
    label: 'لانژ آرام',
    mood: 'آکوردهای گرم و فضایی برای تمرکز',
    bpmLabel: 'آرام · ۷۰ BPM',
  },
  {
    id: 'neon-synth',
    label: 'آرکید شبانه',
    mood: 'آرپژ مدرن و پرانرژی نئونی',
    bpmLabel: 'ریتمیک · ۱۰۰ BPM',
  },
  {
    id: 'oasis-harp',
    label: 'واحه ایرانی',
    mood: 'نوای ملایم زهی با حال‌وهوای شرقی',
    bpmLabel: 'ملایم · ۷۶ BPM',
  },
  {
    id: 'lofi-drift',
    label: 'لوفای رویایی',
    mood: 'ریتم نرم و دنج برای بازی‌های فکری',
    bpmLabel: 'دنج · ۸۲ BPM',
  },
  {
    id: 'cosmic-drone',
    label: 'فضای کیهانی',
    mood: 'امواج عمیق و آرامش‌بخش کهکشانی',
    bpmLabel: 'مدیتیشن · ۶۰ BPM',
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

export function normalizeUiSoundEffect(
  value: unknown,
  fallback: UiSoundEffectId = DEFAULT_UI_SOUND_EFFECT
): UiSoundEffectId {
  return UI_SOUND_PRESETS.some((p) => p.id === value)
    ? (value as UiSoundEffectId)
    : fallback;
}

export function normalizeAmbientMusicTrack(
  value: unknown,
  fallback: AmbientMusicTrackId = DEFAULT_AMBIENT_TRACK
): AmbientMusicTrackId {
  return AMBIENT_MUSIC_TRACKS.some((t) => t.id === value)
    ? (value as AmbientMusicTrackId)
    : fallback;
}

import type { GameId } from '../data/gamesCatalog';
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
} from './audioPresets';
import {
  createInitialMissionsState,
  type DailyMissionProgress,
} from './dailyMissions';

export interface GameStat {
  played: number;
  wins: number;
  bestScore: number;
}

export interface FriendItem {
  id: string;
  name: string;
  level: number;
  status: 'آنلاین' | 'در حال بازی' | 'آفلاین';
  favoriteGame: string;
  invited?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export interface PlayerState {
  name: string;
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  gems: number;
  dailyRewardClaimed: boolean;
  streakDays: number;
  soundEnabled: boolean;
  sfxVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  winSoundEffect: WinSoundEffectId;
  loseSoundEffect: LoseSoundEffectId;
  uiSoundEffect: UiSoundEffectId;
  ambientTrack: AmbientMusicTrackId;
  animationsEnabled: boolean;
  equippedAvatar: string;
  ownedAvatars: string[];
  ownedStickerPacks: string[];
  missions: DailyMissionProgress;
  stats: Record<GameId, GameStat>;
  friends: FriendItem[];
  notifications: NotificationItem[];
}

export function createInitialPlayerState(): PlayerState {
  return {
    name: 'Mahdi',
    level: 12,
    xp: 340,
    xpToNext: 500,
    coins: 12450,
    gems: 320,
    dailyRewardClaimed: false,
    streakDays: 5,
    soundEnabled: true,
    sfxVolume: 80,
    musicEnabled: true,
    musicVolume: 70,
    winSoundEffect: DEFAULT_WIN_SOUND_EFFECT,
    loseSoundEffect: DEFAULT_LOSE_SOUND_EFFECT,
    uiSoundEffect: DEFAULT_UI_SOUND_EFFECT,
    ambientTrack: DEFAULT_AMBIENT_TRACK,
    animationsEnabled: true,
    equippedAvatar: 'classic-neon',
    ownedAvatars: ['classic-neon'],
    ownedStickerPacks: ['pack-starter'],
    missions: createInitialMissionsState(),
    stats: {
      mafia: { played: 14, wins: 9, bestScore: 420 },
      'word-guess': { played: 22, wins: 17, bestScore: 600 },
      trivia: { played: 18, wins: 13, bestScore: 950 },
      'truth-dare': { played: 9, wins: 9, bestScore: 250 },
      chess: { played: 16, wins: 11, bestScore: 1480 },
      'guess-song': { played: 12, wins: 8, bestScore: 780 },
      hokm: { played: 25, wins: 18, bestScore: 7 },
      backgammon: { played: 11, wins: 7, bestScore: 320 },
      ludo: { played: 4, wins: 2, bestScore: 380 },
      pasoor: { played: 5, wins: 3, bestScore: 18 },
      connect4: { played: 6, wins: 4, bestScore: 420 },
      'esm-famil': { played: 5, wins: 3, bestScore: 165 },
      uno: { played: 0, wins: 0, bestScore: 0 },
      battleship: { played: 0, wins: 0, bestScore: 0 },
      pantomime: { played: 0, wins: 0, bestScore: 0 },
      spy: { played: 0, wins: 0, bestScore: 0 },
      othello: { played: 0, wins: 0, bestScore: 0 },
      'snakes-ladders': { played: 0, wins: 0, bestScore: 0 },
      shelem: { played: 0, wins: 0, bestScore: 0 },
      domino: { played: 0, wins: 0, bestScore: 0 },
      'dots-boxes': { played: 0, wins: 0, bestScore: 0 },
    },
    friends: [
      { id: 'f1', name: 'آرمان', level: 15, status: 'آنلاین', favoriteGame: 'حکم' },
      { id: 'f2', name: 'سارا', level: 11, status: 'در حال بازی', favoriteGame: 'مافیا' },
      { id: 'f3', name: 'کیان', level: 14, status: 'آنلاین', favoriteGame: 'شطرنج' },
      { id: 'f4', name: 'نیلوفر', level: 9, status: 'آفلاین', favoriteGame: 'حدس کلمه' },
      { id: 'f5', name: 'پویا', level: 17, status: 'آنلاین', favoriteGame: 'تخته نرد' },
    ],
    notifications: [
      {
        id: 'n1',
        title: 'جایزه روزانه آماده است!',
        body: 'امروز ۵۰۰ سکه و ۱۵ الماس هدیه ورود متوالی دریافت کنید.',
        time: 'هم‌اکنون',
        read: false,
      },
      {
        id: 'n2',
        title: 'دعوت به بازی حکم',
        body: 'آرمان شما را به میز ۴ نفره حکم دعوت کرده است.',
        time: '۱۲ دقیقه پیش',
        read: false,
      },
      {
        id: 'n3',
        title: 'رکورد جدید در حدس کلمه',
        body: 'رتبه شما در جدول هفتگی به جایگاه ششم صعود کرد.',
        time: '۲ ساعت پیش',
        read: true,
      },
    ],
  };
}

export function applyGameResult(
  state: PlayerState,
  gameId: GameId,
  opts: { won: boolean; score: number; coinsEarned: number; xpEarned: number }
): PlayerState {
  const prevStat = state.stats[gameId] || { played: 0, wins: 0, bestScore: 0 };
  let newXp = state.xp + Math.max(0, opts.xpEarned);
  let newLevel = state.level;
  let newXpToNext = state.xpToNext;

  while (newXp >= newXpToNext) {
    newXp -= newXpToNext;
    newLevel += 1;
    newXpToNext = Math.round(newXpToNext * 1.15);
  }

  return {
    ...state,
    level: newLevel,
    xp: newXp,
    xpToNext: newXpToNext,
    coins: state.coins + Math.max(0, opts.coinsEarned),
    stats: {
      ...state.stats,
      [gameId]: {
        played: prevStat.played + 1,
        wins: prevStat.wins + (opts.won ? 1 : 0),
        bestScore: Math.max(prevStat.bestScore, opts.score),
      },
    },
  };
}

export function claimDailyReward(state: PlayerState): {
  nextState: PlayerState;
  coinsGranted: number;
  gemsGranted: number;
} {
  if (state.dailyRewardClaimed) {
    return { nextState: state, coinsGranted: 0, gemsGranted: 0 };
  }
  const coinsGranted = 500 + state.streakDays * 50;
  const gemsGranted = 15;
  return {
    nextState: {
      ...state,
      coins: state.coins + coinsGranted,
      gems: state.gems + gemsGranted,
      dailyRewardClaimed: true,
      streakDays: state.streakDays + 1,
    },
    coinsGranted,
    gemsGranted,
  };
}

export function spendCoins(state: PlayerState, amount: number): PlayerState | null {
  if (amount < 0 || state.coins < amount) return null;
  return {
    ...state,
    coins: state.coins - amount,
  };
}

export function exchangeGemsForCoins(
  state: PlayerState,
  gemCost: number,
  coinsGain: number
): PlayerState | null {
  if (gemCost <= 0 || state.gems < gemCost) return null;
  return {
    ...state,
    gems: state.gems - gemCost,
    coins: state.coins + coinsGain,
  };
}

export function grantCurrencyReward(
  state: PlayerState,
  coins: number,
  gems: number
): PlayerState {
  return {
    ...state,
    coins: state.coins + Math.max(0, Math.round(coins)),
    gems: state.gems + Math.max(0, Math.round(gems)),
  };
}

export function markAllNotificationsRead(state: PlayerState): PlayerState {
  return {
    ...state,
    notifications: state.notifications.map((n) => ({ ...n, read: true })),
  };
}

export function normalizeVolumePercent(value: unknown, fallback = 80): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function updateAudioSettings(
  state: PlayerState,
  patch: {
    soundEnabled?: boolean;
    sfxVolume?: number;
    musicEnabled?: boolean;
    musicVolume?: number;
    winSoundEffect?: WinSoundEffectId;
    loseSoundEffect?: LoseSoundEffectId;
    uiSoundEffect?: UiSoundEffectId;
    ambientTrack?: AmbientMusicTrackId;
  }
): PlayerState {
  let nextSoundEnabled = state.soundEnabled;
  let nextSfxVolume = normalizeVolumePercent(state.sfxVolume, 80);
  let nextMusicEnabled = state.musicEnabled;
  let nextMusicVolume = normalizeVolumePercent(state.musicVolume, 70);
  let nextWinSound = normalizeWinSoundEffect(state.winSoundEffect);
  let nextLoseSound = normalizeLoseSoundEffect(state.loseSoundEffect);
  let nextUiSound = normalizeUiSoundEffect(state.uiSoundEffect);
  let nextAmbientTrack = normalizeAmbientMusicTrack(state.ambientTrack);

  if (typeof patch.sfxVolume === 'number') {
    nextSfxVolume = normalizeVolumePercent(patch.sfxVolume, nextSfxVolume);
    nextSoundEnabled = nextSfxVolume > 0;
  } else if (typeof patch.soundEnabled === 'boolean') {
    nextSoundEnabled = patch.soundEnabled;
    if (nextSoundEnabled && nextSfxVolume === 0) {
      nextSfxVolume = 80;
    }
  }

  if (typeof patch.musicVolume === 'number') {
    nextMusicVolume = normalizeVolumePercent(patch.musicVolume, nextMusicVolume);
    nextMusicEnabled = nextMusicVolume > 0;
  } else if (typeof patch.musicEnabled === 'boolean') {
    nextMusicEnabled = patch.musicEnabled;
    if (nextMusicEnabled && nextMusicVolume === 0) {
      nextMusicVolume = 70;
    }
  }

  if (patch.winSoundEffect !== undefined) {
    nextWinSound = normalizeWinSoundEffect(patch.winSoundEffect, nextWinSound);
  }

  if (patch.loseSoundEffect !== undefined) {
    nextLoseSound = normalizeLoseSoundEffect(patch.loseSoundEffect, nextLoseSound);
  }

  if (patch.uiSoundEffect !== undefined) {
    nextUiSound = normalizeUiSoundEffect(patch.uiSoundEffect, nextUiSound);
  }

  if (patch.ambientTrack !== undefined) {
    nextAmbientTrack = normalizeAmbientMusicTrack(patch.ambientTrack, nextAmbientTrack);
  }

  return {
    ...state,
    soundEnabled: nextSoundEnabled,
    sfxVolume: nextSfxVolume,
    musicEnabled: nextMusicEnabled,
    musicVolume: nextMusicVolume,
    winSoundEffect: nextWinSound,
    loseSoundEffect: nextLoseSound,
    uiSoundEffect: nextUiSound,
    ambientTrack: nextAmbientTrack,
  };
}


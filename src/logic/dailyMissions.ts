import type { GameId } from '../data/gamesCatalog';

export type MissionTier = 'روزانه' | 'اجتماعی' | 'چالشی' | 'ویژه';

export type MissionActionTarget =
  | { kind: 'game'; gameId: GameId; label: string }
  | { kind: 'games'; label: string }
  | { kind: 'friends'; label: string };

export interface DailyMissionDef {
  id: string;
  title: string;
  description: string;
  tier: MissionTier;
  target: number;
  rewardCoins: number;
  rewardGems: number;
  action: MissionActionTarget;
}

export interface DailyMissionProgress {
  dayKey: string;
  progress: Record<string, number>;
  claimedIds: string[];
  distinctGamesPlayed: GameId[];
  bonusChestClaimed: boolean;
}

export type MissionEvent =
  | { type: 'game_complete'; gameId: GameId; won: boolean }
  | { type: 'sticker_sent' }
  | { type: 'lobby_chat_sent' };

export const DAILY_BONUS_CHEST = {
  requiredClaims: 3,
  rewardCoins: 1000,
  rewardGems: 35,
  title: 'صندوق ویژه قهرمان روز',
  description: 'با دریافت جایزه حداقل ۳ ماموریت روزانه باز می‌شود',
} as const;

export const DAILY_MISSIONS_CATALOG: DailyMissionDef[] = [
  {
    id: 'win_hokm_2',
    title: 'سلطان میز حکم',
    description: 'در ۲ دست بازی حکم پیروز شوید',
    tier: 'چالشی',
    target: 2,
    rewardCoins: 450,
    rewardGems: 12,
    action: { kind: 'game', gameId: 'hokm', label: 'شروع حکم' },
  },
  {
    id: 'send_stickers_5',
    title: 'ستاره چت اتاق آنلاین',
    description: '۵ استیکر در چت اتاق‌های آنلاین ارسال کنید',
    tier: 'اجتماعی',
    target: 5,
    rewardCoins: 300,
    rewardGems: 10,
    action: { kind: 'friends', label: 'ورود به اتاق آنلاین' },
  },
  {
    id: 'win_any_3',
    title: 'قهرمان سه‌گانه روز',
    description: 'در ۳ بازی دلخواه (تک‌نفره یا آنلاین) برنده شوید',
    tier: 'ویژه',
    target: 3,
    rewardCoins: 550,
    rewardGems: 18,
    action: { kind: 'games', label: 'انتخاب بازی' },
  },
  {
    id: 'play_variety_3',
    title: 'کاوشگر بازی‌ها',
    description: 'در ۳ بازی مختلف شرکت کنید',
    tier: 'روزانه',
    target: 3,
    rewardCoins: 350,
    rewardGems: 8,
    action: { kind: 'games', label: 'فهرست بازی‌ها' },
  },
  {
    id: 'win_word_or_esm',
    title: 'استاد کلمات و سرعت',
    description: '۱ پیروزی در اسم و فامیل یا حدس کلمه ثبت کنید',
    tier: 'روزانه',
    target: 1,
    rewardCoins: 250,
    rewardGems: 6,
    action: { kind: 'game', gameId: 'esm-famil', label: 'شروع اسم و فامیل' },
  },
  {
    id: 'lobby_chat_3',
    title: 'میزبان پرانرژی',
    description: '۳ پیام متنی یا صوتی در لابی بازی‌های آنلاین بفرستید',
    tier: 'اجتماعی',
    target: 3,
    rewardCoins: 200,
    rewardGems: 5,
    action: { kind: 'friends', label: 'لابی دوستان' },
  },
  {
    id: 'win_mind_strategy',
    title: 'مغز متفکر',
    description: '۱ برد در شطرنج، اتلو، تخته نرد یا دوز حرفه‌ای کسب کنید',
    tier: 'چالشی',
    target: 1,
    rewardCoins: 400,
    rewardGems: 12,
    action: { kind: 'game', gameId: 'chess', label: 'شروع شطرنج' },
  },
];

export function getTodayDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialMissionsState(dayKey: string = getTodayDayKey()): DailyMissionProgress {
  const progress: Record<string, number> = {};
  for (const mission of DAILY_MISSIONS_CATALOG) {
    progress[mission.id] = 0;
  }
  return {
    dayKey,
    progress,
    claimedIds: [],
    distinctGamesPlayed: [],
    bonusChestClaimed: false,
  };
}

export function ensureCurrentDayMissions(
  raw: Partial<DailyMissionProgress> | undefined,
  dayKey: string = getTodayDayKey()
): DailyMissionProgress {
  if (!raw || raw.dayKey !== dayKey) {
    return createInitialMissionsState(dayKey);
  }
  const normalizedProgress: Record<string, number> = {};
  for (const m of DAILY_MISSIONS_CATALOG) {
    const val = typeof raw.progress?.[m.id] === 'number' ? raw.progress[m.id] : 0;
    normalizedProgress[m.id] = Math.max(0, Math.min(m.target, Math.floor(val)));
  }
  const validIds = new Set(DAILY_MISSIONS_CATALOG.map((m) => m.id));
  const claimedIds = Array.isArray(raw.claimedIds)
    ? Array.from(new Set(raw.claimedIds.filter((id) => validIds.has(id))))
    : [];
  const distinctGamesPlayed = Array.isArray(raw.distinctGamesPlayed)
    ? Array.from(new Set(raw.distinctGamesPlayed))
    : [];
  return {
    dayKey,
    progress: normalizedProgress,
    claimedIds,
    distinctGamesPlayed,
    bonusChestClaimed: Boolean(raw.bonusChestClaimed),
  };
}

export function applyMissionEvent(
  rawState: Partial<DailyMissionProgress> | undefined,
  event: MissionEvent,
  dayKey: string = getTodayDayKey()
): { nextMissions: DailyMissionProgress; newlyCompleted: DailyMissionDef[] } {
  const current = ensureCurrentDayMissions(rawState, dayKey);
  const nextProgress = { ...current.progress };
  let nextDistinct = current.distinctGamesPlayed;

  const increment = (id: string, delta = 1) => {
    const def = DAILY_MISSIONS_CATALOG.find((m) => m.id === id);
    if (!def) return;
    nextProgress[id] = Math.min(def.target, (nextProgress[id] || 0) + delta);
  };

  if (event.type === 'sticker_sent') {
    increment('send_stickers_5', 1);
  } else if (event.type === 'lobby_chat_sent') {
    increment('lobby_chat_3', 1);
  } else if (event.type === 'game_complete') {
    if (!nextDistinct.includes(event.gameId)) {
      nextDistinct = [...nextDistinct, event.gameId];
      nextProgress['play_variety_3'] = Math.min(3, nextDistinct.length);
    }
    if (event.won) {
      increment('win_any_3', 1);
      if (event.gameId === 'hokm') {
        increment('win_hokm_2', 1);
      }
      if (event.gameId === 'esm-famil' || event.gameId === 'word-guess') {
        increment('win_word_or_esm', 1);
      }
      if (
        event.gameId === 'chess' ||
        event.gameId === 'backgammon' ||
        event.gameId === 'connect4' ||
        event.gameId === 'othello' ||
        event.gameId === 'domino' ||
        event.gameId === 'dots-boxes'
      ) {
        increment('win_mind_strategy', 1);
      }
    }
  }

  const newlyCompleted = DAILY_MISSIONS_CATALOG.filter((m) => {
    const prevCount = current.progress[m.id] || 0;
    const nextCount = nextProgress[m.id] || 0;
    return prevCount < m.target && nextCount >= m.target;
  });

  return {
    nextMissions: {
      ...current,
      progress: nextProgress,
      distinctGamesPlayed: nextDistinct,
    },
    newlyCompleted,
  };
}

export function claimMissionById(
  rawState: Partial<DailyMissionProgress> | undefined,
  missionId: string,
  dayKey: string = getTodayDayKey()
): {
  nextMissions: DailyMissionProgress;
  mission?: DailyMissionDef;
  coinsGranted: number;
  gemsGranted: number;
  error?: string;
} {
  const current = ensureCurrentDayMissions(rawState, dayKey);
  const mission = DAILY_MISSIONS_CATALOG.find((m) => m.id === missionId);
  if (!mission) {
    return {
      nextMissions: current,
      coinsGranted: 0,
      gemsGranted: 0,
      error: 'ماموریت مورد نظر پیدا نشد.',
    };
  }
  if (current.claimedIds.includes(missionId)) {
    return {
      nextMissions: current,
      mission,
      coinsGranted: 0,
      gemsGranted: 0,
      error: 'جایزه این ماموریت قبلاً دریافت شده است.',
    };
  }
  const progress = current.progress[missionId] || 0;
  if (progress < mission.target) {
    return {
      nextMissions: current,
      mission,
      coinsGranted: 0,
      gemsGranted: 0,
      error: 'هنوز پیشرفت این ماموریت تکمیل نشده است.',
    };
  }
  return {
    nextMissions: {
      ...current,
      claimedIds: [...current.claimedIds, missionId],
    },
    mission,
    coinsGranted: mission.rewardCoins,
    gemsGranted: mission.rewardGems,
  };
}

export function claimBonusChest(
  rawState: Partial<DailyMissionProgress> | undefined,
  dayKey: string = getTodayDayKey()
): {
  nextMissions: DailyMissionProgress;
  coinsGranted: number;
  gemsGranted: number;
  error?: string;
} {
  const current = ensureCurrentDayMissions(rawState, dayKey);
  if (current.bonusChestClaimed) {
    return {
      nextMissions: current,
      coinsGranted: 0,
      gemsGranted: 0,
      error: 'صندوق ویژه امروز قبلاً باز شده است.',
    };
  }
  if (current.claimedIds.length < DAILY_BONUS_CHEST.requiredClaims) {
    return {
      nextMissions: current,
      coinsGranted: 0,
      gemsGranted: 0,
      error: `ابتدا جایزه حداقل ${DAILY_BONUS_CHEST.requiredClaims} ماموریت را دریافت کنید.`,
    };
  }
  return {
    nextMissions: {
      ...current,
      bonusChestClaimed: true,
    },
    coinsGranted: DAILY_BONUS_CHEST.rewardCoins,
    gemsGranted: DAILY_BONUS_CHEST.rewardGems,
  };
}

export interface MissionViewItem extends DailyMissionDef {
  current: number;
  completed: boolean;
  claimed: boolean;
  percent: number;
}

export function getMissionStatusList(
  rawState: Partial<DailyMissionProgress> | undefined,
  dayKey: string = getTodayDayKey()
): MissionViewItem[] {
  const current = ensureCurrentDayMissions(rawState, dayKey);
  const items = DAILY_MISSIONS_CATALOG.map((m) => {
    const val = Math.min(m.target, current.progress[m.id] || 0);
    const completed = val >= m.target;
    const claimed = current.claimedIds.includes(m.id);
    const percent = Math.round((val / m.target) * 100);
    return {
      ...m,
      current: val,
      completed,
      claimed,
      percent,
    };
  });

  // Sort ready-to-claim first, then active/incomplete, then already claimed
  return items.sort((a, b) => {
    const score = (x: MissionViewItem) => (x.completed && !x.claimed ? 0 : !x.completed ? 1 : 2);
    return score(a) - score(b);
  });
}

export function getClaimableMissionsCount(
  rawState: Partial<DailyMissionProgress> | undefined,
  dayKey: string = getTodayDayKey()
): number {
  const current = ensureCurrentDayMissions(rawState, dayKey);
  const readyMissions = DAILY_MISSIONS_CATALOG.filter(
    (m) => (current.progress[m.id] || 0) >= m.target && !current.claimedIds.includes(m.id)
  ).length;
  const chestReady =
    !current.bonusChestClaimed && current.claimedIds.length >= DAILY_BONUS_CHEST.requiredClaims
      ? 1
      : 0;
  return readyMissions + chestReady;
}

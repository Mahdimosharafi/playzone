import type { GameId } from '../data/gamesCatalog';

export type TournamentId = 'hokm-cup' | 'mind-word-league' | 'party-cards-grandprix';

export interface TournamentPrizeTier {
  rankLabel: string;
  minRank: number;
  maxRank: number;
  coins: number;
  gems: number;
  badgeTitle?: string;
}

export interface TournamentMilestone {
  id: 'starter' | 'top10' | 'podium' | 'champion';
  title: string;
  description: string;
  requiredMaxRank: number | null; // null => just enrolled + >= 1 point
  coins: number;
  gems: number;
}

export interface TournamentDefinition {
  id: TournamentId;
  title: string;
  subtitle: string;
  accentColor: 'amber' | 'cyan' | 'fuchsia';
  gameIds: GameId[];
  prizeTiers: TournamentPrizeTier[];
}

export interface TournamentParticipant {
  name: string;
  level: number;
  points: number;
  wins: number;
  matches: number;
  bestMatchScore: number;
  updatedAt: string;
}

export interface TournamentRecord {
  id: TournamentId;
  weekKey: string;
  participants: TournamentParticipant[];
  claimedMilestones: Record<string, string[]>;
}

export interface PreviousWeekWinnerSummary {
  weekKey: string;
  tournamentId: TournamentId;
  tournamentTitle: string;
  rank: number;
  playerName: string;
  points: number;
  coins: number;
  gems: number;
  claimed: boolean;
}

export interface TournamentDatabase {
  weekKey: string;
  tournaments: Record<TournamentId, TournamentRecord>;
  previousWeekClaims: PreviousWeekWinnerSummary[];
}

export interface EnrichedLeaderboardRow extends TournamentParticipant {
  rank: number;
  projectedCoins: number;
  projectedGems: number;
  projectedBadge?: string;
}

export interface EnrichedTournamentView {
  definition: TournamentDefinition;
  weekKey: string;
  enrolled: boolean;
  playerRank: number | null;
  playerPoints: number;
  playerWins: number;
  playerMatches: number;
  projectedCoins: number;
  projectedGems: number;
  leaderboard: EnrichedLeaderboardRow[];
  claimedMilestoneIds: string[];
  milestones: Array<
    TournamentMilestone & {
      unlocked: boolean;
      claimed: boolean;
    }
  >;
}

export const TOURNAMENT_MILESTONES: readonly TournamentMilestone[] = [
  {
    id: 'starter',
    title: 'شروع رقابت هفتگی',
    description: 'ثبت‌نام و کسب اولین امتیاز مسابقه در این لیگ',
    requiredMaxRank: null,
    coins: 300,
    gems: 10,
  },
  {
    id: 'top10',
    title: 'صعود به ۱۰ نفر برتر',
    description: 'رسیدن به رتبه ۱۰ یا بالاتر در جدول هفتگی',
    requiredMaxRank: 10,
    coins: 800,
    gems: 20,
  },
  {
    id: 'podium',
    title: 'حضور روی سکوی سه‌گانه',
    description: 'کسب جایگاه اول، دوم یا سوم جدول هفتگی',
    requiredMaxRank: 3,
    coins: 2500,
    gems: 50,
  },
  {
    id: 'champion',
    title: 'قهرمان صدر جدول',
    description: 'تصاحب رتبه اول جدول تورنمنت هفتگی',
    requiredMaxRank: 1,
    coins: 5000,
    gems: 100,
  },
];

export const WEEKLY_TOURNAMENTS: readonly TournamentDefinition[] = [
  {
    id: 'hokm-cup',
    title: 'جام هفتگی حکم و ورق',
    subtitle: 'رقابت حرفه‌ای حکم، شلم و پاسور با جوایز طلایی',
    accentColor: 'amber',
    gameIds: ['hokm', 'pasoor', 'shelem'],
    prizeTiers: [
      { rankLabel: 'رتبه اول (قهرمان)', minRank: 1, maxRank: 1, coins: 15000, gems: 120, badgeTitle: 'سلطان حکم' },
      { rankLabel: 'رتبه دوم', minRank: 2, maxRank: 2, coins: 8000, gems: 60, badgeTitle: 'نایب قهرمان' },
      { rankLabel: 'رتبه سوم', minRank: 3, maxRank: 3, coins: 4500, gems: 30, badgeTitle: 'سکونشین' },
      { rankLabel: 'رتبه‌های ۴ تا ۱۰', minRank: 4, maxRank: 10, coins: 1500, gems: 12 },
    ],
  },
  {
    id: 'mind-word-league',
    title: 'لیگ فکری کلمات و استراتژی',
    subtitle: 'شطرنج، دومینو، نقطه‌خط، اتلو و بازی‌های فکری',
    accentColor: 'cyan',
    gameIds: ['chess', 'word-guess', 'trivia', 'esm-famil', 'connect4', 'battleship', 'othello', 'domino', 'dots-boxes'],
    prizeTiers: [
      { rankLabel: 'رتبه اول (قهرمان)', minRank: 1, maxRank: 1, coins: 12000, gems: 100, badgeTitle: 'استاد بزرگ' },
      { rankLabel: 'رتبه دوم', minRank: 2, maxRank: 2, coins: 6500, gems: 50, badgeTitle: 'متفکر برتر' },
      { rankLabel: 'رتبه سوم', minRank: 3, maxRank: 3, coins: 3500, gems: 25, badgeTitle: 'مدعی اصلی' },
      { rankLabel: 'رتبه‌های ۴ تا ۱۰', minRank: 4, maxRank: 10, coins: 1200, gems: 10 },
    ],
  },
  {
    id: 'party-cards-grandprix',
    title: 'گرندپری دورهمی و سرعت',
    subtitle: 'پانتومیم، هفت‌خبیث، مافیا، کی جاسوسه؟، منچ و مار و پله',
    accentColor: 'fuchsia',
    gameIds: ['uno', 'pantomime', 'mafia', 'spy', 'ludo', 'snakes-ladders', 'backgammon', 'guess-song', 'truth-dare'],
    prizeTiers: [
      { rankLabel: 'رتبه اول (قهرمان)', minRank: 1, maxRank: 1, coins: 10000, gems: 85, badgeTitle: 'ستاره جمع' },
      { rankLabel: 'رتبه دوم', minRank: 2, maxRank: 2, coins: 5500, gems: 45, badgeTitle: 'قهرمان دورهمی' },
      { rankLabel: 'رتبه سوم', minRank: 3, maxRank: 3, coins: 3000, gems: 22, badgeTitle: 'برگزیده هفته' },
      { rankLabel: 'رتبه‌های ۴ تا ۱۰', minRank: 4, maxRank: 10, coins: 1000, gems: 8 },
    ],
  },
];

export function getCurrentWeekKey(now: Date = new Date()): string {
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekRemainingLabel(now: Date = new Date()): string {
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours()));
  const dayOfWeek = utc.getUTCDay() || 7; // 1 = Mon .. 7 = Sun
  const daysToEnd = 7 - dayOfWeek;
  const endOfWeek = Date.UTC(
    utc.getUTCFullYear(),
    utc.getUTCMonth(),
    utc.getUTCDate() + daysToEnd + 1,
    0,
    0,
    0
  );
  const diffMs = Math.max(0, endOfWeek - now.getTime());
  const totalHours = Math.floor(diffMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) {
    return `${days.toLocaleString('fa-IR')} روز و ${hours.toLocaleString('fa-IR')} ساعت`;
  }
  return `${Math.max(1, hours).toLocaleString('fa-IR')} ساعت`;
}

export function getTournamentsForGame(gameId: GameId): TournamentDefinition[] {
  return WEEKLY_TOURNAMENTS.filter((t) => t.gameIds.includes(gameId));
}

export function calculateTournamentMatchPoints(opts: { won: boolean; score: number }): number {
  const safeScore = Number.isFinite(opts.score) ? Math.max(0, opts.score) : 0;
  const baseParticipation = 45;
  const winBonus = opts.won ? 160 : 0;
  const scoreBonus = Math.min(140, Math.round(safeScore / 20));
  return baseParticipation + winBonus + scoreBonus;
}

export function getPrizeForRank(
  definition: TournamentDefinition,
  rank: number | null
): { coins: number; gems: number; badge?: string } {
  if (!rank || rank < 1) return { coins: 0, gems: 0 };
  const tier = definition.prizeTiers.find((t) => rank >= t.minRank && rank <= t.maxRank);
  if (!tier) return { coins: 0, gems: 0 };
  return { coins: tier.coins, gems: tier.gems, badge: tier.badgeTitle };
}

export function sortTournamentParticipants(
  participants: readonly TournamentParticipant[]
): TournamentParticipant[] {
  return [...participants].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.bestMatchScore !== a.bestMatchScore) return b.bestMatchScore - a.bestMatchScore;
    return a.name.localeCompare(b.name, 'fa');
  });
}

function buildSeedParticipants(
  tournamentId: TournamentId,
  nowIso: string
): TournamentParticipant[] {
  const offset =
    tournamentId === 'hokm-cup' ? 140 : tournamentId === 'mind-word-league' ? 80 : 0;

  return [
    { name: 'آرمان', level: 16, points: 1180 + offset, wins: 7, matches: 10, bestMatchScore: 920, updatedAt: nowIso },
    { name: 'سارا', level: 15, points: 1020 + offset, wins: 6, matches: 9, bestMatchScore: 840, updatedAt: nowIso },
    { name: 'کیان', level: 14, points: 890 + offset, wins: 5, matches: 8, bestMatchScore: 760, updatedAt: nowIso },
    { name: 'پویا', level: 14, points: 740 + offset, wins: 4, matches: 7, bestMatchScore: 680, updatedAt: nowIso },
    { name: 'Mahdi', level: 12, points: 610 + Math.round(offset / 2), wins: 3, matches: 5, bestMatchScore: 620, updatedAt: nowIso },
    { name: 'نیلوفر', level: 11, points: 510 + offset, wins: 3, matches: 6, bestMatchScore: 540, updatedAt: nowIso },
    { name: 'سینا', level: 10, points: 420 + offset, wins: 2, matches: 5, bestMatchScore: 490, updatedAt: nowIso },
    { name: 'رها', level: 11, points: 340 + offset, wins: 2, matches: 4, bestMatchScore: 430, updatedAt: nowIso },
    { name: 'پارسا', level: 9, points: 260 + offset, wins: 1, matches: 4, bestMatchScore: 380, updatedAt: nowIso },
    { name: 'مریم', level: 9, points: 185 + offset, wins: 1, matches: 3, bestMatchScore: 310, updatedAt: nowIso },
  ];
}

export function createInitialTournamentDatabase(now: Date = new Date()): TournamentDatabase {
  const weekKey = getCurrentWeekKey(now);
  const nowIso = now.toISOString();
  return {
    weekKey,
    tournaments: {
      'hokm-cup': {
        id: 'hokm-cup',
        weekKey,
        participants: buildSeedParticipants('hokm-cup', nowIso),
        claimedMilestones: {},
      },
      'mind-word-league': {
        id: 'mind-word-league',
        weekKey,
        participants: buildSeedParticipants('mind-word-league', nowIso),
        claimedMilestones: {},
      },
      'party-cards-grandprix': {
        id: 'party-cards-grandprix',
        weekKey,
        participants: buildSeedParticipants('party-cards-grandprix', nowIso),
        claimedMilestones: {},
      },
    },
    previousWeekClaims: [],
  };
}

export function ensureCurrentTournamentWeek(
  db: TournamentDatabase | undefined,
  now: Date = new Date()
): TournamentDatabase {
  const currentWeek = getCurrentWeekKey(now);
  if (!db || !db.tournaments) {
    return createInitialTournamentDatabase(now);
  }

  if (db.weekKey === currentWeek) {
    // Ensure all 3 tournaments exist cleanly
    const fresh = createInitialTournamentDatabase(now);
    const mergedTournaments = { ...fresh.tournaments, ...db.tournaments };
    return {
      ...db,
      tournaments: mergedTournaments,
      previousWeekClaims: Array.isArray(db.previousWeekClaims) ? db.previousWeekClaims : [],
    };
  }

  // Week rolled over: snapshot top 10 winners of the ended week for prize claims
  const rolledClaims: PreviousWeekWinnerSummary[] = [...(db.previousWeekClaims || [])];
  for (const def of WEEKLY_TOURNAMENTS) {
    const rec = db.tournaments[def.id];
    if (!rec) continue;
    const sorted = sortTournamentParticipants(rec.participants);
    sorted.slice(0, 10).forEach((participant, idx) => {
      const rank = idx + 1;
      const prize = getPrizeForRank(def, rank);
      if (prize.coins > 0 || prize.gems > 0) {
        rolledClaims.push({
          weekKey: db.weekKey,
          tournamentId: def.id,
          tournamentTitle: def.title,
          rank,
          playerName: participant.name,
          points: participant.points,
          coins: prize.coins,
          gems: prize.gems,
          claimed: false,
        });
      }
    });
  }

  const nextDb = createInitialTournamentDatabase(now);
  nextDb.previousWeekClaims = rolledClaims.slice(-60);
  return nextDb;
}

export function enrollPlayerInTournament(
  db: TournamentDatabase,
  tournamentId: TournamentId,
  playerName: string,
  level: number,
  nowIso: string = new Date().toISOString()
): { nextDb: TournamentDatabase; enrolledNow: boolean } {
  const rec = db.tournaments[tournamentId];
  if (!rec) return { nextDb: db, enrolledNow: false };

  const exists = rec.participants.some(
    (p) => p.name.toLowerCase() === playerName.toLowerCase()
  );
  if (exists) {
    return { nextDb: db, enrolledNow: false };
  }

  const updatedRec: TournamentRecord = {
    ...rec,
    participants: [
      ...rec.participants,
      {
        name: playerName,
        level: Math.max(1, level),
        points: 0,
        wins: 0,
        matches: 0,
        bestMatchScore: 0,
        updatedAt: nowIso,
      },
    ],
  };

  return {
    nextDb: {
      ...db,
      tournaments: {
        ...db.tournaments,
        [tournamentId]: updatedRec,
      },
    },
    enrolledNow: true,
  };
}

export function recordMatchInTournaments(
  db: TournamentDatabase,
  opts: {
    playerName: string;
    level: number;
    gameId: GameId;
    won: boolean;
    score: number;
    nowIso?: string;
  }
): { nextDb: TournamentDatabase; pointsAdded: number; affectedTournamentIds: TournamentId[] } {
  const nowIso = opts.nowIso || new Date().toISOString();
  const matching = getTournamentsForGame(opts.gameId);
  if (matching.length === 0) {
    return { nextDb: db, pointsAdded: 0, affectedTournamentIds: [] };
  }

  const pointsAdded = calculateTournamentMatchPoints({ won: opts.won, score: opts.score });
  const nextTournaments = { ...db.tournaments };
  const affectedTournamentIds: TournamentId[] = [];

  for (const def of matching) {
    const rec = nextTournaments[def.id];
    if (!rec) continue;
    affectedTournamentIds.push(def.id);
    const existingIdx = rec.participants.findIndex(
      (p) => p.name.toLowerCase() === opts.playerName.toLowerCase()
    );
    const nextParticipants = [...rec.participants];

    if (existingIdx >= 0) {
      const curr = nextParticipants[existingIdx];
      nextParticipants[existingIdx] = {
        ...curr,
        level: Math.max(curr.level, opts.level),
        points: curr.points + pointsAdded,
        wins: curr.wins + (opts.won ? 1 : 0),
        matches: curr.matches + 1,
        bestMatchScore: Math.max(curr.bestMatchScore, Math.max(0, Math.round(opts.score))),
        updatedAt: nowIso,
      };
    } else {
      nextParticipants.push({
        name: opts.playerName,
        level: Math.max(1, opts.level),
        points: pointsAdded,
        wins: opts.won ? 1 : 0,
        matches: 1,
        bestMatchScore: Math.max(0, Math.round(opts.score)),
        updatedAt: nowIso,
      });
    }

    nextTournaments[def.id] = {
      ...rec,
      participants: nextParticipants,
    };
  }

  return {
    nextDb: {
      ...db,
      tournaments: nextTournaments,
    },
    pointsAdded,
    affectedTournamentIds,
  };
}

export function buildTournamentView(
  db: TournamentDatabase,
  tournamentId: TournamentId,
  playerName: string
): EnrichedTournamentView {
  const def = WEEKLY_TOURNAMENTS.find((t) => t.id === tournamentId) || WEEKLY_TOURNAMENTS[0];
  const rec = db.tournaments[def.id];
  const sorted = sortTournamentParticipants(rec?.participants || []);

  const leaderboard: EnrichedLeaderboardRow[] = sorted.map((p, idx) => {
    const rank = idx + 1;
    const prize = getPrizeForRank(def, rank);
    return {
      ...p,
      rank,
      projectedCoins: prize.coins,
      projectedGems: prize.gems,
      projectedBadge: prize.badge,
    };
  });

  const playerEntry = leaderboard.find(
    (row) => row.name.toLowerCase() === playerName.toLowerCase()
  );
  const enrolled = Boolean(playerEntry);
  const playerRank = playerEntry ? playerEntry.rank : null;
  const playerPoints = playerEntry ? playerEntry.points : 0;
  const claimedIds = rec?.claimedMilestones?.[playerName.toLowerCase()] || [];

  const milestones = TOURNAMENT_MILESTONES.map((m) => {
    const unlocked =
      enrolled &&
      playerPoints > 0 &&
      (m.requiredMaxRank === null || (playerRank !== null && playerRank <= m.requiredMaxRank));
    return {
      ...m,
      unlocked,
      claimed: claimedIds.includes(m.id),
    };
  });

  return {
    definition: def,
    weekKey: db.weekKey,
    enrolled,
    playerRank,
    playerPoints,
    playerWins: playerEntry?.wins || 0,
    playerMatches: playerEntry?.matches || 0,
    projectedCoins: playerEntry?.projectedCoins || 0,
    projectedGems: playerEntry?.projectedGems || 0,
    leaderboard,
    claimedMilestoneIds: claimedIds,
    milestones,
  };
}

export function claimTournamentMilestoneReward(
  db: TournamentDatabase,
  tournamentId: TournamentId,
  playerName: string,
  milestoneId: string
): {
  nextDb: TournamentDatabase;
  coinsGranted: number;
  gemsGranted: number;
  error?: string;
} {
  const view = buildTournamentView(db, tournamentId, playerName);
  const target = view.milestones.find((m) => m.id === milestoneId);
  if (!target) {
    return { nextDb: db, coinsGranted: 0, gemsGranted: 0, error: 'جایزه مورد نظر یافت نشد.' };
  }
  if (!target.unlocked) {
    return { nextDb: db, coinsGranted: 0, gemsGranted: 0, error: 'هنوز به رتبه مورد نیاز این جایزه نرسیده‌اید.' };
  }
  if (target.claimed) {
    return { nextDb: db, coinsGranted: 0, gemsGranted: 0, error: 'این جایزه قبلاً دریافت شده است.' };
  }

  const key = playerName.toLowerCase();
  const rec = db.tournaments[tournamentId];
  const prevClaimed = rec.claimedMilestones[key] || [];
  const nextRec: TournamentRecord = {
    ...rec,
    claimedMilestones: {
      ...rec.claimedMilestones,
      [key]: [...prevClaimed, milestoneId],
    },
  };

  return {
    nextDb: {
      ...db,
      tournaments: {
        ...db.tournaments,
        [tournamentId]: nextRec,
      },
    },
    coinsGranted: target.coins,
    gemsGranted: target.gems,
  };
}

export function claimPreviousWeekTournamentReward(
  db: TournamentDatabase,
  tournamentId: TournamentId,
  weekKey: string,
  playerName: string
): {
  nextDb: TournamentDatabase;
  coinsGranted: number;
  gemsGranted: number;
  error?: string;
} {
  const idx = db.previousWeekClaims.findIndex(
    (c) =>
      c.tournamentId === tournamentId &&
      c.weekKey === weekKey &&
      c.playerName.toLowerCase() === playerName.toLowerCase()
  );
  if (idx < 0) {
    return { nextDb: db, coinsGranted: 0, gemsGranted: 0, error: 'جایزه پایان هفته برای شما ثبت نشده است.' };
  }
  const target = db.previousWeekClaims[idx];
  if (target.claimed) {
    return { nextDb: db, coinsGranted: 0, gemsGranted: 0, error: 'جایزه این هفته قبلاً دریافت شده است.' };
  }

  const nextClaims = [...db.previousWeekClaims];
  nextClaims[idx] = { ...target, claimed: true };

  return {
    nextDb: {
      ...db,
      previousWeekClaims: nextClaims,
    },
    coinsGranted: target.coins,
    gemsGranted: target.gems,
  };
}

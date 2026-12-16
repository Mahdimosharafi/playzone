export type MafiaRole = 'پدرخوانده (مافیا)' | 'مافیای ساده' | 'دکتر' | 'کارآگاه' | 'شهروند';

export interface MafiaSeatPlayer {
  id: number;
  name: string;
  role: MafiaRole;
  isMafia: boolean;
  isHuman: boolean;
  alive: boolean;
}

export interface MafiaDebateLine {
  speaker: string;
  text: string;
  targetName?: string;
}

const BOT_DEFAULT_NAMES = ['آرمان', 'سارا', 'کیان', 'پویا', 'نیلوفر'];

export function buildMafiaSeatRoles(count: number): MafiaRole[] {
  const base: MafiaRole[] = [
    'پدرخوانده (مافیا)',
    'مافیای ساده',
    'دکتر',
    'کارآگاه',
    'شهروند',
    'شهروند',
  ];
  while (base.length < count) {
    base.push(base.length === 7 ? 'مافیای ساده' : 'شهروند');
  }
  return base.slice(0, count).sort(() => Math.random() - 0.5);
}

export function buildSoloMafiaSeats(humanName = 'شما'): MafiaSeatPlayer[] {
  const roles = buildMafiaSeatRoles(6);
  const seats: MafiaSeatPlayer[] = [
    {
      id: 0,
      name: humanName,
      role: roles[0],
      isMafia: roles[0].includes('مافیا'),
      isHuman: true,
      alive: true,
    },
  ];

  for (let i = 0; i < 5; i++) {
    seats.push({
      id: i + 1,
      name: BOT_DEFAULT_NAMES[i],
      role: roles[i + 1],
      isMafia: roles[i + 1].includes('مافیا'),
      isHuman: false,
      alive: true,
    });
  }
  return seats;
}

export function evaluateMafiaWinner(players: Pick<MafiaSeatPlayer, 'alive' | 'isMafia'>[]): 'city' | 'mafia' | null {
  const aliveMafia = players.filter((p) => p.alive && p.isMafia).length;
  const aliveCity = players.filter((p) => p.alive && !p.isMafia).length;
  if (aliveMafia === 0) return 'city';
  if (aliveMafia >= aliveCity) return 'mafia';
  return null;
}

export function generateTacticalMafiaDebate(
  players: MafiaSeatPlayer[],
  accusedName?: string
): MafiaDebateLine[] {
  const aliveBots = players.filter((p) => p.alive && !p.isHuman);
  if (aliveBots.length === 0) return [];

  const shuffledBots = [...aliveBots].sort(() => Math.random() - 0.5).slice(0, 3);
  return shuffledBots.map((bot) => {
    const others = players.filter((p) => p.alive && p.id !== bot.id);
    const nonMafiaOthers = others.filter((o) => !o.isMafia);
    const mafiaOthers = others.filter((o) => o.isMafia);

    let target = others[Math.floor(Math.random() * others.length)];
    if (bot.isMafia && nonMafiaOthers.length > 0) {
      target = nonMafiaOthers[Math.floor(Math.random() * nonMafiaOthers.length)];
    } else if (bot.role === 'کارآگاه' && mafiaOthers.length > 0 && Math.random() < 0.72) {
      target = mafiaOthers[Math.floor(Math.random() * mafiaOthers.length)];
    }

    const focusName =
      accusedName && accusedName !== bot.name && (bot.isMafia || target.name === accusedName)
        ? accusedName
        : target.name;

    const lines = bot.isMafia
      ? [
          `من مطمئنم ${focusName} داره نقش بازی می‌کنه، خیلی مرموزه!`,
          `بیایید حواسمون رو بدیم به ${focusName}، دیشب رفتارش عادی نبود.`,
          `من شهروندم؛ به نظرم ${focusName} داره فضا رو گمراه می‌کنه!`,
        ]
      : [
          `با توجه به گزارش صبح، ${focusName} مشکوک‌ترین نفر میزه!`,
          `حس ششمم میگه ${focusName} عضو مافیاست؛ نظر بقیه چیه؟`,
          `من به ${focusName} رأی می‌دم مگر اینکه دفاع منطقی بکنه!`,
        ];

    return {
      speaker: bot.name,
      text: lines[Math.floor(Math.random() * lines.length)],
      targetName: focusName,
    };
  });
}

export function resolveMafiaDayVote(
  players: MafiaSeatPlayer[],
  humanTargetId: number | null
): { nextPlayers: MafiaSeatPlayer[]; eliminated: MafiaSeatPlayer | null; tally: Record<number, number> } {
  const tally: Record<number, number> = {};
  if (humanTargetId !== null) {
    tally[humanTargetId] = 1;
  }

  const aliveBots = players.filter((p) => p.alive && !p.isHuman);
  for (const bot of aliveBots) {
    const candidates = players.filter((p) => p.alive && p.id !== bot.id);
    if (candidates.length === 0) continue;
    const pool = bot.isMafia ? candidates.filter((c) => !c.isMafia) : candidates;
    const pickList = pool.length > 0 ? pool : candidates;
    const chosen = pickList[Math.floor(Math.random() * pickList.length)];
    tally[chosen.id] = (tally[chosen.id] || 0) + 1;
  }

  const sortedIds = Object.keys(tally)
    .map(Number)
    .sort((a, b) => tally[b] - tally[a]);

  if (sortedIds.length === 0) {
    return { nextPlayers: players, eliminated: null, tally };
  }
  if (sortedIds.length > 1 && tally[sortedIds[0]] === tally[sortedIds[1]]) {
    return { nextPlayers: players, eliminated: null, tally };
  }

  const eliminatedId = sortedIds[0];
  const eliminated = players.find((p) => p.id === eliminatedId) || null;
  const nextPlayers = players.map((p) => (p.id === eliminatedId ? { ...p, alive: false } : p));
  return { nextPlayers, eliminated, tally };
}

export function resolveMafiaNight(
  players: MafiaSeatPlayer[],
  humanActorTargetId: number | null
): {
  nextPlayers: MafiaSeatPlayer[];
  shotPlayer: MafiaSeatPlayer | null;
  saved: boolean;
  detectiveResult: { name: string; isMafia: boolean } | null;
  report: string;
} {
  const human = players.find((p) => p.isHuman);
  const aliveNonMafia = players.filter((p) => p.alive && !p.isMafia);
  const aliveAll = players.filter((p) => p.alive);

  let mafiaTargetId =
    aliveNonMafia.length > 0
      ? aliveNonMafia[Math.floor(Math.random() * aliveNonMafia.length)].id
      : aliveAll[0]?.id ?? -1;

  if (human?.alive && human.isMafia && humanActorTargetId !== null) {
    mafiaTargetId = humanActorTargetId;
  }

  const doctorAlive = players.some((p) => p.alive && p.role === 'دکتر');
  let doctorSaveId: number | null = null;
  if (doctorAlive) {
    if (human?.alive && human.role === 'دکتر' && humanActorTargetId !== null) {
      doctorSaveId = humanActorTargetId;
    } else if (aliveAll.length > 0) {
      doctorSaveId = aliveAll[Math.floor(Math.random() * aliveAll.length)].id;
    }
  }

  let detectiveResult: { name: string; isMafia: boolean } | null = null;
  if (human?.alive && human.role === 'کارآگاه' && humanActorTargetId !== null) {
    const checked = players.find((p) => p.id === humanActorTargetId);
    if (checked) {
      detectiveResult = { name: checked.name, isMafia: checked.isMafia };
    }
  }

  const saved = mafiaTargetId !== -1 && mafiaTargetId === doctorSaveId;
  const shotPlayer = players.find((p) => p.id === mafiaTargetId) || null;
  const nextPlayers = players.map((p) => (!saved && p.id === mafiaTargetId ? { ...p, alive: false } : p));

  const report =
    !shotPlayer || saved
      ? 'دیشب صدای شلیک آمد اما دکتر به‌موقع جان شهروند را نجات داد!'
      : `متأسفانه دیشب ${shotPlayer.name} هدف مافیا قرار گرفت و از بازی حذف شد.`;

  return {
    nextPlayers,
    shotPlayer,
    saved,
    detectiveResult,
    report,
  };
}

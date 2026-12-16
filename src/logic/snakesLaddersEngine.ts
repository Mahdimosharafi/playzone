export interface BoardJumpLink {
  from: number;
  to: number;
  kind: 'ladder' | 'snake';
  label: string;
  color: string;
}

export interface SnakesLaddersSeat {
  id: number;
  name: string;
  isBot: boolean;
  colorHex: string;
  colorName: string;
  position: number; // 1 to 100
  sixStreak: number;
}

export interface SnakesLaddersState {
  seats: SnakesLaddersSeat[];
  turn: number;
  lastDie: number | null;
  awaitingRoll: boolean;
  winnerSeat: number | null;
  lastEvent: {
    seq: number;
    seatId?: number;
    playerName: string;
    die: number;
    from: number;
    landed: number;
    finalPos: number;
    jump?: BoardJumpLink;
    bonusTurn: boolean;
    bounced: boolean;
    text: string;
  } | null;
  history: string[];
}

export interface MoveAnimationFrame {
  tile: number;
  phase: 'step' | 'jump-pause' | 'jump';
  waitMs: number;
}

export const STEP_HOP_MS = 260;
export const JUMP_PAUSE_MS = 380;
export const JUMP_GLIDE_MS = 700;

export function buildSnakesLaddersMoveFrames(event: {
  from: number;
  landed: number;
  finalPos: number;
  jump?: BoardJumpLink;
  bounced: boolean;
}): MoveAnimationFrame[] {
  if (event.bounced || event.landed <= event.from) {
    return [];
  }
  const frames: MoveAnimationFrame[] = [];
  for (let tile = event.from + 1; tile <= event.landed; tile++) {
    frames.push({
      tile,
      phase: 'step',
      waitMs: STEP_HOP_MS,
    });
  }
  if (event.jump && event.finalPos !== event.landed) {
    frames.push({
      tile: event.landed,
      phase: 'jump-pause',
      waitMs: JUMP_PAUSE_MS,
    });
    frames.push({
      tile: event.finalPos,
      phase: 'jump',
      waitMs: JUMP_GLIDE_MS,
    });
  }
  return frames;
}

export const SNAKES_LADDERS_LINKS: readonly BoardJumpLink[] = [
  // Ladders (climb up)
  { from: 4, to: 25, kind: 'ladder', label: 'نردبان زرین', color: '#10b981' },
  { from: 13, to: 46, kind: 'ladder', label: 'جهش سبز', color: '#34d399' },
  { from: 33, to: 49, kind: 'ladder', label: 'میان‌بر میانی', color: '#06b6d4' },
  { from: 42, to: 63, kind: 'ladder', label: 'پل پیروزی', color: '#22d3ee' },
  { from: 50, to: 69, kind: 'ladder', label: 'پله الماسی', color: '#14b8a6' },
  { from: 62, to: 81, kind: 'ladder', label: 'صعود سریع', color: '#38bdf8' },
  { from: 74, to: 92, kind: 'ladder', label: 'نردبان قهرمانی', color: '#f59e0b' },

  // Snakes (slide down)
  { from: 27, to: 5, kind: 'snake', label: 'مار خشمگین', color: '#f43f5e' },
  { from: 40, to: 3, kind: 'snake', label: 'افعی کبود', color: '#a855f7' },
  { from: 43, to: 18, kind: 'snake', label: 'مار بیابانی', color: '#fb923c' },
  { from: 54, to: 31, kind: 'snake', label: 'مار یاقوتی', color: '#e11d48' },
  { from: 66, to: 45, kind: 'snake', label: 'کبری مکار', color: '#ec4899' },
  { from: 89, to: 53, kind: 'snake', label: 'اژدهای بنفش', color: '#8b5cf6' },
  { from: 98, to: 79, kind: 'snake', label: 'مار دروازه ۱۰۰', color: '#ef4444' },
];

export const SEAT_PALETTE = [
  { hex: '#ef4444', name: 'قرمز' },
  { hex: '#3b82f6', name: 'آبی' },
  { hex: '#10b981', name: 'سبز' },
  { hex: '#f59e0b', name: 'طلایی' },
] as const;

export function getJumpAtTile(tile: number): BoardJumpLink | undefined {
  return SNAKES_LADDERS_LINKS.find((l) => l.from === tile);
}

/**
 * Returns 0-based grid coordinates (row 0 = top row 91..100, row 9 = bottom row 1..10)
 * matching classic zig-zag (boustrophedon) Snakes & Ladders boards.
 */
export function tileToBoardCoord(tile: number): { rowFromTop: number; colFromLeft: number } {
  const clamped = Math.max(1, Math.min(100, tile));
  const rowFromBottom = Math.floor((clamped - 1) / 10);
  const posInRow = (clamped - 1) % 10;
  const colFromLeft = rowFromBottom % 2 === 0 ? posInRow : 9 - posInRow;
  const rowFromTop = 9 - rowFromBottom;
  return { rowFromTop, colFromLeft };
}

export function buildSnakesLaddersGrid(): number[][] {
  const grid: number[][] = [];
  for (let rowFromTop = 0; rowFromTop < 10; rowFromTop++) {
    const rowFromBottom = 9 - rowFromTop;
    const base = rowFromBottom * 10;
    const row: number[] = [];
    for (let col = 0; col < 10; col++) {
      const tile = rowFromBottom % 2 === 0 ? base + col + 1 : base + (10 - col);
      row.push(tile);
    }
    grid.push(row);
  }
  return grid;
}

export function createInitialSnakesLaddersState(
  seatConfigs?: Array<{ name: string; isBot: boolean }>
): SnakesLaddersState {
  const defaults: Array<{ name: string; isBot: boolean }> = seatConfigs && seatConfigs.length >= 2
    ? seatConfigs.slice(0, 4)
    : [
        { name: 'شما', isBot: false },
        { name: 'ربات آرمان', isBot: true },
        { name: 'ربات سارا', isBot: true },
        { name: 'ربات کیان', isBot: true },
      ];

  const seats: SnakesLaddersSeat[] = defaults.map((cfg, idx) => ({
    id: idx,
    name: cfg.name,
    isBot: cfg.isBot,
    colorHex: SEAT_PALETTE[idx % SEAT_PALETTE.length].hex,
    colorName: SEAT_PALETTE[idx % SEAT_PALETTE.length].name,
    position: 1,
    sixStreak: 0,
  }));

  return {
    seats,
    turn: 0,
    lastDie: null,
    awaitingRoll: true,
    winnerSeat: null,
    lastEvent: null,
    history: [`بازی مار و پله آغاز شد! نوبت ${seats[0].name} برای ریختن تاس است.`],
  };
}

export function rollSnakesLaddersDie(forcedDie?: number): number {
  if (typeof forcedDie === 'number' && forcedDie >= 1 && forcedDie <= 6) {
    return Math.floor(forcedDie);
  }
  return Math.floor(Math.random() * 6) + 1;
}

export function applySnakesLaddersRoll(
  state: SnakesLaddersState,
  forcedDie?: number
): SnakesLaddersState {
  if (state.winnerSeat !== null) return state;
  const seat = state.seats[state.turn];
  if (!seat) return state;

  const die = rollSnakesLaddersDie(forcedDie);
  const from = seat.position;
  const candidate = from + die;
  let bounced = false;
  let landed = candidate;
  let finalPos = candidate;
  let jump: BoardJumpLink | undefined;

  if (candidate > 100) {
    bounced = true;
    landed = from;
    finalPos = from;
  } else {
    jump = getJumpAtTile(landed);
    if (jump) {
      finalPos = jump.to;
    }
  }

  const nextSeats = state.seats.map((s, idx) =>
    idx === state.turn
      ? {
          ...s,
          position: finalPos,
          sixStreak: die === 6 && !bounced ? s.sixStreak + 1 : 0,
        }
      : s
  );

  const wonNow = finalPos === 100;
  const bonusTurn = !wonNow && die === 6 && seat.sixStreak < 2;
  const nextTurn = wonNow ? state.turn : bonusTurn ? state.turn : (state.turn + 1) % state.seats.length;

  let text = '';
  if (wonNow) {
    text = `🏆 ${seat.name} با تاس ${die} دقیقاً به خانه ۱۰۰ رسید و قهرمان شد!`;
  } else if (bounced) {
    text = `${seat.name} تاس ${die} آورد ولی برای رسیدن به ۱۰۰ نیاز به عدد ${100 - from} دارد.`;
  } else if (jump?.kind === 'ladder') {
    text = `🪜 ${seat.name} تاس ${die} آورد و با ${jump.label} از خانه ${landed} به ${finalPos} صعود کرد!`;
  } else if (jump?.kind === 'snake') {
    text = `🐍 امان! ${seat.name} روی خانه ${landed} با ${jump.label} روبرو شد و به ${finalPos} سقوط کرد!`;
  } else {
    text = `${seat.name} تاس ${die} آورد و به خانه ${finalPos} رفت${bonusTurn ? ' (جایزه تاس ۶!)' : '.'}`;
  }

  const nextSeq = (state.lastEvent?.seq || 0) + 1;

  return {
    seats: nextSeats,
    turn: nextTurn,
    lastDie: die,
    awaitingRoll: !wonNow,
    winnerSeat: wonNow ? state.turn : null,
    lastEvent: {
      seq: nextSeq,
      seatId: state.turn,
      playerName: seat.name,
      die,
      from,
      landed,
      finalPos,
      jump,
      bonusTurn,
      bounced,
      text,
    },
    history: [text, ...state.history].slice(0, 10),
  };
}

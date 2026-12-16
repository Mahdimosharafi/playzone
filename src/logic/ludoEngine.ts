export type LudoColor = 'r' | 'g' | 'y' | 'b';

export const LUDO_COLORS: LudoColor[] = ['r', 'g', 'y', 'b'];

export const LUDO_COLOR_INFO: Record<
  LudoColor,
  { name: string; hex: string; lightHex: string; startOffset: number }
> = {
  r: { name: 'قرمز', hex: '#ef4444', lightHex: '#fca5a5', startOffset: 0 },
  g: { name: 'سبز', hex: '#10b981', lightHex: '#6ee7b7', startOffset: 13 },
  y: { name: 'زرد', hex: '#f59e0b', lightHex: '#fcd34d', startOffset: 26 },
  b: { name: 'آبی', hex: '#3b82f6', lightHex: '#93c5fd', startOffset: 39 },
};

// 8 classic safe squares on the 52-cell main ring (each color's start + star checkpoints)
export const LUDO_SAFE_RING_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

// Token progress values:
// -1 = in yard (needs 6 to enter at progress 0)
// 0..50 = steps along the 52-cell outer ring
// 51..55 = 5 colored home-stretch cells
// 56 = reached home center!
export type LudoTokens = Record<LudoColor, [number, number, number, number]>;

export interface LudoMoveOption {
  tokenIndex: number;
  fromProgress: number;
  toProgress: number;
  entersBoard: boolean;
  finishesHome: boolean;
  captured: Array<{ color: LudoColor; tokenIndex: number }>;
  landsOnSafe: boolean;
}

export function createInitialLudoTokens(): LudoTokens {
  return {
    r: [-1, -1, -1, -1],
    g: [-1, -1, -1, -1],
    y: [-1, -1, -1, -1],
    b: [-1, -1, -1, -1],
  };
}

export function rollLudoDie(rng: () => number = Math.random): number {
  return Math.floor(rng() * 6) + 1;
}

export function getRingIndex(color: LudoColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO_COLOR_INFO[color].startOffset + progress) % 52;
}

export function getLegalLudoMoves(
  tokens: LudoTokens,
  color: LudoColor,
  die: number
): LudoMoveOption[] {
  const myTokens = tokens[color];
  const options: LudoMoveOption[] = [];

  for (let i = 0; i < 4; i++) {
    const p = myTokens[i];
    if (p === 56) continue;

    if (p === -1) {
      if (die === 6) {
        const ringIdx = getRingIndex(color, 0)!;
        options.push({
          tokenIndex: i,
          fromProgress: -1,
          toProgress: 0,
          entersBoard: true,
          finishesHome: false,
          captured: findCapturesAtRing(tokens, color, ringIdx),
          landsOnSafe: true,
        });
      }
      continue;
    }

    const next = p + die;
    if (next > 56) continue;

    const ringIdx = getRingIndex(color, next);
    const captured = ringIdx !== null ? findCapturesAtRing(tokens, color, ringIdx) : [];

    options.push({
      tokenIndex: i,
      fromProgress: p,
      toProgress: next,
      entersBoard: false,
      finishesHome: next === 56,
      captured,
      landsOnSafe:
        next >= 51 || (ringIdx !== null && LUDO_SAFE_RING_INDICES.has(ringIdx)),
    });
  }

  return options;
}

function findCapturesAtRing(
  tokens: LudoTokens,
  moverColor: LudoColor,
  ringIdx: number
): Array<{ color: LudoColor; tokenIndex: number }> {
  if (LUDO_SAFE_RING_INDICES.has(ringIdx)) return [];
  const hits: Array<{ color: LudoColor; tokenIndex: number }> = [];

  for (const otherColor of LUDO_COLORS) {
    if (otherColor === moverColor) continue;
    const list = tokens[otherColor];
    // Count how many of that opponent sit on this square (2+ stacked opponent tokens form a safe block)
    const sittingIndices: number[] = [];
    for (let idx = 0; idx < 4; idx++) {
      if (getRingIndex(otherColor, list[idx]) === ringIdx) {
        sittingIndices.push(idx);
      }
    }
    if (sittingIndices.length === 1) {
      hits.push({ color: otherColor, tokenIndex: sittingIndices[0] });
    }
  }
  return hits;
}

export function applyLudoMove(
  tokens: LudoTokens,
  color: LudoColor,
  move: LudoMoveOption
): {
  nextTokens: LudoTokens;
  bonusTurn: boolean;
  colorWon: boolean;
} {
  const nextTokens: LudoTokens = {
    r: [...tokens.r] as [number, number, number, number],
    g: [...tokens.g] as [number, number, number, number],
    y: [...tokens.y] as [number, number, number, number],
    b: [...tokens.b] as [number, number, number, number],
  };

  nextTokens[color][move.tokenIndex] = move.toProgress;
  for (const cap of move.captured) {
    nextTokens[cap.color][cap.tokenIndex] = -1;
  }

  const colorWon = nextTokens[color].every((p) => p === 56);
  const bonusTurn = !colorWon && (move.captured.length > 0 || move.finishesHome || move.entersBoard);

  return { nextTokens, bonusTurn, colorWon };
}

export function pickBestLudoMove(
  tokens: LudoTokens,
  color: LudoColor,
  die: number
): LudoMoveOption | null {
  const options = getLegalLudoMoves(tokens, color, die);
  if (options.length === 0) return null;

  let best = options[0];
  let bestScore = -Infinity;

  for (const opt of options) {
    let score = 0;
    if (opt.finishesHome) score += 120;
    if (opt.captured.length > 0) score += 105;
    if (opt.entersBoard) score += 85;
    if (opt.toProgress >= 51 && opt.fromProgress < 51) score += 65;
    if (opt.landsOnSafe) score += 26;

    // Penalize leaving a safe square unless escaping/capturing
    const fromRing = getRingIndex(color, opt.fromProgress);
    if (fromRing !== null && LUDO_SAFE_RING_INDICES.has(fromRing) && !opt.landsOnSafe && opt.captured.length === 0) {
      score -= 14;
    }

    // Prefer advancing tokens already further along
    score += Math.max(0, opt.toProgress) * 0.45;

    if (score > bestScore) {
      bestScore = score;
      best = opt;
    }
  }

  return best;
}

// 15x15 visual grid coordinates for the 52 outer ring cells + 4 home stretches
// Yards: Red bottom-left, Green top-left, Yellow top-right, Blue bottom-right
// Clockwise ring starting from Red's entry at (row=13, col=6)
export const LUDO_RING_COORDS: Array<[number, number]> = [
  // 0..4: UP on col 6 (Red start = 0 at [13,6])
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // 5..10: LEFT on row 8
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // 11..12: UP on col 0
  [7, 0], [6, 0],
  // 13..17: RIGHT on row 6 (Green start = 13 at [6,1])
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // 18..23: UP on col 6
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // 24..25: RIGHT on row 0
  [0, 7], [0, 8],
  // 26..30: DOWN on col 8 (Yellow start = 26 at [1,8])
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // 31..36: RIGHT on row 6
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // 37..38: DOWN on col 14
  [7, 14], [8, 14],
  // 39..43: LEFT on row 8 (Blue start = 39 at [8,13])
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // 44..49: DOWN on col 8
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // 50..51: LEFT on row 14
  [14, 7], [14, 6],
];

export const LUDO_HOME_STRETCH_COORDS: Record<LudoColor, Array<[number, number]>> = {
  r: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  g: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  y: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  b: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

export const LUDO_YARD_COORDS: Record<LudoColor, Array<[number, number]>> = {
  r: [[10.5, 1.5], [10.5, 3.5], [12.5, 1.5], [12.5, 3.5]],
  g: [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]],
  y: [[1.5, 10.5], [1.5, 12.5], [3.5, 10.5], [3.5, 12.5]],
  b: [[10.5, 10.5], [10.5, 12.5], [12.5, 10.5], [12.5, 12.5]],
};

export const LUDO_HOME_FINISH_COORDS: Record<LudoColor, [number, number]> = {
  r: [7.9, 7],
  g: [7, 6.1],
  y: [6.1, 7],
  b: [7, 7.9],
};

export function getLudoTokenGridPos(
  color: LudoColor,
  tokenIndex: number,
  progress: number
): [number, number] {
  if (progress < 0) return LUDO_YARD_COORDS[color][tokenIndex];
  if (progress <= 50) {
    const ringIdx = getRingIndex(color, progress)!;
    return LUDO_RING_COORDS[ringIdx];
  }
  if (progress <= 55) {
    return LUDO_HOME_STRETCH_COORDS[color][progress - 51];
  }
  return LUDO_HOME_FINISH_COORDS[color];
}

// Positive counts = Player 1 (White, moves 0 -> 23 and bears off at >= 24)
// Negative counts = Bot/Player 2 (Black, moves 23 -> 0 and bears off at <= -1)

export interface BackgammonState {
  points: number[]; // length 24
  barWhite: number;
  barBlack: number;
  offWhite: number;
  offBlack: number;
}

export interface BackgammonMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
}

export function createInitialBackgammonState(): BackgammonState {
  const points = new Array(24).fill(0);
  // White (positive) moves 0 -> 23
  points[0] = 2;
  points[11] = 5;
  points[16] = 3;
  points[18] = 5;
  // Black (negative) moves 23 -> 0
  points[23] = -2;
  points[12] = -5;
  points[7] = -3;
  points[5] = -5;

  return {
    points,
    barWhite: 0,
    barBlack: 0,
    offWhite: 0,
    offBlack: 0,
  };
}

export function rollBackgammonDice(rng: () => number = Math.random): number[] {
  const d1 = Math.floor(rng() * 6) + 1;
  const d2 = Math.floor(rng() * 6) + 1;
  if (d1 === d2) return [d1, d1, d1, d1];
  return [d1, d2];
}

export function canWhiteBearOff(state: BackgammonState): boolean {
  if (state.barWhite > 0) return false;
  for (let i = 0; i < 18; i++) {
    if (state.points[i] > 0) return false;
  }
  return true;
}

export function canBlackBearOff(state: BackgammonState): boolean {
  if (state.barBlack > 0) return false;
  for (let i = 6; i < 24; i++) {
    if (state.points[i] < 0) return false;
  }
  return true;
}

export function getLegalBackgammonMoves(
  state: BackgammonState,
  player: 'w' | 'b',
  dice: number[]
): BackgammonMove[] {
  const uniqueDice = Array.from(new Set(dice));
  const moves: BackgammonMove[] = [];

  if (player === 'w') {
    if (state.barWhite > 0) {
      for (const die of uniqueDice) {
        const target = die - 1;
        if (state.points[target] >= -1) {
          moves.push({ from: 'bar', to: target, die });
        }
      }
      return moves;
    }

    const bearOffReady = canWhiteBearOff(state);
    for (let i = 0; i < 24; i++) {
      if (state.points[i] <= 0) continue;
      for (const die of uniqueDice) {
        const target = i + die;
        if (target < 24) {
          if (state.points[target] >= -1) {
            moves.push({ from: i, to: target, die });
          }
        } else if (bearOffReady) {
          if (target === 24) {
            moves.push({ from: i, to: 'off', die });
          } else {
            const hasBehind = state.points.slice(18, i).some((v) => v > 0);
            if (!hasBehind) {
              moves.push({ from: i, to: 'off', die });
            }
          }
        }
      }
    }
  } else {
    if (state.barBlack > 0) {
      for (const die of uniqueDice) {
        const target = 24 - die;
        if (state.points[target] <= 1) {
          moves.push({ from: 'bar', to: target, die });
        }
      }
      return moves;
    }

    const bearOffReady = canBlackBearOff(state);
    for (let i = 23; i >= 0; i--) {
      if (state.points[i] >= 0) continue;
      for (const die of uniqueDice) {
        const target = i - die;
        if (target >= 0) {
          if (state.points[target] <= 1) {
            moves.push({ from: i, to: target, die });
          }
        } else if (bearOffReady) {
          if (target === -1) {
            moves.push({ from: i, to: 'off', die });
          } else {
            const hasBehind = state.points.slice(i + 1, 6).some((v) => v < 0);
            if (!hasBehind) {
              moves.push({ from: i, to: 'off', die });
            }
          }
        }
      }
    }
  }

  return moves;
}

export function applyBackgammonMove(
  state: BackgammonState,
  player: 'w' | 'b',
  move: BackgammonMove
): BackgammonState {
  const next: BackgammonState = {
    ...state,
    points: [...state.points],
  };

  if (player === 'w') {
    if (move.from === 'bar') {
      next.barWhite -= 1;
    } else {
      next.points[move.from] -= 1;
    }

    if (move.to === 'off') {
      next.offWhite += 1;
    } else {
      if (next.points[move.to] === -1) {
        next.points[move.to] = 1;
        next.barBlack += 1;
      } else {
        next.points[move.to] += 1;
      }
    }
  } else {
    if (move.from === 'bar') {
      next.barBlack -= 1;
    } else {
      next.points[move.from] += 1;
    }

    if (move.to === 'off') {
      next.offBlack += 1;
    } else {
      if (next.points[move.to] === 1) {
        next.points[move.to] = -1;
        next.barWhite += 1;
      } else {
        next.points[move.to] -= 1;
      }
    }
  }

  return next;
}

export function computeBackgammonPipCount(state: BackgammonState): { white: number; black: number } {
  let white = state.barWhite * 25;
  let black = state.barBlack * 25;
  for (let i = 0; i < 24; i++) {
    const val = state.points[i];
    if (val > 0) white += val * (24 - i);
    else if (val < 0) black += Math.abs(val) * (i + 1);
  }
  return { white, black };
}

export function evaluateBackgammonForBlack(state: BackgammonState): number {
  const pips = computeBackgammonPipCount(state);
  let score = (pips.white - pips.black) * 1.4;
  score += state.offBlack * 48;
  score += state.barWhite * 38;
  score -= state.barBlack * 45;

  let consecutiveMade = 0;
  for (let i = 0; i < 24; i++) {
    const val = state.points[i];
    if (val <= -2) {
      // Safe anchor / made point
      consecutiveMade += 1;
      score += 16 + (i < 6 ? 12 : 0) + consecutiveMade * 5;
    } else {
      consecutiveMade = 0;
      if (val === -1) {
        // Exposed blot: check if any white checker threatens behind (lower indices)
        const whiteThreat = state.points.slice(Math.max(0, i - 6), i).some((w) => w > 0) || state.barWhite > 0;
        score -= whiteThreat ? 26 : 8;
      }
    }
  }
  return score;
}

function consumeSingleDie(die: number, list: number[]): number[] {
  const idx = list.indexOf(die);
  if (idx === -1) return list;
  return [...list.slice(0, idx), ...list.slice(idx + 1)];
}

export function pickBotBackgammonTurn(state: BackgammonState, dice: number[]): BackgammonMove[] {
  let bestSeq: BackgammonMove[] = [];
  let bestScore = -Infinity;
  let maxMovesUsed = 0;

  function search(curState: BackgammonState, remDice: number[], seq: BackgammonMove[]) {
    if (remDice.length === 0 || curState.offBlack >= 15) {
      const score = evaluateBackgammonForBlack(curState);
      if (seq.length > maxMovesUsed || (seq.length === maxMovesUsed && score > bestScore)) {
        maxMovesUsed = seq.length;
        bestScore = score;
        bestSeq = seq;
      }
      return;
    }

    const moves = getLegalBackgammonMoves(curState, 'b', remDice);
    if (moves.length === 0) {
      const score = evaluateBackgammonForBlack(curState);
      if (seq.length > maxMovesUsed || (seq.length === maxMovesUsed && score > bestScore)) {
        maxMovesUsed = seq.length;
        bestScore = score;
        bestSeq = seq;
      }
      return;
    }

    // Cap branching factor for doubles [d,d,d,d] while exploring top strategic candidates
    const branchLimit = remDice.length >= 3 ? 6 : 12;
    const ordered = [...moves].sort((a, b) => {
      const aPri = (a.to === 'off' ? 4 : 0) + (a.to !== 'off' && curState.points[a.to] === 1 ? 3 : 0) + (a.to !== 'off' && curState.points[a.to] === -1 ? 2 : 0);
      const bPri = (b.to === 'off' ? 4 : 0) + (b.to !== 'off' && curState.points[b.to] === 1 ? 3 : 0) + (b.to !== 'off' && curState.points[b.to] === -1 ? 2 : 0);
      return bPri - aPri;
    }).slice(0, branchLimit);

    for (const move of ordered) {
      const nextState = applyBackgammonMove(curState, 'b', move);
      const nextDice = consumeSingleDie(move.die, remDice);
      search(nextState, nextDice, [...seq, move]);
    }
  }

  search(state, dice, []);
  return bestSeq;
}

export function pickBotBackgammonMove(
  state: BackgammonState,
  dice: number[]
): BackgammonMove | null {
  const turnPlan = pickBotBackgammonTurn(state, dice);
  return turnPlan[0] || null;
}

export const BACKGAMMON_MATCH_TARGET = 5;

export interface BackgammonRoundResolution {
  winner: 'w' | 'b';
  pointsAwarded: 1 | 2;
  isMars: boolean;
  nextWhiteMatchScore: number;
  nextBlackMatchScore: number;
  matchWinner: 'w' | 'b' | null;
}

export function resolveBackgammonRound(
  state: BackgammonState,
  currentWhiteMatch: number,
  currentBlackMatch: number,
  targetScore: number = BACKGAMMON_MATCH_TARGET
): BackgammonRoundResolution | null {
  if (state.offWhite < 15 && state.offBlack < 15) {
    return null;
  }

  const winner: 'w' | 'b' = state.offWhite >= 15 ? 'w' : 'b';
  const loserOff = winner === 'w' ? state.offBlack : state.offWhite;
  const isMars = loserOff === 0;
  const pointsAwarded: 1 | 2 = isMars ? 2 : 1;

  const nextWhiteMatchScore =
    winner === 'w' ? currentWhiteMatch + pointsAwarded : currentWhiteMatch;
  const nextBlackMatchScore =
    winner === 'b' ? currentBlackMatch + pointsAwarded : currentBlackMatch;

  const matchWinner: 'w' | 'b' | null =
    nextWhiteMatchScore >= targetScore
      ? 'w'
      : nextBlackMatchScore >= targetScore
      ? 'b'
      : null;

  return {
    winner,
    pointsAwarded,
    isMars,
    nextWhiteMatchScore,
    nextBlackMatchScore,
    matchWinner,
  };
}


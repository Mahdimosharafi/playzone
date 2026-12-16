export interface DominoTile {
  id: string;
  a: number;
  b: number;
}

export interface PlacedDomino extends DominoTile {
  leftVal: number;
  rightVal: number;
}

export interface DominoSeat {
  id: number;
  name: string;
  isBot: boolean;
  hand: DominoTile[];
  score: number;
}

export type DominoPhase = 'playing' | 'round-end' | 'match-end';

export interface DominoState {
  seats: DominoSeat[];
  turn: number;
  phase: DominoPhase;
  chain: PlacedDomino[];
  leftEnd: number | null;
  rightEnd: number | null;
  boneyard: DominoTile[];
  consecutivePasses: number;
  roundNumber: number;
  targetScore: number;
  roundWinnerSeat: number | null;
  winnerSeat: number | null;
  lastAction: string;
  history: string[];
}

export type DominoSide = 'left' | 'right';

export function createDominoSet(): DominoTile[] {
  const tiles: DominoTile[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      tiles.push({ id: `d-${a}-${b}`, a, b });
    }
  }
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  return tiles;
}

export function tilePipSum(tile: Pick<DominoTile, 'a' | 'b'>): number {
  return tile.a + tile.b;
}

export function handPipSum(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + t.a + t.b, 0);
}

export function getDominoFitSides(
  tile: DominoTile,
  leftEnd: number | null,
  rightEnd: number | null
): DominoSide[] {
  if (leftEnd === null || rightEnd === null) {
    return ['right'];
  }
  const sides: DominoSide[] = [];
  if (tile.a === leftEnd || tile.b === leftEnd) sides.push('left');
  if (tile.a === rightEnd || tile.b === rightEnd) sides.push('right');
  return sides;
}

export function getPlayableDominoMoves(
  hand: DominoTile[],
  leftEnd: number | null,
  rightEnd: number | null
): Array<{ tile: DominoTile; sides: DominoSide[] }> {
  const moves: Array<{ tile: DominoTile; sides: DominoSide[] }> = [];
  for (const tile of hand) {
    const sides = getDominoFitSides(tile, leftEnd, rightEnd);
    if (sides.length > 0) {
      moves.push({ tile, sides });
    }
  }
  return moves;
}

function dealDominoRound(seatCount: number): { hands: DominoTile[][]; boneyard: DominoTile[] } {
  const set = createDominoSet();
  const perPlayer = seatCount >= 3 ? 5 : 7;
  const hands: DominoTile[][] = [];
  let cursor = 0;
  for (let i = 0; i < seatCount; i++) {
    hands.push(set.slice(cursor, cursor + perPlayer));
    cursor += perPlayer;
  }
  return {
    hands,
    boneyard: set.slice(cursor),
  };
}

export function createInitialDominoState(
  seatConfigs?: Array<{ name: string; isBot: boolean }>,
  targetScore = 50
): DominoState {
  const configs: Array<{ name: string; isBot: boolean }> =
    seatConfigs && seatConfigs.length >= 2
      ? seatConfigs.slice(0, 4)
      : [
          { name: 'شما', isBot: false },
          { name: 'ربات سارا', isBot: true },
        ];

  const { hands, boneyard } = dealDominoRound(configs.length);
  const seats: DominoSeat[] = configs.map((cfg, idx) => ({
    id: idx,
    name: cfg.name,
    isBot: cfg.isBot,
    hand: hands[idx],
    score: 0,
  }));

  const msg = `دور ۱ دومینو آغاز شد! نوبت ${seats[0].name} برای گذاشتن اولین مهره است.`;
  return {
    seats,
    turn: 0,
    phase: 'playing',
    chain: [],
    leftEnd: null,
    rightEnd: null,
    boneyard,
    consecutivePasses: 0,
    roundNumber: 1,
    targetScore,
    roundWinnerSeat: null,
    winnerSeat: null,
    lastAction: msg,
    history: [msg],
  };
}

export function startNextDominoRound(state: DominoState): DominoState {
  if (state.phase === 'match-end') return state;
  const { hands, boneyard } = dealDominoRound(state.seats.length);
  const nextRound = state.roundNumber + 1;
  const starter =
    typeof state.roundWinnerSeat === 'number' ? state.roundWinnerSeat : (state.roundNumber % state.seats.length);
  const seats = state.seats.map((s, idx) => ({
    ...s,
    hand: hands[idx],
  }));
  const msg = `دور ${nextRound.toLocaleString('fa-IR')} دومینو آغاز شد! نوبت ${seats[starter].name} است.`;
  return {
    ...state,
    seats,
    turn: starter,
    phase: 'playing',
    chain: [],
    leftEnd: null,
    rightEnd: null,
    boneyard,
    consecutivePasses: 0,
    roundNumber: nextRound,
    roundWinnerSeat: null,
    lastAction: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

function finalizeDominoRound(
  state: DominoState,
  seats: DominoSeat[],
  chain: PlacedDomino[],
  leftEnd: number | null,
  rightEnd: number | null,
  winnerIdx: number,
  reasonLabel: string
): DominoState {
  const earned = seats.reduce(
    (sum, s, idx) => (idx === winnerIdx ? sum : sum + handPipSum(s.hand)),
    0
  );
  const nextSeats = seats.map((s, idx) =>
    idx === winnerIdx ? { ...s, score: s.score + earned } : s
  );
  const wonMatch = nextSeats[winnerIdx].score >= state.targetScore;
  const winnerName = nextSeats[winnerIdx].name;
  const msg = wonMatch
    ? `🏆 ${winnerName} با ${nextSeats[winnerIdx].score.toLocaleString('fa-IR')} امتیاز قهرمان دومینو شد!`
    : `${reasonLabel} ${winnerName} برنده دور شد (+${earned.toLocaleString('fa-IR')} امتیاز).`;

  return {
    ...state,
    seats: nextSeats,
    phase: wonMatch ? 'match-end' : 'round-end',
    chain,
    leftEnd,
    rightEnd,
    consecutivePasses: 0,
    roundWinnerSeat: winnerIdx,
    winnerSeat: wonMatch ? winnerIdx : null,
    lastAction: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

export function applyDominoPlay(
  state: DominoState,
  seatIdx: number,
  tileId: string,
  side: DominoSide
): DominoState {
  if (state.phase !== 'playing' || state.turn !== seatIdx) return state;
  const seat = state.seats[seatIdx];
  if (!seat) return state;

  const tile = seat.hand.find((t) => t.id === tileId);
  if (!tile) return state;

  const validSides = getDominoFitSides(tile, state.leftEnd, state.rightEnd);
  if (!validSides.includes(side)) return state;

  let nextChain: PlacedDomino[];
  let nextLeft = state.leftEnd;
  let nextRight = state.rightEnd;

  if (state.chain.length === 0 || state.leftEnd === null || state.rightEnd === null) {
    const placed: PlacedDomino = { ...tile, leftVal: tile.a, rightVal: tile.b };
    nextChain = [placed];
    nextLeft = placed.leftVal;
    nextRight = placed.rightVal;
  } else if (side === 'left') {
    const newLeft = tile.a === state.leftEnd ? tile.b : tile.a;
    const placed: PlacedDomino = { ...tile, leftVal: newLeft, rightVal: state.leftEnd };
    nextChain = [placed, ...state.chain];
    nextLeft = newLeft;
  } else {
    const newRight = tile.a === state.rightEnd ? tile.b : tile.a;
    const placed: PlacedDomino = { ...tile, leftVal: state.rightEnd, rightVal: newRight };
    nextChain = [...state.chain, placed];
    nextRight = newRight;
  }

  const nextSeats = state.seats.map((s, idx) =>
    idx === seatIdx ? { ...s, hand: s.hand.filter((t) => t.id !== tileId) } : s
  );

  if (nextSeats[seatIdx].hand.length === 0) {
    return finalizeDominoRound(
      state,
      nextSeats,
      nextChain,
      nextLeft,
      nextRight,
      seatIdx,
      'دومینو!'
    );
  }

  const nextTurn = (seatIdx + 1) % nextSeats.length;
  const msg = `${seat.name} مهره [${tile.a}·${tile.b}] را گذاشت.`;
  return {
    ...state,
    seats: nextSeats,
    turn: nextTurn,
    chain: nextChain,
    leftEnd: nextLeft,
    rightEnd: nextRight,
    consecutivePasses: 0,
    lastAction: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

export function applyDominoDraw(state: DominoState, seatIdx: number): DominoState {
  if (state.phase !== 'playing' || state.turn !== seatIdx || state.boneyard.length === 0) {
    return state;
  }
  const seat = state.seats[seatIdx];
  if (!seat) return state;

  const playable = getPlayableDominoMoves(seat.hand, state.leftEnd, state.rightEnd);
  if (playable.length > 0) return state;

  const drawn = state.boneyard[0];
  const nextBoneyard = state.boneyard.slice(1);
  const nextSeats = state.seats.map((s, idx) =>
    idx === seatIdx ? { ...s, hand: [...s.hand, drawn] } : s
  );
  const msg = `${seat.name} یک مهره از بانک برداشت.`;
  return {
    ...state,
    seats: nextSeats,
    boneyard: nextBoneyard,
    lastAction: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

export function applyDominoPass(state: DominoState, seatIdx: number): DominoState {
  if (state.phase !== 'playing' || state.turn !== seatIdx) return state;
  const seat = state.seats[seatIdx];
  if (!seat) return state;
  if (state.boneyard.length > 0) return state;
  if (getPlayableDominoMoves(seat.hand, state.leftEnd, state.rightEnd).length > 0) return state;

  const nextPasses = state.consecutivePasses + 1;
  if (nextPasses >= state.seats.length) {
    let bestIdx = 0;
    let lowestPips = handPipSum(state.seats[0].hand);
    for (let i = 1; i < state.seats.length; i++) {
      const p = handPipSum(state.seats[i].hand);
      if (p < lowestPips) {
        lowestPips = p;
        bestIdx = i;
      }
    }
    return finalizeDominoRound(
      state,
      state.seats,
      state.chain,
      state.leftEnd,
      state.rightEnd,
      bestIdx,
      'بازی قفل شد!'
    );
  }

  const nextTurn = (seatIdx + 1) % state.seats.length;
  const msg = `${seat.name} مهره همخوان نداشت و نوبت را پاس داد.`;
  return {
    ...state,
    turn: nextTurn,
    consecutivePasses: nextPasses,
    lastAction: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

export function pickDominoBotAction(
  state: DominoState,
  seatIdx: number
):
  | { type: 'play'; tileId: string; side: DominoSide }
  | { type: 'draw' }
  | { type: 'pass' } {
  const seat = state.seats[seatIdx];
  if (!seat) return { type: 'pass' };

  const moves = getPlayableDominoMoves(seat.hand, state.leftEnd, state.rightEnd);
  if (moves.length > 0) {
    // Prefer double tiles or highest pip sum tiles to shed heavy pips early
    const sorted = [...moves].sort((m1, m2) => {
      const d1 = m1.tile.a === m1.tile.b ? 3 : 0;
      const d2 = m2.tile.a === m2.tile.b ? 3 : 0;
      return tilePipSum(m2.tile) + d2 - (tilePipSum(m1.tile) + d1);
    });
    const best = sorted[0];
    return { type: 'play', tileId: best.tile.id, side: best.sides[0] };
  }

  if (state.boneyard.length > 0) return { type: 'draw' };
  return { type: 'pass' };
}

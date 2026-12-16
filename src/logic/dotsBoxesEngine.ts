export type DotsLineOrientation = 'h' | 'v';

export interface DotsBoxesMove {
  orientation: DotsLineOrientation;
  r: number;
  c: number;
}

export interface DotsBoxesState {
  rows: number; // number of box rows (5 => 6x5 horizontal lines)
  cols: number; // number of box cols (5 => 5x6 vertical lines)
  hLines: boolean[][];
  vLines: boolean[][];
  boxes: (0 | 1 | null)[][];
  scores: [number, number];
  turn: 0 | 1;
  lastLine: (DotsBoxesMove & { player: 0 | 1; claimedCount: number }) | null;
  winner: 0 | 1 | 'draw' | null;
  moveCount: number;
}

export const DOTS_BOXES_ROWS = 5;
export const DOTS_BOXES_COLS = 5;

function createMatrix<T>(rows: number, cols: number, fill: T): T[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
}

export function createInitialDotsBoxesState(
  rows = DOTS_BOXES_ROWS,
  cols = DOTS_BOXES_COLS
): DotsBoxesState {
  return {
    rows,
    cols,
    hLines: createMatrix(rows + 1, cols, false),
    vLines: createMatrix(rows, cols + 1, false),
    boxes: createMatrix<0 | 1 | null>(rows, cols, null),
    scores: [0, 0],
    turn: 0,
    lastLine: null,
    winner: null,
    moveCount: 0,
  };
}

export function countBoxSides(state: DotsBoxesState, r: number, c: number): number {
  if (r < 0 || r >= state.rows || c < 0 || c >= state.cols) return 0;
  let sides = 0;
  if (state.hLines[r][c]) sides++;
  if (state.hLines[r + 1][c]) sides++;
  if (state.vLines[r][c]) sides++;
  if (state.vLines[r][c + 1]) sides++;
  return sides;
}

export function getAvailableDotsBoxesMoves(state: DotsBoxesState): DotsBoxesMove[] {
  const moves: DotsBoxesMove[] = [];
  for (let r = 0; r <= state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      if (!state.hLines[r][c]) moves.push({ orientation: 'h', r, c });
    }
  }
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c <= state.cols; c++) {
      if (!state.vLines[r][c]) moves.push({ orientation: 'v', r, c });
    }
  }
  return moves;
}

function getAdjacentBoxes(
  state: DotsBoxesState,
  move: DotsBoxesMove
): Array<{ r: number; c: number }> {
  const adj: Array<{ r: number; c: number }> = [];
  if (move.orientation === 'h') {
    if (move.r > 0) adj.push({ r: move.r - 1, c: move.c });
    if (move.r < state.rows) adj.push({ r: move.r, c: move.c });
  } else {
    if (move.c > 0) adj.push({ r: move.r, c: move.c - 1 });
    if (move.c < state.cols) adj.push({ r: move.r, c: move.c });
  }
  return adj;
}

export function applyDotsBoxesMove(
  state: DotsBoxesState,
  move: DotsBoxesMove
): { state: DotsBoxesState; valid: boolean; claimedCount: number; bonusTurn: boolean } {
  if (state.winner !== null) {
    return { state, valid: false, claimedCount: 0, bonusTurn: false };
  }

  if (move.orientation === 'h') {
    if (
      move.r < 0 ||
      move.r > state.rows ||
      move.c < 0 ||
      move.c >= state.cols ||
      state.hLines[move.r][move.c]
    ) {
      return { state, valid: false, claimedCount: 0, bonusTurn: false };
    }
  } else {
    if (
      move.r < 0 ||
      move.r >= state.rows ||
      move.c < 0 ||
      move.c > state.cols ||
      state.vLines[move.r][move.c]
    ) {
      return { state, valid: false, claimedCount: 0, bonusTurn: false };
    }
  }

  const nextH = state.hLines.map((row) => [...row]);
  const nextV = state.vLines.map((row) => [...row]);
  const nextBoxes = state.boxes.map((row) => [...row]);

  if (move.orientation === 'h') nextH[move.r][move.c] = true;
  else nextV[move.r][move.c] = true;

  const tempState: DotsBoxesState = {
    ...state,
    hLines: nextH,
    vLines: nextV,
    boxes: nextBoxes,
  };

  let claimedCount = 0;
  for (const box of getAdjacentBoxes(tempState, move)) {
    if (nextBoxes[box.r][box.c] === null && countBoxSides(tempState, box.r, box.c) === 4) {
      nextBoxes[box.r][box.c] = state.turn;
      claimedCount++;
    }
  }

  const nextScores: [number, number] = [...state.scores] as [number, number];
  nextScores[state.turn] += claimedCount;

  const totalBoxes = state.rows * state.cols;
  const totalClaimed = nextScores[0] + nextScores[1];
  let winner: 0 | 1 | 'draw' | null = null;
  if (totalClaimed >= totalBoxes) {
    winner =
      nextScores[0] > nextScores[1] ? 0 : nextScores[1] > nextScores[0] ? 1 : 'draw';
  }

  const bonusTurn = claimedCount > 0 && winner === null;
  const nextTurn: 0 | 1 =
    winner !== null || bonusTurn ? state.turn : state.turn === 0 ? 1 : 0;

  return {
    valid: true,
    claimedCount,
    bonusTurn,
    state: {
      ...state,
      hLines: nextH,
      vLines: nextV,
      boxes: nextBoxes,
      scores: nextScores,
      turn: nextTurn,
      lastLine: { ...move, player: state.turn, claimedCount },
      winner,
      moveCount: state.moveCount + 1,
    },
  };
}

function estimateGiveawayChain(state: DotsBoxesState, firstMove: DotsBoxesMove): number {
  let sim = applyDotsBoxesMove(state, firstMove).state;
  const giveawayPlayer = sim.turn;
  let conceded = 0;

  for (let guard = 0; guard < state.rows * state.cols; guard++) {
    if (sim.winner !== null || sim.turn !== giveawayPlayer) break;
    const moves = getAvailableDotsBoxesMoves(sim);
    const capture = moves.find((m) =>
      getAdjacentBoxes(sim, m).some(
        (b) => sim.boxes[b.r][b.c] === null && countBoxSides(sim, b.r, b.c) === 3
      )
    );
    if (!capture) break;
    const res = applyDotsBoxesMove(sim, capture);
    conceded += res.claimedCount;
    sim = res.state;
  }
  return conceded;
}

export function pickBestDotsBoxesMove(
  state: DotsBoxesState,
  difficulty: 'normal' | 'hard' = 'hard'
): DotsBoxesMove | null {
  const moves = getAvailableDotsBoxesMoves(state);
  if (moves.length === 0) return null;

  // 1. Always take an immediate box capture (prefer double-box captures!)
  const capturingMoves = moves
    .map((move) => {
      const gained = getAdjacentBoxes(state, move).filter(
        (b) => state.boxes[b.r][b.c] === null && countBoxSides(state, b.r, b.c) === 3
      ).length;
      return { move, gained };
    })
    .filter((entry) => entry.gained > 0)
    .sort((a, b) => b.gained - a.gained);

  if (capturingMoves.length > 0) {
    return capturingMoves[0].move;
  }

  // 2. Prefer safe moves that do not create any 3-sided giveaway boxes
  const safeMoves = moves.filter((move) =>
    getAdjacentBoxes(state, move).every(
      (b) => countBoxSides(state, b.r, b.c) < 2
    )
  );

  if (safeMoves.length > 0) {
    return safeMoves[Math.floor(Math.random() * safeMoves.length)];
  }

  if (difficulty === 'normal') {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // 3. Endgame sacrifice: give away the shortest chain!
  let bestMove = moves[0];
  let minGiveaway = Infinity;
  for (const move of moves) {
    const giveaway = estimateGiveawayChain(state, move);
    if (giveaway < minGiveaway) {
      minGiveaway = giveaway;
      bestMove = move;
    }
  }
  return bestMove;
}

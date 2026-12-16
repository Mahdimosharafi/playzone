export type OthelloDisc = 'B' | 'W';
export type OthelloCell = OthelloDisc | null;
export type OthelloBoard = OthelloCell[][];
export type OthelloDifficulty = 'easy' | 'medium' | 'hard';

export interface OthelloMove {
  row: number;
  col: number;
  flips: Array<[number, number]>;
}

export interface OthelloMatchState {
  board: OthelloBoard;
  turn: OthelloDisc;
  lastMove: { row: number; col: number; flipped: Array<[number, number]> } | null;
  winner: OthelloDisc | 'draw' | null;
  passNotice: string | null;
  moveCount: number;
}

export const OTHELLO_SIZE = 8;

const DIRECTIONS: Array<[number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const POSITIONAL_WEIGHTS: number[][] = [
  [120, -25, 20, 10, 10, 20, -25, 120],
  [-25, -45, -5, -5, -5, -5, -45, -25],
  [20, -5, 14, 4, 4, 14, -5, 20],
  [10, -5, 4, 2, 2, 4, -5, 10],
  [10, -5, 4, 2, 2, 4, -5, 10],
  [20, -5, 14, 4, 4, 14, -5, 20],
  [-25, -45, -5, -5, -5, -5, -45, -25],
  [120, -25, 20, 10, 10, 20, -25, 120],
];

export function oppositeDisc(disc: OthelloDisc): OthelloDisc {
  return disc === 'B' ? 'W' : 'B';
}

export function createInitialOthelloBoard(): OthelloBoard {
  const board: OthelloBoard = Array.from({ length: OTHELLO_SIZE }, () =>
    Array<OthelloCell>(OTHELLO_SIZE).fill(null)
  );
  board[3][3] = 'W';
  board[3][4] = 'B';
  board[4][3] = 'B';
  board[4][4] = 'W';
  return board;
}

export function createInitialOthelloState(): OthelloMatchState {
  return {
    board: createInitialOthelloBoard(),
    turn: 'B',
    lastMove: null,
    winner: null,
    passNotice: null,
    moveCount: 0,
  };
}

export function countOthelloDiscs(board: OthelloBoard): { black: number; white: number; empty: number } {
  let black = 0;
  let white = 0;
  let empty = 0;
  for (let r = 0; r < OTHELLO_SIZE; r++) {
    for (let c = 0; c < OTHELLO_SIZE; c++) {
      const cell = board[r][c];
      if (cell === 'B') black++;
      else if (cell === 'W') white++;
      else empty++;
    }
  }
  return { black, white, empty };
}

export function getFlipsForMove(
  board: OthelloBoard,
  disc: OthelloDisc,
  row: number,
  col: number
): Array<[number, number]> {
  if (
    row < 0 ||
    row >= OTHELLO_SIZE ||
    col < 0 ||
    col >= OTHELLO_SIZE ||
    board[row][col] !== null
  ) {
    return [];
  }

  const enemy = oppositeDisc(disc);
  const allFlips: Array<[number, number]> = [];

  for (const [dr, dc] of DIRECTIONS) {
    const line: Array<[number, number]> = [];
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < OTHELLO_SIZE && c >= 0 && c < OTHELLO_SIZE && board[r][c] === enemy) {
      line.push([r, c]);
      r += dr;
      c += dc;
    }
    if (
      line.length > 0 &&
      r >= 0 &&
      r < OTHELLO_SIZE &&
      c >= 0 &&
      c < OTHELLO_SIZE &&
      board[r][c] === disc
    ) {
      allFlips.push(...line);
    }
  }

  return allFlips;
}

export function getLegalOthelloMoves(board: OthelloBoard, disc: OthelloDisc): OthelloMove[] {
  const moves: OthelloMove[] = [];
  for (let r = 0; r < OTHELLO_SIZE; r++) {
    for (let c = 0; c < OTHELLO_SIZE; c++) {
      const flips = getFlipsForMove(board, disc, r, c);
      if (flips.length > 0) {
        moves.push({ row: r, col: c, flips });
      }
    }
  }
  return moves;
}

export function applyOthelloMove(
  state: OthelloMatchState,
  row: number,
  col: number
): { nextState: OthelloMatchState; error?: string; skippedTurn?: OthelloDisc } {
  if (state.winner !== null) {
    return { nextState: state, error: 'بازی اتلو به پایان رسیده است.' };
  }

  const flips = getFlipsForMove(state.board, state.turn, row, col);
  if (flips.length === 0) {
    return { nextState: state, error: 'این خانه حرکت مجاز نیست؛ باید حداقل یک مهره حریف محاصره شود.' };
  }

  const nextBoard: OthelloBoard = state.board.map((r) => [...r]);
  nextBoard[row][col] = state.turn;
  for (const [fr, fc] of flips) {
    nextBoard[fr][fc] = state.turn;
  }

  const enemy = oppositeDisc(state.turn);
  const enemyMoves = getLegalOthelloMoves(nextBoard, enemy);
  if (enemyMoves.length > 0) {
    return {
      nextState: {
        board: nextBoard,
        turn: enemy,
        lastMove: { row, col, flipped: flips },
        winner: null,
        passNotice: null,
        moveCount: state.moveCount + 1,
      },
    };
  }

  const currentMoves = getLegalOthelloMoves(nextBoard, state.turn);
  if (currentMoves.length > 0) {
    const skippedLabel = enemy === 'B' ? 'سیاه' : 'سفید';
    return {
      nextState: {
        board: nextBoard,
        turn: state.turn,
        lastMove: { row, col, flipped: flips },
        winner: null,
        passNotice: `بازیکن ${skippedLabel} حرکت مجاز نداشت؛ نوبت حفظ شد!`,
        moveCount: state.moveCount + 1,
      },
      skippedTurn: enemy,
    };
  }

  const counts = countOthelloDiscs(nextBoard);
  const winner: OthelloDisc | 'draw' =
    counts.black > counts.white ? 'B' : counts.white > counts.black ? 'W' : 'draw';

  return {
    nextState: {
      board: nextBoard,
      turn: enemy,
      lastMove: { row, col, flipped: flips },
      winner,
      passNotice: null,
      moveCount: state.moveCount + 1,
    },
  };
}

function evaluateBoardHeuristic(board: OthelloBoard, disc: OthelloDisc): number {
  const enemy = oppositeDisc(disc);
  let score = 0;
  for (let r = 0; r < OTHELLO_SIZE; r++) {
    for (let c = 0; c < OTHELLO_SIZE; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      let w = POSITIONAL_WEIGHTS[r][c];
      // If corner is already ours, adjacent X/C squares are no longer risky
      if (
        (r <= 1 && c <= 1 && board[0][0] === cell) ||
        (r <= 1 && c >= 6 && board[0][7] === cell) ||
        (r >= 6 && c <= 1 && board[7][0] === cell) ||
        (r >= 6 && c >= 6 && board[7][7] === cell)
      ) {
        w = Math.max(w, 12);
      }
      score += cell === disc ? w : -w;
    }
  }
  const myMobility = getLegalOthelloMoves(board, disc).length;
  const oppMobility = getLegalOthelloMoves(board, enemy).length;
  score += (myMobility - oppMobility) * 14;
  return score;
}

export function chooseBotOthelloMove(
  state: OthelloMatchState,
  difficulty: OthelloDifficulty = 'medium'
): OthelloMove | null {
  const moves = getLegalOthelloMoves(state.board, state.turn);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    const sorted = [...moves].sort((a, b) => b.flips.length - a.flips.length);
    const pool = sorted.slice(0, Math.min(3, sorted.length));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (difficulty === 'medium') {
    let best = moves[0];
    let bestVal = -Infinity;
    for (const move of moves) {
      const sim = applyOthelloMove(state, move.row, move.col).nextState;
      const val =
        evaluateBoardHeuristic(sim.board, state.turn) + move.flips.length * 3;
      if (val > bestVal) {
        bestVal = val;
        best = move;
      }
    }
    return best;
  }

  // Hard: 2-ply minimax lookahead
  let best = moves[0];
  let bestVal = -Infinity;
  const myDisc = state.turn;
  for (const move of moves) {
    const afterBot = applyOthelloMove(state, move.row, move.col).nextState;
    if (afterBot.winner === myDisc) return move;
    if (afterBot.winner === oppositeDisc(myDisc)) continue;

    const oppMoves = getLegalOthelloMoves(afterBot.board, afterBot.turn);
    let worstForBot = evaluateBoardHeuristic(afterBot.board, myDisc);
    if (oppMoves.length > 0 && afterBot.turn !== myDisc) {
      worstForBot = Infinity;
      for (const opp of oppMoves) {
        const afterOpp = applyOthelloMove(afterBot, opp.row, opp.col).nextState;
        const val = evaluateBoardHeuristic(afterOpp.board, myDisc);
        if (val < worstForBot) worstForBot = val;
      }
    }
    if (worstForBot > bestVal) {
      bestVal = worstForBot;
      best = move;
    }
  }
  return best;
}

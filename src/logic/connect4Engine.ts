export const CONNECT4_ROWS = 6;
export const CONNECT4_COLS = 7;

export type Connect4Cell = 0 | 1 | 2;
export type Connect4Board = Connect4Cell[][];
export type Connect4Difficulty = 'easy' | 'medium' | 'hard';

export function createInitialConnect4Board(): Connect4Board {
  return Array.from({ length: CONNECT4_ROWS }, () =>
    Array.from({ length: CONNECT4_COLS }, () => 0 as Connect4Cell)
  );
}

export function getAvailableConnect4Row(board: Connect4Board, col: number): number {
  if (col < 0 || col >= CONNECT4_COLS) return -1;
  for (let r = CONNECT4_ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

export function getLegalConnect4Cols(board: Connect4Board): number[] {
  const cols: number[] = [];
  for (let c = 0; c < CONNECT4_COLS; c++) {
    if (board[0][c] === 0) cols.push(c);
  }
  return cols;
}

export function findConnect4Winner(
  board: Connect4Board
): { winner: 1 | 2; line: Array<[number, number]> } | null {
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [-1, 1],
  ];

  for (let r = 0; r < CONNECT4_ROWS; r++) {
    for (let c = 0; c < CONNECT4_COLS; c++) {
      const player = board[r][c];
      if (player === 0) continue;

      for (const [dr, dc] of dirs) {
        const line: Array<[number, number]> = [[r, c]];
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (
            nr < 0 ||
            nr >= CONNECT4_ROWS ||
            nc < 0 ||
            nc >= CONNECT4_COLS ||
            board[nr][nc] !== player
          ) {
            break;
          }
          line.push([nr, nc]);
        }
        if (line.length === 4) {
          return { winner: player, line };
        }
      }
    }
  }
  return null;
}

export function dropConnect4Disc(
  board: Connect4Board,
  col: number,
  player: 1 | 2
): {
  nextBoard: Connect4Board;
  row: number;
  win: { winner: 1 | 2; line: Array<[number, number]> } | null;
  isDraw: boolean;
} | null {
  const row = getAvailableConnect4Row(board, col);
  if (row === -1) return null;

  const nextBoard = board.map((r) => [...r]);
  nextBoard[row][col] = player;
  const win = findConnect4Winner(nextBoard);
  const isDraw = !win && getLegalConnect4Cols(nextBoard).length === 0;
  return { nextBoard, row, win, isDraw };
}

function evaluateWindow(window: Connect4Cell[], bot: 1 | 2): number {
  const opp: 1 | 2 = bot === 1 ? 2 : 1;
  const botCount = window.filter((c) => c === bot).length;
  const oppCount = window.filter((c) => c === opp).length;
  const emptyCount = window.filter((c) => c === 0).length;

  if (botCount === 4) return 5000;
  if (oppCount === 4) return -5000;
  if (botCount === 3 && emptyCount === 1) return 18;
  if (botCount === 2 && emptyCount === 2) return 4;
  if (oppCount === 3 && emptyCount === 1) return -22;
  return 0;
}

function scoreBoard(board: Connect4Board, bot: 1 | 2): number {
  let score = 0;

  // Center column control bonus
  const centerCol = Math.floor(CONNECT4_COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    if (board[r][centerCol] === bot) centerCount += 1;
  }
  score += centerCount * 6;

  // Horizontal
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    for (let c = 0; c <= CONNECT4_COLS - 4; c++) {
      score += evaluateWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], bot);
    }
  }
  // Vertical
  for (let c = 0; c < CONNECT4_COLS; c++) {
    for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
      score += evaluateWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], bot);
    }
  }
  // Diagonals
  for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
    for (let c = 0; c <= CONNECT4_COLS - 4; c++) {
      score += evaluateWindow(
        [board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]],
        bot
      );
      score += evaluateWindow(
        [board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]],
        bot
      );
    }
  }

  return score;
}

const COLUMN_ORDER = [3, 2, 4, 1, 5, 0, 6];

function minimax(
  board: Connect4Board,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  bot: 1 | 2
): { col: number; score: number } {
  const opp: 1 | 2 = bot === 1 ? 2 : 1;
  const legal = COLUMN_ORDER.filter((c) => board[0][c] === 0);
  const win = findConnect4Winner(board);

  if (win) {
    return {
      col: -1,
      score: win.winner === bot ? 100000 + depth : -100000 - depth,
    };
  }
  if (legal.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: -1, score: scoreBoard(board, bot) };

  if (maximizing) {
    let value = -Infinity;
    let bestCol = legal[0];
    for (const col of legal) {
      const res = dropConnect4Disc(board, col, bot)!;
      const child = minimax(res.nextBoard, depth - 1, alpha, beta, false, bot);
      if (child.score > value) {
        value = child.score;
        bestCol = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: value };
  } else {
    let value = Infinity;
    let bestCol = legal[0];
    for (const col of legal) {
      const res = dropConnect4Disc(board, col, opp)!;
      const child = minimax(res.nextBoard, depth - 1, alpha, beta, true, bot);
      if (child.score < value) {
        value = child.score;
        bestCol = col;
      }
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: value };
  }
}

export function pickBestConnect4Col(
  board: Connect4Board,
  bot: 1 | 2,
  difficulty: Connect4Difficulty = 'medium'
): number {
  const legal = COLUMN_ORDER.filter((c) => board[0][c] === 0);
  if (legal.length === 0) return -1;

  // Immediate win check
  for (const col of legal) {
    const res = dropConnect4Disc(board, col, bot);
    if (res?.win?.winner === bot) return col;
  }
  // Immediate block check
  const opp: 1 | 2 = bot === 1 ? 2 : 1;
  for (const col of legal) {
    const res = dropConnect4Disc(board, col, opp);
    if (res?.win?.winner === opp) return col;
  }

  const depth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 4 : 5;
  return minimax(board, depth, -Infinity, Infinity, true, bot).col;
}

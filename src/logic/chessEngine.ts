export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  color: PieceColor;
  type: PieceType;
}

export type ChessBoard = (ChessPiece | null)[][];

export interface ChessPos {
  r: number;
  c: number;
}

export interface ChessMove {
  from: ChessPos;
  to: ChessPos;
  captured?: ChessPiece | null;
  promotedTo?: PieceType;
}

export type ChessDifficulty = 'easy' | 'medium' | 'hard';

export interface BotChessDecision {
  move: ChessMove;
  thought: string;
  thinkMs: number;
}

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [12, 14, 22, 30, 30, 22, 14, 12],
  [6, 8, 14, 26, 26, 14, 8, 6],
  [2, 2, 8, 22, 22, 8, 2, 2],
  [4, -4, -8, 4, 4, -8, -4, 4],
  [6, 10, 10, -18, -18, 10, 10, 6],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-45, -35, -25, -25, -25, -25, -35, -45],
  [-35, -15, 0, 4, 4, 0, -15, -35],
  [-25, 4, 12, 16, 16, 12, 4, -25],
  [-25, 6, 16, 22, 22, 16, 6, -25],
  [-25, 2, 16, 22, 22, 16, 2, -25],
  [-25, 6, 12, 16, 16, 12, 6, -25],
  [-35, -15, 2, 6, 6, 2, -15, -35],
  [-45, -35, -25, -25, -25, -25, -35, -45],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 4, 0, 0, 0, 0, 4, -10],
  [-10, 6, 10, 12, 12, 10, 6, -10],
  [-10, 4, 10, 14, 14, 10, 4, -10],
  [-10, 8, 8, 14, 14, 8, 8, -10],
  [-10, 10, 10, 8, 8, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [16, 18, 0, 0, 0, 0, 18, 16],
  [20, 28, 12, 0, 0, 12, 28, 20],
];

function getPstBonus(piece: ChessPiece, r: number, c: number): number {
  const row = piece.color === 'w' ? r : 7 - r;
  switch (piece.type) {
    case 'p':
      return PAWN_PST[row][c];
    case 'n':
      return KNIGHT_PST[row][c];
    case 'b':
      return BISHOP_PST[row][c];
    case 'k':
      return KING_MID_PST[row][c];
    case 'r':
      return (row === 1 ? 18 : 0) + (c === 3 || c === 4 ? 6 : 0);
    case 'q':
      return (3.5 - Math.abs(3.5 - row)) * 3 + (3.5 - Math.abs(3.5 - c)) * 3;
  }
}

export function createInitialChessBoard(): ChessBoard {
  const backRow: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: ChessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: 'b', type: backRow[c] };
    board[1][c] = { color: 'b', type: 'p' };
    board[6][c] = { color: 'w', type: 'p' };
    board[7][c] = { color: 'w', type: backRow[c] };
  }
  return board;
}

export function cloneBoard(board: ChessBoard): ChessBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function formatChessNotation(board: ChessBoard, move: ChessMove): string {
  const files = 'abcdefgh';
  const piece = board[move.from.r][move.from.c];
  const target = board[move.to.r][move.to.c];
  const prefix = piece && piece.type !== 'p' ? piece.type.toUpperCase() : '';
  const capture = target ? 'x' : '';
  const fromFile = piece?.type === 'p' && target ? files[move.from.c] : '';
  const dest = `${files[move.to.c]}${8 - move.to.r}`;
  const promo = move.promotedTo ? `=${move.promotedTo.toUpperCase()}` : '';
  return `${prefix}${fromFile}${capture}${dest}${promo}`;
}

export function computeMaterialBalance(board: ChessBoard): { whiteAdv: number } {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (!cell || cell.type === 'k') continue;
      const pts = Math.round(PIECE_VALUES[cell.type] / 100);
      score += cell.color === 'w' ? pts : -pts;
    }
  }
  return { whiteAdv: score };
}

function getPseudoLegalMoves(board: ChessBoard, r: number, c: number): ChessMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: ChessMove[] = [];
  const color = piece.color;
  const enemy: PieceColor = color === 'w' ? 'b' : 'w';

  const addMove = (tr: number, tc: number) => {
    const target = board[tr][tc];
    if (!target || target.color === enemy) {
      moves.push({
        from: { r, c },
        to: { r: tr, c: tc },
        captured: target,
        promotedTo: piece.type === 'p' && (tr === 0 || tr === 7) ? 'q' : undefined,
      });
    }
  };

  if (piece.type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      addMove(r + dir, c);
      if (r === startRow && !board[r + 2 * dir][c]) {
        addMove(r + 2 * dir, c);
      }
    }
    for (const dc of [-1, 1]) {
      const tr = r + dir;
      const tc = c + dc;
      if (inBounds(tr, tc) && board[tr][tc]?.color === enemy) {
        addMove(tr, tc);
      }
    }
  } else if (piece.type === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const tr = r + dr;
      const tc = c + dc;
      if (inBounds(tr, tc)) addMove(tr, tc);
    }
  } else if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const tr = r + dr;
        const tc = c + dc;
        if (inBounds(tr, tc)) addMove(tr, tc);
      }
    }
  } else {
    const dirs: number[][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let tr = r + dr;
      let tc = c + dc;
      while (inBounds(tr, tc)) {
        const target = board[tr][tc];
        if (!target) {
          addMove(tr, tc);
        } else {
          if (target.color === enemy) addMove(tr, tc);
          break;
        }
        tr += dr;
        tc += dc;
      }
    }
  }
  return moves;
}

export function applyChessMove(board: ChessBoard, move: ChessMove): ChessBoard {
  const next = cloneBoard(board);
  const piece = next[move.from.r][move.from.c];
  if (!piece) return next;
  next[move.from.r][move.from.c] = null;
  next[move.to.r][move.to.c] = {
    color: piece.color,
    type: move.promotedTo || piece.type,
  };
  return next;
}

export function isKingInCheck(board: ChessBoard, color: PieceColor): boolean {
  let kingPos: ChessPos | null = null;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.color === color && cell.type === 'k') {
        kingPos = { r, c };
        break;
      }
    }
  }
  if (!kingPos) return true;
  const enemy: PieceColor = color === 'w' ? 'b' : 'w';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === enemy) {
        const enemyMoves = getPseudoLegalMoves(board, r, c);
        if (enemyMoves.some((m) => m.to.r === kingPos!.r && m.to.c === kingPos!.c)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function getLegalMovesForSquare(board: ChessBoard, r: number, c: number): ChessMove[] {
  const piece = board[r][c];
  if (!piece) return [];
  return getPseudoLegalMoves(board, r, c).filter((move) => {
    const simulated = applyChessMove(board, move);
    return !isKingInCheck(simulated, piece.color);
  });
}

export function getAllLegalMoves(board: ChessBoard, color: PieceColor): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.color === color) {
        all.push(...getLegalMovesForSquare(board, r, c));
      }
    }
  }
  return all;
}

export function evaluateBoard(board: ChessBoard, perspective: PieceColor): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const val = PIECE_VALUES[piece.type] + getPstBonus(piece, r, c);
      score += piece.color === perspective ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const aScore = (a.captured ? PIECE_VALUES[a.captured.type] * 10 : 0) + (a.promotedTo ? 800 : 0);
    const bScore = (b.captured ? PIECE_VALUES[b.captured.type] * 10 : 0) + (b.promotedTo ? 800 : 0);
    return bScore - aScore;
  });
}

function alphabeta(
  board: ChessBoard,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botColor: PieceColor
): number {
  const turn: PieceColor = maximizing ? botColor : botColor === 'w' ? 'b' : 'w';
  const moves = getAllLegalMoves(board, turn);

  if (moves.length === 0) {
    if (isKingInCheck(board, turn)) {
      return maximizing ? -99999 - depth : 99999 + depth;
    }
    return 0;
  }

  if (depth === 0) {
    return evaluateBoard(board, botColor);
  }

  const ordered = orderMoves(moves);
  const candidates = depth >= 1 && ordered.length > 14 ? ordered.slice(0, 14) : ordered;

  if (maximizing) {
    let value = -Infinity;
    for (const move of candidates) {
      value = Math.max(
        value,
        alphabeta(applyChessMove(board, move), depth - 1, alpha, beta, false, botColor)
      );
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  } else {
    let value = Infinity;
    for (const move of candidates) {
      value = Math.min(
        value,
        alphabeta(applyChessMove(board, move), depth - 1, alpha, beta, true, botColor)
      );
      beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return value;
  }
}

const HUMAN_BOOK_BLACK: Array<{ from: ChessPos; to: ChessPos; label: string }> = [
  { from: { r: 1, c: 2 }, to: { r: 3, c: 2 }, label: 'شروع دفاع سیسیلی برای کنترل مرکز!' },
  { from: { r: 1, c: 4 }, to: { r: 3, c: 4 }, label: 'بازی متقارن کلاسیک در مرکز صفحه.' },
  { from: { r: 1, c: 3 }, to: { r: 3, c: 3 }, label: 'جواب محکم مرکزی با پیاده وزیر.' },
  { from: { r: 0, c: 6 }, to: { r: 2, c: 5 }, label: 'گسترش سریع اسب برای فشار روی خانه مرکزی.' },
  { from: { r: 1, c: 4 }, to: { r: 2, c: 4 }, label: 'ساختار دفاع فرانسوی؛ صبور و محکم!' },
];

export function pickBestBotMove(
  board: ChessBoard,
  botColor: PieceColor,
  difficulty: ChessDifficulty = 'medium'
): ChessMove | null {
  const moves = getAllLegalMoves(board, botColor);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    const captures = moves.filter((m) => m.captured);
    if (captures.length > 0 && Math.random() < 0.65) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const depth = difficulty === 'hard' ? 2 : 1;
  const ordered = orderMoves(moves);
  let bestScore = -Infinity;
  let bestMoves: ChessMove[] = [];

  for (const move of ordered) {
    const next = applyChessMove(board, move);
    const score = alphabeta(next, depth, -Infinity, Infinity, false, botColor);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

export function pickHumanBotChessDecision(
  board: ChessBoard,
  botColor: PieceColor,
  difficulty: ChessDifficulty,
  moveHistoryLength: number
): BotChessDecision | null {
  const moves = getAllLegalMoves(board, botColor);
  if (moves.length === 0) return null;

  // Use opening book on first 2 bot moves in medium/hard for authentic human-like openings
  if (difficulty !== 'easy' && botColor === 'b' && moveHistoryLength <= 3) {
    const bookCandidates = HUMAN_BOOK_BLACK.filter((book) =>
      moves.some(
        (m) =>
          m.from.r === book.from.r &&
          m.from.c === book.from.c &&
          m.to.r === book.to.r &&
          m.to.c === book.to.c
      )
    );
    if (bookCandidates.length > 0 && Math.random() < 0.75) {
      const picked = bookCandidates[Math.floor(Math.random() * bookCandidates.length)];
      const match = moves.find(
        (m) =>
          m.from.r === picked.from.r &&
          m.from.c === picked.from.c &&
          m.to.r === picked.to.r &&
          m.to.c === picked.to.c
      )!;
      return {
        move: match,
        thought: picked.label,
        thinkMs: 650 + Math.floor(Math.random() * 450),
      };
    }
  }

  const move = pickBestBotMove(board, botColor, difficulty);
  if (!move) return null;

  const next = applyChessMove(board, move);
  const enemy: PieceColor = botColor === 'w' ? 'b' : 'w';
  const givesCheck = isKingInCheck(next, enemy);
  const movedPiece = board[move.from.r][move.from.c];

  let thought = 'وضعیت صفحه متعادل است؛ مهره‌ام را به خانه بهتری می‌برم.';
  if (givesCheck) {
    thought = 'کیش! حواست به امنیت شاهت باشه.';
  } else if (move.captured) {
    thought =
      move.captured.type === 'q' || move.captured.type === 'r'
        ? 'فرصت عالی برای شکار مهره ارزشمند!'
        : 'این تعویض موقعیت من رو بهتر می‌کنه.';
  } else if (movedPiece?.type === 'n' || movedPiece?.type === 'b') {
    thought = 'سوارها رو وارد بازی می‌کنم تا کنترل مرکز رو بگیرم.';
  } else if (move.promotedTo) {
    thought = 'پیاده به آخر خط رسید — ارتقا به وزیر!';
  }

  const baseMs = difficulty === 'hard' ? 1100 : difficulty === 'medium' ? 800 : 550;
  return {
    move,
    thought,
    thinkMs: baseMs + Math.floor(Math.random() * 550),
  };
}

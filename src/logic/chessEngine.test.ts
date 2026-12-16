import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialChessBoard,
  getLegalMovesForSquare,
  applyChessMove,
  isKingInCheck,
  pickBestBotMove,
  pickHumanBotChessDecision,
  formatChessNotation,
  computeMaterialBalance,
  type ChessBoard,
} from './chessEngine';

test('initial chess board gives white pawns 2 forward moves', () => {
  const board = createInitialChessBoard();
  const pawnMoves = getLegalMovesForSquare(board, 6, 4); // e2
  assert.equal(pawnMoves.length, 2);
  assert.deepEqual(
    pawnMoves.map((m) => m.to),
    [
      { r: 5, c: 4 },
      { r: 4, c: 4 },
    ]
  );
  assert.equal(formatChessNotation(board, pawnMoves[1]), 'e4');
  assert.equal(computeMaterialBalance(board).whiteAdv, 0);
});

test('isKingInCheck detects direct rook check and filters illegal moves', () => {
  const board: ChessBoard = createInitialChessBoard().map((row) => row.map(() => null));
  board[7][4] = { color: 'w', type: 'k' };
  board[0][4] = { color: 'b', type: 'r' };
  board[6][3] = { color: 'w', type: 'p' };

  assert.equal(isKingInCheck(board, 'w'), true);
  // Pawn cannot move away because king stays in check
  assert.equal(getLegalMovesForSquare(board, 6, 3).length, 0);
  // King can step off the e-file
  const kingMoves = getLegalMovesForSquare(board, 7, 4);
  assert.ok(kingMoves.every((m) => m.to.c !== 4));
});

test('bot picks a legal move on medium and hard difficulties', () => {
  const board = createInitialChessBoard();
  const whiteMove = getLegalMovesForSquare(board, 6, 4)[1];
  const afterWhite = applyChessMove(board, whiteMove);
  const botMedium = pickBestBotMove(afterWhite, 'b', 'medium');
  const botHard = pickBestBotMove(afterWhite, 'b', 'hard');
  assert.ok(botMedium);
  assert.ok(botHard);
  assert.equal(afterWhite[botHard.from.r][botHard.from.c]?.color, 'b');

  const humanDecision = pickHumanBotChessDecision(afterWhite, 'b', 'hard', 1);
  assert.ok(humanDecision);
  assert.ok(humanDecision.thought.length > 0);
  assert.ok(humanDecision.thinkMs >= 500);
});

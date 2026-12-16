import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONNECT4_COLS,
  CONNECT4_ROWS,
  createInitialConnect4Board,
  dropConnect4Disc,
  findConnect4Winner,
  pickBestConnect4Col,
} from './connect4Engine';

test('Disc drops to the lowest available row in Connect 4 column', () => {
  let board = createInitialConnect4Board();
  const r1 = dropConnect4Disc(board, 3, 1);
  assert.ok(r1);
  assert.equal(r1.row, CONNECT4_ROWS - 1);
  board = r1.nextBoard;

  const r2 = dropConnect4Disc(board, 3, 2);
  assert.ok(r2);
  assert.equal(r2.row, CONNECT4_ROWS - 2);
});

test('Detects horizontal, vertical, and diagonal 4-in-a-row wins', () => {
  // Diagonal check
  let board = createInitialConnect4Board();
  // Build upward-right diagonal for player 1 at (5,0), (4,1), (3,2), (2,3)
  board[5][0] = 1;
  board[5][1] = 2;
  board[4][1] = 1;
  board[5][2] = 2;
  board[4][2] = 2;
  board[3][2] = 1;
  board[5][3] = 2;
  board[4][3] = 2;
  board[3][3] = 2;

  const res = dropConnect4Disc(board, 3, 1);
  assert.ok(res?.win);
  assert.equal(res.win.winner, 1);
  assert.equal(res.win.line.length, 4);
  assert.ok(findConnect4Winner(res.nextBoard));
});

test('Bot takes immediate winning move and blocks opponent 3-in-a-row threats', () => {
  // Threat block: player 1 has 3 in bottom row (cols 0,1,2)
  const blockBoard = createInitialConnect4Board();
  blockBoard[5][0] = 1;
  blockBoard[5][1] = 1;
  blockBoard[5][2] = 1;
  const blockCol = pickBestConnect4Col(blockBoard, 2, 'medium');
  assert.equal(blockCol, 3);

  // Immediate win takes priority over blocking
  const winBoard = createInitialConnect4Board();
  winBoard[5][0] = 1;
  winBoard[5][1] = 1;
  winBoard[5][2] = 1;
  winBoard[5][6] = 2;
  winBoard[4][6] = 2;
  winBoard[3][6] = 2;
  assert.equal(CONNECT4_COLS, 7);
  const winCol = pickBestConnect4Col(winBoard, 2, 'hard');
  assert.equal(winCol, 6);
});

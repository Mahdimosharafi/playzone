import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOthelloMove,
  chooseBotOthelloMove,
  countOthelloDiscs,
  createInitialOthelloState,
  getLegalOthelloMoves,
} from './othelloEngine';

test('initial Othello board has 2 black and 2 white discs with 4 legal opening moves for black', () => {
  const state = createInitialOthelloState();
  const counts = countOthelloDiscs(state.board);
  assert.equal(counts.black, 2);
  assert.equal(counts.white, 2);
  assert.equal(counts.empty, 60);

  const moves = getLegalOthelloMoves(state.board, 'B');
  assert.equal(moves.length, 4);
});

test('applying legal Othello move flips surrounded white disc and transfers turn', () => {
  const state = createInitialOthelloState();
  // Opening (2,3) flips (3,3) from W to B
  const res = applyOthelloMove(state, 2, 3);
  assert.equal(res.error, undefined);
  const counts = countOthelloDiscs(res.nextState.board);
  assert.equal(counts.black, 4);
  assert.equal(counts.white, 1);
  assert.equal(res.nextState.turn, 'W');

  const illegal = applyOthelloMove(res.nextState, 0, 0);
  assert.ok(illegal.error);
});

test('Othello bot picks valid move and prefers available corner on hard', () => {
  const state = createInitialOthelloState();
  state.board[0][1] = 'W';
  state.board[0][2] = 'B';
  state.turn = 'B';
  const move = chooseBotOthelloMove(state, 'hard');
  assert.ok(move);
  assert.equal(move.row, 0);
  assert.equal(move.col, 0);
});

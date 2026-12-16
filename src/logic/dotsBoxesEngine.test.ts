import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDotsBoxesMove,
  countBoxSides,
  createInitialDotsBoxesState,
  getAvailableDotsBoxesMoves,
  pickBestDotsBoxesMove,
} from './dotsBoxesEngine.ts';

test('Dots & Boxes initializes 5x5 grid with 60 available edges and alternates turns cleanly', () => {
  let state = createInitialDotsBoxesState(5, 5);
  assert.equal(getAvailableDotsBoxesMoves(state).length, 60);
  assert.equal(state.turn, 0);

  const first = applyDotsBoxesMove(state, { orientation: 'h', r: 0, c: 0 });
  assert.equal(first.valid, true);
  assert.equal(first.claimedCount, 0);
  assert.equal(first.bonusTurn, false);
  assert.equal(first.state.turn, 1);

  // Duplicate move is rejected
  const dup = applyDotsBoxesMove(first.state, { orientation: 'h', r: 0, c: 0 });
  assert.equal(dup.valid, false);
});

test('Closing 4th side claims box, grants bonus turn, and AI captures 3-sided boxes immediately', () => {
  let state = createInitialDotsBoxesState(2, 2);
  // Build 3 sides of box (0,0)
  state = applyDotsBoxesMove(state, { orientation: 'h', r: 0, c: 0 }).state; // P0
  state = applyDotsBoxesMove(state, { orientation: 'v', r: 0, c: 0 }).state; // P1
  state = applyDotsBoxesMove(state, { orientation: 'v', r: 0, c: 1 }).state; // P0

  assert.equal(countBoxSides(state, 0, 0), 3);
  assert.equal(state.turn, 1);

  // Bot should immediately capture box (0,0) via bottom horizontal edge r=1, c=0
  const botPick = pickBestDotsBoxesMove(state, 'hard');
  assert.deepEqual(botPick, { orientation: 'h', r: 1, c: 0 });

  const capture = applyDotsBoxesMove(state, botPick!);
  assert.equal(capture.valid, true);
  assert.equal(capture.claimedCount, 1);
  assert.equal(capture.bonusTurn, true);
  assert.equal(capture.state.turn, 1);
  assert.equal(capture.state.scores[1], 1);
});

test('Full 2x2 Dots & Boxes match reaches terminal winner without deadlocks', () => {
  let state = createInitialDotsBoxesState(2, 2);
  let steps = 0;
  while (state.winner === null && steps < 20) {
    const move = pickBestDotsBoxesMove(state, 'hard');
    assert.ok(move);
    state = applyDotsBoxesMove(state, move).state;
    steps++;
  }
  assert.equal(steps, 12);
  assert.ok(state.winner === 0 || state.winner === 1 || state.winner === 'draw');
  assert.equal(state.scores[0] + state.scores[1], 4);
});

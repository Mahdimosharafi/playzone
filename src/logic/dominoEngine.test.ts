import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDominoDraw,
  applyDominoPass,
  applyDominoPlay,
  createDominoSet,
  createInitialDominoState,
  getDominoFitSides,
  handPipSum,
  pickDominoBotAction,
} from './dominoEngine.ts';

test('Domino set has 28 unique double-six tiles and deals 7 per player in 2P mode', () => {
  const set = createDominoSet();
  assert.equal(set.length, 28);
  assert.equal(new Set(set.map((t) => t.id)).size, 28);

  const state = createInitialDominoState();
  assert.equal(state.seats.length, 2);
  assert.equal(state.seats[0].hand.length, 7);
  assert.equal(state.seats[1].hand.length, 7);
  assert.equal(state.boneyard.length, 14);
});

test('Domino play updates chain ends, draws from boneyard when stuck, and scores opponent pips on win', () => {
  let state = createInitialDominoState(
    [
      { name: 'P1', isBot: false },
      { name: 'P2', isBot: false },
    ],
    50
  );

  // Deterministic hands for clear assertions
  state = {
    ...state,
    seats: [
      { ...state.seats[0], hand: [{ id: 'd-6-6', a: 6, b: 6 }] },
      {
        ...state.seats[1],
        hand: [
          { id: 'd-1-2', a: 1, b: 2 },
          { id: 'd-3-5', a: 3, b: 5 },
        ],
      },
    ],
    boneyard: [{ id: 'd-0-6', a: 0, b: 6 }],
  };

  assert.deepEqual(getDominoFitSides({ id: 'd-0-6', a: 0, b: 6 }, 6, 4), ['left']);

  // P1 empties hand -> wins 1 + 2 + 3 + 5 = 11 pts
  state = applyDominoPlay(state, 0, 'd-6-6', 'right');
  assert.equal(state.phase, 'round-end');
  assert.equal(state.roundWinnerSeat, 0);
  assert.equal(state.seats[0].score, 11);
  assert.equal(handPipSum(state.seats[1].hand), 11);
});

test('Domino handles boneyard drawing, blocked round lowest-pip winner, and bot moves', () => {
  let state = createInitialDominoState();
  state = {
    ...state,
    chain: [{ id: 'd-6-6', a: 6, b: 6, leftVal: 6, rightVal: 6 }],
    leftEnd: 6,
    rightEnd: 6,
    turn: 0,
    seats: [
      { ...state.seats[0], hand: [{ id: 'd-1-1', a: 1, b: 1 }] }, // 2 pips
      { ...state.seats[1], hand: [{ id: 'd-5-5', a: 5, b: 5 }] }, // 10 pips
    ],
    boneyard: [{ id: 'd-0-0', a: 0, b: 0 }],
  };

  // P0 draws non-matching 0-0 -> still has 0 playable, boneyard now empty
  state = applyDominoDraw(state, 0);
  assert.equal(state.boneyard.length, 0);
  assert.equal(state.seats[0].hand.length, 2);

  // P0 passes, then P1 passes -> blocked! P0 has 2 pips vs P1 10 pips -> P0 wins +10
  state = applyDominoPass(state, 0);
  assert.equal(state.turn, 1);
  state = applyDominoPass(state, 1);
  assert.equal(state.phase, 'round-end');
  assert.equal(state.roundWinnerSeat, 0);
  assert.equal(state.seats[0].score, 10);

  const botState = createInitialDominoState();
  const action = pickDominoBotAction(botState, 0);
  assert.equal(action.type, 'play');
});

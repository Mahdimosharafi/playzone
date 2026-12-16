import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialBackgammonState,
  rollBackgammonDice,
  getLegalBackgammonMoves,
  applyBackgammonMove,
  canWhiteBearOff,
  pickBotBackgammonTurn,
  resolveBackgammonRound,
  BACKGAMMON_MATCH_TARGET,
} from './backgammonEngine';

test('rollBackgammonDice returns 4 dice on doubles and 2 otherwise', () => {
  let calls = 0;
  const doubleRng = () => {
    calls++;
    return 0.5; // 4 and 4
  };
  assert.deepEqual(rollBackgammonDice(doubleRng), [4, 4, 4, 4]);
  assert.equal(calls, 2);

  const values = [0.0, 0.99];
  let idx = 0;
  assert.deepEqual(rollBackgammonDice(() => values[idx++]), [1, 6]);
});

test('applyBackgammonMove hits a single enemy blot onto the bar', () => {
  const state = createInitialBackgammonState();
  state.points[2] = -1; // single black blot at point 2
  const legal = getLegalBackgammonMoves(state, 'w', [2]);
  const hitMove = legal.find((m) => m.from === 0 && m.to === 2);
  assert.ok(hitMove);

  const next = applyBackgammonMove(state, 'w', hitMove);
  assert.equal(next.points[2], 1);
  assert.equal(next.barBlack, 1);
});

test('white can bear off when all checkers are in home quadrant', () => {
  const state = createInitialBackgammonState();
  state.points.fill(0);
  state.points[21] = 2;
  state.points[23] = 1;
  assert.equal(canWhiteBearOff(state), true);

  const moves = getLegalBackgammonMoves(state, 'w', [4]);
  assert.ok(moves.some((m) => m.from === 21 && m.to === 'off'));
});

test('pickBotBackgammonTurn plans full 2-die and 4-die double turns', () => {
  const state = createInitialBackgammonState();
  const plan2 = pickBotBackgammonTurn(state, [3, 5]);
  assert.equal(plan2.length, 2);
  const plan4 = pickBotBackgammonTurn(state, [6, 6, 6, 6]);
  assert.equal(plan4.length, 4);
});

test('resolveBackgammonRound scores 1pt normal, 2pt Mars, and declares match winner at 5 points', () => {
  assert.equal(BACKGAMMON_MATCH_TARGET, 5);
  const ongoing = createInitialBackgammonState();
  assert.equal(resolveBackgammonRound(ongoing, 0, 0), null);

  // Normal 1-point board win does not finish a 5-point match
  const normalWin = createInitialBackgammonState();
  normalWin.offWhite = 15;
  normalWin.offBlack = 4;
  const r1 = resolveBackgammonRound(normalWin, 0, 0);
  assert.ok(r1);
  assert.equal(r1.pointsAwarded, 1);
  assert.equal(r1.isMars, false);
  assert.equal(r1.nextWhiteMatchScore, 1);
  assert.equal(r1.matchWinner, null);

  // Mars (loser has 0 borne off) awards 2 points and wins at >= 5
  const marsWin = createInitialBackgammonState();
  marsWin.offWhite = 15;
  marsWin.offBlack = 0;
  const r2 = resolveBackgammonRound(marsWin, 3, 2);
  assert.ok(r2);
  assert.equal(r2.pointsAwarded, 2);
  assert.equal(r2.isMars, true);
  assert.equal(r2.nextWhiteMatchScore, 5);
  assert.equal(r2.matchWinner, 'w');
});


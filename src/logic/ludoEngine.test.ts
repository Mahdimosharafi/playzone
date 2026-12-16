import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLudoMove,
  createInitialLudoTokens,
  getLegalLudoMoves,
  getLudoTokenGridPos,
  getRingIndex,
  LUDO_RING_COORDS,
  LUDO_SAFE_RING_INDICES,
  pickBestLudoMove,
} from './ludoEngine';

test('Ludo ring coordinates form a unique 52-cell track with valid start offsets', () => {
  assert.equal(LUDO_RING_COORDS.length, 52);
  const keys = new Set(LUDO_RING_COORDS.map(([r, c]) => `${r},${c}`));
  assert.equal(keys.size, 52);
  assert.equal(getRingIndex('r', 0), 0);
  assert.equal(getRingIndex('g', 0), 13);
  assert.equal(getRingIndex('y', 0), 26);
  assert.equal(getRingIndex('b', 0), 39);
});

test('Token in yard requires rolling 6 to enter and grants bonus turn', () => {
  const tokens = createInitialLudoTokens();
  assert.equal(getLegalLudoMoves(tokens, 'r', 4).length, 0);

  const sixMoves = getLegalLudoMoves(tokens, 'r', 6);
  assert.equal(sixMoves.length, 4);
  assert.equal(sixMoves[0].entersBoard, true);
  assert.equal(sixMoves[0].toProgress, 0);

  const { nextTokens, bonusTurn, colorWon } = applyLudoMove(tokens, 'r', sixMoves[0]);
  assert.equal(nextTokens.r[0], 0);
  assert.equal(bonusTurn, true);
  assert.equal(colorWon, false);
});

test('Capture sends lone opponent back to yard unless on safe star or stacked', () => {
  const tokens = createInitialLudoTokens();
  // Red token at progress 2 -> ring index 2. Yellow starts at 26 -> progress 15 is ring (26+15)%52 = 41;
  // Let's place Green at progress 2 (ring 15) and Red at progress 11 (ring 11), roll 4 -> ring 15
  tokens.r[0] = 11;
  tokens.g[0] = 2; // ring 15 (unsafe)

  const moves = getLegalLudoMoves(tokens, 'r', 4);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].captured.length, 1);
  assert.equal(moves[0].captured[0].color, 'g');

  const res = applyLudoMove(tokens, 'r', moves[0]);
  assert.equal(res.nextTokens.g[0], -1);
  assert.equal(res.bonusTurn, true);

  // Safe square protects opponent (ring 13 is Green's start, safe)
  const safeTokens = createInitialLudoTokens();
  safeTokens.r[0] = 9; // ring 9
  safeTokens.g[0] = 0; // ring 13 (safe)
  assert.equal(LUDO_SAFE_RING_INDICES.has(13), true);
  const safeMoves = getLegalLudoMoves(safeTokens, 'r', 4);
  assert.equal(safeMoves[0].captured.length, 0);
});

test('Reaching progress 56 with all 4 tokens wins and exact roll is required', () => {
  const tokens = createInitialLudoTokens();
  tokens.r = [56, 56, 56, 53];
  assert.equal(getLegalLudoMoves(tokens, 'r', 5).length, 0);
  const winMoves = getLegalLudoMoves(tokens, 'r', 3);
  assert.equal(winMoves.length, 1);
  assert.equal(winMoves[0].finishesHome, true);
  const res = applyLudoMove(tokens, 'r', winMoves[0]);
  assert.equal(res.colorWon, true);
  assert.deepEqual(getLudoTokenGridPos('r', 3, 56), [7.9, 7]);
});

test('Smart bot prioritizes capturing and finishing home', () => {
  const tokens = createInitialLudoTokens();
  tokens.y = [54, 10, -1, -1]; // ring 36
  tokens.r[0] = 40; // ring 40 -> Yellow progress 10 + 4 = 14 (ring 40!)
  const bestFinish = pickBestLudoMove(tokens, 'y', 2);
  assert.equal(bestFinish?.finishesHome, true);

  const bestCapture = pickBestLudoMove(tokens, 'y', 4);
  assert.equal(bestCapture?.captured.length, 1);
});

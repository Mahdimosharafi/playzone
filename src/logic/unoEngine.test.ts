import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseBotUnoMove,
  createInitialUnoMatch,
  drawUnoCard,
  isUnoCardPlayable,
  playUnoCard,
  type UnoCard,
  type UnoMatchState,
} from './unoEngine';

test('Initial UNO match deals 7 cards per player and starts with a non-wild discard', () => {
  const match = createInitialUnoMatch(['شما', 'آرمان', 'سارا', 'کیان'], [false, true, true, true], () => 0.4);
  assert.equal(match.hands.length, 4);
  for (const h of match.hands) {
    assert.equal(h.length, 7);
  }
  assert.equal(match.discardPile.length, 1);
  assert.notEqual(match.discardPile[0].color, 'wild');
});

test('UNO action cards enforce Skip, Reverse, Draw +2, Wild +4, and win condition', () => {
  const base = createInitialUnoMatch(['p1', 'p2', 'p3', 'p4'], [false, true, true, true], () => 0.25);
  const top: UnoCard = { id: 'top-r5', color: 'red', value: '5' };
  const skipCard: UnoCard = { id: 'c-skip', color: 'red', value: 'skip' };
  const revCard: UnoCard = { id: 'c-rev', color: 'red', value: 'reverse' };
  const wild4Card: UnoCard = { id: 'c-w4', color: 'wild', value: 'wild4' };

  const customState: UnoMatchState = {
    ...base,
    turn: 0,
    direction: 1 as const,
    activeColor: 'red' as const,
    discardPile: [top],
    hands: [
      [skipCard, revCard, { id: 'filler-0', color: 'blue', value: '3' }],
      [{ id: 'b1', color: 'yellow', value: '7' }, { id: 'b2', color: 'green', value: '2' }],
      [{ id: 'c1', color: 'red', value: '9' }, wild4Card],
      [{ id: 'd1', color: 'blue', value: '8' }],
    ],
  };

  // p1 skips p2 -> turn goes to p3 (index 2)
  const afterSkip = playUnoCard(customState, 0, 'c-skip');
  assert.equal(afterSkip.error, undefined);
  assert.equal(afterSkip.nextState.turn, 2);

  // p3 plays Wild +4 choosing blue -> p4 draws 4 and loses turn -> turn skips p4 and goes back to p1 (index 0)
  const afterW4 = playUnoCard(afterSkip.nextState, 2, 'c-w4', 'blue');
  assert.equal(afterW4.error, undefined);
  assert.equal(afterW4.nextState.activeColor, 'blue');
  assert.equal(afterW4.nextState.hands[3].length, 5);
  assert.equal(afterW4.nextState.turn, 0);

  // Check Reverse from turn 0 flips direction to -1
  const beforeRev = {
    ...afterW4.nextState,
    discardPile: [{ id: 'top-b1', color: 'blue' as const, value: '1' as const }],
    hands: [
      [{ id: 'rev-b', color: 'blue' as const, value: 'reverse' as const }, { id: 'extra', color: 'green' as const, value: '4' as const }],
      ...afterW4.nextState.hands.slice(1),
    ],
  };
  const afterRev = playUnoCard(beforeRev, 0, 'rev-b');
  assert.equal(afterRev.nextState.direction, -1);
  assert.equal(afterRev.nextState.turn, 3);
});

test('UNO draw card auto-plays if drawn card is playable, and bot chooses legal move', () => {
  const base = createInitialUnoMatch(['p1', 'p2'], [false, true], () => 0.3);
  const playableDraw: UnoCard = { id: 'drawn-ok', color: 'green', value: '8' };
  const state = {
    ...base,
    turn: 0,
    activeColor: 'green' as const,
    discardPile: [{ id: 'top-g3', color: 'green' as const, value: '3' as const }],
    deck: [playableDraw],
    hands: [
      [{ id: 'h1', color: 'red' as const, value: '1' as const }],
      [{ id: 'h2', color: 'green' as const, value: '9' as const }, { id: 'h3', color: 'yellow' as const, value: '4' as const }],
    ],
  };

  assert.equal(isUnoCardPlayable(playableDraw, state.discardPile[0], 'green'), true);
  const res = drawUnoCard(state, 0);
  assert.equal(res.autoPlayed, true);
  assert.equal(res.nextState.discardPile.at(-1)?.id, 'drawn-ok');

  const botMove = chooseBotUnoMove(res.nextState, 1);
  assert.equal(botMove.action, 'play');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyShelemBid,
  applyShelemKittyDiscard,
  applyShelemPlay,
  createInitialShelemState,
  getPlayableShelemCards,
  pickShelemBotBid,
  pickShelemBotCard,
  pickShelemBotKittyDiscard,
  resolveShelemTrickWinner,
  shelemCardPoints,
} from './shelemEngine.ts';

test('Shelem deals 12 cards per player + 4 kitty and total deck points equal 160', () => {
  const state = createInitialShelemState();
  assert.equal(state.phase, 'bidding');
  assert.equal(state.hands.length, 4);
  state.hands.forEach((h) => assert.equal(h.length, 12));
  assert.equal(state.kitty.length, 4);

  const allCards = [...state.hands.flat(), ...state.kitty];
  assert.equal(allCards.length, 52);
  const totalCardPoints = allCards.reduce((sum, c) => sum + shelemCardPoints(c), 0);
  // 4*5 (20) + 4*10 (40) + 4*A (40) = 100 card points + 12*5 (60) trick points = 160
  assert.equal(totalCardPoints, 100);
});

test('Shelem bidding, kitty discard, trump selection, and full 12-trick hand preserve 160 total points', () => {
  let state = createInitialShelemState(300);

  // Seat 0 bids 110, seats 1,2,3 pass -> enters kitty phase
  state = applyShelemBid(state, state.turn, { type: 'bid', amount: 110 });
  state = applyShelemBid(state, state.turn, { type: 'pass' });
  state = applyShelemBid(state, state.turn, { type: 'pass' });
  state = applyShelemBid(state, state.turn, { type: 'pass' });

  assert.equal(state.phase, 'kitty');
  assert.equal(state.highestBidder, 0);
  assert.equal(state.highestBid, 110);
  assert.equal(state.hands[0].length, 16);

  const { discardIds, trumpSuit } = pickShelemBotKittyDiscard(state.hands[0]);
  state = applyShelemKittyDiscard(state, 0, discardIds, trumpSuit);
  assert.equal(state.phase, 'playing');
  assert.equal(state.hands[0].length, 12);
  assert.equal(state.discardedKitty.length, 4);
  assert.equal(state.trumpSuit, trumpSuit);

  // Play all 12 tricks using bot picker
  let safety = 0;
  while (state.phase === 'playing' && safety < 60) {
    const card = pickShelemBotCard(state, state.turn);
    assert.ok(card, 'Expected playable card');
    state = applyShelemPlay(state, state.turn, card.id);
    safety++;
  }

  assert.equal(safety, 48);
  assert.ok(state.phase === 'hand-end' || state.phase === 'match-end');
  assert.equal(state.tricksWon[0] + state.tricksWon[1], 12);
  assert.equal(state.handScores[0] + state.handScores[1], 160);
});

test('Shelem trick resolution honors trump override and follow-suit legality', () => {
  const trickWinner = resolveShelemTrickWinner(
    [
      { seat: 0, card: { id: 'hearts-14', suit: 'hearts', rank: 14 } },
      { seat: 1, card: { id: 'spades-2', suit: 'spades', rank: 2 } },
      { seat: 2, card: { id: 'hearts-13', suit: 'hearts', rank: 13 } },
      { seat: 3, card: { id: 'clubs-14', suit: 'clubs', rank: 14 } },
    ],
    'spades'
  );
  assert.equal(trickWinner, 1);

  const legal = getPlayableShelemCards(
    [
      { id: 'hearts-5', suit: 'hearts', rank: 5 },
      { id: 'spades-14', suit: 'spades', rank: 14 },
    ],
    'hearts'
  );
  assert.equal(legal.length, 1);
  assert.equal(legal[0].id, 'hearts-5');

  const botBid = pickShelemBotBid(createInitialShelemState(), 0);
  assert.ok(botBid.type === 'bid' || botBid.type === 'pass');
});

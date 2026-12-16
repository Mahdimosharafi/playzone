import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dealHokmHands,
  dealHokmTwoStage,
  getLegalHokmCards,
  determineTrickWinner,
  chooseBotHokmCard,
  getNextHakemSeat,
  resolveHokmHandScore,
} from './hokmEngine';

test('dealHokmHands deals 13 unique cards to each of 4 players', () => {
  const hands = dealHokmHands();
  assert.equal(hands.length, 4);
  const seen = new Set<string>();
  for (const h of hands) {
    assert.equal(h.length, 13);
    for (const c of h) seen.add(c.id);
  }
  assert.equal(seen.size, 52);
});

test('dealHokmTwoStage deals 5 initial cards and 8 remaining unique cards per player', () => {
  const { firstFive, remainingEight } = dealHokmTwoStage();
  const seen = new Set<string>();
  for (let p = 0; p < 4; p++) {
    assert.equal(firstFive[p].length, 5);
    assert.equal(remainingEight[p].length, 8);
    for (const c of [...firstFive[p], ...remainingEight[p]]) seen.add(c.id);
  }
  assert.equal(seen.size, 52);
});

test('getLegalHokmCards enforces following lead suit when available', () => {
  const hand = [
    { id: 'hearts-14', suit: 'hearts' as const, rank: 14, label: 'A' },
    { id: 'spades-2', suit: 'spades' as const, rank: 2, label: '2' },
  ];
  const legal = getLegalHokmCards(hand, 'hearts');
  assert.equal(legal.length, 1);
  assert.equal(legal[0].id, 'hearts-14');

  const voidSuit = getLegalHokmCards(hand, 'clubs');
  assert.equal(voidSuit.length, 2);
});

test('determineTrickWinner respects trump suit over higher off-suit cards', () => {
  const winner = determineTrickWinner(
    [
      { player: 0, card: { id: 'hearts-14', suit: 'hearts', rank: 14, label: 'A' } },
      { player: 1, card: { id: 'spades-2', suit: 'spades', rank: 2, label: '2' } },
      { player: 2, card: { id: 'hearts-13', suit: 'hearts', rank: 13, label: 'K' } },
      { player: 3, card: { id: 'diamonds-14', suit: 'diamonds', rank: 14, label: 'A' } },
    ],
    'spades'
  );
  assert.equal(winner, 1);
});

test('chooseBotHokmCard always returns a legal card from hand and counts played master cards', () => {
  const hand = [
    { id: 'clubs-10', suit: 'clubs' as const, rank: 10, label: '10' },
    { id: 'spades-5', suit: 'spades' as const, rank: 5, label: '5' },
  ];
  const picked = chooseBotHokmCard(
    hand,
    [{ player: 0, card: { id: 'clubs-14', suit: 'clubs', rank: 14, label: 'A' } }],
    'spades'
  );
  assert.equal(picked.id, 'clubs-10');

  const leadHand = [
    { id: 'hearts-12', suit: 'hearts' as const, rank: 12, label: 'Q' },
    { id: 'diamonds-4', suit: 'diamonds' as const, rank: 4, label: '4' },
  ];
  const masterLead = chooseBotHokmCard(leadHand, [], 'spades', {
    playedCards: [
      { id: 'hearts-14', suit: 'hearts', rank: 14, label: 'A' },
      { id: 'hearts-13', suit: 'hearts', rank: 13, label: 'K' },
    ],
  });
  assert.equal(masterLead.id, 'hearts-12');
});

test('resolveHokmHandScore enforces 7-0 Kot (2 pts) and Hakem Kot (3 pts)', () => {
  // Hand still in progress
  assert.equal(resolveHokmHandScore(6, 0, 0, 0, 0), null);

  // Regular win (7-2)
  const normal = resolveHokmHandScore(7, 2, 1, 2, 0);
  assert.ok(normal);
  assert.equal(normal.isKot, false);
  assert.equal(normal.isHakemKot, false);
  assert.equal(normal.pointsAwarded, 1);
  assert.equal(normal.nextTeam0Sets, 2);

  // Hakem team wins 7 consecutive tricks (7-0) -> 2 pts Kot
  const kotByHakem = resolveHokmHandScore(7, 0, 2, 1, 0);
  assert.ok(kotByHakem);
  assert.equal(kotByHakem.isKot, true);
  assert.equal(kotByHakem.isHakemKot, false);
  assert.equal(kotByHakem.pointsAwarded, 2);
  assert.equal(kotByHakem.nextTeam0Sets, 4);

  // Non-Hakem team wins 7 consecutive tricks (7-0 against Hakem) -> 3 pts Hakem Kot!
  const hakemKot = resolveHokmHandScore(0, 7, 1, 4, 0);
  assert.ok(hakemKot);
  assert.equal(hakemKot.isKot, true);
  assert.equal(hakemKot.isHakemKot, true);
  assert.equal(hakemKot.pointsAwarded, 3);
  assert.equal(hakemKot.nextTeam1Sets, 7);
  assert.equal(hakemKot.matchWinner, 'team1');
});

test('getNextHakemSeat keeps Hakem when Hakem team wins and rotates clockwise when Hakem team loses', () => {
  // Team 0 seats (0, 2)
  assert.equal(getNextHakemSeat(0, 'team0'), 0);
  assert.equal(getNextHakemSeat(0, 'team1'), 1);
  assert.equal(getNextHakemSeat(2, 'team0'), 2);
  assert.equal(getNextHakemSeat(2, 'team1'), 3);

  // Team 1 seats (1, 3) — previously bugged!
  assert.equal(getNextHakemSeat(1, 'team1'), 1);
  assert.equal(getNextHakemSeat(1, 'team0'), 2);
  assert.equal(getNextHakemSeat(3, 'team1'), 3);
  assert.equal(getNextHakemSeat(3, 'team0'), 0);

  // resolveHokmHandScore returns matching nextHakemSeat
  const resOppHakemWins = resolveHokmHandScore(2, 7, 0, 0, 1);
  assert.ok(resOppHakemWins);
  assert.equal(resOppHakemWins.nextHakemSeat, 1);

  const resOppHakemLoses = resolveHokmHandScore(7, 3, 0, 0, 1);
  assert.ok(resOppHakemLoses);
  assert.equal(resOppHakemLoses.nextHakemSeat, 2);
});


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPasoorPlay,
  chooseBotPasoorCard,
  createInitialPasoorMatch,
  dealNextPasoorHand,
  getPasoorCaptureOptions,
  PASOOR_MATCH_TARGET,
  scorePasoorMatch,
  type PasoorMatchState,
  type PlayingCard,
} from './pasoorEngine';

const card = (suit: PlayingCard['suit'], rank: number): PlayingCard => ({
  id: `${suit}-${rank}`,
  suit,
  rank,
  label: String(rank),
});

test('Initial Pasoor deal has 4 floor cards without Jacks and 4 cards per player', () => {
  const match = createInitialPasoorMatch(() => 0.42);
  assert.equal(match.floor.length, 4);
  assert.equal(match.floor.some((c) => c.rank === 11), false);
  assert.equal(match.hands[0].length, 4);
  assert.equal(match.hands[1].length, 4);
  assert.equal(match.deck.length, 40);
});

test('Pasoor captures sum-to-11 (Ace counts as 1), Q/K match, and Jack sweeps non-Q/K', () => {
  const floor = [card('clubs', 2), card('diamonds', 8), card('spades', 13), card('hearts', 14)];

  // 10 + Ace(1) = 11
  const optsAce = getPasoorCaptureOptions(card('diamonds', 10), floor);
  assert.equal(optsAce.some((sub) => sub.length === 1 && sub[0].rank === 14), true);

  // 9 + 2 = 11
  const optsTwo = getPasoorCaptureOptions(card('hearts', 9), floor);
  assert.equal(optsTwo.some((sub) => sub.length === 1 && sub[0].rank === 2), true);

  // King matches King
  const optsKing = getPasoorCaptureOptions(card('clubs', 13), floor);
  assert.equal(optsKing.length, 1);
  assert.equal(optsKing[0][0].rank, 13);

  // Jack sweeps 2, 8, and Ace(14), leaving King untouched
  const optsJack = getPasoorCaptureOptions(card('spades', 11), floor);
  assert.equal(optsJack.length, 1);
  assert.equal(optsJack[0].length, 3);
  assert.equal(optsJack[0].some((c) => c.rank === 13), false);
});

test('Soor (+5) triggers when clearing floor without Jack, and NOT on Jack or final trick', () => {
  const state: PasoorMatchState = {
    deck: [
      card('hearts', 2),
      card('hearts', 3),
      card('hearts', 4),
      card('hearts', 5),
      card('diamonds', 2),
      card('diamonds', 3),
      card('diamonds', 4),
      card('diamonds', 5),
    ],
    floor: [card('clubs', 6)],
    hands: [[card('spades', 5), card('spades', 11)], [card('clubs', 9)]],
    captured: [[], []],
    soors: [0, 0],
    turn: 0,
    roundNumber: 1,
    handNumber: 1,
    matchScores: [0, 0],
    targetScore: PASOOR_MATCH_TARGET,
    lastCapturer: null,
    lastHandBreakdown: null,
    handFinished: false,
    matchWinner: null,
    statusText: '',
    finished: false,
  };

  // Clearing with 5 against 6 scores a Soor
  const soorPlay = applyPasoorPlay(state, 0, 'spades-5');
  assert.equal(soorPlay.scoredSoor, true);
  assert.equal(soorPlay.nextState.soors[0], 1);
  assert.equal(soorPlay.nextState.floor.length, 0);

  // Clearing with Jack must NOT score Soor
  const jackPlay = applyPasoorPlay(state, 0, 'spades-11');
  assert.equal(jackPlay.scoredSoor, false);
  assert.equal(jackPlay.nextState.soors[0], 0);
});

test('Pasoor scoring rewards 7+ clubs (+7), 10♦ (+3), 2♣ (+2), Aces (+1), Jacks (+1), and Soor (+5)', () => {
  const state: PasoorMatchState = {
    deck: [],
    floor: [],
    hands: [[], []],
    captured: [
      [
        card('clubs', 2),
        card('clubs', 3),
        card('clubs', 4),
        card('clubs', 5),
        card('clubs', 6),
        card('clubs', 7),
        card('clubs', 8),
        card('diamonds', 10),
        card('hearts', 14),
        card('spades', 11),
      ],
      [card('diamonds', 14)],
    ],
    soors: [1, 0],
    turn: 0,
    roundNumber: 6,
    handNumber: 1,
    matchScores: [19, 1],
    targetScore: PASOOR_MATCH_TARGET,
    lastCapturer: 0,
    lastHandBreakdown: null,
    handFinished: true,
    matchWinner: null,
    statusText: '',
    finished: true,
  };

  const breakdown = scorePasoorMatch(state);
  // 7 (clubs) + 2 (2♣) + 3 (10♦) + 1 (A) + 1 (J) + 5 (1 Soor) = 19
  assert.equal(breakdown.clubsBonus[0], 7);
  assert.equal(breakdown.tenDiamonds[0], 3);
  assert.equal(breakdown.twoClubs[0], 2);
  assert.equal(breakdown.totals[0], 19);
  assert.equal(breakdown.totals[1], 1);
  assert.equal(breakdown.winner, 0);

  const botPick = chooseBotPasoorCard(
    [card('spades', 3), card('hearts', 7)],
    [card('diamonds', 10), card('clubs', 1)]
  );
  assert.equal(botPick.id, 'spades-3');
});

test('Pasoor match continues across multiple hands until target 63 points is reached', () => {
  const nearEndState: PasoorMatchState = {
    deck: [],
    floor: [card('diamonds', 10)],
    hands: [[card('spades', 9)], [card('clubs', 14)]],
    captured: [[], []],
    soors: [0, 0],
    turn: 0,
    roundNumber: 6,
    handNumber: 1,
    matchScores: [40, 22],
    targetScore: PASOOR_MATCH_TARGET,
    lastCapturer: null,
    lastHandBreakdown: null,
    handFinished: false,
    matchWinner: null,
    statusText: '',
    finished: false,
  };

  const p0Play = applyPasoorPlay(nearEndState, 0, 'spades-9');
  assert.equal(p0Play.nextState.handFinished, false);
  const p1Play = applyPasoorPlay(p0Play.nextState, 1, 'clubs-14');
  // P1 captures 10♦ with Ace(14): 3 (10♦) + 1 (A) = 4 pts -> matchScores [40, 26], still under 63
  assert.equal(p1Play.nextState.handFinished, true);
  assert.equal(p1Play.nextState.finished, false);
  assert.equal(p1Play.nextState.matchWinner, null);

  const nextHand = dealNextPasoorHand(p1Play.nextState, () => 0.42);
  assert.equal(nextHand.handNumber, 2);
  assert.deepEqual(nextHand.matchScores, [40, 26]);
  assert.equal(nextHand.handFinished, false);

  // Now simulate crossing 63 points -> full match finishes
  const finishState: PasoorMatchState = {
    ...nearEndState,
    matchScores: [60, 20],
    hands: [[card('diamonds', 14)], [card('clubs', 2)]],
    floor: [card('diamonds', 10)],
  };
  const winPlay1 = applyPasoorPlay(finishState, 0, 'diamonds-14'); // captures 10♦ (+4 -> 64 >= 63)
  const winPlay2 = applyPasoorPlay(winPlay1.nextState, 1, 'clubs-2');
  assert.equal(winPlay2.nextState.handFinished, true);
  assert.equal(winPlay2.nextState.finished, true);
  assert.equal(winPlay2.nextState.matchWinner, 0);
  assert.ok(winPlay2.nextState.matchScores[0] >= PASOOR_MATCH_TARGET);
});

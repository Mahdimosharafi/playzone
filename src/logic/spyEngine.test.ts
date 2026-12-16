import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accuseSoloSpySuspect,
  askSoloSpySuspect,
  createPartySpyRound,
  createSoloSpyMatch,
  SPY_LOCATIONS,
} from './spyEngine';

test('solo spy match creates 4 suspects with exactly 1 hidden spy and answers match role', () => {
  const match = createSoloSpyMatch('airport');
  assert.equal(match.location.id, 'airport');
  assert.equal(match.suspects.length, 4);
  const spies = match.suspects.filter((s) => s.isSpy);
  assert.equal(spies.length, 1);

  const citizen = match.suspects.find((s) => !s.isSpy)!;
  const asked = askSoloSpySuspect(match, citizen.id, 'equipment');
  assert.equal(asked.nextState.questionsLeft, 5);
  assert.equal(asked.nextState.log[0].answer, match.location.citizenClues.equipment);

  const spy = spies[0];
  const askedSpy = askSoloSpySuspect(asked.nextState, spy.id, 'equipment');
  assert.equal(askedSpy.nextState.log[0].answer, match.location.spySlips.equipment);
});

test('accusing real spy wins solo match and accusing citizen loses', () => {
  const match = createSoloSpyMatch('metro');
  const winRes = accuseSoloSpySuspect(match, match.spySuspectId);
  assert.equal(winRes.won, true);
  assert.equal(winRes.nextState.phase, 'won');

  const match2 = createSoloSpyMatch('metro');
  const citizen = match2.suspects.find((s) => !s.isSpy)!;
  const loseRes = accuseSoloSpySuspect(match2, citizen.id);
  assert.equal(loseRes.won, false);
  assert.equal(loseRes.nextState.phase, 'lost');
});

test('party spy round distributes requested spy count and valid location', () => {
  assert.ok(SPY_LOCATIONS.length >= 12);
  const round = createPartySpyRound(['مهدی', 'آرمان', 'سارا', 'کیان', 'نیلوفر', 'پویا'], 2);
  assert.equal(round.seats.length, 6);
  assert.equal(round.seats.filter((s) => s.isSpy).length, 2);
});

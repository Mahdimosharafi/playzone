import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addPantomimeFoul,
  advanceNextPantomimeTurn,
  computePotentialPantomimePoints,
  createInitialPantomimeMatch,
  getPantomimeRankings,
  getTimeForDifficulty,
  hasTopScoreTie,
  PANTOMIME_CATEGORIES,
  PANTOMIME_GOLDEN_WORDS,
  PANTOMIME_WORDS,
  resolvePantomimeTurn,
  revealPantomimeWord,
  selectGoldenChallenge,
  selectPantomimeCategory,
  selectPantomimeDifficulty,
  startPantomimeActing,
  startTieBreakerRound,
  swapPantomimeWord,
} from './pantomimeEngine';

test('Pantomime catalog has 14 diverse categories and rich Golden 30-pt phrases', () => {
  assert.equal(PANTOMIME_CATEGORIES.length, 14);
  assert.ok(PANTOMIME_GOLDEN_WORDS.length >= 15);
  for (const cat of PANTOMIME_CATEGORIES) {
    assert.ok(PANTOMIME_WORDS[cat.id][3].length >= 10, `${cat.id} tier 3 should have >=10 words`);
    assert.ok(PANTOMIME_WORDS[cat.id][5].length >= 10, `${cat.id} tier 5 should have >=10 words`);
    assert.ok(PANTOMIME_WORDS[cat.id][7].length >= 10, `${cat.id} tier 7 should have >=10 words`);
  }
});

test('Golden 30-pt challenge works once per team, grants +60s, disables swap, and deducts 5 per foul', () => {
  let state = createInitialPantomimeMatch({
    teamNames: ['قرمز', 'آبی'],
    roundsPerTeam: 2,
    baseSeconds: 60,
    enabledCategories: ['cinema', 'tech', 'emotions'],
  });

  state = selectGoldenChallenge(state, () => 0);
  assert.equal(state.phase, 'ready-reveal');
  assert.equal(state.selectedCategory, 'golden');
  assert.equal(state.selectedDifficulty, 30);
  assert.equal(state.turnDurationSec, 120);
  assert.equal(state.swapsLeft, 0);
  assert.equal(state.teams[0].goldenUsed, true);
  assert.equal(state.teams[1].goldenUsed, false);

  // Swap should be blocked on golden card
  const goldenWord = state.currentWord;
  state = swapPantomimeWord(state, () => 0.5);
  assert.equal(state.currentWord, goldenWord);

  state = startPantomimeActing(state);
  state = addPantomimeFoul(state); // -5 on Golden 30
  assert.equal(computePotentialPantomimePoints(30, 1), 25);

  state = resolvePantomimeTurn(state, true, 10);
  assert.equal(state.teams[0].score, 25);

  // Team 2 picks regular 5-pt word -> advances to Round 2 Team 1
  state = advanceNextPantomimeTurn(state);
  assert.equal(state.activeTeamIdx, 1);
  state = selectPantomimeCategory(state, 'tech');
  state = selectPantomimeDifficulty(state, 5, () => 0);
  state = startPantomimeActing(state);
  state = resolvePantomimeTurn(state, true, 5);
  state = advanceNextPantomimeTurn(state);

  // Team 1 already used Golden 30 -> selecting Golden again must be ignored!
  assert.equal(state.activeTeamIdx, 0);
  assert.equal(state.teams[0].goldenUsed, true);
  const before = state;
  state = selectGoldenChallenge(state, () => 0.2);
  assert.equal(state, before);
});

test('Pantomime turn enforces 3/5/7 scoring, foul deduction, swap limit, and timer scaling', () => {
  let state = createInitialPantomimeMatch({
    teamNames: ['قرمز', 'آبی'],
    roundsPerTeam: 2,
    baseSeconds: 60,
    enabledCategories: ['cinema', 'funny'],
  });

  assert.equal(getTimeForDifficulty(60, 3), 60);
  assert.equal(getTimeForDifficulty(60, 5), 75);
  assert.equal(getTimeForDifficulty(60, 7), 90);

  state = selectPantomimeCategory(state, 'cinema');
  assert.equal(state.phase, 'pick-difficulty');

  state = selectPantomimeDifficulty(state, 7, () => 0);
  assert.equal(state.phase, 'ready-reveal');
  assert.equal(state.turnDurationSec, 90);
  assert.equal(state.swapsLeft, 1);

  const firstWord = state.currentWord;
  state = revealPantomimeWord(state);
  assert.equal(state.wordRevealed, true);

  state = swapPantomimeWord(state, () => 0);
  assert.notEqual(state.currentWord, firstWord);
  assert.equal(state.swapsLeft, 0);

  const afterSwapWord = state.currentWord;
  state = swapPantomimeWord(state, () => 0.5);
  assert.equal(state.currentWord, afterSwapWord);

  state = startPantomimeActing(state);
  assert.equal(state.phase, 'acting');
  assert.equal(state.wordRevealed, false);

  state = addPantomimeFoul(state);
  state = addPantomimeFoul(state);
  assert.equal(state.turnFouls, 2);

  state = resolvePantomimeTurn(state, true, 18);
  assert.equal(state.phase, 'round-result');
  assert.equal(state.lastTurn?.pointsEarned, 5);
  assert.equal(state.teams[0].score, 5);
});

test('Pantomime advances through teams and rounds cleanly and supports tiebreaker', () => {
  let state = createInitialPantomimeMatch({
    teamNames: ['تیم الف', 'تیم ب'],
    roundsPerTeam: 1,
    baseSeconds: 60,
    enabledCategories: ['objects'],
  });

  state = selectPantomimeCategory(state, 'objects');
  state = selectPantomimeDifficulty(state, 3, () => 0);
  state = startPantomimeActing(state);
  state = resolvePantomimeTurn(state, true, 12);
  state = advanceNextPantomimeTurn(state);
  assert.equal(state.activeTeamIdx, 1);
  assert.equal(state.currentRound, 1);

  state = selectPantomimeCategory(state, 'objects');
  state = selectPantomimeDifficulty(state, 3, () => 0);
  state = startPantomimeActing(state);
  state = resolvePantomimeTurn(state, true, 20);
  state = advanceNextPantomimeTurn(state);
  assert.equal(state.phase, 'finished');
  assert.equal(hasTopScoreTie(state.teams), true);

  state = startTieBreakerRound(state);
  assert.equal(state.phase, 'pick-category');
  assert.equal(state.currentRound, 2);
  assert.equal(state.isTieBreaker, true);

  const rankings = getPantomimeRankings(state.teams);
  assert.equal(rankings.length, 2);
});

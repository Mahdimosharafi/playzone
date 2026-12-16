import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSIAN_WORDS, evaluateGuess, getKeyboardStatuses } from './wordGuess';

test('all curated Persian words are exactly 5 characters', () => {
  for (const entry of PERSIAN_WORDS) {
    assert.equal(Array.from(entry.word).length, 5, `Word ${entry.word} should have length 5`);
  }
});

test('evaluateGuess handles exact, present, and duplicate letters properly', () => {
  // target: باران (ب, ا, ر, ا, ن)
  // guess:  آسمان (آ, س, م, ا, ن) -> index 3 'ا' correct, index 4 'ن' correct
  assert.deepEqual(evaluateGuess('آسمان', 'باران'), [
    'absent',
    'absent',
    'absent',
    'correct',
    'correct',
  ]);

  // duplicate letter handling: guess has two 'ا', target 'ستاره' has one 'ا' at index 2
  // guess: 'باران' (ب, ا, ر, ا, ن) -> index 1 'ا' present, index 2 'ر' present, index 3 'ا' absent
  assert.deepEqual(evaluateGuess('باران', 'ستاره'), [
    'absent',
    'present',
    'present',
    'absent',
    'absent',
  ]);
});

test('getKeyboardStatuses promotes highest priority feedback', () => {
  const status = getKeyboardStatuses(['آسمان', 'باران'], 'باران');
  assert.equal(status['ا'], 'correct');
  assert.equal(status['ب'], 'correct');
  assert.equal(status['س'], 'absent');
});

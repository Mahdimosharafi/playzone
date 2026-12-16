import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSoloMafiaSeats,
  evaluateMafiaWinner,
  resolveMafiaNight,
} from './mafiaEngine.ts';

test('buildSoloMafiaSeats creates 6 players with 2 mafia and 4 citizens', () => {
  const seats = buildSoloMafiaSeats('مهدی');
  assert.equal(seats.length, 6);
  assert.equal(seats.filter((s) => s.isMafia).length, 2);
  assert.equal(seats.filter((s) => !s.isMafia).length, 4);
  assert.equal(seats[0].name, 'مهدی');
});

test('evaluateMafiaWinner detects city win and mafia win accurately', () => {
  assert.equal(
    evaluateMafiaWinner([
      { alive: true, isMafia: false },
      { alive: true, isMafia: false },
      { alive: false, isMafia: true },
    ]),
    'city'
  );
  assert.equal(
    evaluateMafiaWinner([
      { alive: true, isMafia: false },
      { alive: true, isMafia: true },
      { alive: false, isMafia: false },
    ]),
    'mafia'
  );
  assert.equal(
    evaluateMafiaWinner([
      { alive: true, isMafia: false },
      { alive: true, isMafia: false },
      { alive: true, isMafia: true },
    ]),
    null
  );
});

test('resolveMafiaNight handles doctor save and mafia shot', () => {
  const seats = buildSoloMafiaSeats('شما');
  seats[0].role = 'دکتر';
  seats[0].isMafia = false;
  seats[1].role = 'پدرخوانده (مافیا)';
  seats[1].isMafia = true;
  seats[2].role = 'شهروند';
  seats[2].isMafia = false;

  const outcome = resolveMafiaNight(seats, 2);
  assert.ok(outcome.report.length > 0);
  assert.equal(outcome.nextPlayers.length, 6);
});

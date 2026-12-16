import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTournamentView,
  calculateTournamentMatchPoints,
  claimPreviousWeekTournamentReward,
  claimTournamentMilestoneReward,
  createInitialTournamentDatabase,
  enrollPlayerInTournament,
  ensureCurrentTournamentWeek,
  getCurrentWeekKey,
  getPrizeForRank,
  recordMatchInTournaments,
} from './tournamentEngine.ts';

test('weekly tournament database initializes all 3 weekly leagues with ranked players', () => {
  const db = createInitialTournamentDatabase(new Date('2026-12-13T10:00:00Z'));
  assert.equal(db.weekKey, getCurrentWeekKey(new Date('2026-12-13T10:00:00Z')));
  assert.ok(db.tournaments['hokm-cup'].participants.length >= 10);
  assert.ok(db.tournaments['mind-word-league'].participants.length >= 10);
  assert.ok(db.tournaments['party-cards-grandprix'].participants.length >= 10);
});

test('winning matches adds points, promotes rank, and unlocks coin + gem milestone rewards', () => {
  let db = createInitialTournamentDatabase(new Date('2026-12-13T10:00:00Z'));
  const enrollRes = enrollPlayerInTournament(db, 'hokm-cup', 'مهدی‌تستر', 12);
  db = enrollRes.nextDb;
  assert.equal(enrollRes.enrolledNow, true);

  // Record 6 strong wins in hokm to reach #1 rank
  for (let i = 0; i < 6; i++) {
    const rec = recordMatchInTournaments(db, {
      playerName: 'مهدی‌تستر',
      level: 12,
      gameId: 'hokm',
      won: true,
      score: 900,
    });
    db = rec.nextDb;
    assert.ok(rec.pointsAdded >= 200);
    assert.ok(rec.affectedTournamentIds.includes('hokm-cup'));
  }

  const view = buildTournamentView(db, 'hokm-cup', 'مهدی‌تستر');
  assert.equal(view.playerRank, 1);
  assert.equal(view.projectedCoins, 15000);
  assert.equal(view.projectedGems, 120);

  // Claim champion milestone reward
  const claim1 = claimTournamentMilestoneReward(db, 'hokm-cup', 'مهدی‌تستر', 'champion');
  assert.equal(claim1.coinsGranted, 5000);
  assert.equal(claim1.gemsGranted, 100);
  db = claim1.nextDb;

  // Prevent double claiming
  const claimDup = claimTournamentMilestoneReward(db, 'hokm-cup', 'مهدی‌تستر', 'champion');
  assert.equal(claimDup.coinsGranted, 0);
  assert.ok(claimDup.error);
});

test('calculateTournamentMatchPoints rewards wins and score cleanly', () => {
  const lossPts = calculateTournamentMatchPoints({ won: false, score: 100 });
  const winPts = calculateTournamentMatchPoints({ won: true, score: 1200 });
  assert.ok(winPts > lossPts);
});

test('week rollover snapshots top 10 winners and lets eligible player claim past-week prize once', () => {
  const week1Date = new Date('2026-12-07T10:00:00Z');
  const week2Date = new Date('2026-12-14T10:00:00Z');
  const dbWeek1 = createInitialTournamentDatabase(week1Date);
  const rolled = ensureCurrentTournamentWeek(dbWeek1, week2Date);

  assert.notEqual(rolled.weekKey, dbWeek1.weekKey);
  assert.ok(rolled.previousWeekClaims.length >= 10);

  const claimable = rolled.previousWeekClaims.find((c) => c.playerName === 'آرمان' && c.tournamentId === 'hokm-cup');
  assert.ok(claimable);
  const expected = getPrizeForRank(
    buildTournamentView(dbWeek1, 'hokm-cup', 'آرمان').definition,
    claimable!.rank
  );
  assert.equal(claimable!.coins, expected.coins);

  const claimed = claimPreviousWeekTournamentReward(rolled, 'hokm-cup', claimable!.weekKey, 'آرمان');
  assert.equal(claimed.coinsGranted, claimable!.coins);
  assert.equal(claimed.gemsGranted, claimable!.gems);

  const claimedAgain = claimPreviousWeekTournamentReward(
    claimed.nextDb,
    'hokm-cup',
    claimable!.weekKey,
    'آرمان'
  );
  assert.equal(claimedAgain.coinsGranted, 0);
});

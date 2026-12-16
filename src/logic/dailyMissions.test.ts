import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_BONUS_CHEST,
  DAILY_MISSIONS_CATALOG,
  applyMissionEvent,
  claimBonusChest,
  claimMissionById,
  createInitialMissionsState,
  ensureCurrentDayMissions,
  getClaimableMissionsCount,
  getMissionStatusList,
} from './dailyMissions';

test('createInitialMissionsState seeds all missions at zero for the given dayKey', () => {
  const state = createInitialMissionsState('2026-12-14');
  assert.equal(state.dayKey, '2026-12-14');
  assert.equal(state.claimedIds.length, 0);
  assert.equal(state.bonusChestClaimed, false);
  for (const m of DAILY_MISSIONS_CATALOG) {
    assert.equal(state.progress[m.id], 0);
  }
});

test('winning 2 Hokm games completes Sultan Hokm mission and tracks variety/triad wins', () => {
  let state = createInitialMissionsState('2026-12-14');
  let res = applyMissionEvent(state, { type: 'game_complete', gameId: 'hokm', won: true }, '2026-12-14');
  state = res.nextMissions;
  assert.equal(state.progress['win_hokm_2'], 1);
  assert.equal(state.progress['win_any_3'], 1);
  assert.equal(state.progress['play_variety_3'], 1);
  assert.equal(res.newlyCompleted.length, 0);

  // Second Hokm win completes win_hokm_2 without duplicating play_variety_3
  res = applyMissionEvent(state, { type: 'game_complete', gameId: 'hokm', won: true }, '2026-12-14');
  state = res.nextMissions;
  assert.equal(state.progress['win_hokm_2'], 2);
  assert.equal(state.progress['win_any_3'], 2);
  assert.equal(state.progress['play_variety_3'], 1);
  assert.ok(res.newlyCompleted.some((m) => m.id === 'win_hokm_2'));
  assert.equal(getClaimableMissionsCount(state, '2026-12-14'), 1);

  const claim = claimMissionById(state, 'win_hokm_2', '2026-12-14');
  assert.equal(claim.coinsGranted, 450);
  assert.equal(claim.gemsGranted, 12);
  assert.ok(claim.nextMissions.claimedIds.includes('win_hokm_2'));

  // Double-claim is blocked cleanly
  const repeatClaim = claimMissionById(claim.nextMissions, 'win_hokm_2', '2026-12-14');
  assert.equal(repeatClaim.coinsGranted, 0);
  assert.equal(repeatClaim.gemsGranted, 0);
  assert.ok(repeatClaim.error);
});

test('sending 5 online stickers completes sticker mission and caps at 5', () => {
  let state = createInitialMissionsState('2026-12-14');
  for (let i = 0; i < 6; i++) {
    state = applyMissionEvent(state, { type: 'sticker_sent' }, '2026-12-14').nextMissions;
  }
  assert.equal(state.progress['send_stickers_5'], 5);

  const list = getMissionStatusList(state, '2026-12-14');
  const stickerMission = list.find((m) => m.id === 'send_stickers_5');
  assert.ok(stickerMission);
  assert.equal(stickerMission.completed, true);
  assert.equal(stickerMission.percent, 100);
});

test('claiming 3 missions unlocks the Daily Bonus Chest once, and day rollover resets cleanly', () => {
  let state = createInitialMissionsState('2026-12-14');
  // Complete 3 distinct missions: win_word_or_esm, win_mind_strategy, lobby_chat_3
  state = applyMissionEvent(state, { type: 'game_complete', gameId: 'esm-famil', won: true }, '2026-12-14').nextMissions;
  state = applyMissionEvent(state, { type: 'game_complete', gameId: 'chess', won: true }, '2026-12-14').nextMissions;
  for (let i = 0; i < 3; i++) {
    state = applyMissionEvent(state, { type: 'lobby_chat_sent' }, '2026-12-14').nextMissions;
  }

  // Chest blocked before 3 claims
  const blockedChest = claimBonusChest(state, '2026-12-14');
  assert.equal(blockedChest.coinsGranted, 0);
  assert.ok(blockedChest.error);

  state = claimMissionById(state, 'win_word_or_esm', '2026-12-14').nextMissions;
  state = claimMissionById(state, 'win_mind_strategy', '2026-12-14').nextMissions;
  state = claimMissionById(state, 'lobby_chat_3', '2026-12-14').nextMissions;

  // Now chest unlocks!
  const chest = claimBonusChest(state, '2026-12-14');
  assert.equal(chest.coinsGranted, DAILY_BONUS_CHEST.rewardCoins);
  assert.equal(chest.gemsGranted, DAILY_BONUS_CHEST.rewardGems);
  assert.equal(chest.nextMissions.bonusChestClaimed, true);

  // Double chest claim blocked
  const chestAgain = claimBonusChest(chest.nextMissions, '2026-12-14');
  assert.equal(chestAgain.coinsGranted, 0);
  assert.ok(chestAgain.error);

  // Next day resets cleanly
  const rolled = ensureCurrentDayMissions(chest.nextMissions, '2026-12-15');
  assert.equal(rolled.dayKey, '2026-12-15');
  assert.equal(rolled.claimedIds.length, 0);
  assert.equal(rolled.bonusChestClaimed, false);
  assert.equal(rolled.progress['win_word_or_esm'], 0);
});

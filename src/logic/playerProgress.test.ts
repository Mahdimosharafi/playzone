import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialPlayerState,
  applyGameResult,
  claimDailyReward,
  exchangeGemsForCoins,
  markAllNotificationsRead,
  normalizeVolumePercent,
  updateAudioSettings,
} from './playerProgress';

test('initial player state matches PlayZone defaults', () => {
  const state = createInitialPlayerState();
  assert.equal(state.name, 'Mahdi');
  assert.equal(state.level, 12);
  assert.equal(state.coins, 12450);
  assert.equal(state.gems, 320);
  assert.equal(state.dailyRewardClaimed, false);
  assert.equal(state.soundEnabled, true);
  assert.equal(state.sfxVolume, 80);
  assert.equal(state.musicEnabled, true);
  assert.equal(state.musicVolume, 70);
});

test('applyGameResult updates coins, stats, and levels up when XP overflows', () => {
  const initial = createInitialPlayerState();
  const next = applyGameResult(initial, 'word-guess', {
    won: true,
    score: 750,
    coinsEarned: 120,
    xpEarned: 250,
  });

  assert.equal(next.coins, 12570);
  assert.equal(next.level, 13);
  assert.equal(next.xp, 90);
  assert.equal(next.stats['word-guess'].played, initial.stats['word-guess'].played + 1);
  assert.equal(next.stats['word-guess'].wins, initial.stats['word-guess'].wins + 1);
  assert.equal(next.stats['word-guess'].bestScore, 750);
});

test('claimDailyReward grants coins and gems once per day', () => {
  const initial = createInitialPlayerState();
  const first = claimDailyReward(initial);
  assert.ok(first.coinsGranted > 0);
  assert.equal(first.gemsGranted, 15);
  assert.equal(first.nextState.dailyRewardClaimed, true);

  const second = claimDailyReward(first.nextState);
  assert.equal(second.coinsGranted, 0);
  assert.equal(second.nextState.coins, first.nextState.coins);
});

test('exchangeGemsForCoins validates gem balance', () => {
  const initial = createInitialPlayerState();
  assert.equal(exchangeGemsForCoins(initial, 9999, 1000), null);
  const updated = exchangeGemsForCoins(initial, 50, 1000);
  assert.ok(updated);
  assert.equal(updated.gems, 270);
  assert.equal(updated.coins, 13450);
});

test('markAllNotificationsRead marks all unread alerts as read', () => {
  const initial = createInitialPlayerState();
  assert.ok(initial.notifications.some((n) => !n.read));
  const updated = markAllNotificationsRead(initial);
  assert.equal(updated.notifications.every((n) => n.read), true);
});

test('updateAudioSettings adjusts sound effect and music volumes independently with clamping', () => {
  const initial = createInitialPlayerState();
  assert.equal(normalizeVolumePercent(-15, 50), 0);
  assert.equal(normalizeVolumePercent(145, 50), 100);

  // Adjusting SFX volume leaves music untouched
  const sfxChanged = updateAudioSettings(initial, { sfxVolume: 35 });
  assert.equal(sfxChanged.sfxVolume, 35);
  assert.equal(sfxChanged.soundEnabled, true);
  assert.equal(sfxChanged.musicVolume, 70);
  assert.equal(sfxChanged.musicEnabled, true);

  // Setting music volume to 0 mutes music without affecting SFX
  const musicMuted = updateAudioSettings(sfxChanged, { musicVolume: 0 });
  assert.equal(musicMuted.musicVolume, 0);
  assert.equal(musicMuted.musicEnabled, false);
  assert.equal(musicMuted.sfxVolume, 35);
  assert.equal(musicMuted.soundEnabled, true);

  // Toggling music back on from 0 restores default 70%
  const musicRestored = updateAudioSettings(musicMuted, { musicEnabled: true });
  assert.equal(musicRestored.musicEnabled, true);
  assert.equal(musicRestored.musicVolume, 70);
  assert.equal(musicRestored.sfxVolume, 35);

  // Win and loss sound effects default cleanly and update independently
  assert.equal(initial.winSoundEffect, 'fanfare');
  assert.equal(initial.loseSoundEffect, 'trombone');

  const winUpdated = updateAudioSettings(musicRestored, { winSoundEffect: 'arcade' });
  assert.equal(winUpdated.winSoundEffect, 'arcade');
  assert.equal(winUpdated.loseSoundEffect, 'trombone');
  assert.equal(winUpdated.sfxVolume, 35);

  const loseUpdated = updateAudioSettings(winUpdated, { loseSoundEffect: 'soft-sigh' });
  assert.equal(loseUpdated.winSoundEffect, 'arcade');
  assert.equal(loseUpdated.loseSoundEffect, 'soft-sigh');

  // Invalid values preserve previous valid preset
  const invalidIgnored = updateAudioSettings(loseUpdated, {
    winSoundEffect: 'nonexistent' as unknown as 'fanfare',
  });
  assert.equal(invalidIgnored.winSoundEffect, 'arcade');

  // UI click SFX and background ambient track update independently and validate fallback
  assert.equal(initial.uiSoundEffect, 'classic');
  assert.equal(initial.ambientTrack, 'off');

  const uiAndAmbient = updateAudioSettings(invalidIgnored, {
    uiSoundEffect: 'crystal',
    ambientTrack: 'oasis-harp',
  });
  assert.equal(uiAndAmbient.uiSoundEffect, 'crystal');
  assert.equal(uiAndAmbient.ambientTrack, 'oasis-harp');
  assert.equal(uiAndAmbient.winSoundEffect, 'arcade');

  const badTrackIgnored = updateAudioSettings(uiAndAmbient, {
    uiSoundEffect: 'bad-ui' as unknown as 'classic',
    ambientTrack: 'bad-track' as unknown as 'off',
  });
  assert.equal(badTrackIgnored.uiSoundEffect, 'crystal');
  assert.equal(badTrackIgnored.ambientTrack, 'oasis-harp');
});

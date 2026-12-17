import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMBIENT_MUSIC_TRACKS,
  DEFAULT_AMBIENT_TRACK,
  DEFAULT_LOSE_SOUND_EFFECT,
  DEFAULT_UI_SOUND_EFFECT,
  DEFAULT_WIN_SOUND_EFFECT,
  LOSE_SOUND_PRESETS,
  UI_SOUND_PRESETS,
  WIN_SOUND_PRESETS,
  normalizeAmbientMusicTrack,
  normalizeLoseSoundEffect,
  normalizeUiSoundEffect,
  normalizeWinSoundEffect,
} from './audioPresets.ts';

test('preset catalogs offer rich expanded options with unique IDs', () => {
  assert.ok(WIN_SOUND_PRESETS.length >= 8);
  assert.ok(LOSE_SOUND_PRESETS.length >= 8);
  assert.ok(UI_SOUND_PRESETS.length >= 6);
  assert.ok(AMBIENT_MUSIC_TRACKS.length >= 6);

  assert.equal(new Set(WIN_SOUND_PRESETS.map((p) => p.id)).size, WIN_SOUND_PRESETS.length);
  assert.equal(new Set(LOSE_SOUND_PRESETS.map((p) => p.id)).size, LOSE_SOUND_PRESETS.length);
  assert.equal(new Set(UI_SOUND_PRESETS.map((p) => p.id)).size, UI_SOUND_PRESETS.length);
  assert.equal(new Set(AMBIENT_MUSIC_TRACKS.map((t) => t.id)).size, AMBIENT_MUSIC_TRACKS.length);
});

test('audio preset normalizers preserve valid IDs and fall back cleanly', () => {
  assert.equal(normalizeWinSoundEffect('santoor'), 'santoor');
  assert.equal(normalizeWinSoundEffect('bad-win'), DEFAULT_WIN_SOUND_EFFECT);

  assert.equal(normalizeLoseSoundEffect('gong'), 'gong');
  assert.equal(normalizeLoseSoundEffect('bad-lose'), DEFAULT_LOSE_SOUND_EFFECT);

  assert.equal(normalizeUiSoundEffect('crystal'), 'crystal');
  assert.equal(normalizeUiSoundEffect('chime-tap'), 'chime-tap');
  assert.equal(normalizeUiSoundEffect('bad-ui'), DEFAULT_UI_SOUND_EFFECT);

  assert.equal(normalizeAmbientMusicTrack('oasis-harp'), 'oasis-harp');
  assert.equal(normalizeAmbientMusicTrack('unknown-track'), DEFAULT_AMBIENT_TRACK);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHardSongRounds, isVocalTrackCandidate, type RawTrackCandidate } from './songQuiz.ts';

test('isVocalTrackCandidate filters out instrumental and karaoke tracks', () => {
  assert.equal(
    isVocalTrackCandidate({
      trackName: 'Piano Instrumental',
      artistName: 'Test Artist',
      previewUrl: 'https://example.com/1.m4a',
    }),
    false
  );
  assert.equal(
    isVocalTrackCandidate({
      trackName: 'قطعه بی‌کلام باران',
      artistName: 'Test Artist',
      previewUrl: 'https://example.com/2.m4a',
    }),
    false
  );
  assert.equal(
    isVocalTrackCandidate({
      trackName: 'ژاکت',
      artistName: 'محسن چاوشی',
      previewUrl: 'https://example.com/3.m4a',
    }),
    true
  );
});

test('buildHardSongRounds prefers same-artist distractors and sets chorus start offset', () => {
  const pool: RawTrackCandidate[] = [
    { trackId: 1, trackName: 'آهنگ اول', artistName: 'Mohsen Chavoshi', previewUrl: 'https://a/1.m4a' },
    { trackId: 2, trackName: 'آهنگ دوم', artistName: 'Mohsen Chavoshi', previewUrl: 'https://a/2.m4a' },
    { trackId: 3, trackName: 'آهنگ سوم', artistName: 'Mohsen Chavoshi', previewUrl: 'https://a/3.m4a' },
    { trackId: 4, trackName: 'آهنگ چهارم', artistName: 'Mohsen Chavoshi', previewUrl: 'https://a/4.m4a' },
    { trackId: 5, trackName: 'Other Song', artistName: 'Other Singer', previewUrl: 'https://a/5.m4a' },
  ];

  const rounds = buildHardSongRounds(pool, 'persian', 2);
  assert.equal(rounds.length, 2);
  for (const r of rounds) {
    assert.equal(r.options.length, 4);
    assert.ok(r.suggestedStartSec >= 7);
    assert.ok(r.options[r.correctIdx].includes(r.correctTitle));
    if (r.correctArtist === 'Mohsen Chavoshi') {
      assert.equal(r.isSameArtistHardMode, true);
      for (const opt of r.options) {
        assert.ok(opt.includes('Mohsen Chavoshi'));
      }
    }
  }
});

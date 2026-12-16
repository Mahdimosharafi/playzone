import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_VOICE_CLIP_MS,
  countUnseenRoomMessages,
  createSavedVoiceRecording,
  formatRecordingClock,
  formatVoiceDuration,
  getLatestUnseenVoiceMessage,
  isVoiceRecordingDurationSufficient,
  loadSavedVoiceRecordings,
  normalizeVoicePeers,
  normalizeVoiceWaveform,
  pruneRoomVoicePayloads,
  readActiveVoiceHandoffRoom,
  removeSavedVoiceRecording,
  sanitizeLobbyChatText,
  saveActiveVoiceHandoffRoom,
  saveVoiceRecordingsToStorage,
  shouldAutoResumeVoiceRoom,
  shouldInitiateRtcOffer,
  upsertSavedVoiceRecording,
  validateVoicePayload,
  type LobbyMessageLike,
} from './lobbyVoiceUtils.ts';

test('shouldInitiateRtcOffer is asymmetric and deterministic for any distinct pair', () => {
  assert.equal(shouldInitiateRtcOffer('Ali', 'Ali'), false);
  assert.equal(shouldInitiateRtcOffer('', 'Sara'), false);

  const pairs: Array<[string, string]> = [
    ['آرمان', 'سارا'],
    ['Mahdi', 'کیان'],
    ['player1', 'player2'],
  ];
  for (const [a, b] of pairs) {
    const ab = shouldInitiateRtcOffer(a, b);
    const ba = shouldInitiateRtcOffer(b, a);
    assert.notEqual(ab, ba, `Exactly one side must initiate for ${a} vs ${b}`);
  }
});

test('normalizeVoicePeers deduplicates, trims, and filters invalid names', () => {
  const normalized = normalizeVoicePeers([' آرمان ', '', 123, 'آرمان', 'سارا', null, 'کیان']);
  assert.deepEqual(normalized, ['آرمان', 'سارا', 'کیان']);
});

test('sanitizeLobbyChatText collapses whitespace and caps length', () => {
  assert.equal(sanitizeLobbyChatText('  سلام   بچه‌ها  '), 'سلام بچه‌ها');
  assert.equal(sanitizeLobbyChatText('   '), '');
  assert.equal(sanitizeLobbyChatText('الف'.repeat(250)).length, 200);
});

test('formatVoiceDuration and formatRecordingClock format durations accurately', () => {
  assert.equal(formatVoiceDuration(0), '۱ ثانیه');
  assert.equal(formatVoiceDuration(3400), '۳ ثانیه');
  assert.equal(formatRecordingClock(0), '0:00');
  assert.equal(formatRecordingClock(5400), '0:05');
  assert.equal(formatRecordingClock(65_000), '1:05');
});

test('validateVoicePayload enforces base64, mimeType, duration clamping, and waveform', () => {
  const badEmpty = validateVoicePayload({ audioBase64: '', mimeType: 'audio/webm' });
  assert.equal(badEmpty.ok, false);

  const badMime = validateVoicePayload({ audioBase64: 'AAAA', mimeType: 'application/javascript' });
  assert.equal(badMime.ok, false);

  const valid = validateVoicePayload({
    audioBase64: 'AAAAbbbbCCCC',
    mimeType: 'audio/webm;codecs=opus',
    durationMs: 25_000,
    title: '  حکم   دست منه!  ',
    waveform: [5, 60, 140],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.voice.mimeType, 'audio/webm');
    assert.equal(valid.voice.durationMs, MAX_VOICE_CLIP_MS);
    assert.equal(valid.voice.title, 'حکم دست منه!');
    assert.equal(valid.voice.waveform?.length, 16);
    assert.ok(valid.voice.waveform!.every((v) => v >= 18 && v <= 100));
  }
});

test('normalizeVoiceWaveform builds deterministic 16-bar fallback when absent', () => {
  const a = normalizeVoiceWaveform(null, 16, 'sample-seed-1');
  const b = normalizeVoiceWaveform(null, 16, 'sample-seed-1');
  assert.equal(a.length, 16);
  assert.deepEqual(a, b);
});

test('saved voice recordings upsert, dedupe, remove, and roundtrip through storage', () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  const c1 = createSavedVoiceRecording({
    id: 'clip-1',
    title: 'سلام رفقا',
    audioBase64: 'AAAA1111',
    mimeType: 'audio/webm',
    durationMs: 2200,
  });
  const c2 = createSavedVoiceRecording({
    id: 'clip-2',
    title: 'بریم دست بعدی',
    audioBase64: 'BBBB2222',
    mimeType: 'audio/ogg',
    durationMs: 3600,
  });
  assert.ok(c1 && c2);

  let list = upsertSavedVoiceRecording([], c1!);
  list = upsertSavedVoiceRecording(list, c2!);
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'clip-2');

  saveVoiceRecordingsToStorage(list, storage);
  const loaded = loadSavedVoiceRecordings(storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].title, 'بریم دست بعدی');

  const trimmed = removeSavedVoiceRecording(loaded, 'clip-1');
  assert.equal(trimmed.length, 1);
  assert.equal(trimmed[0].id, 'clip-2');
});

test('pruneRoomVoicePayloads keeps only latest N voice payloads while preserving text history', () => {
  const voice = { audioBase64: 'AAAA', mimeType: 'audio/webm', durationMs: 2000 };
  const msgs: LobbyMessageLike[] = [
    { id: '1', sender: 'A', text: 'v1', time: 't', voice },
    { id: '2', sender: 'B', text: 'text only', time: 't' },
    { id: '3', sender: 'A', text: 'v2', time: 't', voice },
    { id: '4', sender: 'C', text: 'v3', time: 't', voice },
    { id: '5', sender: 'B', text: 'v4', time: 't', voice },
  ];
  const pruned = pruneRoomVoicePayloads(msgs, 2);
  assert.equal(pruned.length, 5);
  assert.equal(pruned[0].voice, undefined);
  assert.equal(pruned[0].text, 'v1');
  assert.equal(pruned[2].voice, undefined);
  assert.ok(pruned[3].voice);
  assert.ok(pruned[4].voice);
});

test('isVoiceRecordingDurationSufficient enforces 350ms minimum recording hold', () => {
  assert.equal(isVoiceRecordingDurationSufficient(120), false);
  assert.equal(isVoiceRecordingDurationSufficient(349), false);
  assert.equal(isVoiceRecordingDurationSufficient(350), true);
  assert.equal(isVoiceRecordingDurationSufficient(2400), true);
});

test('voice room handoff helpers persist, match case-insensitively, and clear cleanly', () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
  };

  saveActiveVoiceHandoffRoom('pz-4821', storage);
  const loaded = readActiveVoiceHandoffRoom(storage);
  assert.equal(loaded, 'PZ-4821');
  assert.equal(shouldAutoResumeVoiceRoom('PZ-4821', loaded), true);
  assert.equal(shouldAutoResumeVoiceRoom('PZ-9999', loaded), false);

  saveActiveVoiceHandoffRoom(null, storage);
  assert.equal(readActiveVoiceHandoffRoom(storage), null);
});

test('countUnseenRoomMessages and getLatestUnseenVoiceMessage track unseen messages cleanly', () => {
  const voice = { audioBase64: 'AAAA1111', mimeType: 'audio/webm', durationMs: 2500 };
  const msgs: LobbyMessageLike[] = [
    { id: 'm1', sender: 'سیستم', text: 'اتاق ساخته شد', time: '1' },
    { id: 'm2', sender: 'Mahdi', text: 'سلام', time: '2' },
    { id: 'm3', sender: 'Sara', text: 'ویس', time: '3', voice },
    { id: 'm4', sender: 'میز بازی', text: 'نوبت سارا', time: '4' },
    { id: 'm5', sender: 'Mahdi', text: 'ویس من', time: '5', voice },
  ];

  assert.equal(countUnseenRoomMessages(msgs, 'm2'), 2);
  const unseenForMahdi = getLatestUnseenVoiceMessage(msgs, 'm2', 'Mahdi');
  assert.equal(unseenForMahdi?.id, 'm3');
  const unseenForSara = getLatestUnseenVoiceMessage(msgs, 'm2', 'Sara');
  assert.equal(unseenForSara?.id, 'm5');
  assert.equal(countUnseenRoomMessages(msgs, 'm5'), 0);
});

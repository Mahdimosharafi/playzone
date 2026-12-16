export interface RoomVoiceAttachment {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
  title?: string;
  waveform?: number[];
}

export interface SavedVoiceRecording {
  id: string;
  title: string;
  audioBase64: string;
  mimeType: string;
  durationMs: number;
  waveform: number[];
  createdAt: string;
}

export interface LobbyMessageLike {
  id: string;
  sender: string;
  text: string;
  time: string;
  voice?: RoomVoiceAttachment;
}

export const MAX_VOICE_CLIP_MS = 15_000;
export const MIN_VOICE_CLIP_MS = 400;
export const MAX_VOICE_BASE64_LEN = 360_000;
export const MAX_SAVED_VOICE_CLIPS = 12;
export const SAVED_VOICE_STORAGE_KEY = 'playzone_saved_voice_clips_v1';

const ALLOWED_VOICE_MIME_RE = /^audio\/(webm|ogg|mp4|mpeg|wav|aac)$/;
const BASE64_BODY_RE = /^[A-Za-z0-9+/=]+$/;

export const QUICK_LOBBY_PHRASES: readonly string[] = [
  'سلام بچه‌ها 👋',
  'من آماده‌ام',
  'بریم تو بازی؟',
  'صدام رو دارید؟ 🎙️',
];

/**
 * Deterministic glare-free WebRTC offer initiator check.
 * Exactly one side of any distinct pair (self, peer) returns true.
 */
export function shouldInitiateRtcOffer(selfName: string, peerName: string): boolean {
  const a = selfName.trim();
  const b = peerName.trim();
  if (!a || !b || a === b) return false;
  return a < b;
}

export function normalizeVoicePeers(peers: unknown, maxPeers = 16): string[] {
  if (!Array.isArray(peers)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of peers) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 24);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= maxPeers) break;
  }
  return result;
}

export function sanitizeLobbyChatText(raw: unknown, maxLen = 200): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function sanitizeVoiceTitle(raw: unknown, maxLen = 36): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function formatVoiceDuration(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '۱ ثانیه';
  const seconds = Math.max(1, Math.min(60, Math.round(durationMs / 1000)));
  return `${seconds.toLocaleString('fa-IR')} ثانیه`;
}

export function formatRecordingClock(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '0:00';
  const totalSec = Math.max(0, Math.min(3599, Math.floor(durationMs / 1000)));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function normalizeVoiceWaveform(
  raw: unknown,
  bars = 16,
  fallbackSeed = ''
): number[] {
  const targetLen = Math.max(8, Math.min(32, Math.round(bars)));
  if (Array.isArray(raw) && raw.length > 0) {
    const out: number[] = [];
    for (let i = 0; i < targetLen; i++) {
      const idx = Math.min(raw.length - 1, Math.floor((i / targetLen) * raw.length));
      const val = Number(raw[idx]);
      const clamped = Number.isFinite(val) ? Math.round(Math.max(18, Math.min(100, val))) : 45;
      out.push(clamped);
    }
    return out;
  }

  // Deterministic pseudo-envelope derived from audio payload characters
  const out: number[] = [];
  const seed = fallbackSeed || 'playzone-voice';
  const step = Math.max(1, Math.floor(seed.length / targetLen));
  for (let i = 0; i < targetLen; i++) {
    const ch = seed.charCodeAt((i * step) % seed.length) || 65;
    const wave = 28 + ((ch * (i + 3)) % 68);
    out.push(wave);
  }
  return out;
}

export function validateVoicePayload(
  raw: unknown
): { ok: true; voice: RoomVoiceAttachment } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'داده‌های پیام صوتی نامعتبر است.' };
  }
  const obj = raw as Record<string, unknown>;
  const audioBase64 = typeof obj.audioBase64 === 'string' ? obj.audioBase64.replace(/\s+/g, '') : '';
  if (!audioBase64) {
    return { ok: false, error: 'فایل صوتی خالی است.' };
  }
  if (audioBase64.length > MAX_VOICE_BASE64_LEN) {
    return { ok: false, error: 'حجم پیام صوتی بیش از حد مجاز است (حداکثر ۱۵ ثانیه).' };
  }
  if (!BASE64_BODY_RE.test(audioBase64)) {
    return { ok: false, error: 'فرمت باینری پیام صوتی نامعتبر است.' };
  }

  const rawMime = typeof obj.mimeType === 'string' ? obj.mimeType : 'audio/webm';
  const mimeType = rawMime.split(';')[0].trim().toLowerCase();
  if (!ALLOWED_VOICE_MIME_RE.test(mimeType)) {
    return { ok: false, error: 'نوع فایل صوتی پشتیبانی نمی‌شود.' };
  }

  const rawDur = typeof obj.durationMs === 'number' && Number.isFinite(obj.durationMs)
    ? obj.durationMs
    : 2500;
  const durationMs = Math.min(MAX_VOICE_CLIP_MS, Math.max(MIN_VOICE_CLIP_MS, Math.round(rawDur)));
  const title = sanitizeVoiceTitle(obj.title, 36);
  const waveform = normalizeVoiceWaveform(obj.waveform, 16, audioBase64.slice(0, 96));

  return {
    ok: true,
    voice: {
      audioBase64,
      mimeType,
      durationMs,
      ...(title ? { title } : {}),
      waveform,
    },
  };
}

export function createSavedVoiceRecording(params: {
  title?: string;
  audioBase64: string;
  mimeType: string;
  durationMs: number;
  waveform?: number[];
  id?: string;
  createdAt?: string;
}): SavedVoiceRecording | null {
  const checked = validateVoicePayload(params);
  if (!checked.ok) return null;
  const fallbackTitle = `رکورد ${formatVoiceDuration(checked.voice.durationMs)}`;
  return {
    id: params.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: sanitizeVoiceTitle(params.title, 36) || fallbackTitle,
    audioBase64: checked.voice.audioBase64,
    mimeType: checked.voice.mimeType,
    durationMs: checked.voice.durationMs,
    waveform: checked.voice.waveform || normalizeVoiceWaveform(null, 16, checked.voice.audioBase64),
    createdAt: params.createdAt || new Date().toISOString(),
  };
}

export function upsertSavedVoiceRecording(
  list: readonly SavedVoiceRecording[],
  clip: SavedVoiceRecording,
  maxItems = MAX_SAVED_VOICE_CLIPS
): SavedVoiceRecording[] {
  const deduped = list.filter(
    (item) => item.id !== clip.id && item.audioBase64 !== clip.audioBase64
  );
  return [clip, ...deduped].slice(0, Math.max(1, maxItems));
}

export function removeSavedVoiceRecording(
  list: readonly SavedVoiceRecording[],
  id: string
): SavedVoiceRecording[] {
  return list.filter((item) => item.id !== id);
}

export function loadSavedVoiceRecordings(
  storage?: Pick<Storage, 'getItem'> | null
): SavedVoiceRecording[] {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return [];
    const raw = store.getItem(SAVED_VOICE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: SavedVoiceRecording[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const built = createSavedVoiceRecording({
        id: typeof obj.id === 'string' ? obj.id : undefined,
        title: typeof obj.title === 'string' ? obj.title : undefined,
        audioBase64: typeof obj.audioBase64 === 'string' ? obj.audioBase64 : '',
        mimeType: typeof obj.mimeType === 'string' ? obj.mimeType : 'audio/webm',
        durationMs: typeof obj.durationMs === 'number' ? obj.durationMs : 2000,
        waveform: Array.isArray(obj.waveform) ? (obj.waveform as number[]) : undefined,
        createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : undefined,
      });
      if (built) valid.push(built);
      if (valid.length >= MAX_SAVED_VOICE_CLIPS) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveVoiceRecordingsToStorage(
  list: readonly SavedVoiceRecording[],
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return;
    store.setItem(SAVED_VOICE_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SAVED_VOICE_CLIPS)));
  } catch {
    // Ignore storage quota / SSR errors
  }
}

export const MIN_RECORDING_HOLD_MS = 350;
export const VOICE_HANDOFF_STORAGE_KEY = 'playzone_active_voice_room_v1';

export function isVoiceRecordingDurationSufficient(elapsedMs: number): boolean {
  return Number.isFinite(elapsedMs) && elapsedMs >= MIN_RECORDING_HOLD_MS;
}

export function shouldAutoResumeVoiceRoom(
  currentRoomCode: string | null | undefined,
  storedRoomCode: string | null | undefined
): boolean {
  const cur = typeof currentRoomCode === 'string' ? currentRoomCode.trim().toUpperCase() : '';
  const saved = typeof storedRoomCode === 'string' ? storedRoomCode.trim().toUpperCase() : '';
  return Boolean(cur && saved && cur === saved);
}

export function saveActiveVoiceHandoffRoom(
  roomCode: string | null,
  storage?: Pick<Storage, 'setItem' | 'removeItem'> | null
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!store) return;
    if (roomCode && roomCode.trim()) {
      store.setItem(VOICE_HANDOFF_STORAGE_KEY, roomCode.trim().toUpperCase());
    } else {
      store.removeItem(VOICE_HANDOFF_STORAGE_KEY);
    }
  } catch {
    // Ignore sessionStorage errors in restricted environments
  }
}

export function readActiveVoiceHandoffRoom(
  storage?: Pick<Storage, 'getItem'> | null
): string | null {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!store) return null;
    const raw = store.getItem(VOICE_HANDOFF_STORAGE_KEY);
    const cleaned = raw ? raw.trim().toUpperCase() : '';
    return cleaned || null;
  } catch {
    return null;
  }
}

export function countUnseenRoomMessages<T extends LobbyMessageLike>(
  messages: readonly T[],
  lastSeenMessageId: string | null
): number {
  if (messages.length === 0) return 0;
  let startIdx = 0;
  if (lastSeenMessageId) {
    const idx = messages.findIndex((m) => m.id === lastSeenMessageId);
    if (idx >= 0) {
      startIdx = idx + 1;
    }
  }
  let count = 0;
  for (let i = startIdx; i < messages.length; i++) {
    const m = messages[i];
    if (m.sender !== 'سیستم' && m.sender !== 'میز بازی') {
      count += 1;
    }
  }
  return count;
}

export function getLatestUnseenVoiceMessage<T extends LobbyMessageLike>(
  messages: readonly T[],
  lastSeenMessageId: string | null,
  selfName?: string
): (T & { voice: RoomVoiceAttachment }) | null {
  if (messages.length === 0) return null;
  let startIdx = 0;
  if (lastSeenMessageId) {
    const idx = messages.findIndex((m) => m.id === lastSeenMessageId);
    if (idx >= 0) {
      startIdx = idx + 1;
    }
  }
  for (let i = messages.length - 1; i >= startIdx; i--) {
    const m = messages[i];
    if (m.voice && (!selfName || m.sender !== selfName)) {
      return m as T & { voice: RoomVoiceAttachment };
    }
  }
  return null;
}

/**
 * Keeps only the most recent `maxVoiceClips` voice payloads attached to messages
 * so persisted room state stays lightweight while keeping chat text history intact.
 */
export function pruneRoomVoicePayloads<T extends LobbyMessageLike>(
  messages: readonly T[],
  maxVoiceClips = 10
): T[] {
  let kept = 0;
  const result = new Array<T>(messages.length);
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg.voice) {
      if (kept < maxVoiceClips) {
        kept += 1;
        result[i] = msg;
      } else {
        const { voice: _dropped, ...rest } = msg;
        result[i] = rest as T;
      }
    } else {
      result[i] = msg;
    }
  }
  return result;
}

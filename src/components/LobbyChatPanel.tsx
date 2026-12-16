import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Bookmark,
  BookmarkCheck,
  Headphones,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  Send,
  ShoppingBag,
  Smile,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  MAX_VOICE_CLIP_MS,
  QUICK_LOBBY_PHRASES,
  formatRecordingClock,
  formatVoiceDuration,
  normalizeVoiceWaveform,
  sanitizeLobbyChatText,
  type RoomVoiceAttachment,
} from '../logic/lobbyVoiceUtils';
import {
  STICKER_PACKS,
  getOwnedStickerPackList,
} from '../logic/cosmeticsCatalog';
import type { RoomMessage } from '../services/liveApi';
import type { RemoteVoiceStream, useLobbyVoice } from '../services/useLobbyVoice';
import { ChatStickerArt } from './artwork/ChatStickerArt';
import { UserAvatar } from './artwork/UserAvatar';

const RemotePeerAudio: React.FC<{ stream: MediaStream; muted?: boolean }> = ({
  stream,
  muted = false,
}) => {
  const ref = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    el.muted = muted;
    el.play().catch(() => {});
  }, [stream, muted]);

  useEffect(() => {
    if (ref.current) {
      ref.current.muted = muted;
    }
  }, [muted]);

  return <audio ref={ref} autoPlay playsInline className="hidden" />;
};

export const RemotePeerAudioBridge: React.FC<{
  streams: RemoteVoiceStream[];
  muted?: boolean;
}> = ({ streams, muted = false }) => (
  <>
    {streams.map((item) => (
      <RemotePeerAudio key={item.peerName} stream={item.stream} muted={muted} />
    ))}
  </>
);

export const VoiceWaveformPlayer: React.FC<{
  playId: string;
  attachment: RoomVoiceAttachment;
  voice: ReturnType<typeof useLobbyVoice>;
  savedAudioSet?: Set<string>;
  compactRow?: boolean;
  label?: string;
  allowBookmark?: boolean;
}> = ({
  playId,
  attachment,
  voice,
  savedAudioSet,
  compactRow = false,
  label,
  allowBookmark = false,
}) => {
  const isPlaying = voice.playingMessageId === playId;
  const bars = normalizeVoiceWaveform(
    attachment.waveform,
    16,
    attachment.audioBase64.slice(0, 64)
  );
  const totalMs =
    isPlaying && voice.playbackDurationMs > 0
      ? voice.playbackDurationMs
      : attachment.durationMs;
  const progress = isPlaying ? voice.playbackProgress : 0;
  const isSaved = savedAudioSet ? savedAudioSet.has(attachment.audioBase64) : false;

  return (
    <div className="space-y-1.5 pt-0.5">
      {!compactRow && (label || attachment.title) && (
        <div className="text-[11px] font-bold text-cyan-200 truncate">
          🎙️ {label || attachment.title}
        </div>
      )}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={() => voice.togglePlayMessageVoice(playId, attachment)}
          aria-label={isPlaying ? 'توقف پخش پیام صوتی' : 'پخش پیام صوتی'}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 cursor-pointer transition-colors ${
            isPlaying
              ? 'bg-rose-500 text-white'
              : 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200'
          }`}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
        </button>

        <div
          dir="ltr"
          className="flex-1 min-w-[90px] max-w-[260px] flex items-center justify-between gap-[3px] h-7 px-2 rounded-lg bg-black/30 border border-white/5"
          aria-label="نوار موج پیام صوتی"
        >
          {bars.map((heightPct, idx) => {
            const threshold = (idx + 0.5) / bars.length;
            const filled = isPlaying && progress >= threshold;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    voice.seekPlayback(idx / bars.length);
                  } else {
                    voice.togglePlayMessageVoice(playId, attachment);
                  }
                }}
                aria-label={`بخش ${idx + 1} از پیام صوتی`}
                className="flex-1 max-w-[6px] h-full flex items-center justify-center cursor-pointer"
              >
                <span
                  className={`w-full rounded-full transition-colors ${
                    filled
                      ? 'bg-emerald-400'
                      : isPlaying
                      ? 'bg-emerald-400/35'
                      : 'bg-slate-500/80 hover:bg-slate-400'
                  }`}
                  style={{ height: `${Math.max(24, Math.round(heightPct * 0.85))}%` }}
                />
              </button>
            );
          })}
        </div>

        <span
          dir="ltr"
          className="text-[11px] font-bold text-slate-300 tabular-nums shrink-0 min-w-[36px] text-center"
        >
          {isPlaying
            ? formatRecordingClock(voice.playbackCurrentMs)
            : formatRecordingClock(totalMs)}
        </span>

        <button
          type="button"
          onClick={voice.togglePlaybackRate}
          title="تغییر سرعت پخش"
          aria-label={`سرعت پخش ${voice.playbackRate}x`}
          className="h-7 px-1.5 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-[10px] font-black text-slate-200 tabular-nums cursor-pointer shrink-0"
        >
          {voice.playbackRate}x
        </button>

        {allowBookmark && !compactRow && (
          <button
            type="button"
            disabled={isSaved}
            onClick={() => voice.saveVoiceClipToLibrary(attachment)}
            title={isSaved ? 'ذخیره شده در رکوردهای صوتی' : 'ذخیره در رکوردهای صوتی من'}
            aria-label={isSaved ? 'ذخیره شده' : 'ذخیره رکورد صوتی'}
            className={`h-7 px-1.5 rounded-md border inline-flex items-center gap-1 text-[10px] font-bold shrink-0 ${
              isSaved
                ? 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200 cursor-default'
                : 'bg-white/5 hover:bg-white/15 border-white/15 text-slate-200 cursor-pointer'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="w-3.5 h-3.5" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export const VoiceRecorderStrip: React.FC<{
  voice: ReturnType<typeof useLobbyVoice>;
  savedAudioSet?: Set<string>;
}> = ({ voice, savedAudioSet }) => (
  <>
    {voice.voiceError && (
      <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/15 border border-amber-400/40 px-2.5 py-1.5 text-[11px] text-amber-200">
        <span>{voice.voiceError}</span>
        <button
          type="button"
          onClick={voice.clearVoiceError}
          aria-label="بستن خطای صدا"
          className="text-amber-100 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    {voice.voiceRecording && (
      <div className="rounded-xl bg-rose-950/55 border border-rose-500/50 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]" />
            <span className="text-xs font-extrabold text-rose-100">در حال ضبط پیام صوتی...</span>
          </div>
          <span dir="ltr" className="text-xs font-black text-rose-200 tabular-nums">
            {formatRecordingClock(voice.recordingDurationMs)} / {formatRecordingClock(MAX_VOICE_CLIP_MS)}
          </span>
        </div>

        <div
          dir="ltr"
          className="flex items-center justify-between gap-1 h-7 px-2 rounded-lg bg-black/35 border border-rose-400/25"
          aria-hidden="true"
        >
          {voice.recordingLevels.map((lvl, idx) => (
            <span
              key={idx}
              className="flex-1 rounded-sm bg-gradient-to-t from-rose-500 to-amber-300 transition-all duration-100"
              style={{ height: `${Math.max(18, Math.min(100, lvl))}%` }}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={voice.cancelVoiceRecording}
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>لغو</span>
          </button>
          <button
            type="button"
            onClick={voice.previewVoiceRecording}
            className="h-9 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-100 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>پیش‌شنیدن و ذخیره</span>
          </button>
          <button
            type="button"
            onClick={() => voice.stopVoiceRecording('send')}
            className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>ارسال فوری</span>
          </button>
        </div>
      </div>
    )}

    {!voice.voiceRecording && voice.pendingDraft && (
      <div className="rounded-xl bg-cyan-950/35 border border-cyan-400/45 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-cyan-200">
            پیش‌نمایش پیام صوتی ({formatVoiceDuration(voice.pendingDraft.durationMs)})
          </span>
          <button
            type="button"
            onClick={voice.discardPendingDraft}
            aria-label="حذف پیش‌نویس پیام صوتی"
            className="text-slate-400 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <VoiceWaveformPlayer
          playId="__draft__"
          attachment={voice.pendingDraft}
          voice={voice}
          savedAudioSet={savedAudioSet}
          compactRow
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={voice.pendingDraft.title}
            onChange={(e) => voice.updateDraftTitle(e.target.value)}
            maxLength={36}
            placeholder="نام رکورد صوتی (اختیاری)..."
            className="flex-1 min-w-[140px] h-9 px-2.5 rounded-xl bg-[#090713] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => voice.sendPendingDraft(true)}
            className="h-9 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-100 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>ذخیره و ارسال</span>
          </button>
          <button
            type="button"
            onClick={() => voice.sendPendingDraft(false)}
            className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>ارسال ویس</span>
          </button>
        </div>
      </div>
    )}
  </>
);

export interface LobbyChatPanelProps {
  messages: RoomMessage[];
  playerName: string;
  equippedAvatarId?: string;
  ownedStickerPacks?: string[];
  playerAvatars?: Record<string, string>;
  voicePeers?: string[];
  voice: ReturnType<typeof useLobbyVoice>;
  onSendChat: (text: string) => boolean | void;
  onSendSticker?: (stickerId: string) => boolean | void;
  onOpenStickerShop?: () => void;
  compact?: boolean;
  skipAudioBridge?: boolean;
  title?: string;
}

export const LobbyChatPanel: React.FC<LobbyChatPanelProps> = ({
  messages,
  playerName,
  equippedAvatarId = 'classic-neon',
  ownedStickerPacks,
  playerAvatars,
  voicePeers = [],
  voice,
  onSendChat,
  onSendSticker,
  onOpenStickerShop,
  compact = false,
  skipAudioBridge = false,
  title = 'گفتگوی متنی و صوتی لابی',
}) => {
  const [draft, setDraft] = useState('');
  const [stickerDrawerOpen, setStickerDrawerOpen] = useState(false);
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const ownedPackSet = new Set(getOwnedStickerPackList(ownedStickerPacks));

  const savedAudioSet = useMemo(
    () => new Set(voice.savedClips.map((c) => c.audioBase64)),
    [voice.savedClips]
  );

  const roomVoiceMessages = useMemo(
    () => messages.filter((m): m is RoomMessage & { voice: RoomVoiceAttachment } => Boolean(m.voice)),
    [messages]
  );

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeLobbyChatText(draft, 200);
    if (!cleaned) return;
    const sent = onSendChat(cleaned);
    if (sent !== false) {
      setDraft('');
    }
  };

  const handleQuickPhrase = (phrase: string) => {
    onSendChat(phrase);
  };

  const activeVoiceList =
    voicePeers.length > 0 ? voicePeers : voice.inVoiceChannel ? [playerName] : [];

  const renderWaveformPlayer = (
    playId: string,
    attachment: RoomVoiceAttachment,
    options?: { compactRow?: boolean; label?: string; allowBookmark?: boolean }
  ) => (
    <VoiceWaveformPlayer
      playId={playId}
      attachment={attachment}
      voice={voice}
      savedAudioSet={savedAudioSet}
      compactRow={options?.compactRow}
      label={options?.label}
      allowBookmark={options?.allowBookmark}
    />
  );

  return (
    <div className="rounded-2xl bg-[#0f0b1f] border border-violet-500/30 p-3 space-y-2.5 text-right">
      {/* Hidden live WebRTC audio output sinks (skip when parent mounts an always-on bridge) */}
      {!skipAudioBridge && (
        <RemotePeerAudioBridge streams={voice.remoteStreams} muted={voice.speakerMuted} />
      )}

      {/* Voice + Chat Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-violet-600/25 border border-violet-400/35 flex items-center justify-center text-violet-300 shrink-0">
            <MessageSquare className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate">{title}</div>
            <div className="text-[11px] text-slate-400">
              {activeVoiceList.length > 0
                ? `${activeVoiceList.length.toLocaleString('fa-IR')} نفر در چت صوتی زنده`
                : 'چت متنی، استیکر و پیام صوتی کوتاه فعال'}
            </div>
          </div>
        </div>

        {/* Live Voice Channel & Auto-play Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={voice.toggleAutoPlayIncoming}
            aria-pressed={voice.autoPlayIncoming}
            title={
              voice.autoPlayIncoming
                ? 'پخش خودکار ویس‌های دریافتی فعال است'
                : 'پخش خودکار ویس‌های دریافتی خاموش است'
            }
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
              voice.autoPlayIncoming
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-white/5 border-white/15 text-slate-400 hover:text-slate-200'
            }`}
          >
            {voice.autoPlayIncoming ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{voice.autoPlayIncoming ? 'پخش خودکار' : 'پخش دستی'}</span>
          </button>

          {!voice.inVoiceChannel ? (
            <button
              type="button"
              onClick={voice.joinVoiceChannel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>ورود به ویس زنده</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={voice.toggleMicMute}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
                  voice.micMuted
                    ? 'bg-amber-500/15 border-amber-400/45 text-amber-200 hover:bg-amber-500/25'
                    : voice.activeVoiceSpeakers[playerName]
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                    : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/25'
                }`}
              >
                {voice.micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{voice.micMuted ? 'میکروفون بسته' : 'میکروفون باز'}</span>
              </button>
              <button
                type="button"
                onClick={voice.toggleSpeakerMute}
                aria-pressed={voice.speakerMuted}
                title={voice.speakerMuted ? 'وصل کردن صدای دریافتی ویس' : 'قطع صدای دریافتی ویس'}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  voice.speakerMuted
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                    : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
                }`}
              >
                {voice.speakerMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Headphones className="w-3.5 h-3.5" />
                )}
                <span>{voice.speakerMuted ? 'صدا بسته' : 'شنیدن باز'}</span>
              </button>
              <button
                type="button"
                onClick={voice.leaveVoiceChannel}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>خروج از ویس</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Connected Voice Peers Strip */}
      {activeVoiceList.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#090713] border border-cyan-500/20 px-2.5 py-1.5">
          <span className="text-[11px] font-bold text-cyan-300 inline-flex items-center gap-1 ml-1">
            <Volume2 className="w-3.5 h-3.5" />
            <span>ویس زنده:</span>
          </span>
          {activeVoiceList.map((peer) => {
            const isSelf = peer === playerName;
            const micActive = isSelf
              ? !voice.micMuted && voice.hasLocalMic
              : voice.liveMicPeers[peer] !== false;
            const isSpeaking = Boolean(voice.activeVoiceSpeakers[peer]);
            return (
              <span
                key={peer}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                  isSpeaking
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : micActive
                    ? 'bg-cyan-500/15 border-cyan-400/35 text-cyan-100'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                {micActive ? (
                  <Mic className="w-3 h-3 text-emerald-300" />
                ) : (
                  <MicOff className="w-3 h-3 text-slate-400" />
                )}
                <span>{peer}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Voice Error Notice rendered via VoiceRecorderStrip below */}

      {/* Messages Feed */}
      <div
        ref={listRef}
        className={`rounded-xl bg-[#090713] border border-white/10 p-2.5 space-y-2 overflow-y-auto ${
          compact ? 'max-h-40' : 'max-h-52'
        }`}
      >
        {messages.length === 0 ? (
          <div className="text-center text-[11px] text-slate-400 py-3">
            هنوز پیامی ارسال نشده است؛ اولین پیام، استیکر یا پیام صوتی کوتاه را بفرستید!
          </div>
        ) : (
          messages.map((m) => {
            const isSystem = m.sender === 'سیستم' || m.sender === 'میز بازی';
            const isSelf = m.sender === playerName;

            if (isSystem) {
              return (
                <div
                  key={m.id}
                  className="text-[11px] text-slate-400 bg-white/[0.03] rounded-lg px-2.5 py-1 border border-white/5"
                >
                  <span className="font-bold text-slate-300">{m.sender}: </span>
                  <span>{m.text}</span>
                </div>
              );
            }

            const avatarToRender =
              m.senderAvatar ||
              playerAvatars?.[m.sender] ||
              (isSelf ? equippedAvatarId : 'classic-neon');

            return (
              <div
                key={m.id}
                className={`rounded-xl px-2.5 py-2 border text-xs ${
                  isSelf
                    ? 'bg-violet-600/15 border-violet-400/30'
                    : 'bg-white/[0.04] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <UserAvatar avatarId={avatarToRender} size={22} />
                    <span
                      className={`font-extrabold text-[11px] truncate ${
                        isSelf ? 'text-cyan-300' : 'text-violet-300'
                      }`}
                    >
                      {m.sender}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0">{m.time}</span>
                </div>

                {m.voice ? (
                  renderWaveformPlayer(m.id, m.voice, { allowBookmark: true })
                ) : m.stickerId ? (
                  <div className="pt-1 flex justify-start">
                    <ChatStickerArt stickerId={m.stickerId} size={74} showLabel />
                  </div>
                ) : (
                  <div className="text-slate-100 leading-relaxed break-words">{m.text}</div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Quick Phrases */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_LOBBY_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => handleQuickPhrase(phrase)}
            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Voice Recordings Library & Room Clips Drawer */}
      {voiceDrawerOpen && (
        <div className="rounded-xl bg-[#090713] border border-cyan-400/35 p-2.5 space-y-2.5 max-h-60 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <AudioLines className="w-4 h-4 text-cyan-300" />
              <span className="text-xs font-extrabold text-white">
                رکوردهای صوتی ({voice.savedClips.length.toLocaleString('fa-IR')})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {!voice.voiceRecording && (
                <button
                  type="button"
                  onClick={() => {
                    setVoiceDrawerOpen(false);
                    voice.startVoiceRecording();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  <Mic className="w-3 h-3" />
                  <span>ضبط رکورد جدید</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setVoiceDrawerOpen(false)}
                aria-label="بستن پنل رکوردهای صوتی"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Saved Personal Voice Clips */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-slate-300">
              رکوردهای صوتی ذخیره شده من
            </div>
            {voice.savedClips.length === 0 ? (
              <div className="rounded-lg bg-white/[0.03] border border-white/10 p-2.5 text-[11px] text-slate-400 leading-relaxed">
                هنوز رکوردی ذخیره نکرده‌اید. پس از ضبط صدا روی «پیش‌شنیدن و ذخیره» بزنید یا هر پیام صوتی داخل چت را با دکمه نشانک ذخیره کنید تا در همه اتاق‌ها سریع بفرستید.
              </div>
            ) : (
              <div className="space-y-1.5">
                {voice.savedClips.map((clip) => (
                  <div
                    key={clip.id}
                    className="rounded-xl bg-white/[0.04] border border-white/10 p-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-cyan-200 truncate">
                        🎙️ {clip.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {formatVoiceDuration(clip.durationMs)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            voice.sendSavedClip(clip);
                            setVoiceDrawerOpen(false);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          <Send className="w-3 h-3" />
                          <span>ارسال</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => voice.deleteSavedClip(clip.id)}
                          aria-label={`حذف رکورد ${clip.title}`}
                          className="p-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {renderWaveformPlayer(`saved:${clip.id}`, clip, { compactRow: true })}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Voice Recordings in This Room */}
          {roomVoiceMessages.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-white/10">
              <div className="text-[11px] font-bold text-slate-300">
                رکوردهای صوتی اخیر این اتاق ({roomVoiceMessages.length.toLocaleString('fa-IR')})
              </div>
              <div className="space-y-1.5">
                {roomVoiceMessages.slice(-5).reverse().map((m) => (
                  <div
                    key={`room-clip-${m.id}`}
                    className="rounded-xl bg-white/[0.03] border border-white/10 p-2 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-violet-300 truncate">
                        {m.sender} {m.voice.title ? `· ${m.voice.title}` : ''}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {formatVoiceDuration(m.voice.durationMs)}
                      </span>
                    </div>
                    {renderWaveformPlayer(`lib:${m.id}`, m.voice, { allowBookmark: true })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Sticker Drawer */}
      {stickerDrawerOpen && (
        <div className="rounded-xl bg-[#090713] border border-violet-400/35 p-2.5 space-y-2.5 max-h-56 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-white">استیکرهای چت</span>
            <div className="flex items-center gap-2">
              {onOpenStickerShop && (
                <button
                  type="button"
                  onClick={() => {
                    setStickerDrawerOpen(false);
                    onOpenStickerShop();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>فروشگاه استیکر</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setStickerDrawerOpen(false)}
                aria-label="بستن پنل استیکر"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {STICKER_PACKS.map((pack) => {
            const isUnlocked = ownedPackSet.has(pack.id);
            return (
              <div key={pack.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-200">{pack.title}</span>
                  {!isUnlocked && (
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                      <Lock className="w-3 h-3" />
                      <span>
                        {pack.price.toLocaleString('en-US')}{' '}
                        {pack.currency === 'coins' ? 'سکه' : 'الماس'}
                      </span>
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {pack.stickers.map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) return;
                        if (onSendSticker) {
                          onSendSticker(stk.id);
                        } else {
                          onSendChat(stk.chatFallbackText);
                        }
                        setStickerDrawerOpen(false);
                      }}
                      aria-label={`ارسال استیکر ${stk.label}`}
                      className={`rounded-xl p-1.5 border flex flex-col items-center justify-center transition-transform ${
                        isUnlocked
                          ? 'bg-white/[0.04] hover:bg-violet-600/20 border-white/10 hover:border-violet-400/50 cursor-pointer active:scale-95'
                          : 'bg-white/[0.02] border-white/5 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <ChatStickerArt stickerId={stk.id} size={42} showLabel />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VoiceRecorderStrip voice={voice} savedAudioSet={savedAudioSet} />

      {/* Text + Sticker + Voice Recordings + Record Composer */}
      {!voice.voiceRecording && (
        <form onSubmit={handleSubmit} className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 min-w-0">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="پیام متنی در لابی بنویسید..."
            className="flex-1 min-w-[140px] w-full sm:w-auto h-9 px-3 rounded-xl bg-[#090713] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
          />
          <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setVoiceDrawerOpen(false);
                setStickerDrawerOpen((o) => !o);
              }}
              aria-expanded={stickerDrawerOpen}
              aria-label="باز کردن استیکرهای چت"
              className={`h-9 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                stickerDrawerOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-amber-200'
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
              <span>استیکر</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStickerDrawerOpen(false);
                setVoiceDrawerOpen((o) => !o);
              }}
              aria-expanded={voiceDrawerOpen}
              aria-label="باز کردن رکوردهای صوتی"
              className={`h-9 px-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap border transition-colors ${
                voiceDrawerOpen
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/35 text-cyan-200'
              }`}
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span>
                رکوردها{voice.savedClips.length > 0 ? ` (${voice.savedClips.length.toLocaleString('fa-IR')})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={voice.startVoiceRecording}
              title="ضبط پیام صوتی کوتاه (تا ۱۵ ثانیه)"
              className="h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>ضبط ویس</span>
            </button>

            <button
              type="submit"
              className="h-9 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ارسال</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

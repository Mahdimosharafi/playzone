import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_VOICE_CLIP_MS,
  createSavedVoiceRecording,
  isVoiceRecordingDurationSufficient,
  loadSavedVoiceRecordings,
  normalizeVoicePeers,
  normalizeVoiceWaveform,
  readActiveVoiceHandoffRoom,
  removeSavedVoiceRecording,
  sanitizeVoiceTitle,
  saveActiveVoiceHandoffRoom,
  saveVoiceRecordingsToStorage,
  shouldAutoResumeVoiceRoom,
  shouldInitiateRtcOffer,
  upsertSavedVoiceRecording,
  validateVoicePayload,
  type RoomVoiceAttachment,
  type SavedVoiceRecording,
} from '../logic/lobbyVoiceUtils';
import { soundFx } from '../utils/soundFx';
import type {
  IncomingRtcSignal,
  IncomingVoiceClip,
  RoomVoiceListeners,
  SocketConnectionStatus,
} from './roomSocket';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const DEFAULT_RECORDING_BARS = [20, 24, 28, 22, 30, 24, 26, 20, 28, 24, 22, 20];

export interface RemoteVoiceStream {
  peerName: string;
  stream: MediaStream;
}

export interface PendingVoiceDraft extends RoomVoiceAttachment {
  title: string;
  waveform: number[];
}

interface UseLobbyVoiceParams {
  roomCode: string | null;
  playerName: string;
  equippedAvatarId?: string;
  voicePeers?: string[];
  socketStatus?: SocketConnectionStatus;
  autoResumeVoice?: boolean;
  sendEvent: (type: string, payload?: Record<string, unknown>) => boolean;
  registerVoiceListeners: (listeners: RoomVoiceListeners) => void;
  onVoiceSent?: () => void;
}

export function useLobbyVoice({
  roomCode,
  playerName,
  equippedAvatarId,
  voicePeers,
  socketStatus,
  autoResumeVoice = false,
  sendEvent,
  registerVoiceListeners,
  onVoiceSent,
}: UseLobbyVoiceParams) {
  const [inVoiceChannel, setInVoiceChannel] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [hasLocalMic, setHasLocalMic] = useState(false);
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [recordingDurationMs, setRecordingDurationMs] = useState(0);
  const [recordingLevels, setRecordingLevels] = useState<number[]>(DEFAULT_RECORDING_BARS);
  const [pendingDraft, setPendingDraft] = useState<PendingVoiceDraft | null>(null);
  const [savedClips, setSavedClips] = useState<SavedVoiceRecording[]>(() =>
    loadSavedVoiceRecordings()
  );
  const [autoPlayIncoming, setAutoPlayIncoming] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [activeVoiceSpeakers, setActiveVoiceSpeakers] = useState<Record<string, boolean>>({});
  const [liveMicPeers, setLiveMicPeers] = useState<Record<string, boolean>>({});
  const [remoteStreams, setRemoteStreams] = useState<RemoteVoiceStream[]>([]);

  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [playbackCurrentMs, setPlaybackCurrentMs] = useState(0);
  const [playbackDurationMs, setPlaybackDurationMs] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5>(1);

  const inVoiceRef = useRef(false);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<BlobPart[]>([]);
  const recordStartedAtRef = useRef<number>(0);
  const recordStopModeRef = useRef<'send' | 'preview' | 'cancel'>('send');
  const recordAutoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordTickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordMeterCtxRef = useRef<AudioContext | null>(null);
  const recordedWaveSamplesRef = useRef<number[]>([]);

  const playbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackRafRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const playbackDurationHintRef = useRef<number>(0);
  const playbackRateRef = useRef<1 | 1.5>(1);
  playbackRateRef.current = playbackRate;
  const autoPlayIncomingRef = useRef(autoPlayIncoming);
  autoPlayIncomingRef.current = autoPlayIncoming;

  const audioMeterIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioMeterCtxRef = useRef<AudioContext | null>(null);

  const sendEventRef = useRef(sendEvent);
  sendEventRef.current = sendEvent;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const equippedAvatarRef = useRef(equippedAvatarId);
  equippedAvatarRef.current = equippedAvatarId;
  const onVoiceSentRef = useRef(onVoiceSent);
  onVoiceSentRef.current = onVoiceSent;

  const clearPlaybackTimer = useCallback(() => {
    if (playbackRafRef.current) {
      clearInterval(playbackRafRef.current);
      playbackRafRef.current = null;
    }
  }, []);

  const stopPlaybackAudio = useCallback(() => {
    clearPlaybackTimer();
    if (playbackAudioRef.current) {
      playbackAudioRef.current.pause();
      playbackAudioRef.current.onended = null;
      playbackAudioRef.current.onerror = null;
      playbackAudioRef.current = null;
    }
    setPlayingMessageId(null);
    setPlaybackProgress(0);
    setPlaybackCurrentMs(0);
    setPlaybackDurationMs(0);
  }, [clearPlaybackTimer]);

  const stopRecordingInstrumentation = useCallback(() => {
    if (recordAutoStopRef.current) {
      clearTimeout(recordAutoStopRef.current);
      recordAutoStopRef.current = null;
    }
    if (recordTickRef.current) {
      clearInterval(recordTickRef.current);
      recordTickRef.current = null;
    }
    if (recordMeterCtxRef.current) {
      recordMeterCtxRef.current.close().catch(() => {});
      recordMeterCtxRef.current = null;
    }
    if (recordStreamRef.current) {
      recordStreamRef.current.getTracks().forEach((t) => t.stop());
      recordStreamRef.current = null;
    }
    setRecordingLevels(DEFAULT_RECORDING_BARS);
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (audioMeterIntervalRef.current) {
      clearInterval(audioMeterIntervalRef.current);
      audioMeterIntervalRef.current = null;
    }
    if (audioMeterCtxRef.current) {
      audioMeterCtxRef.current.close().catch(() => {});
      audioMeterCtxRef.current = null;
    }
    setActiveVoiceSpeakers((prev) => ({ ...prev, [playerNameRef.current]: false }));
  }, []);

  const startAudioMeter = useCallback(
    (stream: MediaStream) => {
      stopAudioMeter();
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        audioMeterCtxRef.current = ctx;

        audioMeterIntervalRef.current = setInterval(() => {
          const track = stream.getAudioTracks()[0];
          if (!track || !track.enabled) {
            setActiveVoiceSpeakers((prev) =>
              prev[playerNameRef.current] ? { ...prev, [playerNameRef.current]: false } : prev
            );
            return;
          }
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          const speaking = avg > 14;
          setActiveVoiceSpeakers((prev) =>
            Boolean(prev[playerNameRef.current]) === speaking
              ? prev
              : { ...prev, [playerNameRef.current]: speaking }
          );
        }, 160);
      } catch {
        // Non-fatal meter error
      }
    },
    [stopAudioMeter]
  );

  const closePeerConnection = useCallback((peerName: string) => {
    const pc = peersRef.current.get(peerName);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      peersRef.current.delete(peerName);
    }
    pendingIceRef.current.delete(peerName);
    setRemoteStreams((prev) => prev.filter((item) => item.peerName !== peerName));
  }, []);

  const cleanupVoiceChannel = useCallback(
    (notifyServer: boolean) => {
      inVoiceRef.current = false;
      setInVoiceChannel(false);
      setMicMuted(false);
      setHasLocalMic(false);
      stopAudioMeter();

      for (const peerName of Array.from(peersRef.current.keys())) {
        closePeerConnection(peerName);
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }

      if (notifyServer) {
        sendEventRef.current('rtc:signal', { signalType: 'mic-state', data: { active: false } });
        sendEventRef.current('voice:leave');
      }
    },
    [closePeerConnection, stopAudioMeter]
  );

  const ensurePeerConnection = useCallback(
    (peerName: string, isOfferer = false): RTCPeerConnection | null => {
      const existing = peersRef.current.get(peerName);
      if (existing) return existing;
      if (typeof RTCPeerConnection === 'undefined') return null;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      peersRef.current.set(peerName, pc);

      const stream = localStreamRef.current;
      if (stream) {
        for (const track of stream.getAudioTracks()) {
          pc.addTrack(track, stream);
        }
      } else if (isOfferer) {
        try {
          pc.addTransceiver('audio', { direction: 'recvonly' });
        } catch {
          // Ignore unsupported transceiver fallback
        }
      }

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        sendEventRef.current('rtc:signal', {
          target: peerName,
          signalType: 'ice',
          data: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate,
        });
      };

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0] || new MediaStream([event.track]);
        setRemoteStreams((prev) => {
          const rest = prev.filter((item) => item.peerName !== peerName);
          return [...rest, { peerName, stream: remoteStream }];
        });
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          closePeerConnection(peerName);
        }
      };

      return pc;
    },
    [closePeerConnection]
  );

  const flushPendingIce = useCallback(async (peerName: string, pc: RTCPeerConnection) => {
    const queue = pendingIceRef.current.get(peerName);
    if (!queue || queue.length === 0) return;
    pendingIceRef.current.delete(peerName);
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidate
      }
    }
  }, []);

  // Reconcile WebRTC peer mesh whenever voicePeers changes
  useEffect(() => {
    if (!inVoiceChannel) return;
    const normalizedPeers = normalizeVoicePeers(voicePeers).filter((p) => p !== playerName);
    const activeSet = new Set(normalizedPeers);

    for (const existingPeer of Array.from(peersRef.current.keys())) {
      if (!activeSet.has(existingPeer)) {
        closePeerConnection(existingPeer);
      }
    }

    for (const peerName of normalizedPeers) {
      const alreadyExists = peersRef.current.has(peerName);
      const isOfferer = shouldInitiateRtcOffer(playerName, peerName);
      const pc = ensurePeerConnection(peerName, isOfferer);
      if (pc && !alreadyExists && isOfferer) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer).then(() => offer))
          .then((offer) => {
            sendEventRef.current('rtc:signal', {
              target: peerName,
              signalType: 'offer',
              data: offer,
            });
          })
          .catch(() => {
            // Peer will retry on reconnect
          });
      }
    }
  }, [inVoiceChannel, voicePeers, playerName, closePeerConnection, ensurePeerConnection]);

  // Monitor remote WebRTC streams for live speaking indicators
  useEffect(() => {
    if (remoteStreams.length === 0) return;
    const AudioCtx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!AudioCtx) return;

    const cleanups: Array<() => void> = [];

    for (const { peerName, stream } of remoteStreams) {
      try {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const timer = setInterval(() => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          const speaking = !speakerMuted && avg > 12;
          setActiveVoiceSpeakers((prev) =>
            Boolean(prev[peerName]) === speaking ? prev : { ...prev, [peerName]: speaking }
          );
        }, 180);

        cleanups.push(() => {
          clearInterval(timer);
          ctx.close().catch(() => {});
          setActiveVoiceSpeakers((prev) =>
            prev[peerName] ? { ...prev, [peerName]: false } : prev
          );
        });
      } catch {
        // Non-fatal meter error for remote stream
      }
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [remoteStreams, speakerMuted]);

  const startVoicePlayback = useCallback(
    (msgId: string, voice: RoomVoiceAttachment, onEndExtra?: () => void) => {
      stopPlaybackAudio();
      try {
        const audio = new Audio(`data:${voice.mimeType};base64,${voice.audioBase64}`);
        audio.playbackRate = playbackRateRef.current;
        playbackAudioRef.current = audio;
        const hintDur = Math.max(400, voice.durationMs || 2500);
        playbackDurationHintRef.current = hintDur;
        setPlayingMessageId(msgId);
        setPlaybackDurationMs(hintDur);
        setPlaybackCurrentMs(0);
        setPlaybackProgress(0);

        const updateClock = () => {
          const el = playbackAudioRef.current;
          if (!el) return;
          const realDur =
            Number.isFinite(el.duration) && el.duration > 0
              ? el.duration * 1000
              : playbackDurationHintRef.current;
          const curMs = Math.max(0, el.currentTime * 1000);
          const pct = realDur > 0 ? Math.min(1, Math.max(0, curMs / realDur)) : 0;
          setPlaybackDurationMs(Math.round(realDur));
          setPlaybackCurrentMs(Math.round(curMs));
          setPlaybackProgress(pct);
        };

        playbackRafRef.current = setInterval(updateClock, 75);

        audio.onended = () => {
          clearPlaybackTimer();
          setPlayingMessageId((curr) => (curr === msgId ? null : curr));
          setPlaybackProgress(0);
          setPlaybackCurrentMs(0);
          onEndExtra?.();
        };
        audio.onerror = () => {
          clearPlaybackTimer();
          setPlayingMessageId((curr) => (curr === msgId ? null : curr));
          setPlaybackProgress(0);
          setPlaybackCurrentMs(0);
          onEndExtra?.();
        };
        audio.play().catch(() => {
          clearPlaybackTimer();
          setPlayingMessageId(null);
          setPlaybackProgress(0);
          setPlaybackCurrentMs(0);
          setVoiceError('پخش صوت توسط مرورگر مسدود شد؛ دوباره روی پخش بزنید.');
          onEndExtra?.();
        });
      } catch {
        clearPlaybackTimer();
        setPlayingMessageId(null);
      }
    },
    [clearPlaybackTimer, stopPlaybackAudio]
  );

  // Register socket listeners for voice clips and RTC signals
  useEffect(() => {
    const onVoiceClip = (clip: IncomingVoiceClip) => {
      setActiveVoiceSpeakers((prev) => ({ ...prev, [clip.sender]: true }));
      if (autoPlayIncomingRef.current && clip.sender !== playerName && clip.audioBase64) {
        startVoicePlayback(
          clip.id,
          {
            audioBase64: clip.audioBase64,
            mimeType: clip.mimeType,
            durationMs: clip.durationMs,
            title: clip.title,
            waveform: clip.waveform,
          },
          () => setActiveVoiceSpeakers((p) => ({ ...p, [clip.sender]: false }))
        );
      }
      setTimeout(() => {
        setActiveVoiceSpeakers((prev) => ({ ...prev, [clip.sender]: false }));
      }, Math.max(1800, clip.durationMs || 2200));
    };

    const onRtcSignal = async (sig: IncomingRtcSignal) => {
      if (sig.signalType === 'mic-state' && sig.data && typeof sig.data === 'object') {
        const active = Boolean((sig.data as { active?: boolean }).active);
        setLiveMicPeers((prev) => ({ ...prev, [sig.from]: active }));
        return;
      }
      if (!inVoiceRef.current) return;

      if (sig.signalType === 'offer' && sig.data && typeof sig.data === 'object') {
        const pc = ensurePeerConnection(sig.from, false);
        if (!pc) return;
        try {
          await pc.setRemoteDescription(
            new RTCSessionDescription(sig.data as RTCSessionDescriptionInit)
          );
          await flushPendingIce(sig.from, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendEventRef.current('rtc:signal', {
            target: sig.from,
            signalType: 'answer',
            data: answer,
          });
        } catch {
          // Ignore malformed offer
        }
        return;
      }

      if (sig.signalType === 'answer' && sig.data && typeof sig.data === 'object') {
        const pc = peersRef.current.get(sig.from);
        if (!pc || pc.signalingState !== 'have-local-offer') return;
        try {
          await pc.setRemoteDescription(
            new RTCSessionDescription(sig.data as RTCSessionDescriptionInit)
          );
          await flushPendingIce(sig.from, pc);
        } catch {
          // Ignore malformed answer
        }
        return;
      }

      if (sig.signalType === 'ice' && sig.data && typeof sig.data === 'object') {
        const pc = peersRef.current.get(sig.from);
        const cand = sig.data as RTCIceCandidateInit;
        if (pc && pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch {
            // Ignore late ICE
          }
        } else {
          const list = pendingIceRef.current.get(sig.from) || [];
          list.push(cand);
          pendingIceRef.current.set(sig.from, list);
        }
      }
    };

    registerVoiceListeners({ onVoiceClip, onRtcSignal });
    return () => {
      registerVoiceListeners({});
    };
  }, [playerName, registerVoiceListeners, ensurePeerConnection, flushPendingIce, startVoicePlayback]);

  // Clean up everything when switching rooms or unmounting
  useEffect(() => {
    return () => {
      recordStopModeRef.current = 'cancel';
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopRecordingInstrumentation();
      stopPlaybackAudio();
      cleanupVoiceChannel(Boolean(roomCode));
    };
  }, [roomCode, cleanupVoiceChannel, stopPlaybackAudio, stopRecordingInstrumentation]);

  const acquireMicrophone = useCallback(async (): Promise<MediaStream | null> => {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    return navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  }, []);

  const joinVoiceChannel = useCallback(async () => {
    setVoiceError(null);
    if (inVoiceRef.current) return;

    let stream: MediaStream | null = null;
    try {
      stream = await acquireMicrophone();
    } catch {
      stream = null;
    }

    if (stream) {
      localStreamRef.current = stream;
      setHasLocalMic(true);
      setMicMuted(false);
      startAudioMeter(stream);
    } else {
      localStreamRef.current = null;
      setHasLocalMic(false);
      setMicMuted(true);
      setVoiceError('میکروفون در دسترس نیست (حالت شنونده فعال شد؛ صدای بقیه را می‌شنوید).');
    }

    inVoiceRef.current = true;
    setInVoiceChannel(true);
    saveActiveVoiceHandoffRoom(roomCode);
    soundFx.micTone(true);
    sendEventRef.current('voice:join');
    sendEventRef.current('rtc:signal', {
      signalType: 'mic-state',
      data: { active: Boolean(stream) },
    });
  }, [acquireMicrophone, roomCode, startAudioMeter]);

  // Re-announce voice presence after socket reconnection or lobby-to-arena handoff
  useEffect(() => {
    if (socketStatus !== 'connected' || !roomCode) return;
    if (inVoiceRef.current) {
      sendEventRef.current('voice:join');
      sendEventRef.current('rtc:signal', {
        signalType: 'mic-state',
        data: { active: Boolean(localStreamRef.current) && !micMuted },
      });
      return;
    }
    if (autoResumeVoice && shouldAutoResumeVoiceRoom(roomCode, readActiveVoiceHandoffRoom())) {
      void joinVoiceChannel();
    }
  }, [autoResumeVoice, joinVoiceChannel, micMuted, roomCode, socketStatus]);

  const leaveVoiceChannel = useCallback(() => {
    setVoiceError(null);
    saveActiveVoiceHandoffRoom(null);
    soundFx.micTone(false);
    cleanupVoiceChannel(true);
  }, [cleanupVoiceChannel]);

  const toggleSpeakerMute = useCallback(() => {
    setSpeakerMuted((prev) => !prev);
  }, []);

  const toggleMicMute = useCallback(async () => {
    setVoiceError(null);
    if (!inVoiceRef.current) {
      await joinVoiceChannel();
      return;
    }

    if (!localStreamRef.current) {
      try {
        const stream = await acquireMicrophone();
        if (!stream) {
          setVoiceError('میکروفون توسط مرورگر پشتیبانی نمی‌شود.');
          return;
        }
        localStreamRef.current = stream;
        setHasLocalMic(true);
        setMicMuted(false);
        startAudioMeter(stream);
        const audioTrack = stream.getAudioTracks()[0];
        if (audioTrack) {
          for (const [peerName, pc] of peersRef.current.entries()) {
            const sender = pc.getSenders().find((s) => s.track?.kind === 'audio');
            if (sender) {
              await sender.replaceTrack(audioTrack).catch(() => {});
            } else {
              pc.addTrack(audioTrack, stream);
              const offer = await pc.createOffer().catch(() => null);
              if (offer) {
                await pc.setLocalDescription(offer).catch(() => {});
                sendEventRef.current('rtc:signal', {
                  target: peerName,
                  signalType: 'offer',
                  data: offer,
                });
              }
            }
          }
        }
        sendEventRef.current('rtc:signal', { signalType: 'mic-state', data: { active: true } });
        soundFx.micTone(true);
      } catch {
        setVoiceError('دسترسی میکروفون داده نشد.');
      }
      return;
    }

    const nextMuted = !micMuted;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
    soundFx.micTone(!nextMuted);
    sendEventRef.current('rtc:signal', {
      signalType: 'mic-state',
      data: { active: !nextMuted },
    });
  }, [acquireMicrophone, joinVoiceChannel, micMuted, startAudioMeter]);

  const sendVoiceAttachment = useCallback((attachment: RoomVoiceAttachment): boolean => {
    const checked = validateVoicePayload(attachment);
    if (!checked.ok) {
      setVoiceError(checked.error);
      return false;
    }
    const ok = sendEventRef.current('voice:clip', {
      ...checked.voice,
      avatarId: equippedAvatarRef.current,
    });
    if (ok) {
      onVoiceSentRef.current?.();
    }
    return ok;
  }, []);

  const saveVoiceClipToLibrary = useCallback(
    (attachment: RoomVoiceAttachment, customTitle?: string): SavedVoiceRecording | null => {
      const created = createSavedVoiceRecording({
        title: customTitle ?? attachment.title,
        audioBase64: attachment.audioBase64,
        mimeType: attachment.mimeType,
        durationMs: attachment.durationMs,
        waveform: attachment.waveform,
      });
      if (!created) return null;
      setSavedClips((prev) => {
        const next = upsertSavedVoiceRecording(prev, created);
        saveVoiceRecordingsToStorage(next);
        return next;
      });
      return created;
    },
    []
  );

  const deleteSavedClip = useCallback((id: string) => {
    setSavedClips((prev) => {
      const next = removeSavedVoiceRecording(prev, id);
      saveVoiceRecordingsToStorage(next);
      return next;
    });
  }, []);

  const sendSavedClip = useCallback(
    (clip: SavedVoiceRecording): boolean => {
      setVoiceError(null);
      soundFx.click();
      return sendVoiceAttachment({
        audioBase64: clip.audioBase64,
        mimeType: clip.mimeType,
        durationMs: clip.durationMs,
        title: clip.title,
        waveform: clip.waveform,
      });
    },
    [sendVoiceAttachment]
  );

  const stopVoiceRecording = useCallback(
    (mode: 'send' | 'preview' | 'cancel' = 'send') => {
      recordStopModeRef.current = mode;
      if (recordAutoStopRef.current) {
        clearTimeout(recordAutoStopRef.current);
        recordAutoStopRef.current = null;
      }
      if (mode !== 'cancel') {
        soundFx.micTone(false);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          stopRecordingInstrumentation();
        }
      } else {
        stopRecordingInstrumentation();
      }
      setVoiceRecording(false);
    },
    [stopRecordingInstrumentation]
  );

  const startVoiceRecording = useCallback(async () => {
    setVoiceError(null);
    if (voiceRecording) return;

    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setVoiceError('امکان ضبط پیام صوتی در این مرورگر فعال نیست.');
        return;
      }
      const stream = await acquireMicrophone();
      if (!stream) {
        setVoiceError('میکروفون برای ضبط صدا در دسترس نیست.');
        return;
      }
      recordStreamRef.current = stream;

      const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'].find(
        (m) => MediaRecorder.isTypeSupported(m)
      );
      const rec = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 24000 })
        : new MediaRecorder(stream);
      const mimeType = (rec.mimeType || preferredMime || 'audio/webm').split(';')[0];

      recordChunksRef.current = [];
      recordedWaveSamplesRef.current = [];
      recordStartedAtRef.current = Date.now();
      recordStopModeRef.current = 'send';
      setRecordingDurationMs(0);

      // Attach lightweight live amplitude sampler for visual feedback + waveform metadata
      let analyser: AnalyserNode | null = null;
      let freqData: Uint8Array<ArrayBuffer> | null = null;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          recordMeterCtxRef.current = ctx;
        }
      } catch {
        analyser = null;
      }

      recordTickRef.current = setInterval(() => {
        const elapsed = Date.now() - recordStartedAtRef.current;
        setRecordingDurationMs(Math.min(MAX_VOICE_CLIP_MS, elapsed));
        if (analyser && freqData) {
          analyser.getByteFrequencyData(freqData);
          const bars: number[] = [];
          let avg = 0;
          for (let i = 0; i < 12; i++) {
            const sample = freqData[i % freqData.length] || 0;
            const norm = Math.round(18 + (sample / 255) * 82);
            bars.push(norm);
            avg += norm;
          }
          setRecordingLevels(bars);
          recordedWaveSamplesRef.current.push(Math.round(avg / 12));
        } else {
          // Gentle deterministic visual pulse when analyser isn't active
          const tick = Math.floor(elapsed / 120);
          setRecordingLevels(
            DEFAULT_RECORDING_BARS.map((base, idx) => 24 + ((base + tick * 11 + idx * 17) % 58))
          );
        }
      }, 100);

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };

      rec.onstop = () => {
        const stopMode = recordStopModeRef.current;
        const rawElapsed = Date.now() - recordStartedAtRef.current;
        const durMs = Math.max(400, rawElapsed);
        const rawSamples = [...recordedWaveSamplesRef.current];
        const chunks = [...recordChunksRef.current];
        stopRecordingInstrumentation();

        if (stopMode === 'cancel') {
          return;
        }

        if (!isVoiceRecordingDurationSufficient(rawElapsed)) {
          setVoiceError('مدت ضبط خیلی کوتاه بود؛ حداقل نیم ثانیه صحبت کنید.');
          return;
        }

        const blob = new Blob(chunks, { type: mimeType });
        if (blob.size === 0) {
          setVoiceError('صدایی ضبط نشد؛ دوباره تلاش کنید.');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          const result = String(reader.result || '');
          const base64 = result.split(',')[1] || '';
          const waveform = normalizeVoiceWaveform(
            rawSamples.length > 0 ? rawSamples : null,
            16,
            base64.slice(0, 96)
          );
          const checked = validateVoicePayload({
            audioBase64: base64,
            mimeType,
            durationMs: durMs,
            waveform,
          });
          if (!checked.ok) {
            setVoiceError(checked.error);
            return;
          }

          if (stopMode === 'preview') {
            setPendingDraft({
              ...checked.voice,
              title: '',
              waveform: checked.voice.waveform || waveform,
            });
          } else {
            sendVoiceAttachment(checked.voice);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = rec;
      soundFx.micTone(true);
      rec.start(200);
      setVoiceRecording(true);
      recordAutoStopRef.current = setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          stopVoiceRecording('preview');
        }
      }, MAX_VOICE_CLIP_MS);
    } catch {
      stopRecordingInstrumentation();
      setVoiceError('اجازه دسترسی به میکروفون داده نشد.');
      setVoiceRecording(false);
    }
  }, [
    acquireMicrophone,
    sendVoiceAttachment,
    stopRecordingInstrumentation,
    stopVoiceRecording,
    voiceRecording,
  ]);

  const toggleVoiceRecording = useCallback(async () => {
    if (voiceRecording) {
      stopVoiceRecording('send');
    } else {
      await startVoiceRecording();
    }
  }, [startVoiceRecording, stopVoiceRecording, voiceRecording]);

  const cancelVoiceRecording = useCallback(() => {
    stopVoiceRecording('cancel');
  }, [stopVoiceRecording]);

  const previewVoiceRecording = useCallback(() => {
    stopVoiceRecording('preview');
  }, [stopVoiceRecording]);

  const updateDraftTitle = useCallback((title: string) => {
    setPendingDraft((prev) => (prev ? { ...prev, title: title.slice(0, 36) } : null));
  }, []);

  const discardPendingDraft = useCallback(() => {
    if (playingMessageId === '__draft__') {
      stopPlaybackAudio();
    }
    setPendingDraft(null);
  }, [playingMessageId, stopPlaybackAudio]);

  const sendPendingDraft = useCallback(
    (alsoSave = false): boolean => {
      if (!pendingDraft) return false;
      const cleanTitle = sanitizeVoiceTitle(pendingDraft.title, 36);
      const attachment: RoomVoiceAttachment = {
        audioBase64: pendingDraft.audioBase64,
        mimeType: pendingDraft.mimeType,
        durationMs: pendingDraft.durationMs,
        ...(cleanTitle ? { title: cleanTitle } : {}),
        waveform: pendingDraft.waveform,
      };
      if (alsoSave) {
        saveVoiceClipToLibrary(attachment, cleanTitle || undefined);
      }
      const ok = sendVoiceAttachment(attachment);
      if (ok) {
        if (playingMessageId === '__draft__') stopPlaybackAudio();
        setPendingDraft(null);
      }
      return ok;
    },
    [
      pendingDraft,
      playingMessageId,
      saveVoiceClipToLibrary,
      sendVoiceAttachment,
      stopPlaybackAudio,
    ]
  );

  const togglePlayMessageVoice = useCallback(
    (msgId: string, voice: RoomVoiceAttachment) => {
      if (playingMessageId === msgId) {
        stopPlaybackAudio();
        return;
      }
      startVoicePlayback(msgId, voice);
    },
    [playingMessageId, startVoicePlayback, stopPlaybackAudio]
  );

  const togglePlaybackRate = useCallback(() => {
    setPlaybackRate((prev) => {
      const next: 1 | 1.5 = prev === 1 ? 1.5 : 1;
      if (playbackAudioRef.current) {
        playbackAudioRef.current.playbackRate = next;
      }
      return next;
    });
  }, []);

  const seekPlayback = useCallback((fraction: number) => {
    const audio = playbackAudioRef.current;
    if (!audio) return;
    const clamped = Math.min(0.98, Math.max(0, fraction));
    const totalSec =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : playbackDurationHintRef.current / 1000;
    if (totalSec > 0) {
      audio.currentTime = clamped * totalSec;
      setPlaybackProgress(clamped);
      setPlaybackCurrentMs(Math.round(clamped * totalSec * 1000));
    }
  }, []);

  const toggleAutoPlayIncoming = useCallback(() => {
    setAutoPlayIncoming((v) => !v);
  }, []);

  return {
    inVoiceChannel,
    micMuted,
    speakerMuted,
    hasLocalMic,
    voiceRecording,
    recordingDurationMs,
    recordingLevels,
    pendingDraft,
    savedClips,
    autoPlayIncoming,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    activeVoiceSpeakers,
    liveMicPeers,
    remoteStreams,
    playingMessageId,
    playbackProgress,
    playbackCurrentMs,
    playbackDurationMs,
    playbackRate,
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMicMute,
    toggleSpeakerMute,
    startVoiceRecording,
    stopVoiceRecording,
    cancelVoiceRecording,
    previewVoiceRecording,
    toggleVoiceRecording,
    updateDraftTitle,
    discardPendingDraft,
    sendPendingDraft,
    saveVoiceClipToLibrary,
    deleteSavedClip,
    sendSavedClip,
    togglePlayMessageVoice,
    togglePlaybackRate,
    seekPlayback,
    toggleAutoPlayIncoming,
  };
}

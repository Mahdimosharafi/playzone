import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveGameRoom } from './liveApi';

export type SocketConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface IncomingVoiceClip {
  id: string;
  sender: string;
  senderAvatar?: string;
  audioBase64: string;
  mimeType: string;
  durationMs: number;
  title?: string;
  waveform?: number[];
}

export interface IncomingRtcSignal {
  from: string;
  signalType: 'offer' | 'answer' | 'ice' | 'mic-state';
  data: unknown;
}

export interface RoomVoiceListeners {
  onVoiceClip?: (clip: IncomingVoiceClip) => void;
  onRtcSignal?: (sig: IncomingRtcSignal) => void;
}

export function useRoomSocket(
  roomCode: string | null,
  playerName: string,
  options?: RoomVoiceListeners
) {
  const [room, setRoom] = useState<LiveGameRoom | null>(null);
  const [status, setStatus] = useState<SocketConnectionStatus>('disconnected');
  const [socketError, setSocketError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const voiceListenersRef = useRef<RoomVoiceListeners>({});

  const registerVoiceListeners = useCallback((listeners: RoomVoiceListeners) => {
    voiceListenersRef.current = listeners;
  }, []);

  useEffect(() => {
    if (!roomCode) {
      setRoom(null);
      setStatus('disconnected');
      return;
    }

    let unmounted = false;
    let attempt = 0;

    const connect = () => {
      if (unmounted) return;
      setStatus('connecting');
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws?room=${encodeURIComponent(
        roomCode
      )}&player=${encodeURIComponent(playerName)}`;

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        attempt = 0;
        setStatus('connected');
        setSocketError(null);
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const msg = JSON.parse(event.data as string) as {
            type?: string;
            room?: LiveGameRoom;
            message?: string;
            clip?: IncomingVoiceClip;
            from?: string;
            signalType?: IncomingRtcSignal['signalType'];
            data?: unknown;
          };
          if (msg.type === 'room:sync' && msg.room) {
            setRoom(msg.room);
            setSocketError(null);
          } else if (msg.type === 'room:error' && msg.message) {
            setSocketError(msg.message);
          } else if (msg.type === 'voice:clip' && msg.clip) {
            optionsRef.current?.onVoiceClip?.(msg.clip);
            voiceListenersRef.current.onVoiceClip?.(msg.clip);
          } else if (msg.type === 'rtc:signal' && msg.from && msg.signalType) {
            const sig: IncomingRtcSignal = {
              from: msg.from,
              signalType: msg.signalType,
              data: msg.data,
            };
            optionsRef.current?.onRtcSignal?.(sig);
            voiceListenersRef.current.onRtcSignal?.(sig);
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setStatus('disconnected');
        const delay = Math.min(4000, 600 * Math.pow(1.6, attempt));
        attempt += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // Error handler delegates reconnection to onclose
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [roomCode, playerName]);

  const sendEvent = useCallback((type: string, payload: Record<string, unknown> = {}) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setSocketError('در حال اتصال مجدد به سرور...');
      return false;
    }
    ws.send(JSON.stringify({ type, payload }));
    return true;
  }, []);

  const clearSocketError = useCallback(() => setSocketError(null), []);

  return {
    room,
    setRoom,
    status,
    socketError,
    clearSocketError,
    sendEvent,
    registerVoiceListeners,
  };
}

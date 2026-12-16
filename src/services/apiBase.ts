import {
  resolveApiUrl,
  resolveShareOrigin,
  resolveWebSocketUrl,
} from '../logic/apiUrlUtils';

const ENV_API_BASE =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_API_BASE_URL ?? '';

export function buildApiUrl(path: string): string {
  return resolveApiUrl(path, ENV_API_BASE);
}

export function buildRoomWsUrl(roomCode: string, playerName: string): string {
  return resolveWebSocketUrl({
    roomCode,
    playerName,
    rawBase: ENV_API_BASE,
    windowLocation: typeof window !== 'undefined' ? window.location : null,
  });
}

export function buildInviteShareUrl(roomCode: string): string {
  const origin = resolveShareOrigin(
    ENV_API_BASE,
    typeof window !== 'undefined' ? window.location.origin : ''
  );
  return `${origin}/?room=${encodeURIComponent(roomCode)}`;
}

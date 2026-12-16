export function normalizeBaseUrl(rawBase: string | undefined | null): string {
  if (typeof rawBase !== 'string') return '';
  return rawBase.trim().replace(/\/+$/, '');
}

export function resolveApiUrl(path: string, rawBase?: string | null): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = normalizeBaseUrl(rawBase);
  return base ? `${base}${cleanPath}` : cleanPath;
}

export function resolveWebSocketUrl(params: {
  roomCode: string;
  playerName: string;
  rawBase?: string | null;
  windowLocation?: { protocol: string; host: string } | null;
}): string {
  const query = `room=${encodeURIComponent(params.roomCode)}&player=${encodeURIComponent(
    params.playerName
  )}`;
  const base = normalizeBaseUrl(params.rawBase);
  if (base) {
    try {
      const parsed = new URL(base);
      const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      const basePath = parsed.pathname.replace(/\/+$/, '');
      return `${wsProto}//${parsed.host}${basePath}/ws?${query}`;
    } catch {
      // Fall through to windowLocation if rawBase isn't a valid absolute URL
    }
  }

  const loc = params.windowLocation;
  const proto = loc?.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = loc?.host || 'localhost:3000';
  return `${proto}//${host}/ws?${query}`;
}

export function resolveShareOrigin(
  rawBase?: string | null,
  fallbackOrigin?: string | null
): string {
  const base = normalizeBaseUrl(rawBase);
  if (base) return base;
  return normalizeBaseUrl(fallbackOrigin);
}

export function isCapacitorOrLocalOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  return (
    origin === 'capacitor://localhost' ||
    origin === 'ionic://localhost' ||
    /^https?:\/\/localhost(:\d+)?$/i.test(origin) ||
    /^https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(origin)
  );
}

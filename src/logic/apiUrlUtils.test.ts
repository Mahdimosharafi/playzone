import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isCapacitorOrLocalOrigin,
  normalizeBaseUrl,
  resolveApiUrl,
  resolveShareOrigin,
  resolveWebSocketUrl,
} from './apiUrlUtils.ts';

test('normalizeBaseUrl trims whitespace and trailing slashes', () => {
  assert.equal(normalizeBaseUrl(undefined), '');
  assert.equal(normalizeBaseUrl('  https://play.example.com///  '), 'https://play.example.com');
  assert.equal(normalizeBaseUrl('https://play.example.com/sub/'), 'https://play.example.com/sub');
});

test('resolveApiUrl preserves relative path for web and prefixes remote origin for Capacitor', () => {
  assert.equal(resolveApiUrl('/api/rooms', ''), '/api/rooms');
  assert.equal(resolveApiUrl('api/rooms', undefined), '/api/rooms');
  assert.equal(
    resolveApiUrl('/api/rooms?a=1', 'https://play.example.com/'),
    'https://play.example.com/api/rooms?a=1'
  );
});

test('resolveWebSocketUrl maps https/http VITE_API_BASE_URL to wss/ws and falls back cleanly', () => {
  assert.equal(
    resolveWebSocketUrl({
      roomCode: 'AB12',
      playerName: 'علی رضا',
      rawBase: 'https://playzone.run.app/',
      windowLocation: { protocol: 'https:', host: 'localhost' },
    }),
    'wss://playzone.run.app/ws?room=AB12&player=%D8%B9%D9%84%DB%8C%20%D8%B1%D8%B6%D8%A7'
  );

  assert.equal(
    resolveWebSocketUrl({
      roomCode: 'XY99',
      playerName: 'Sara',
      rawBase: 'http://192.168.1.10:3000',
    }),
    'ws://192.168.1.10:3000/ws?room=XY99&player=Sara'
  );

  assert.equal(
    resolveWebSocketUrl({
      roomCode: 'RM01',
      playerName: 'Nima',
      rawBase: '',
      windowLocation: { protocol: 'https:', host: 'app.playzone.ir' },
    }),
    'wss://app.playzone.ir/ws?room=RM01&player=Nima'
  );
});

test('resolveShareOrigin prefers configured public server URL over Capacitor localhost', () => {
  assert.equal(
    resolveShareOrigin('https://playzone.run.app/', 'https://localhost'),
    'https://playzone.run.app'
  );
  assert.equal(
    resolveShareOrigin('', 'https://app.playzone.ir/'),
    'https://app.playzone.ir'
  );
});

test('isCapacitorOrLocalOrigin allows Capacitor WebView and local origins while rejecting arbitrary domains', () => {
  assert.equal(isCapacitorOrLocalOrigin('https://localhost'), true);
  assert.equal(isCapacitorOrLocalOrigin('http://localhost:3000'), true);
  assert.equal(isCapacitorOrLocalOrigin('capacitor://localhost'), true);
  assert.equal(isCapacitorOrLocalOrigin('ionic://localhost'), true);
  assert.equal(isCapacitorOrLocalOrigin('http://127.0.0.1:5173'), true);
  assert.equal(isCapacitorOrLocalOrigin('https://evil.example.com'), false);
  assert.equal(isCapacitorOrLocalOrigin(undefined), false);
});

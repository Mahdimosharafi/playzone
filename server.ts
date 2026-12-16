import 'dotenv/config';
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildTriviaFromWikiSummaries,
  extractFiveLetterPersianWords,
  isAccessibleWikiTopic,
  type WikiSummaryItem,
} from './src/logic/liveParsers.ts';
import {
  applyRoomGameAction,
  createInitialRoomMatch,
  sanitizeRoomMatchForPlayer,
  stepHokmBotIfNeeded,
  stepLudoBotIfNeeded,
  stepSnakesLaddersBotIfNeeded,
  stepShelemBotIfNeeded,
  stepDominoBotIfNeeded,
  stepUnoBotIfNeeded,
  type RoomMatchState,
} from './src/logic/roomGameEngine.ts';
import {
  buildHardSongRounds,
  type RawTrackCandidate,
} from './src/logic/songQuiz.ts';
import {
  ESM_FAMIL_CATEGORIES,
  looksLikePlausiblePersianWord,
  normalizePersianWord,
  validateEsmFamilEntry,
  type EsmFamilCategoryId,
} from './src/logic/esmFamilEngine.ts';
import {
  pruneRoomVoicePayloads,
  sanitizeLobbyChatText,
  validateVoicePayload,
  type RoomVoiceAttachment,
} from './src/logic/lobbyVoiceUtils.ts';
import {
  WEEKLY_TOURNAMENTS,
  buildTournamentView,
  claimPreviousWeekTournamentReward,
  claimTournamentMilestoneReward,
  createInitialTournamentDatabase,
  enrollPlayerInTournament,
  ensureCurrentTournamentWeek,
  getWeekRemainingLabel,
  recordMatchInTournaments,
  type TournamentDatabase,
  type TournamentId,
} from './src/logic/tournamentEngine.ts';
import {
  getStickerMeta,
  isValidAvatarId,
  isValidStickerId,
} from './src/logic/cosmeticsCatalog.ts';
import { isCapacitorOrLocalOrigin } from './src/logic/apiUrlUtils.ts';
import type { GameId } from './src/data/gamesCatalog.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'playzone-db.json');

if (!DB_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid database path configuration');
}

interface LeaderboardRecord {
  name: string;
  level: number;
  score: number;
  wins: number;
  gamesPlayed: number;
  updatedAt: string;
}

interface RoomMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  stickerId?: string;
  senderAvatar?: string;
  voice?: RoomVoiceAttachment;
}

interface GameRoom {
  code: string;
  gameId: string;
  gameTitle: string;
  hostName: string;
  players: string[];
  readyPlayers: string[];
  onlinePlayers?: string[];
  voicePeers?: string[];
  playerAvatars?: Record<string, string>;
  status: 'waiting' | 'active' | 'playing';
  messages: RoomMessage[];
  stateVersion: number;
  sharedState: Record<string, unknown> | null;
  matchState: RoomMatchState | null;
  createdAt: string;
}

interface MatchFeedItem {
  id: string;
  playerName: string;
  gameId: string;
  won: boolean;
  score: number;
  timestamp: string;
}

interface ServerDatabase {
  leaderboard: LeaderboardRecord[];
  rooms: GameRoom[];
  recentMatches: MatchFeedItem[];
  tournaments: TournamentDatabase;
  playerAvatars?: Record<string, string>;
}

const DEFAULT_SEEDED_AVATARS: Record<string, string> = {
  آرمان: 'hokm-king',
  سارا: 'ruby-queen',
  کیان: 'chess-grandmaster',
  پویا: 'cyber-samurai',
  نیلوفر: 'phoenix-mage',
  Mahdi: 'classic-neon',
};

function getRoomPlayerAvatars(db: ServerDatabase, players: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  const store = db.playerAvatars || DEFAULT_SEEDED_AVATARS;
  for (const name of players) {
    if (store[name]) {
      map[name] = store[name];
    }
  }
  return map;
}

function createSeedDatabase(): ServerDatabase {
  const now = new Date().toISOString();
  return {
    leaderboard: [
      { name: 'آرمان', level: 16, score: 18450, wins: 94, gamesPlayed: 132, updatedAt: now },
      { name: 'سارا', level: 15, score: 16920, wins: 82, gamesPlayed: 118, updatedAt: now },
      { name: 'کیان', level: 14, score: 15380, wins: 74, gamesPlayed: 109, updatedAt: now },
      { name: 'پویا', level: 14, score: 14110, wins: 67, gamesPlayed: 98, updatedAt: now },
      { name: 'Mahdi', level: 12, score: 12450, wins: 92, gamesPlayed: 127, updatedAt: now },
      { name: 'نیلوفر', level: 11, score: 11200, wins: 51, gamesPlayed: 84, updatedAt: now },
    ],
    playerAvatars: { ...DEFAULT_SEEDED_AVATARS },
    rooms: [
      {
        code: 'PZ-2026',
        gameId: 'hokm',
        gameTitle: 'حکم',
        hostName: 'آرمان',
        players: ['آرمان'],
        readyPlayers: ['آرمان'],
        status: 'waiting',
        messages: [
          {
            id: 'm1',
            sender: 'آرمان',
            senderAvatar: 'hokm-king',
            text: 'دوستان برای میز حکم آماده‌اید؟ با ربات‌های هوشمند هم میشه سریع پرش کرد!',
            time: 'هم‌اکنون',
          },
        ],
        stateVersion: 1,
        sharedState: null,
        matchState: null,
        createdAt: now,
      },
      {
        code: 'PZ-8841',
        gameId: 'chess',
        gameTitle: 'شطرنج',
        hostName: 'کیان',
        players: ['کیان'],
        readyPlayers: ['کیان'],
        status: 'waiting',
        messages: [
          {
            id: 'm2',
            sender: 'کیان',
            senderAvatar: 'chess-grandmaster',
            text: 'یه دست شطرنج آنلاین دونفره؟',
            time: '۳ دقیقه پیش',
          },
        ],
        stateVersion: 1,
        sharedState: null,
        matchState: null,
        createdAt: now,
      },
    ],
    recentMatches: [],
    tournaments: createInitialTournamentDatabase(),
  };
}

function loadDatabase(): ServerDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seed = createSeedDatabase();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ServerDatabase;
    for (const r of parsed.rooms || []) {
      if (!Array.isArray(r.readyPlayers)) r.readyPlayers = [r.hostName];
      if (r.matchState === undefined) r.matchState = null;
    }
    if (!parsed.playerAvatars || typeof parsed.playerAvatars !== 'object') {
      parsed.playerAvatars = { ...DEFAULT_SEEDED_AVATARS };
    }
    const prevWeek = parsed.tournaments?.weekKey;
    parsed.tournaments = ensureCurrentTournamentWeek(parsed.tournaments);
    if (parsed.tournaments.weekKey !== prevWeek) {
      saveDatabase(parsed);
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

function saveDatabase(db: ServerDatabase): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Non-fatal persistence warning
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function fetchRandomWikiSummaries(count: number): Promise<WikiSummaryItem[]> {
  const limit = Math.min(30, Math.max(count * 2, 20));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://fa.wikipedia.org/w/api.php?action=query&generator=random&grnnamespace=0&grnlimit=${limit}&prop=extracts|info&exintro=1&explaintext=1&exchars=450&inprop=url&format=json`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'PlayZoneGamingHub/1.0 (https://playzone.local)',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            extract?: string;
            fullurl?: string;
          }
        >;
      };
    };
    const pages = Object.values(json.query?.pages || {});
    const filtered: WikiSummaryItem[] = [];
    for (const p of pages) {
      const title = p.title?.trim();
      const extract = p.extract?.trim();
      if (!title || !extract) continue;
      if (extract.length < 70) continue;
      if (extract.includes('ممکن است به یکی از موارد زیر اشاره')) continue;
      filtered.push({
        title,
        extract,
        pageUrl: p.fullurl,
      });
      if (filtered.length >= count) break;
    }
    return filtered;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

const POPULAR_WIKI_TOPICS = [
  'تخت جمشید',
  'منظومه شمسی',
  'جام جهانی فوتبال',
  'ادبیات فارسی',
  'خلیج فارس',
  'اقیانوس آرام',
  'برج میلاد',
  'ابوعلی سینا',
  'نوروز',
  'حافظ شیرازی',
  'کوه دماوند',
  'اهرام مصر',
  'البرت اینشتین',
  'دریاچه ارومیه',
];

async function fetchPopularWikiSummaries(count: number): Promise<WikiSummaryItem[]> {
  const pickedSeeds = [...POPULAR_WIKI_TOPICS].sort(() => Math.random() - 0.5).slice(0, 5);
  const collected: WikiSummaryItem[] = [];
  const seenTitles = new Set<string>();

  await Promise.all(
    pickedSeeds.map(async (seed) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const url = `https://fa.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
          seed
        )}&gsrnamespace=0&gsrlimit=4&prop=extracts|info&exintro=1&explaintext=1&exchars=400&inprop=url&format=json`;
        const res = await fetch(url, {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'PlayZoneGamingHub/1.0 (https://playzone.local)',
          },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          query?: {
            pages?: Record<string, { title?: string; extract?: string; fullurl?: string }>;
          };
        };
        let addedFromSeed = 0;
        for (const p of Object.values(json.query?.pages || {})) {
          const title = p.title?.trim();
          const extract = p.extract?.trim();
          if (!title || !extract || seenTitles.has(title)) continue;
          const candidate: WikiSummaryItem = { title, extract, pageUrl: p.fullurl };
          if (isAccessibleWikiTopic(candidate)) {
            seenTitles.add(title);
            collected.push(candidate);
            addedFromSeed += 1;
            if (addedFromSeed >= 2) break;
          }
        }
      } catch {
        // Ignore single search seed failure
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const unique = new Map<string, WikiSummaryItem>();
  for (const item of collected) {
    if (!unique.has(item.title)) unique.set(item.title, item);
  }
  return Array.from(unique.values())
    .sort(() => Math.random() - 0.5)
    .slice(0, count);
}

const esmFamilVerifyCache = new Map<string, boolean>();

async function verifyEsmFamilWordOnline(
  letter: string,
  category: EsmFamilCategoryId,
  rawWord: string
): Promise<boolean> {
  if (validateEsmFamilEntry(letter, category, rawWord).valid) {
    return true;
  }
  const norm = normalizePersianWord(rawWord);
  const normLetter = normalizePersianWord(letter);
  if (!norm.startsWith(normLetter) || !looksLikePlausiblePersianWord(rawWord)) {
    return false;
  }

  const cacheKey = `${normLetter}:${category}:${norm}`;
  if (esmFamilVerifyCache.has(cacheKey)) {
    return esmFamilVerifyCache.get(cacheKey)!;
  }

  const fetchSearchHits = async (baseUrl: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2400);
    try {
      const url = `${baseUrl}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        norm
      )}&format=json&srlimit=5`;
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'PlayZoneGamingHub/1.0 (https://playzone.local)',
        },
        signal: controller.signal,
      });
      if (!res.ok) return [] as Array<{ title: string; snippet: string }>;
      const json = (await res.json()) as {
        query?: { search?: Array<{ title?: string; snippet?: string }> };
      };
      return (json.query?.search || []).map((item) => ({
        title: normalizePersianWord(item.title || ''),
        snippet: normalizePersianWord((item.snippet || '').replace(/<[^>]+>/g, ' ')),
      }));
    } catch {
      return [] as Array<{ title: string; snippet: string }>;
    } finally {
      clearTimeout(timer);
    }
  };

  const [wikiHits, wiktHits] = await Promise.all([
    fetchSearchHits('https://fa.wikipedia.org'),
    fetchSearchHits('https://fa.wiktionary.org'),
  ]);
  const allHits = [...wikiHits, ...wiktHits];
  if (allHits.length === 0) {
    esmFamilVerifyCache.set(cacheKey, false);
    return false;
  }

  let verdict = false;
  const exactHit = allHits.find(
    (h) => h.title === norm || h.title.startsWith(`${norm} (`)
  );
  const tokenHits = allHits.filter((h) => h.title.split(' ').includes(norm));

  if (category === 'name') {
    const hasNameContext = allHits.some(
      (h) =>
        /(نام کوچک|نام پسرانه|نام دخترانه|نام فارسی|نام ایرانی|نام مردانه|نام زنانه|یکی از نام)/.test(
          h.snippet
        ) || h.title.includes('(نام)')
    );
    const exactLooksNonName =
      exactHit &&
      /(شهرستان|مرکز استان|پایتخت|میوه|سبزی|تیره گیاهان|جانوران|پستانداران)/.test(
        exactHit.snippet
      ) &&
      !/(نام|اسم)/.test(exactHit.snippet);
    verdict = Boolean(hasNameContext || (exactHit && !exactLooksNonName) || tokenHits.length >= 2);
  } else if (category === 'family') {
    const hasFamilyContext = allHits.some((h) =>
      /(نام خانوادگی|خاندان|طایفه|تبار|فامیل)/.test(h.snippet)
    );
    verdict = Boolean(hasFamilyContext || exactHit || tokenHits.length >= 2);
  } else if (category === 'city') {
    verdict = allHits.some(
      (h) =>
        (h.title === norm || h.title.startsWith(`${norm} (`) || h.title.split(' ').includes(norm)) &&
        /(شهر|شهرستان|استان|کشور|پایتخت|روستا|جزیره|بخش|ناحیه|مرکز|جمعیت)/.test(h.snippet)
    );
  } else if (category === 'fruit') {
    verdict = allHits.some(
      (h) =>
        (h.title === norm || h.title.startsWith(`${norm} (`)) &&
        /(میوه|گیاه|درخت|سبزی|صیفی|خوراکی|بوته|مرکبات|آجیل|خشکبار|ادویه|دانه)/.test(h.snippet)
    );
  } else if (category === 'animal') {
    verdict = allHits.some(
      (h) =>
        (h.title === norm || h.title.startsWith(`${norm} (`)) &&
        /(جانور|حیوان|پستاندار|پرنده|ماهی|خزنده|دوزیست|حشره|عنکبوت|بندپا|آبزی|گونه|سرده|طوطی|گربه|سگ)/.test(
          h.snippet
        )
    );
  } else if (category === 'object') {
    const hasObjectContext = allHits.some(
      (h) =>
        (h.title === norm || h.title.startsWith(`${norm} (`)) &&
        /(ابزار|وسیله|دستگاه|پوشاک|لباس|ظرف|ساز|سازه|لوازم|کالا|آلت|مبلمان|ماشین|الکتریکی|مصنوعی|ساخته)/.test(
          h.snippet
        )
    );
    const exactLooksPlaceOrPerson =
      exactHit &&
      /(شهرستان|پایتخت|کشور|زاده|درگذشته|نام کوچک|میوه|پستاندار|پرنده)/.test(exactHit.snippet);
    verdict = Boolean(hasObjectContext || (exactHit && !exactLooksPlaceOrPerson) || wiktHits.some((h) => h.title === norm));
  }

  if (esmFamilVerifyCache.size > 2000) esmFamilVerifyCache.clear();
  esmFamilVerifyCache.set(cacheKey, verdict);
  return verdict;
}

const ITUNES_GENRE_QUERIES: Record<string, string[]> = {
  persian: [
    'Mohsen Chavoshi',
    'Shadmehr Aghili',
    'Siavash Ghomayshi',
    'Alireza Ghorbani',
    'Reza Bahram',
  ],
  nostalgia: ['Dariush', 'Ebi', 'Moein', 'Hayedeh', 'Googoosh'],
  pop: ['Adele', 'The Weeknd', 'Billie Eilish', 'Bruno Mars', 'Taylor Swift'],
};

interface ITunesResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
}

async function fetchLiveSongs(genre: string) {
  const normalizedGenre = genre === 'cinema' ? 'nostalgia' : genre;
  const queries = ITUNES_GENRE_QUERIES[normalizedGenre] || ITUNES_GENRE_QUERIES.persian;
  // Pick 3 artists from the category and pull 14 tracks each so same-artist distractors are plentiful
  const chosenArtists = [...queries].sort(() => Math.random() - 0.5).slice(0, 3);
  const collected: ITunesResult[] = [];

  await Promise.all(
    chosenArtists.map(async (term) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=14`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return;
        const data = (await res.json()) as { results?: ITunesResult[] };
        for (const item of data.results || []) {
          if (item.previewUrl && item.trackName && item.artistName) {
            collected.push(item);
          }
        }
      } catch {
        // Ignore single artist timeout
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const uniqueMap = new Map<number, RawTrackCandidate>();
  for (const item of collected) {
    if (item.trackId && item.trackName && item.artistName && item.previewUrl && !uniqueMap.has(item.trackId)) {
      uniqueMap.set(item.trackId, {
        trackId: item.trackId,
        trackName: item.trackName,
        artistName: item.artistName,
        collectionName: item.collectionName,
        previewUrl: item.previewUrl,
        artworkUrl: item.artworkUrl100?.replace('100x100bb', '300x300bb') || '',
      });
    }
  }
  return buildHardSongRounds(Array.from(uniqueMap.values()), normalizedGenre, 5);
}

const ROOM_CODE_RE = /^[A-Z0-9-]{4,12}$/;

// Active WebSocket connections per room
interface WsClientMeta {
  ws: WebSocket;
  roomCode: string;
  playerName: string;
}

const roomSockets = new Map<string, Set<WsClientMeta>>();
const roomVoiceSockets = new Map<string, Set<WsClientMeta>>();
const hokmBotTimers = new Map<string, NodeJS.Timeout>();

function getOnlinePlayers(roomCode: string): string[] {
  const clients = roomSockets.get(roomCode);
  if (!clients) return [];
  return Array.from(new Set(Array.from(clients).map((c) => c.playerName)));
}

function getVoicePeers(roomCode: string): string[] {
  const peers = roomVoiceSockets.get(roomCode);
  if (!peers) return [];
  const onlineSet = new Set(getOnlinePlayers(roomCode));
  const names = new Set<string>();
  for (const peerMeta of peers) {
    if (onlineSet.has(peerMeta.playerName)) {
      names.add(peerMeta.playerName);
    }
  }
  return Array.from(names);
}

function broadcastRoomSync(roomCode: string, room: GameRoom, dbSnapshot?: ServerDatabase) {
  const clients = roomSockets.get(roomCode);
  if (!clients || clients.size === 0) return;
  const onlinePlayers = getOnlinePlayers(roomCode);
  const voicePeers = getVoicePeers(roomCode);
  const db = dbSnapshot || loadDatabase();
  const playerAvatars = getRoomPlayerAvatars(db, room.players);
  for (const client of clients) {
    if (client.ws.readyState === WebSocket.OPEN) {
      const sanitizedRoom: GameRoom = {
        ...room,
        onlinePlayers,
        voicePeers,
        playerAvatars,
        matchState: sanitizeRoomMatchForPlayer(room.matchState, client.playerName),
      };
      client.ws.send(JSON.stringify({ type: 'room:sync', room: sanitizedRoom }));
    }
  }
}

function scheduleHokmBotLoop(roomCode: string) {
  const existing = hokmBotTimers.get(roomCode);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === roomCode);
    if (!room || !room.matchState || room.matchState.kind !== 'hokm') return;
    const stepped = stepHokmBotIfNeeded(room.matchState);
    if (!stepped.changed) return;

    room.matchState = stepped.nextState;
    room.stateVersion += 1;
    if (stepped.reaction) {
      room.messages.push({
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'میز بازی',
        text: stepped.reaction,
        time: 'هم‌اکنون',
      });
      room.messages = room.messages.slice(-40);
    }
    saveDatabase(db);
    broadcastRoomSync(roomCode, room);

    if (
      room.matchState.kind === 'hokm' &&
      !room.matchState.winnerTeam &&
      room.matchState.botSeats[room.matchState.turn]
    ) {
      scheduleHokmBotLoop(roomCode);
    }
  }, 650);

  hokmBotTimers.set(roomCode, timer);
}

const ludoBotTimers = new Map<string, NodeJS.Timeout>();
function scheduleLudoBotLoop(roomCode: string) {
  const existing = ludoBotTimers.get(roomCode);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === roomCode);
    if (!room || !room.matchState || room.matchState.kind !== 'ludo') return;
    const stepped = stepLudoBotIfNeeded(room.matchState);
    if (!stepped.changed) return;

    room.matchState = stepped.nextState;
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(roomCode, room);

    if (
      room.matchState.kind === 'ludo' &&
      !room.matchState.winner &&
      room.matchState.botSeats[room.matchState.turn]
    ) {
      scheduleLudoBotLoop(roomCode);
    }
  }, 650);

  ludoBotTimers.set(roomCode, timer);
}

const unoBotTimers = new Map<string, NodeJS.Timeout>();
function scheduleUnoBotLoop(roomCode: string) {
  const existing = unoBotTimers.get(roomCode);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === roomCode);
    if (!room || !room.matchState || room.matchState.kind !== 'uno') return;
    const stepped = stepUnoBotIfNeeded(room.matchState);
    if (!stepped.changed) return;

    room.matchState = stepped.nextState;
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(roomCode, room);

    if (
      room.matchState.kind === 'uno' &&
      room.matchState.state.winnerSeat === null &&
      room.matchState.state.botSeats[room.matchState.state.turn]
    ) {
      scheduleUnoBotLoop(roomCode);
    }
  }, 1550);

  unoBotTimers.set(roomCode, timer);
}

const snakesLaddersBotTimers = new Map<string, NodeJS.Timeout>();
function scheduleSnakesLaddersBotLoop(roomCode: string) {
  const existing = snakesLaddersBotTimers.get(roomCode);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === roomCode);
    if (!room || !room.matchState || room.matchState.kind !== 'snakes-ladders') return;
    const stepped = stepSnakesLaddersBotIfNeeded(room.matchState);
    if (!stepped.changed) return;

    room.matchState = stepped.nextState;
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(roomCode, room);

    if (
      room.matchState.kind === 'snakes-ladders' &&
      room.matchState.state.winnerSeat === null &&
      room.matchState.state.seats[room.matchState.state.turn]?.isBot
    ) {
      scheduleSnakesLaddersBotLoop(roomCode);
    }
  }, 2400);

  snakesLaddersBotTimers.set(roomCode, timer);
}

const shelemBotTimers = new Map<string, NodeJS.Timeout>();
function scheduleShelemBotLoop(roomCode: string) {
  const existing = shelemBotTimers.get(roomCode);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === roomCode);
    if (!room || !room.matchState || room.matchState.kind !== 'shelem') return;
    const stepped = stepShelemBotIfNeeded(room.matchState);
    if (!stepped.changed) return;

    room.matchState = stepped.nextState;
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(roomCode, room);

    if (
      room.matchState.kind === 'shelem' &&
      room.matchState.state.phase !== 'hand-end' &&
      room.matchState.state.phase !== 'match-end' &&
      room.matchState.botSeats[room.matchState.state.turn]
    ) {
      scheduleShelemBotLoop(roomCode);
    }
  }, 1150);

  shelemBotTimers.set(roomCode, timer);
}

const dominoBotTimers = new Map<string, NodeJS.Timeout>();
function scheduleDominoBotLoop(roomCode: string) {
  const existing = dominoBotTimers.get(roomCode);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === roomCode);
    if (!room || !room.matchState || room.matchState.kind !== 'domino') return;
    const stepped = stepDominoBotIfNeeded(room.matchState);
    if (!stepped.changed) return;

    room.matchState = stepped.nextState;
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(roomCode, room);

    if (
      room.matchState.kind === 'domino' &&
      room.matchState.state.phase === 'playing' &&
      room.matchState.state.seats[room.matchState.state.turn]?.isBot
    ) {
      scheduleDominoBotLoop(roomCode);
    }
  }, 1100);

  dominoBotTimers.set(roomCode, timer);
}

async function buildDuelPayloadForGame(gameId: string): Promise<Record<string, unknown>> {
  if (gameId === 'trivia') {
    const summaries = await fetchRandomWikiSummaries(10);
    return { questions: buildTriviaFromWikiSummaries(summaries, 5) };
  }
  if (gameId === 'word-guess') {
    const summaries = await fetchRandomWikiSummaries(12);
    const words = extractFiveLetterPersianWords(summaries, 5);
    return { wordItem: words[0] || null };
  }
  if (gameId === 'guess-song') {
    const rounds = await fetchLiveSongs('persian');
    return { rounds };
  }
  return {};
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (origin && (isCapacitorOrLocalOrigin(origin) || (appUrl && origin === appUrl))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    const code = (url.searchParams.get('room') || '').toUpperCase();
    const playerName = (url.searchParams.get('player') || 'بازیکن').trim().slice(0, 24) || 'بازیکن';

    if (!ROOM_CODE_RE.test(code)) {
      ws.close(1008, 'Invalid room code');
      return;
    }

    const meta: WsClientMeta = { ws, roomCode: code, playerName };
    if (!roomSockets.has(code)) roomSockets.set(code, new Set());
    roomSockets.get(code)!.add(meta);

    // Send initial authoritative room snapshot
    const db = loadDatabase();
    const initialRoom = db.rooms.find((r) => r.code === code);
    if (initialRoom) {
      if (!initialRoom.players.includes(playerName)) {
        initialRoom.players.push(playerName);
        initialRoom.status = initialRoom.players.length >= 2 ? 'active' : initialRoom.status;
        initialRoom.stateVersion += 1;
        saveDatabase(db);
      }
      broadcastRoomSync(code, initialRoom);
    }

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          payload?: Record<string, unknown>;
        };
        const currentDb = loadDatabase();
        const room = currentDb.rooms.find((r) => r.code === code);
        if (!room) {
          ws.send(JSON.stringify({ type: 'room:error', message: 'اتاق پیدا نشد.' }));
          return;
        }

        if (msg.type === 'room:ready') {
          const isReady = room.readyPlayers.includes(playerName);
          if (isReady) {
            room.readyPlayers = room.readyPlayers.filter((p) => p !== playerName);
          } else {
            room.readyPlayers.push(playerName);
          }
          room.stateVersion += 1;
          saveDatabase(currentDb);
          broadcastRoomSync(code, room);
          return;
        }

        if (msg.type === 'room:chat') {
          const stickerIdRaw = msg.payload?.stickerId;
          const stickerMeta = isValidStickerId(stickerIdRaw) ? getStickerMeta(stickerIdRaw) : null;
          const text = stickerMeta
            ? stickerMeta.chatFallbackText
            : sanitizeLobbyChatText(msg.payload?.text, 200);
          if (!text) return;

          if (isValidAvatarId(msg.payload?.avatarId)) {
            currentDb.playerAvatars = currentDb.playerAvatars || { ...DEFAULT_SEEDED_AVATARS };
            currentDb.playerAvatars[playerName] = msg.payload.avatarId;
          }
          const senderAvatar =
            currentDb.playerAvatars?.[playerName] || DEFAULT_SEEDED_AVATARS[playerName] || 'classic-neon';

          room.messages.push({
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            sender: playerName,
            senderAvatar,
            text,
            stickerId: stickerMeta ? stickerMeta.id : undefined,
            time: 'هم‌اکنون',
          });
          room.messages = pruneRoomVoicePayloads(room.messages.slice(-40), 10);
          room.stateVersion += 1;
          saveDatabase(currentDb);
          broadcastRoomSync(code, room, currentDb);
          return;
        }

        if (msg.type === 'voice:join') {
          if (!roomVoiceSockets.has(code)) roomVoiceSockets.set(code, new Set());
          roomVoiceSockets.get(code)!.add(meta);
          broadcastRoomSync(code, room, currentDb);
          return;
        }

        if (msg.type === 'voice:leave') {
          const peers = roomVoiceSockets.get(code);
          if (peers) {
            peers.delete(meta);
            if (peers.size === 0) roomVoiceSockets.delete(code);
          }
          broadcastRoomSync(code, room, currentDb);
          return;
        }

        if (msg.type === 'voice:clip') {
          const validated = validateVoicePayload(msg.payload);
          if (!validated.ok) {
            ws.send(JSON.stringify({ type: 'room:error', message: validated.error }));
            return;
          }

          if (isValidAvatarId(msg.payload?.avatarId)) {
            currentDb.playerAvatars = currentDb.playerAvatars || { ...DEFAULT_SEEDED_AVATARS };
            currentDb.playerAvatars[playerName] = msg.payload.avatarId;
          }
          const senderAvatar =
            currentDb.playerAvatars?.[playerName] || DEFAULT_SEEDED_AVATARS[playerName] || 'classic-neon';

          const { voice } = validated;
          const sec = Math.max(1, Math.round(voice.durationMs / 1000));
          const msgId = `voice-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
          const messageText = voice.title
            ? `🎙️ رکورد صوتی: ${voice.title} (${sec} ثانیه)`
            : `🎤 پیام صوتی (${sec} ثانیه)`;

          room.messages.push({
            id: msgId,
            sender: playerName,
            senderAvatar,
            text: messageText,
            time: 'هم‌اکنون',
            voice,
          });
          room.messages = pruneRoomVoicePayloads(room.messages.slice(-40), 10);
          room.stateVersion += 1;
          saveDatabase(currentDb);
          broadcastRoomSync(code, room, currentDb);

          const clients = roomSockets.get(code);
          if (clients) {
            const clipFrame = JSON.stringify({
              type: 'voice:clip',
              clip: {
                id: msgId,
                sender: playerName,
                senderAvatar,
                audioBase64: voice.audioBase64,
                mimeType: voice.mimeType,
                durationMs: voice.durationMs,
                title: voice.title,
                waveform: voice.waveform,
              },
            });
            for (const c of clients) {
              if (c.ws.readyState === WebSocket.OPEN) {
                c.ws.send(clipFrame);
              }
            }
          }
          return;
        }

        if (msg.type === 'rtc:signal') {
          const target = typeof msg.payload?.target === 'string' ? msg.payload.target.slice(0, 24) : '';
          const signalType = typeof msg.payload?.signalType === 'string' ? msg.payload.signalType : '';
          if (!['offer', 'answer', 'ice', 'mic-state'].includes(signalType)) return;
          const clients = roomSockets.get(code);
          if (!clients) return;
          const frame = JSON.stringify({
            type: 'rtc:signal',
            from: playerName,
            signalType,
            data: msg.payload?.data ?? null,
          });
          for (const c of clients) {
            if (c.ws.readyState !== WebSocket.OPEN || c.playerName === playerName) continue;
            if (!target || c.playerName === target) {
              c.ws.send(frame);
            }
          }
          return;
        }

        if (msg.type === 'room:start' || msg.type === 'room:rematch') {
          const duelPayload = await buildDuelPayloadForGame(room.gameId);
          room.matchState = createInitialRoomMatch(room.gameId, room.players, duelPayload);
          room.status = 'playing';
          room.stateVersion += 1;
          room.messages.push({
            id: `sys-${Date.now()}`,
            sender: 'سیستم',
            text: `بازی ${room.gameTitle} با حضور ${room.players.join('، ')} آغاز شد!`,
            time: 'هم‌اکنون',
          });
          room.messages = room.messages.slice(-40);
          saveDatabase(currentDb);
          broadcastRoomSync(code, room);

          if (
            room.matchState.kind === 'hokm' &&
            room.matchState.botSeats[room.matchState.turn]
          ) {
            scheduleHokmBotLoop(code);
          } else if (
            room.matchState.kind === 'ludo' &&
            room.matchState.botSeats[room.matchState.turn]
          ) {
            scheduleLudoBotLoop(code);
          } else if (
            room.matchState.kind === 'uno' &&
            room.matchState.state.botSeats[room.matchState.state.turn]
          ) {
            scheduleUnoBotLoop(code);
          } else if (
            room.matchState.kind === 'snakes-ladders' &&
            room.matchState.state.seats[room.matchState.state.turn]?.isBot
          ) {
            scheduleSnakesLaddersBotLoop(code);
          } else if (
            room.matchState.kind === 'shelem' &&
            room.matchState.botSeats[room.matchState.state.turn]
          ) {
            scheduleShelemBotLoop(code);
          } else if (
            room.matchState.kind === 'domino' &&
            room.matchState.state.seats[room.matchState.state.turn]?.isBot
          ) {
            scheduleDominoBotLoop(code);
          }
          return;
        }

        if (msg.type === 'game:action') {
          if (!room.matchState) {
            ws.send(JSON.stringify({ type: 'room:error', message: 'بازی هنوز شروع نشده است.' }));
            return;
          }
          const actionPayload = { ...((msg.payload || {}) as Record<string, unknown>) };
          if (room.matchState.kind === 'esm-famil' && actionPayload.type === 'submit') {
            const rawEntry = (actionPayload.entry || {}) as Partial<Record<EsmFamilCategoryId, string>>;
            const verifiedExtra: Partial<Record<EsmFamilCategoryId, string[]>> = {};
            await Promise.all(
              ESM_FAMIL_CATEGORIES.map(async ({ id }) => {
                const rawVal = typeof rawEntry[id] === 'string' ? rawEntry[id] : '';
                if (!rawVal.trim()) return;
                const localCheck = validateEsmFamilEntry(room.matchState!.kind === 'esm-famil' ? room.matchState!.letter : '', id, rawVal);
                if (localCheck.valid) return;
                if (room.matchState!.kind === 'esm-famil') {
                  const ok = await verifyEsmFamilWordOnline(room.matchState!.letter, id, rawVal);
                  if (ok) {
                    verifiedExtra[id] = [rawVal];
                  }
                }
              })
            );
            actionPayload.extraValid = verifiedExtra;
          }
          const res = applyRoomGameAction(room.matchState, playerName, actionPayload);
          if (res.error) {
            ws.send(JSON.stringify({ type: 'room:error', message: res.error }));
            return;
          }
          room.matchState = res.nextState;
          room.stateVersion += 1;
          saveDatabase(currentDb);
          broadcastRoomSync(code, room);

          if (
            room.matchState.kind === 'hokm' &&
            !room.matchState.winnerTeam &&
            room.matchState.botSeats[room.matchState.turn]
          ) {
            scheduleHokmBotLoop(code);
          } else if (
            room.matchState.kind === 'ludo' &&
            !room.matchState.winner &&
            room.matchState.botSeats[room.matchState.turn]
          ) {
            scheduleLudoBotLoop(code);
          } else if (
            room.matchState.kind === 'uno' &&
            room.matchState.state.winnerSeat === null &&
            room.matchState.state.botSeats[room.matchState.state.turn]
          ) {
            scheduleUnoBotLoop(code);
          } else if (
            room.matchState.kind === 'snakes-ladders' &&
            room.matchState.state.winnerSeat === null &&
            room.matchState.state.seats[room.matchState.state.turn]?.isBot
          ) {
            scheduleSnakesLaddersBotLoop(code);
          } else if (
            room.matchState.kind === 'shelem' &&
            room.matchState.state.phase !== 'hand-end' &&
            room.matchState.state.phase !== 'match-end' &&
            room.matchState.botSeats[room.matchState.state.turn]
          ) {
            scheduleShelemBotLoop(code);
          } else if (
            room.matchState.kind === 'domino' &&
            room.matchState.state.phase === 'playing' &&
            room.matchState.state.seats[room.matchState.state.turn]?.isBot
          ) {
            scheduleDominoBotLoop(code);
          }
        }
      } catch {
        // Ignore malformed socket message
      }
    });

    ws.on('close', () => {
      const set = roomSockets.get(code);
      if (set) {
        set.delete(meta);
        if (set.size === 0) roomSockets.delete(code);
      }
      const voicePeersSet = roomVoiceSockets.get(code);
      if (voicePeersSet) {
        voicePeersSet.delete(meta);
        if (voicePeersSet.size === 0) roomVoiceSockets.delete(code);
      }
      const latestDb = loadDatabase();
      const latestRoom = latestDb.rooms.find((r) => r.code === code);
      if (latestRoom) broadcastRoomSync(code, latestRoom);
    });
  });

  // --- Hub State, Leaderboard & Match Persistence ---
  app.get('/api/hub/leaderboard', (_req, res) => {
    const db = loadDatabase();
    const sorted = [...db.leaderboard]
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((entry) => ({
        ...entry,
        avatarId: db.playerAvatars?.[entry.name] || DEFAULT_SEEDED_AVATARS[entry.name] || 'classic-neon',
      }));
    res.json({ leaderboard: sorted, recentMatches: db.recentMatches.slice(0, 10) });
  });

  app.post('/api/hub/avatar', (req, res) => {
    const body = req.body as { playerName?: unknown; avatarId?: unknown };
    const playerName =
      typeof body.playerName === 'string' && body.playerName.trim().length > 0
        ? body.playerName.trim().slice(0, 24)
        : 'Mahdi';
    if (!isValidAvatarId(body.avatarId)) {
      res.status(400).json({ error: 'آواتار انتخاب‌شده نامعتبر است.' });
      return;
    }
    const db = loadDatabase();
    db.playerAvatars = db.playerAvatars || { ...DEFAULT_SEEDED_AVATARS };
    db.playerAvatars[playerName] = body.avatarId;
    saveDatabase(db);

    // Sync active rooms where player is present so teammates see updated avatar immediately
    for (const room of db.rooms) {
      if (room.players.includes(playerName)) {
        broadcastRoomSync(room.code, room, db);
      }
    }
    res.json({ ok: true, avatarId: body.avatarId });
  });

  app.post('/api/hub/match-result', (req, res) => {
    const body = req.body as {
      playerName?: unknown;
      level?: unknown;
      gameId?: unknown;
      won?: unknown;
      score?: unknown;
      totalCoins?: unknown;
    };

    const playerName =
      typeof body.playerName === 'string' && body.playerName.trim().length > 0
        ? body.playerName.trim().slice(0, 24)
        : 'Mahdi';
    const level =
      typeof body.level === 'number' && Number.isFinite(body.level) ? Math.max(1, Math.round(body.level)) : 12;
    const gameId = typeof body.gameId === 'string' ? body.gameId.slice(0, 24) : 'trivia';
    const won = Boolean(body.won);
    const score =
      typeof body.score === 'number' && Number.isFinite(body.score) ? Math.max(0, Math.round(body.score)) : 0;
    const totalCoins =
      typeof body.totalCoins === 'number' && Number.isFinite(body.totalCoins)
        ? Math.max(0, Math.round(body.totalCoins))
        : 12450;

    const db = loadDatabase();
    const existing = db.leaderboard.find((p) => p.name.toLowerCase() === playerName.toLowerCase());
    const now = new Date().toISOString();

    if (existing) {
      existing.level = Math.max(existing.level, level);
      existing.gamesPlayed += 1;
      if (won) existing.wins += 1;
      existing.score = Math.max(existing.score + (won ? 120 : 25), totalCoins + existing.wins * 85);
      existing.updatedAt = now;
    } else {
      db.leaderboard.push({
        name: playerName,
        level,
        score: totalCoins + (won ? 120 : 25),
        wins: won ? 1 : 0,
        gamesPlayed: 1,
        updatedAt: now,
      });
    }

    db.recentMatches.unshift({
      id: `m-${Date.now()}`,
      playerName,
      gameId,
      won,
      score,
      timestamp: now,
    });
    db.recentMatches = db.recentMatches.slice(0, 20);

    const tUpdate = recordMatchInTournaments(db.tournaments, {
      playerName,
      level,
      gameId: gameId as GameId,
      won,
      score,
      nowIso: now,
    });
    db.tournaments = tUpdate.nextDb;

    saveDatabase(db);
    const sorted = [...db.leaderboard].sort((a, b) => b.score - a.score).slice(0, 20);
    res.json({
      ok: true,
      leaderboard: sorted,
      tournamentPointsAdded: tUpdate.pointsAdded,
      affectedTournamentIds: tUpdate.affectedTournamentIds,
    });
  });

  // --- Weekly Tournaments & Competitions ---
  const buildTournamentResponse = (db: ServerDatabase, playerName: string) => ({
    weekKey: db.tournaments.weekKey,
    remainingLabel: getWeekRemainingLabel(),
    tournaments: WEEKLY_TOURNAMENTS.map((def) =>
      buildTournamentView(db.tournaments, def.id, playerName)
    ),
    previousWeekClaims: db.tournaments.previousWeekClaims.filter(
      (c) => c.playerName.toLowerCase() === playerName.toLowerCase()
    ),
  });

  app.get('/api/tournaments', (req, res) => {
    const playerName =
      typeof req.query.player === 'string' && req.query.player.trim()
        ? req.query.player.trim().slice(0, 24)
        : 'Mahdi';
    const db = loadDatabase();
    res.json(buildTournamentResponse(db, playerName));
  });

  app.post('/api/tournaments/:id/join', (req, res) => {
    const tournamentId = req.params.id as TournamentId;
    if (!WEEKLY_TOURNAMENTS.some((t) => t.id === tournamentId)) {
      res.status(404).json({ error: 'تورنمنت مورد نظر پیدا نشد.' });
      return;
    }
    const body = req.body as { playerName?: unknown; level?: unknown };
    const playerName =
      typeof body.playerName === 'string' && body.playerName.trim()
        ? body.playerName.trim().slice(0, 24)
        : 'Mahdi';
    const level =
      typeof body.level === 'number' && Number.isFinite(body.level) ? Math.max(1, Math.round(body.level)) : 12;

    const db = loadDatabase();
    const resEnroll = enrollPlayerInTournament(db.tournaments, tournamentId, playerName, level);
    db.tournaments = resEnroll.nextDb;
    saveDatabase(db);
    res.json({
      ok: true,
      enrolledNow: resEnroll.enrolledNow,
      ...buildTournamentResponse(db, playerName),
    });
  });

  app.post('/api/tournaments/:id/claim', (req, res) => {
    const tournamentId = req.params.id as TournamentId;
    if (!WEEKLY_TOURNAMENTS.some((t) => t.id === tournamentId)) {
      res.status(404).json({ error: 'تورنمنت مورد نظر پیدا نشد.' });
      return;
    }
    const body = req.body as { playerName?: unknown; milestoneId?: unknown; weekKey?: unknown };
    const playerName =
      typeof body.playerName === 'string' && body.playerName.trim()
        ? body.playerName.trim().slice(0, 24)
        : 'Mahdi';
    const milestoneId = typeof body.milestoneId === 'string' ? body.milestoneId.trim() : '';

    const db = loadDatabase();
    if (milestoneId === 'weekly-final') {
      const weekKey = typeof body.weekKey === 'string' ? body.weekKey.trim() : '';
      const claimRes = claimPreviousWeekTournamentReward(db.tournaments, tournamentId, weekKey, playerName);
      if (claimRes.error) {
        res.status(400).json({ error: claimRes.error });
        return;
      }
      db.tournaments = claimRes.nextDb;
      saveDatabase(db);
      res.json({
        ok: true,
        coinsGranted: claimRes.coinsGranted,
        gemsGranted: claimRes.gemsGranted,
        ...buildTournamentResponse(db, playerName),
      });
      return;
    }

    const claimRes = claimTournamentMilestoneReward(db.tournaments, tournamentId, playerName, milestoneId);
    if (claimRes.error) {
      res.status(400).json({ error: claimRes.error });
      return;
    }
    db.tournaments = claimRes.nextDb;
    saveDatabase(db);
    res.json({
      ok: true,
      coinsGranted: claimRes.coinsGranted,
      gemsGranted: claimRes.gemsGranted,
      ...buildTournamentResponse(db, playerName),
    });
  });

  // --- Live Multiplayer Rooms (REST + WebSocket synced) ---
  app.get('/api/rooms', (_req, res) => {
    const db = loadDatabase();
    const enriched = db.rooms.slice(0, 20).map((r) => ({
      ...r,
      messages: pruneRoomVoicePayloads(r.messages, 0),
      onlinePlayers: getOnlinePlayers(r.code),
      voicePeers: getVoicePeers(r.code),
      playerAvatars: getRoomPlayerAvatars(db, r.players),
    }));
    res.json({ rooms: enriched });
  });

  app.post('/api/rooms', (req, res) => {
    const body = req.body as {
      gameId?: unknown;
      gameTitle?: unknown;
      hostName?: unknown;
      avatarId?: unknown;
    };
    const hostName =
      typeof body.hostName === 'string' && body.hostName.trim().length > 0
        ? body.hostName.trim().slice(0, 24)
        : 'Mahdi';
    const gameId =
      typeof body.gameId === 'string' && body.gameId.trim().length > 0
        ? body.gameId.trim().slice(0, 24)
        : 'chess';
    const gameTitle =
      typeof body.gameTitle === 'string' && body.gameTitle.trim().length > 0
        ? body.gameTitle.trim().slice(0, 32)
        : 'شطرنج';

    const db = loadDatabase();
    if (isValidAvatarId(body.avatarId)) {
      db.playerAvatars = db.playerAvatars || { ...DEFAULT_SEEDED_AVATARS };
      db.playerAvatars[hostName] = body.avatarId;
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const code = `PZ-${randomNum}`;
    const room: GameRoom = {
      code,
      gameId,
      gameTitle,
      hostName,
      players: [hostName],
      readyPlayers: [hostName],
      onlinePlayers: [hostName],
      voicePeers: [],
      playerAvatars: getRoomPlayerAvatars(db, [hostName]),
      status: 'waiting',
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'سیستم',
          text: `اتاق ${gameTitle} توسط ${hostName} ساخته شد. می‌توانید پیش از شروع بازی چت متنی، استیکر یا صوتی داشته باشید.`,
          time: 'هم‌اکنون',
        },
      ],
      stateVersion: 1,
      sharedState: null,
      matchState: null,
      createdAt: new Date().toISOString(),
    };
    db.rooms.unshift(room);
    db.rooms = db.rooms.slice(0, 25);
    saveDatabase(db);
    res.status(201).json({ room });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = req.params.code.toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'کد اتاق نامعتبر است.' });
      return;
    }
    const viewer = typeof req.query.player === 'string' ? req.query.player.trim().slice(0, 24) : '';
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === code);
    if (!room) {
      res.status(404).json({ error: 'اتاقی با این کد پیدا نشد.' });
      return;
    }
    res.json({
      room: {
        ...room,
        onlinePlayers: getOnlinePlayers(code),
        voicePeers: getVoicePeers(code),
        playerAvatars: getRoomPlayerAvatars(db, room.players),
        matchState: sanitizeRoomMatchForPlayer(room.matchState, viewer),
      },
    });
  });

  app.post('/api/rooms/:code/join', (req, res) => {
    const code = req.params.code.toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'کد اتاق نامعتبر است.' });
      return;
    }
    const body = req.body as { playerName?: unknown; avatarId?: unknown };
    const playerName =
      typeof body.playerName === 'string' && body.playerName.trim().length > 0
        ? body.playerName.trim().slice(0, 24)
        : 'بازیکن';

    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === code);
    if (!room) {
      res.status(404).json({ error: 'اتاق پیدا نشد.' });
      return;
    }
    if (isValidAvatarId(body.avatarId)) {
      db.playerAvatars = db.playerAvatars || { ...DEFAULT_SEEDED_AVATARS };
      db.playerAvatars[playerName] = body.avatarId;
    }
    if (!room.players.includes(playerName)) {
      room.players.push(playerName);
      room.status = room.matchState ? 'playing' : room.players.length >= 2 ? 'active' : 'waiting';
      room.messages.push({
        id: `msg-${Date.now()}`,
        sender: 'سیستم',
        text: `${playerName} به اتاق پیوست.`,
        time: 'هم‌اکنون',
      });
      room.messages = pruneRoomVoicePayloads(room.messages.slice(-40), 6);
      room.stateVersion += 1;
      saveDatabase(db);
      broadcastRoomSync(code, room, db);
    } else if (isValidAvatarId(body.avatarId)) {
      saveDatabase(db);
      broadcastRoomSync(code, room, db);
    }
    res.json({
      room: {
        ...room,
        onlinePlayers: getOnlinePlayers(code),
        voicePeers: getVoicePeers(code),
        playerAvatars: getRoomPlayerAvatars(db, room.players),
        matchState: sanitizeRoomMatchForPlayer(room.matchState, playerName),
      },
    });
  });

  app.post('/api/rooms/:code/chat', (req, res) => {
    const code = req.params.code.toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'کد اتاق نامعتبر است.' });
      return;
    }
    const body = req.body as { sender?: unknown; text?: unknown; stickerId?: unknown; avatarId?: unknown };
    const sender =
      typeof body.sender === 'string' && body.sender.trim() ? body.sender.trim().slice(0, 24) : 'بازیکن';
    const stickerMeta = isValidStickerId(body.stickerId) ? getStickerMeta(body.stickerId) : null;
    const text = stickerMeta ? stickerMeta.chatFallbackText : sanitizeLobbyChatText(body.text, 200);
    if (!text) {
      res.status(400).json({ error: 'متن پیام نمی‌تواند خالی باشد.' });
      return;
    }

    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === code);
    if (!room) {
      res.status(404).json({ error: 'اتاق پیدا نشد.' });
      return;
    }
    if (isValidAvatarId(body.avatarId)) {
      db.playerAvatars = db.playerAvatars || { ...DEFAULT_SEEDED_AVATARS };
      db.playerAvatars[sender] = body.avatarId;
    }
    const senderAvatar =
      db.playerAvatars?.[sender] || DEFAULT_SEEDED_AVATARS[sender] || 'classic-neon';

    room.messages.push({
      id: `msg-${Date.now()}`,
      sender,
      senderAvatar,
      text,
      stickerId: stickerMeta ? stickerMeta.id : undefined,
      time: 'هم‌اکنون',
    });
    room.messages = pruneRoomVoicePayloads(room.messages.slice(-40), 6);
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(code, room, db);
    res.json({
      room: {
        ...room,
        onlinePlayers: getOnlinePlayers(code),
        voicePeers: getVoicePeers(code),
        playerAvatars: getRoomPlayerAvatars(db, room.players),
      },
    });
  });

  app.post('/api/rooms/:code/state', (req, res) => {
    const code = req.params.code.toUpperCase();
    if (!ROOM_CODE_RE.test(code)) {
      res.status(400).json({ error: 'کد اتاق نامعتبر است.' });
      return;
    }
    const body = req.body as { sharedState?: unknown };
    if (!body.sharedState || typeof body.sharedState !== 'object') {
      res.status(400).json({ error: 'وضعیت بازی نامعتبر است.' });
      return;
    }
    const db = loadDatabase();
    const room = db.rooms.find((r) => r.code === code);
    if (!room) {
      res.status(404).json({ error: 'اتاق پیدا نشد.' });
      return;
    }
    room.sharedState = body.sharedState as Record<string, unknown>;
    room.status = 'active';
    room.stateVersion += 1;
    saveDatabase(db);
    broadcastRoomSync(code, room);
    res.json({ room: { ...room, onlinePlayers: getOnlinePlayers(code) } });
  });

  // --- Live Public Data Routes (iTunes Music Previews + Persian Wikipedia) ---
  app.get('/api/live/songs', async (req, res) => {
    const genre = typeof req.query.genre === 'string' ? req.query.genre : 'persian';
    const rounds = await fetchLiveSongs(genre);
    if (rounds.length === 0) {
      res.status(502).json({
        error: 'UPSTREAM_UNAVAILABLE',
        message: 'دریافت قطعات موسیقی آنلاین موقتاً در دسترس نیست.',
      });
      return;
    }
    res.json({ source: 'itunes-live', rounds });
  });

  app.get('/api/live/wikipedia-trivia', async (req, res) => {
    const difficulty = req.query.difficulty === 'challenging' ? 'challenging' : 'balanced';
    const summaries =
      difficulty === 'balanced'
        ? await fetchPopularWikiSummaries(12)
        : await fetchRandomWikiSummaries(10);
    const fallbackSummaries =
      summaries.length < 4 ? await fetchRandomWikiSummaries(10) : summaries;
    const questions = buildTriviaFromWikiSummaries(fallbackSummaries, 6, difficulty);
    if (questions.length < 4) {
      res.status(502).json({
        error: 'UPSTREAM_UNAVAILABLE',
        message: 'دریافت سوالات زنده از ویکی‌پدیای فارسی ناموفق بود.',
      });
      return;
    }
    res.json({ source: 'fa-wikipedia-live', questions });
  });

  app.get('/api/live/wikipedia-words', async (_req, res) => {
    const summaries = await fetchRandomWikiSummaries(12);
    const words = extractFiveLetterPersianWords(summaries, 10);
    if (words.length === 0) {
      res.status(502).json({
        error: 'UPSTREAM_UNAVAILABLE',
        message: 'استخراج کلمات زنده از ویکی‌پدیای فارسی ناموفق بود.',
      });
      return;
    }
    res.json({ source: 'fa-wikipedia-live', words });
  });

  app.post('/api/esm-famil/verify', async (req, res) => {
    const body = req.body as {
      letter?: unknown;
      entries?: Partial<Record<EsmFamilCategoryId, unknown>>;
    };
    const letter = typeof body.letter === 'string' ? body.letter.trim().slice(0, 2) : '';
    const entries = body.entries && typeof body.entries === 'object' ? body.entries : {};
    if (!letter) {
      res.status(400).json({ error: 'حرف دور مشخص نشده است.' });
      return;
    }

    const validMap: Partial<Record<EsmFamilCategoryId, boolean>> = {};
    await Promise.all(
      ESM_FAMIL_CATEGORIES.map(async ({ id }) => {
        const raw = typeof entries[id] === 'string' ? entries[id].trim() : '';
        if (!raw) {
          validMap[id] = false;
          return;
        }
        validMap[id] = await verifyEsmFamilWordOnline(letter, id, raw);
      })
    );

    res.json({ validMap });
  });

  // --- Gemini AI Dynamic Game Master & Bot Reasoning Endpoints ---
  app.get('/api/live/ai-status', (_req, res) => {
    res.json({ available: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.post('/api/live/ai-trivia', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'برای تولید سوالات موضوعی با هوش مصنوعی، کلید GEMINI_API_KEY را در Settings > Secrets تنظیم کنید.',
      });
      return;
    }
    const body = req.body as { topic?: unknown; difficulty?: unknown };
    const topic = typeof body.topic === 'string' && body.topic.trim() ? body.topic.trim().slice(0, 40) : 'عمومی و علمی';
    const difficulty = body.difficulty === 'سخت' ? 'سخت و چالشی' : 'متوسط و جذاب';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `6 سوال چهارگزینه‌ای جدید و دقیق به زبان فارسی درباره موضوع «${topic}» با سطح سختی «${difficulty}» بساز. برای هر سوال یک توضیح کوتاه آموزشی هم بنویس.`,
        config: {
          systemInstruction: 'شما طراح حرفه‌ای مسابقات اطلاعات عمومی فارسی هستید. سوالات باید واقعی، دقیق و بدون خطا باشند.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                q: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIdx: { type: Type.INTEGER },
                category: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['q', 'options', 'correctIdx', 'category', 'explanation'],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '[]').trim());
      res.json({ source: 'gemini-live', questions: parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطای ارتباط با هوش مصنوعی';
      res.status(502).json({ error: 'GEMINI_ERROR', message: msg });
    }
  });

  app.post('/api/live/ai-mafia', async (_req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'برای ساخت پرونده معمای جدید با هوش مصنوعی، کلید GEMINI_API_KEY را در Settings > Secrets تنظیم کنید.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents:
          'یک پرونده جنایی و معمای مافیایی جذاب به زبان فارسی طراحی کن با ۴ مظنون که فقط یکی از آن‌ها پدرخوانده گناهکار است و سرنخ‌های گزارش شب به‌صورت منطقی به تناقض در ادعای او اشاره می‌کند.',
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              nightReport: { type: Type.STRING },
              suspects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    roleHint: { type: Type.STRING },
                    alibi: { type: Type.STRING },
                    isGodfather: { type: Type.BOOLEAN },
                  },
                  required: ['name', 'roleHint', 'alibi', 'isGodfather'],
                },
              },
            },
            required: ['title', 'nightReport', 'suspects'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ source: 'gemini-live', mysteryCase: parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطای ارتباط با هوش مصنوعی';
      res.status(502).json({ error: 'GEMINI_ERROR', message: msg });
    }
  });

  app.post('/api/live/ai-mafia/interrogate', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'کلید هوش مصنوعی تنظیم نشده است.',
      });
      return;
    }
    const body = req.body as {
      suspectName?: unknown;
      suspectAlibi?: unknown;
      isGodfather?: unknown;
      question?: unknown;
      nightReport?: unknown;
    };
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 160) : '';
    if (!question) {
      res.status(400).json({ error: 'سوال بازجویی را وارد کنید.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `گزارش شب: ${String(body.nightReport || '')}\nمظنون: ${String(body.suspectName || '')}\nادعای اولیه: ${String(body.suspectAlibi || '')}\nآیا گناهکار است؟ ${body.isGodfather ? 'بله، سعی کن با ظرافت دفاع کنی اما یک نکته مشکوک کوچک لو بدهی.' : 'خیر، کاملاً بی‌گناه و صادقانه پاسخ بده.'}\nسوال کارآگاه: ${question}`,
        config: {
          systemInstruction: 'در نقش مظنون پرونده به زبان فارسی طبیعی، کوتاه (حداکثر ۲ جمله) و نمایشی پاسخ بده.',
        },
      });
      res.json({ answer: (response.text ?? '').trim() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطای پاسخ مظنون';
      res.status(502).json({ error: 'GEMINI_ERROR', message: msg });
    }
  });

  app.post('/api/live/ai-mafia/debate', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'برای مناظره زنده هوش مصنوعی Gemini، کلید GEMINI_API_KEY را در Settings > Secrets تنظیم کنید.',
      });
      return;
    }
    const body = req.body as {
      aliveNames?: unknown;
      nightSummary?: unknown;
      playerStatement?: unknown;
    };
    const names = Array.isArray(body.aliveNames) ? body.aliveNames.slice(0, 8).map(String) : ['آرمان', 'سارا', 'کیان'];
    const summary = typeof body.nightSummary === 'string' ? body.nightSummary.slice(0, 240) : '';
    const playerStatement = typeof body.playerStatement === 'string' ? body.playerStatement.slice(0, 180) : '';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `بازیکنان زنده: ${names.join('، ')}\nگزارش شب: ${summary}\nصحبت بازیکن انسانی: ${playerStatement || 'هنوز صحبت نکرده'}\n۳ دیالوگ کوتاه و طبیعی (۱ جمله‌ای) برای ۳ نفر از بازیکنان زنده بساز که شبیه بحث واقعی دورهمی مافیا درباره مشکوک‌ترین فرد باشد.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                text: { type: Type.STRING },
                accused: { type: Type.STRING },
              },
              required: ['speaker', 'text', 'accused'],
            },
          },
        },
      });
      const lines = JSON.parse((response.text ?? '[]').trim());
      res.json({ lines });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطای مناظره هوش مصنوعی';
      res.status(502).json({ error: 'GEMINI_ERROR', message: msg });
    }
  });

  app.post('/api/live/ai-truth-dare', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'برای کارت‌های هوشمند جدید، کلید GEMINI_API_KEY را در Settings > Secrets تنظیم کنید.',
      });
      return;
    }
    const body = req.body as { vibe?: unknown; type?: unknown };
    const vibe = typeof body.vibe === 'string' ? body.vibe.slice(0, 30) : 'چالشی و داغ';
    const cardType =
      body.type === 'dare'
        ? 'جرئت جسورانه و چالش‌برانگیز (چالش عملی بامزه یا تماس/اجرای هیجانی بی‌خطر برای جمع دوستان)'
        : 'حقیقت تند و چالشی (سوالی که طرف را غافلگیر و به چالش بکشد)';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `یک کارت ${cardType} بسیار تیز، خلاقانه و واقعاً چالش‌برانگیز به زبان فارسی محاوره‌ای با حال‌وهوای «${vibe}» بنویس که بازیکن نتواند راحت از زیرش در برود. فقط متن کارت را در ۱ یا ۲ جمله کوتاه برگردان.`,
      });
      res.json({ text: (response.text ?? '').trim() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطای تولید کارت';
      res.status(502).json({ error: 'GEMINI_ERROR', message: msg });
    }
  });

  // --- Vite Middleware (Dev) or Static Dist (Production) ---
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`PlayZone HTTP + WebSocket server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

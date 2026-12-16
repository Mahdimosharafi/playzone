import type { LiveTriviaItem, LiveWordItem } from '../logic/liveParsers';
import type { RoomVoiceAttachment } from '../logic/lobbyVoiceUtils';
import type { RoomMatchState } from '../logic/roomGameEngine';
import type {
  EnrichedTournamentView,
  PreviousWeekWinnerSummary,
  TournamentId,
} from '../logic/tournamentEngine';
import { buildApiUrl } from './apiBase';

export type { RoomVoiceAttachment };

export interface LiveSongRound {
  id: number;
  previewUrl: string;
  artworkUrl: string;
  correctTitle: string;
  correctArtist: string;
  options: string[];
  correctIdx: number;
  genre: string;
  suggestedStartSec?: number;
  isSameArtistHardMode?: boolean;
}

export interface ServerLeaderboardEntry {
  name: string;
  level: number;
  score: number;
  wins: number;
  gamesPlayed: number;
  updatedAt: string;
  avatarId?: string;
}

export interface RoomMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  stickerId?: string;
  senderAvatar?: string;
  voice?: RoomVoiceAttachment;
}

export interface LiveGameRoom {
  code: string;
  gameId: string;
  gameTitle: string;
  hostName: string;
  players: string[];
  readyPlayers?: string[];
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

export interface MafiaMysteryCase {
  title: string;
  nightReport: string;
  suspects: {
    name: string;
    roleHint: string;
    alibi: string;
    isGodfather: boolean;
  }[];
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { message?: string; error?: string };
  if (!res.ok) {
    throw new Error(data.message || data.error || `خطای سرور (${res.status})`);
  }
  return data;
}

export async function fetchLiveSongs(
  genre: 'persian' | 'nostalgia' | 'pop' | 'cinema'
): Promise<LiveSongRound[]> {
  const res = await fetch(buildApiUrl(`/api/live/songs?genre=${encodeURIComponent(genre)}`));
  const data = await parseJsonOrThrow<{ rounds: LiveSongRound[] }>(res);
  return data.rounds;
}

export async function fetchLiveWikiTrivia(
  difficulty: 'balanced' | 'challenging' = 'balanced'
): Promise<LiveTriviaItem[]> {
  const res = await fetch(
    buildApiUrl(`/api/live/wikipedia-trivia?difficulty=${encodeURIComponent(difficulty)}`)
  );
  const data = await parseJsonOrThrow<{ questions: LiveTriviaItem[] }>(res);
  return data.questions;
}

export async function fetchLiveWikiWords(): Promise<LiveWordItem[]> {
  const res = await fetch(buildApiUrl('/api/live/wikipedia-words'));
  const data = await parseJsonOrThrow<{ words: LiveWordItem[] }>(res);
  return data.words;
}

export async function fetchAiStatus(): Promise<boolean> {
  try {
    const res = await fetch(buildApiUrl('/api/live/ai-status'));
    const data = await parseJsonOrThrow<{ available: boolean }>(res);
    return data.available;
  } catch {
    return false;
  }
}

export async function fetchAiTrivia(topic: string, difficulty: string): Promise<LiveTriviaItem[]> {
  const res = await fetch(buildApiUrl('/api/live/ai-trivia'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, difficulty }),
  });
  const data = await parseJsonOrThrow<{ questions: LiveTriviaItem[] }>(res);
  return data.questions;
}

export async function fetchAiMafiaCase(): Promise<MafiaMysteryCase> {
  const res = await fetch(buildApiUrl('/api/live/ai-mafia'), { method: 'POST' });
  const data = await parseJsonOrThrow<{ mysteryCase: MafiaMysteryCase }>(res);
  return data.mysteryCase;
}

export async function interrogateMafiaSuspect(payload: {
  suspectName: string;
  suspectAlibi: string;
  isGodfather: boolean;
  question: string;
  nightReport: string;
}): Promise<string> {
  const res = await fetch(buildApiUrl('/api/live/ai-mafia/interrogate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ answer: string }>(res);
  return data.answer;
}

export async function fetchAiMafiaDebate(payload: {
  aliveNames: string[];
  nightSummary: string;
  playerStatement: string;
}): Promise<Array<{ speaker: string; text: string; accused: string }>> {
  const res = await fetch(buildApiUrl('/api/live/ai-mafia/debate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{
    lines: Array<{ speaker: string; text: string; accused: string }>;
  }>(res);
  return data.lines;
}

export async function fetchAiTruthOrDare(vibe: string, type: 'truth' | 'dare'): Promise<string> {
  const res = await fetch(buildApiUrl('/api/live/ai-truth-dare'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vibe, type }),
  });
  const data = await parseJsonOrThrow<{ text: string }>(res);
  return data.text;
}

export interface TournamentOverviewResponse {
  weekKey: string;
  remainingLabel: string;
  tournaments: EnrichedTournamentView[];
  previousWeekClaims: PreviousWeekWinnerSummary[];
}

export async function fetchServerLeaderboard(): Promise<ServerLeaderboardEntry[]> {
  const res = await fetch(buildApiUrl('/api/hub/leaderboard'));
  const data = await parseJsonOrThrow<{ leaderboard: ServerLeaderboardEntry[] }>(res);
  return data.leaderboard;
}

export async function submitServerMatchResult(payload: {
  playerName: string;
  level: number;
  gameId: string;
  won: boolean;
  score: number;
  totalCoins: number;
}): Promise<{
  leaderboard: ServerLeaderboardEntry[];
  tournamentPointsAdded?: number;
  affectedTournamentIds?: TournamentId[];
}> {
  const res = await fetch(buildApiUrl('/api/hub/match-result'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{
    leaderboard: ServerLeaderboardEntry[];
    tournamentPointsAdded?: number;
    affectedTournamentIds?: TournamentId[];
  }>(res);
}

export async function fetchWeeklyTournaments(playerName: string): Promise<TournamentOverviewResponse> {
  const res = await fetch(buildApiUrl(`/api/tournaments?player=${encodeURIComponent(playerName)}`));
  return parseJsonOrThrow<TournamentOverviewResponse>(res);
}

export async function joinWeeklyTournament(
  tournamentId: TournamentId,
  playerName: string,
  level: number
): Promise<TournamentOverviewResponse & { enrolledNow: boolean }> {
  const res = await fetch(buildApiUrl(`/api/tournaments/${encodeURIComponent(tournamentId)}/join`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName, level }),
  });
  return parseJsonOrThrow<TournamentOverviewResponse & { enrolledNow: boolean }>(res);
}

export async function claimWeeklyTournamentReward(
  tournamentId: TournamentId,
  playerName: string,
  milestoneId: string,
  weekKey?: string
): Promise<TournamentOverviewResponse & { coinsGranted: number; gemsGranted: number }> {
  const res = await fetch(buildApiUrl(`/api/tournaments/${encodeURIComponent(tournamentId)}/claim`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName, milestoneId, weekKey }),
  });
  return parseJsonOrThrow<TournamentOverviewResponse & { coinsGranted: number; gemsGranted: number }>(
    res
  );
}

export async function syncServerPlayerAvatar(
  playerName: string,
  avatarId: string
): Promise<void> {
  try {
    await fetch(buildApiUrl('/api/hub/avatar'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName, avatarId }),
    });
  } catch {
    // Non-fatal offline sync fallback
  }
}

export async function fetchLiveRooms(): Promise<LiveGameRoom[]> {
  const res = await fetch(buildApiUrl('/api/rooms'));
  const data = await parseJsonOrThrow<{ rooms: LiveGameRoom[] }>(res);
  return data.rooms;
}

export async function createLiveRoom(payload: {
  gameId: string;
  gameTitle: string;
  hostName: string;
  avatarId?: string;
}): Promise<LiveGameRoom> {
  const res = await fetch(buildApiUrl('/api/rooms'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ room: LiveGameRoom }>(res);
  return data.room;
}

export async function joinLiveRoom(
  code: string,
  playerName: string,
  avatarId?: string
): Promise<LiveGameRoom> {
  const res = await fetch(buildApiUrl(`/api/rooms/${encodeURIComponent(code)}/join`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName, avatarId }),
  });
  const data = await parseJsonOrThrow<{ room: LiveGameRoom }>(res);
  return data.room;
}

export async function getLiveRoom(code: string): Promise<LiveGameRoom> {
  const res = await fetch(buildApiUrl(`/api/rooms/${encodeURIComponent(code)}`));
  const data = await parseJsonOrThrow<{ room: LiveGameRoom }>(res);
  return data.room;
}

export async function sendRoomChat(
  code: string,
  sender: string,
  text: string,
  stickerId?: string,
  avatarId?: string
): Promise<LiveGameRoom> {
  const res = await fetch(buildApiUrl(`/api/rooms/${encodeURIComponent(code)}/chat`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender, text, stickerId, avatarId }),
  });
  const data = await parseJsonOrThrow<{ room: LiveGameRoom }>(res);
  return data.room;
}

export async function verifyEsmFamilEntries(
  letter: string,
  entries: Partial<Record<string, string>>
): Promise<Record<string, boolean>> {
  try {
    const res = await fetch(buildApiUrl('/api/esm-famil/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ letter, entries }),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { validMap?: Record<string, boolean> };
    return data.validMap || {};
  } catch {
    return {};
  }
}

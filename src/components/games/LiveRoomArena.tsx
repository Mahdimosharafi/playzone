import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Delete,
  Dices,
  Disc3,
  Headphones,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Pause,
  PhoneCall,
  PhoneOff,
  Play,
  Radio,
  RefreshCw,
  Search,
  Shield,
  Skull,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  computeBackgammonPipCount,
  getLegalBackgammonMoves,
  type BackgammonMove,
} from '../../logic/backgammonEngine';
import {
  getLegalMovesForSquare,
  type ChessMove,
  type ChessPiece,
  type ChessPos,
  type PieceColor,
  type PieceType,
} from '../../logic/chessEngine';
import { getLegalHokmCards, SUIT_LABELS, type Suit, type TrickPlay } from '../../logic/hokmEngine';
import {
  getLegalLudoMoves,
  getLudoTokenGridPos,
  LUDO_COLOR_INFO,
  LUDO_HOME_STRETCH_COORDS,
  LUDO_RING_COORDS,
  LUDO_SAFE_RING_INDICES,
  type LudoColor,
} from '../../logic/ludoEngine';
import {
  getPasoorCaptureOptions,
  pickBestCaptureSubset,
  scorePasoorMatch,
} from '../../logic/pasoorEngine';
import { CONNECT4_COLS, CONNECT4_ROWS, getAvailableConnect4Row } from '../../logic/connect4Engine';
import {
  ESM_FAMIL_CATEGORIES,
  looksLikePlausiblePersianWord,
  normalizePersianWord,
  validateEsmFamilEntry,
  type EsmFamilCategoryId,
  type EsmFamilEntry,
} from '../../logic/esmFamilEngine';
import type { LiveTriviaItem, LiveWordItem } from '../../logic/liveParsers';
import {
  evaluateGuess,
  getKeyboardStatuses,
  PERSIAN_KEYBOARD_ROWS,
  type LetterFeedback,
} from '../../logic/wordGuess';
import { verifyEsmFamilEntries, type LiveSongRound } from '../../services/liveApi';
import { buildInviteShareUrl } from '../../services/apiBase';
import {
  isUnoCardPlayable,
  UNO_COLOR_META,
  UNO_COLORS,
  type UnoColor,
} from '../../logic/unoEngine';
import { BATTLESHIP_SIZE, isShipSunk } from '../../logic/battleshipEngine';
import { countOthelloDiscs, getLegalOthelloMoves } from '../../logic/othelloEngine';
import {
  countUnseenRoomMessages,
  formatVoiceDuration,
  getLatestUnseenVoiceMessage,
  saveActiveVoiceHandoffRoom,
} from '../../logic/lobbyVoiceUtils';
import { useRoomSocket } from '../../services/roomSocket';
import { useLobbyVoice } from '../../services/useLobbyVoice';
import { soundFx } from '../../utils/soundFx';
import type { MissionEvent } from '../../logic/dailyMissions';
import {
  LobbyChatPanel,
  RemotePeerAudioBridge,
  VoiceRecorderStrip,
} from '../LobbyChatPanel';
import { UserAvatar } from '../artwork/UserAvatar';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';
import { ModernBackgammonBoard, ModernDieFace } from './ModernBackgammonBoard';
import { ChessPieceArt, ModernChessBoard } from './ModernChessBoard';
import { OthelloBoardView } from './OthelloBoardView';
import { SnakesLaddersBoardView } from './SnakesLaddersBoardView';
import { ShelemTableView } from './ShelemTableView';
import { DominoBoardView } from './DominoBoardView';
import { DotsBoxesBoardView } from './DotsBoxesBoardView';
import { UnoCardTile } from './UnoGame';

export const LiveRoomArena: React.FC<{
  game: GameMeta;
  roomCode: string;
  playerName: string;
  equippedAvatarId?: string;
  ownedStickerPacks?: string[];
  onOpenStickerShop?: () => void;
  onMissionEvent?: (event: MissionEvent) => void;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({
  game,
  roomCode,
  playerName,
  equippedAvatarId = 'classic-neon',
  ownedStickerPacks,
  onOpenStickerShop,
  onMissionEvent,
  onBack,
  onComplete,
}) => {
  const { room, status, socketError, clearSocketError, sendEvent, registerVoiceListeners } =
    useRoomSocket(roomCode, playerName);

  const voice = useLobbyVoice({
    roomCode,
    playerName,
    equippedAvatarId,
    voicePeers: room?.voicePeers,
    socketStatus: status,
    autoResumeVoice: true,
    sendEvent,
    registerVoiceListeners,
    onVoiceSent: () => onMissionEvent?.({ type: 'lobby_chat_sent' }),
  });

  const [copiedLink, setCopiedLink] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [lastSeenMsgId, setLastSeenMsgId] = useState<string | null>(null);
  const seenInitializedRef = useRef(false);
  const reportedRef = useRef<string | null>(null);

  // Chess interactive local state
  const [chessSelected, setChessSelected] = useState<ChessPos | null>(null);
  const [chessTargets, setChessTargets] = useState<ChessMove[]>([]);
  const [pendingPromo, setPendingPromo] = useState<ChessMove | null>(null);

  // Backgammon interactive + FX state
  const [bgSelected, setBgSelected] = useState<number | 'bar' | null>(null);
  const [bgHitFlash, setBgHitFlash] = useState<number | null>(null);
  const [bgRollKey, setBgRollKey] = useState(0);
  const lastBgSeqRef = useRef<number>(0);

  // Hokm trick sweep FX state
  const [sweepingTrick, setSweepingTrick] = useState<{
    plays: TrickPlay[];
    winnerSeat: number;
    seq: number;
  } | null>(null);
  const lastHokmSeqRef = useRef<number>(0);

  // Mafia online role reveal state
  const [mafiaRolePeek, setMafiaRolePeek] = useState(false);

  // Pasoor / Esm-Famil room local UI state
  const [pasoorSelectedId, setPasoorSelectedId] = useState<string | null>(null);
  const [efEntry, setEfEntry] = useState<EsmFamilEntry>({
    name: '',
    family: '',
    city: '',
    fruit: '',
    animal: '',
    object: '',
  });
  const [efExtraValid, setEfExtraValid] = useState<Partial<Record<EsmFamilCategoryId, string[]>>>({});
  const [efServerRejected, setEfServerRejected] = useState<Partial<Record<EsmFamilCategoryId, string>>>({});
  const [efVerifyingMap, setEfVerifyingMap] = useState<Partial<Record<EsmFamilCategoryId, boolean>>>({});
  const [pendingUnoWildId, setPendingUnoWildId] = useState<string | null>(null);
  const [snakesAnimating, setSnakesAnimating] = useState(false);

  // Duel interactive local state (Trivia / WordGuess / GuessSong)
  const [duelIdx, setDuelIdx] = useState(0);
  const [duelScore, setDuelScore] = useState(0);
  const [duelSelected, setDuelSelected] = useState<number | null>(null);
  const [duelGuesses, setDuelGuesses] = useState<string[]>([]);
  const [duelCurrentWord, setDuelCurrentWord] = useState('');
  const [duelWordStatus, setDuelWordStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [songPlaying, setSongPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    return soundFx.subscribeMusicVolume((vol) => {
      if (audioRef.current) {
        audioRef.current.volume = vol;
      }
    });
  }, []);
  const songSeekPendingRef = useRef<number | null>(null);

  const match = room?.matchState ?? null;

  useEffect(() => {
    const msgs = room?.messages || [];
    if (msgs.length === 0) return;
    const latestId = msgs[msgs.length - 1].id;
    if (!seenInitializedRef.current || !match || showChat) {
      seenInitializedRef.current = true;
      setLastSeenMsgId(latestId);
    }
  }, [room?.messages, match, showChat]);

  const unseenCount = useMemo(
    () => (match && !showChat ? countUnseenRoomMessages(room?.messages || [], lastSeenMsgId) : 0),
    [match, showChat, room?.messages, lastSeenMsgId]
  );

  const latestUnseenVoice = useMemo(
    () =>
      match && !showChat
        ? getLatestUnseenVoiceMessage(room?.messages || [], lastSeenMsgId, playerName)
        : null,
    [match, showChat, room?.messages, lastSeenMsgId, playerName]
  );

  const duelWordTarget =
    match?.kind === 'duel' && match.gameId === 'word-guess'
      ? ((match.payload.wordItem as LiveWordItem | null)?.word || 'آسمان')
      : '';
  const duelKeyStats = useMemo(
    () => (duelWordTarget ? getKeyboardStatuses(duelGuesses, duelWordTarget) : {}),
    [duelGuesses, duelWordTarget]
  );

  // Reset per-match local interactive state on rematch
  useEffect(() => {
    setChessSelected(null);
    setChessTargets([]);
    setPendingPromo(null);
    setBgSelected(null);
    setPasoorSelectedId(null);
  }, [room?.stateVersion]);

  useEffect(() => {
    if (match?.kind === 'backgammon') {
      if (match.dice.length > 0) setBgRollKey((k) => k + 1);
      const seq = match.eventSeq || 0;
      if (seq > lastBgSeqRef.current) {
        lastBgSeqRef.current = seq;
        if (typeof match.lastHitPoint === 'number') {
          setBgHitFlash(match.lastHitPoint);
          soundFx.hitImpact();
          const t = setTimeout(() => setBgHitFlash(null), 900);
          return () => clearTimeout(t);
        }
      }
    }
  }, [match]);

  useEffect(() => {
    if (match?.kind === 'hokm' && match.lastResolvedTrick) {
      const seq = match.lastResolvedTrick.seq;
      if (seq > lastHokmSeqRef.current) {
        lastHokmSeqRef.current = seq;
        setSweepingTrick(match.lastResolvedTrick);
        soundFx.trickSweep();
        const t = setTimeout(() => setSweepingTrick(null), 1050);
        return () => clearTimeout(t);
      }
    }
  }, [match]);

  useEffect(() => {
    if (match?.kind === 'duel') {
      setDuelIdx(0);
      setDuelScore(0);
      setDuelSelected(null);
      setDuelGuesses([]);
      setDuelCurrentWord('');
      setDuelWordStatus('playing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match?.kind, room?.code]);

  // Reset Esm-Famil inputs cleanly on new round for all players in the room
  const efRoundNum = match?.kind === 'esm-famil' ? match.round : 0;
  useEffect(() => {
    if (efRoundNum > 0) {
      setEfEntry({ name: '', family: '', city: '', fruit: '', animal: '', object: '' });
      setEfExtraValid({});
      setEfServerRejected({});
      setEfVerifyingMap({});
    }
  }, [efRoundNum, room?.code]);

  // Debounced online dictionary/Wikipedia verification during Esm-Famil multiplayer typing
  const efLetter = match?.kind === 'esm-famil' ? match.letter : '';
  const efCanType =
    match?.kind === 'esm-famil' && !match.lastRoundResult && !match.submissions[playerName];
  useEffect(() => {
    if (!efCanType || !efLetter) return;
    const pending: Partial<Record<EsmFamilCategoryId, string>> = {};
    for (const cat of ESM_FAMIL_CATEGORIES) {
      const raw = efEntry[cat.id].trim();
      if (!raw) continue;
      const localCheck = validateEsmFamilEntry(efLetter, cat.id, raw, efExtraValid);
      if (localCheck.valid || localCheck.reason !== 'not-in-dict') continue;
      if (!looksLikePlausiblePersianWord(raw)) continue;
      if (efServerRejected[cat.id] === localCheck.normalized) continue;
      pending[cat.id] = raw;
    }
    const keys = Object.keys(pending) as EsmFamilCategoryId[];
    if (keys.length === 0) return;

    const timer = setTimeout(async () => {
      setEfVerifyingMap((prev) => {
        const next = { ...prev };
        for (const k of keys) next[k] = true;
        return next;
      });
      const validMap = await verifyEsmFamilEntries(efLetter, pending);
      setEfExtraValid((prev) => {
        const next = { ...prev };
        for (const k of keys) {
          if (validMap[k] && pending[k]) {
            next[k] = Array.from(new Set([...(next[k] || []), pending[k]!]));
          }
        }
        return next;
      });
      setEfServerRejected((prev) => {
        const next = { ...prev };
        for (const k of keys) {
          if (validMap[k] === false && pending[k]) {
            next[k] = normalizePersianWord(pending[k]!);
          }
        }
        return next;
      });
      setEfVerifyingMap((prev) => {
        const next = { ...prev };
        for (const k of keys) next[k] = false;
        return next;
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [efEntry, efLetter, efCanType, efExtraValid, efServerRejected]);

  // Trigger completion reward once per finished match
  useEffect(() => {
    if (!match || !room) return;
    if (match.kind === 'chess' && match.winner) {
      const key = `${room.code}-chess-${match.history.length}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myColor =
        playerName === match.whitePlayer ? 'w' : playerName === match.blackPlayer ? 'b' : null;
      const won = myColor !== null && match.winner === myColor;
      onComplete({
        won,
        score: won ? 1400 : 300,
        coinsEarned: won ? game.rewardCoins : 50,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'backgammon' && match.winner) {
      const key = `${room.code}-bg-${match.board.offWhite}-${match.board.offBlack}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myColor =
        playerName === match.whitePlayer ? 'w' : playerName === match.blackPlayer ? 'b' : null;
      const won = myColor !== null && match.winner === myColor;
      onComplete({
        won,
        score: won ? 950 : 220,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'hokm' && match.winnerTeam) {
      const key = `${room.code}-hokm-${match.ourSets}-${match.theirSets}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const seatIdx = match.seatNames.indexOf(playerName);
      const myTeam = seatIdx === 0 || seatIdx === 2 ? 'team0' : 'team1';
      const won = match.winnerTeam === myTeam;
      onComplete({
        won,
        score: won ? 1200 : 260,
        coinsEarned: won ? game.rewardCoins : 55,
        xpEarned: won ? game.rewardXp : 35,
      });
    } else if (match.kind === 'mafia' && match.winner) {
      const key = `${room.code}-mafia-${match.dayNumber}-${match.winner}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const me = match.players.find((p) => p.name === playerName);
      const won = me ? (match.winner === 'city' ? !me.isMafia : me.isMafia) : false;
      onComplete({
        won,
        score: won ? 750 : 180,
        coinsEarned: won ? game.rewardCoins : 50,
        xpEarned: won ? game.rewardXp : 35,
      });
    } else if (match.kind === 'ludo' && match.winner) {
      const key = `${room.code}-ludo-${match.winner}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const mySeat = match.seatNames.indexOf(playerName);
      const myColor = mySeat >= 0 ? match.colors[mySeat] : null;
      const won = myColor !== null && match.winner === myColor;
      onComplete({
        won,
        score: won ? 950 : 220,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'pasoor' && match.state.finished && match.state.matchWinner !== null) {
      const key = `${room.code}-pasoor-${match.state.handNumber}-${match.state.matchScores[0]}-${match.state.matchScores[1]}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myIdx = match.players.indexOf(playerName);
      const won = myIdx !== -1 && match.state.matchWinner === myIdx;
      onComplete({
        won,
        score: myIdx !== -1 ? Math.max(250, match.state.matchScores[myIdx] * 20) : 250,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'connect4' && match.winner) {
      const key = `${room.code}-c4-${match.winner}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myNum = playerName === match.players[0] ? 1 : playerName === match.players[1] ? 2 : null;
      const won = myNum !== null && match.winner === myNum;
      onComplete({
        won,
        score: won ? 850 : 220,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'esm-famil' && match.finished) {
      const key = `${room.code}-ef-${match.round}-${match.totals[playerName] || 0}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const topScore = Math.max(...Object.values(match.totals));
      const myScore = match.totals[playerName] || 0;
      const won = myScore >= topScore;
      onComplete({
        won,
        score: Math.max(150, myScore * 8),
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'uno' && match.state.winnerSeat !== null) {
      const key = `${room.code}-uno-${match.state.winnerSeat}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const mySeat = match.state.seatNames.indexOf(playerName);
      const won = mySeat !== -1 && match.state.winnerSeat === mySeat;
      onComplete({
        won,
        score: won ? 750 : 210,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'battleship' && match.winner !== null) {
      const key = `${room.code}-bs-${match.winner}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myIdx = playerName === match.players[0] ? 0 : playerName === match.players[1] ? 1 : -1;
      const won = myIdx !== -1 && match.winner === myIdx;
      onComplete({
        won,
        score: won ? 900 : 240,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'othello' && match.state.winner !== null) {
      const key = `${room.code}-oth-${match.state.winner}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myDisc = playerName === match.players[0] ? 'B' : playerName === match.players[1] ? 'W' : null;
      const won = myDisc !== null && match.state.winner === myDisc;
      const counts = countOthelloDiscs(match.state.board);
      const myDiscCount = myDisc === 'B' ? counts.black : counts.white;
      onComplete({
        won,
        score: Math.max(150, myDiscCount * 16 + (won ? 350 : 0)),
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'snakes-ladders' && match.state.winnerSeat !== null) {
      const key = `${room.code}-sl-${match.state.winnerSeat}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const mySeat = match.state.seats.findIndex((s) => s.name === playerName);
      const won = mySeat !== -1 && match.state.winnerSeat === mySeat;
      onComplete({
        won,
        score: won ? 850 : Math.max(180, (match.state.seats[mySeat]?.position || 1) * 5),
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'shelem' && match.state.phase === 'match-end' && match.state.winnerTeam !== null) {
      const key = `${room.code}-shl-${match.state.winnerTeam}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const mySeat = match.seatNames.indexOf(playerName);
      const myTeam = mySeat !== -1 ? (mySeat % 2) : -1;
      const won = myTeam !== -1 && match.state.winnerTeam === myTeam;
      onComplete({
        won,
        score: Math.max(200, (myTeam !== -1 ? match.state.matchScores[myTeam] : 180) + (won ? 400 : 0)),
        coinsEarned: won ? game.rewardCoins : 55,
        xpEarned: won ? game.rewardXp : 40,
      });
    } else if (match.kind === 'domino' && match.state.phase === 'match-end' && match.state.winnerSeat !== null) {
      const key = `${room.code}-dom-${match.state.winnerSeat}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const mySeat = match.state.seats.findIndex((s) => s.name === playerName);
      const won = mySeat !== -1 && match.state.winnerSeat === mySeat;
      onComplete({
        won,
        score: Math.max(160, (mySeat !== -1 ? match.state.seats[mySeat].score * 12 : 160) + (won ? 350 : 0)),
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else if (match.kind === 'dots-boxes' && match.state.winner !== null) {
      const key = `${room.code}-db-${match.state.winner}-${room.stateVersion}`;
      if (reportedRef.current === key) return;
      reportedRef.current = key;
      const myIdx = playerName === match.players[0] ? 0 : playerName === match.players[1] ? 1 : -1;
      const won = myIdx !== -1 && match.state.winner === myIdx;
      onComplete({
        won,
        score: Math.max(140, (myIdx !== -1 ? match.state.scores[myIdx] * 28 : 140) + (won ? 320 : 0)),
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    }
  }, [match, room, playerName, game.rewardCoins, game.rewardXp, onComplete]);

  const handleCopyInviteLink = () => {
    const url = buildInviteShareUrl(roomCode);
    navigator.clipboard?.writeText(url).catch(() => {});
    soundFx.success();
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const statusText =
    match?.kind === 'pasoor'
      ? match.state.statusText
      : match?.kind === 'uno'
      ? match.state.lastActionText
      : match?.statusText ||
        (status === 'connected'
          ? 'در انتظار شروع بازی (لابی چت متنی و صوتی فعال)'
          : 'در حال اتصال به اتاق آنلاین...');

  return (
    <GameArenaShell
      game={game}
      statusBadge={`اتاق ${roomCode} · ${statusText}`}
      onBack={() => {
        if (audioRef.current) audioRef.current.pause();
        saveActiveVoiceHandoffRoom(null);
        onBack();
      }}
      onRestart={() => {
        soundFx.click();
        sendEvent('room:rematch');
      }}
    >
      {/* Always-mounted WebRTC live voice audio sinks so voice never drops when chat is collapsed */}
      <RemotePeerAudioBridge streams={voice.remoteStreams} muted={voice.speakerMuted} />

      <div className="max-w-2xl mx-auto w-full space-y-3.5">
        {/* Live Connection, Players, Invite & Chat Bar */}
        <div className="rounded-2xl bg-[#120e24] border border-violet-500/35 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  status === 'connected'
                    ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300'
                    : 'bg-amber-500/15 border border-amber-400/40 text-amber-200'
                }`}
              >
                {status === 'connected' ? (
                  <Wifi className="w-3.5 h-3.5" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5" />
                )}
                <span>{status === 'connected' ? 'متصل آنلاین' : 'در حال اتصال...'}</span>
              </span>
              <span dir="ltr" className="text-xs font-black tracking-wider text-violet-200">
                {roomCode}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'لینک کپی شد' : 'کپی لینک دعوت'}</span>
              </button>
              {match && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (voice.voiceRecording) {
                        voice.stopVoiceRecording('send');
                      } else {
                        voice.startVoiceRecording();
                      }
                    }}
                    title="ضبط سریع پیام صوتی کوتاه (تا ۱۵ ثانیه)"
                    aria-label={voice.voiceRecording ? 'ارسال پیام صوتی' : 'ضبط پیام صوتی کوتاه'}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer border ${
                      voice.voiceRecording
                        ? 'bg-rose-600 border-rose-400 text-white'
                        : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/40 text-emerald-200'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{voice.voiceRecording ? 'ارسال ویس' : 'ویس کوتاه'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowChat((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer border ${
                      showChat
                        ? 'bg-cyan-500/25 border-cyan-400/45 text-cyan-100'
                        : 'bg-white/10 hover:bg-white/15 border-white/10 text-slate-100'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>چت و ویس ({room?.messages.length || 0})</span>
                    {unseenCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black leading-none">
                        +{unseenCount}
                      </span>
                    )}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  sendEvent('room:rematch');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>شروع مجدد</span>
              </button>
            </div>
          </div>

          {room && (
            <div className="flex flex-wrap items-center gap-1.5">
              {room.players.map((p) => {
                const isOnline = room.onlinePlayers?.includes(p);
                const isReady = room.readyPlayers?.includes(p);
                return (
                  <span
                    key={p}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      isOnline
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                        : 'bg-white/5 border-white/15 text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                    <span>{p}</span>
                    <UserAvatar
                      avatarId={
                        room.playerAvatars?.[p] ||
                        (p === playerName ? equippedAvatarId : 'classic-neon')
                      }
                      size={18}
                    />
                    {p === room.hostName && <Crown className="w-3 h-3 text-amber-400" />}
                    {isReady && <span className="text-[10px] text-emerald-300">✓</span>}
                  </span>
                );
              })}
            </div>
          )}

          {socketError && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-1.5 text-xs text-rose-200">
              <span>{socketError}</span>
              <button
                type="button"
                onClick={clearSocketError}
                className="text-[11px] underline cursor-pointer"
              >
                بستن
              </button>
            </div>
          )}

          {/* Always-accessible In-Game Group Voice Bar during active matches */}
          {match && room && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#090713] border border-cyan-500/25 px-2.5 py-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-cyan-300 shrink-0">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>چت صوتی گروهی:</span>
                </span>
                {(room.voicePeers?.length || 0) === 0 && !voice.inVoiceChannel ? (
                  <span className="text-[11px] text-slate-400">
                    هنوز کسی در ویس نیست
                  </span>
                ) : (
                  (room.voicePeers && room.voicePeers.length > 0
                    ? room.voicePeers
                    : voice.inVoiceChannel
                    ? [playerName]
                    : []
                  ).map((peer) => {
                    const isSelf = peer === playerName;
                    const micOn = isSelf
                      ? !voice.micMuted && voice.hasLocalMic
                      : voice.liveMicPeers[peer] !== false;
                    const speaking = Boolean(voice.activeVoiceSpeakers[peer]);
                    return (
                      <span
                        key={peer}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                          speaking
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : micOn
                            ? 'bg-cyan-500/15 border-cyan-400/35 text-cyan-100'
                            : 'bg-white/5 border-white/15 text-slate-300'
                        }`}
                      >
                        {micOn ? (
                          <Mic className="w-3 h-3 text-emerald-300" />
                        ) : (
                          <MicOff className="w-3 h-3 text-slate-400" />
                        )}
                        <span>{peer}</span>
                      </span>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {!voice.inVoiceChannel ? (
                  <button
                    type="button"
                    onClick={voice.joinVoiceChannel}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-100 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>ورود به ویس</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={voice.toggleMicMute}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-extrabold cursor-pointer whitespace-nowrap ${
                        voice.micMuted
                          ? 'bg-amber-500/15 border-amber-400/45 text-amber-200'
                          : voice.activeVoiceSpeakers[playerName]
                          ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100'
                          : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                      }`}
                    >
                      {voice.micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span>{voice.micMuted ? 'میکروفون بسته' : 'میکروفون باز'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={voice.toggleSpeakerMute}
                      aria-label={voice.speakerMuted ? 'وصل صدای دریافتی' : 'قطع صدای دریافتی'}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                        voice.speakerMuted
                          ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                          : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
                      }`}
                    >
                      {voice.speakerMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Headphones className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={voice.leaveVoiceChannel}
                      aria-label="خروج از ویس گروهی"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>خروج</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Compact Short-Voice Recorder / Error Strip when full chat drawer is collapsed */}
          {match && !showChat && (voice.voiceRecording || voice.pendingDraft || voice.voiceError) && (
            <VoiceRecorderStrip voice={voice} />
          )}

          {/* Incoming short voice message quick toast when chat drawer is collapsed */}
          {match && !showChat && latestUnseenVoice && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-950/45 border border-emerald-400/40 px-2.5 py-1.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-extrabold text-emerald-200 truncate">
                  🎙️ پیام صوتی جدید از {latestUnseenVoice.sender}
                </span>
                <span className="text-[11px] text-emerald-300/80 shrink-0">
                  ({formatVoiceDuration(latestUnseenVoice.voice.durationMs)})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    voice.togglePlayMessageVoice(latestUnseenVoice.id, latestUnseenVoice.voice)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-black cursor-pointer"
                >
                  {voice.playingMessageId === latestUnseenVoice.id ? (
                    <>
                      <Pause className="w-3 h-3 fill-current" />
                      <span>توقف</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>پخش</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowChat(true)}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  باز کردن چت
                </button>
              </div>
            </div>
          )}

          {showChat && match && room && (
            <div className="pt-2 border-t border-white/10">
              <LobbyChatPanel
                compact
                skipAudioBridge
                messages={room.messages}
                playerName={playerName}
                equippedAvatarId={equippedAvatarId}
                ownedStickerPacks={ownedStickerPacks}
                playerAvatars={room.playerAvatars}
                voicePeers={room.voicePeers}
                voice={voice}
                onSendChat={(text) => {
                  sendEvent('room:chat', { text, avatarId: equippedAvatarId });
                  onMissionEvent?.({ type: 'lobby_chat_sent' });
                }}
                onSendSticker={(stickerId) => {
                  sendEvent('room:chat', { stickerId, avatarId: equippedAvatarId });
                  onMissionEvent?.({ type: 'sticker_sent' });
                }}
                onOpenStickerShop={onOpenStickerShop}
              />
            </div>
          )}
        </div>

        {/* Waiting Pre-Start State with Full Text & Voice Chat */}
        {!match && room && (
          <div className="rounded-3xl bg-[#120e24] border border-violet-500/35 p-5 space-y-4">
            <div className="text-center space-y-2.5">
              <Users className="w-9 h-9 text-violet-400 mx-auto" />
              <h2 className="text-lg font-black text-white">
                لابی پیش از بازی {room.gameTitle} آماده است
              </h2>
              <p className="text-xs text-slate-300">
                بازیکنان حاضر ({room.players.length}): {room.players.join('، ')}
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    sendEvent('room:ready');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                >
                  {room.readyPlayers?.includes(playerName) ? 'لغو آمادگی' : 'آماده هستم'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.success();
                    sendEvent('room:start');
                  }}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs sm:text-sm font-black cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>شروع بازی آنلاین با هم</span>
                </button>
              </div>
            </div>

            <LobbyChatPanel
              skipAudioBridge
              messages={room.messages}
              playerName={playerName}
              equippedAvatarId={equippedAvatarId}
              ownedStickerPacks={ownedStickerPacks}
              playerAvatars={room.playerAvatars}
              voicePeers={room.voicePeers}
              voice={voice}
              onSendChat={(text) => {
                sendEvent('room:chat', { text, avatarId: equippedAvatarId });
                onMissionEvent?.({ type: 'lobby_chat_sent' });
              }}
              onSendSticker={(stickerId) => {
                sendEvent('room:chat', { stickerId, avatarId: equippedAvatarId });
                onMissionEvent?.({ type: 'sticker_sent' });
              }}
              onOpenStickerShop={onOpenStickerShop}
            />
          </div>
        )}

        {/* 1) AUTHORITATIVE MULTIPLAYER CHESS */}
        {match?.kind === 'chess' && (() => {
          const myColor: PieceColor | null =
            playerName === match.whitePlayer
              ? 'w'
              : playerName === match.blackPlayer
              ? 'b'
              : null;
          const isMyTurn = myColor !== null && match.turn === myColor && !match.winner;
          const flipBoard = myColor === 'b';

          const handleSquare = (r: number, c: number) => {
            if (!isMyTurn || pendingPromo) return;
            const targetMove = chessTargets.find((m) => m.to.r === r && m.to.c === c);
            if (targetMove) {
              const piece = match.board[targetMove.from.r][targetMove.from.c];
              if (piece?.type === 'p' && (r === 0 || r === 7)) {
                setPendingPromo(targetMove);
                return;
              }
              soundFx.cardFlip();
              sendEvent('game:action', { from: targetMove.from, to: targetMove.to });
              setChessSelected(null);
              setChessTargets([]);
              return;
            }
            const piece = match.board[r][c];
            if (piece && piece.color === myColor) {
              soundFx.click();
              setChessSelected({ r, c });
              setChessTargets(getLegalMovesForSquare(match.board, r, c));
            } else {
              setChessSelected(null);
              setChessTargets([]);
            }
          };

          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#101324] border border-amber-400/25 text-xs">
                <span className="font-bold text-white">
                  سفید: {match.whitePlayer} vs سیاه: {match.blackPlayer}
                </span>
                <span
                  className={`font-black ${
                    isMyTurn ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {match.statusText}
                </span>
              </div>

              {pendingPromo && (
                <div className="rounded-2xl bg-amber-500/20 border border-amber-400 p-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-white">ارتقای سرباز:</span>
                  <div className="flex gap-2">
                    {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => {
                          sendEvent('game:action', {
                            from: pendingPromo.from,
                            to: pendingPromo.to,
                            promotedTo: pt,
                          });
                          setPendingPromo(null);
                          setChessSelected(null);
                          setChessTargets([]);
                        }}
                        className="w-10 h-10 rounded-xl bg-[#141933] border border-amber-300/60 flex items-center justify-center cursor-pointer"
                      >
                        <ChessPieceArt color={myColor || 'w'} type={pt} className="w-8 h-8" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <ModernChessBoard
                board={match.board}
                turn={match.turn}
                inCheck={match.inCheck}
                selected={chessSelected}
                legalTargets={chessTargets}
                lastMove={match.lastMove}
                flipped={flipBoard}
                onSquareClick={handleSquare}
                testId="live-chess-board"
              />

              <div className="flex items-center justify-between text-[11px] text-slate-300 px-2">
                <span>نقش شما: {myColor === 'w' ? 'سفید' : myColor === 'b' ? 'سیاه' : 'تماشاگر'}</span>
                <span dir="ltr">{match.history.slice(-5).join(' · ')}</span>
              </div>
            </div>
          );
        })()}

        {/* 2) AUTHORITATIVE MULTIPLAYER BACKGAMMON */}
        {match?.kind === 'backgammon' && (() => {
          const myColor: 'w' | 'b' | null =
            playerName === match.whitePlayer
              ? 'w'
              : playerName === match.blackPlayer
              ? 'b'
              : null;
          const isMyTurn = myColor !== null && match.turn === myColor && !match.winner;
          const legalMoves: BackgammonMove[] =
            isMyTurn && match.dice.length > 0
              ? getLegalBackgammonMoves(match.board, match.turn, match.dice)
              : [];
          const pipCounts = computeBackgammonPipCount(match.board);
          const bearOffMove =
            bgSelected !== null
              ? legalMoves.find((m) => m.from === bgSelected && m.to === 'off')
              : undefined;

          const handlePt = (ptIdx: number) => {
            if (!isMyTurn || match.dice.length === 0) return;
            if (bgSelected !== null) {
              const mv = legalMoves.find((m) => m.from === bgSelected && m.to === ptIdx);
              if (mv) {
                soundFx.cardFlip();
                sendEvent('game:action', { type: 'move', from: mv.from, to: mv.to });
                setBgSelected(null);
                return;
              }
            }
            if (legalMoves.some((m) => m.from === ptIdx)) {
              soundFx.click();
              setBgSelected(ptIdx);
            } else {
              setBgSelected(null);
            }
          };

          return (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#120e24] border border-amber-500/35 px-3.5 py-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-amber-200 tabular-nums">
                    {match.whitePlayer} (سفید): {match.whiteMatchPts ?? 0} / {match.targetPts ?? 5}
                  </span>
                  <span className="text-[11px] font-black text-amber-300 tabular-nums">
                    گیم تا ۵ · دست {match.roundNumber ?? 1}
                  </span>
                  <span className="font-extrabold text-cyan-300 tabular-nums">
                    {match.blackPlayer} (سیاه): {match.blackMatchPts ?? 0} / {match.targetPts ?? 5}
                  </span>
                </div>
                {match.roundSummary && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3 py-1.5 text-center text-[11px] font-extrabold text-emerald-200">
                    {match.roundSummary}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#120e24] border border-amber-500/35">
                <div>
                  <div className="text-xs font-bold text-amber-100">{match.statusText}</div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    سفید ({match.whitePlayer}): پیپ {pipCounts.white} · سیاه ({match.blackPlayer}): پیپ {pipCounts.black}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {match.dice.length > 0 && (
                    <div dir="ltr" className="flex gap-1.5">
                      {match.dice.map((d, i) => (
                        <ModernDieFace key={`${bgRollKey}-${i}`} value={d} rollKey={bgRollKey} delay={i * 0.06} />
                      ))}
                    </div>
                  )}
                  {((match.turn === 'w' && match.board.barWhite > 0) ||
                    (match.turn === 'b' && match.board.barBlack > 0)) &&
                    isMyTurn &&
                    match.dice.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBgSelected('bar')}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                      >
                        مهره سوخته
                      </button>
                    )}
                  {bearOffMove && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.cardFlip();
                        sendEvent('game:action', {
                          type: 'move',
                          from: bearOffMove.from,
                          to: bearOffMove.to,
                        });
                        setBgSelected(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      خارج کردن
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!isMyTurn || match.dice.length > 0}
                    onClick={() => {
                      soundFx.diceRoll();
                      sendEvent('game:action', { type: 'roll' });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    <span>تاس بریز</span>
                  </button>
                </div>
              </div>

              <ModernBackgammonBoard
                board={match.board}
                selectedFrom={bgSelected}
                legalMoves={legalMoves}
                hitFlashPoint={bgHitFlash}
                onPointClick={handlePt}
                canBearOff={Boolean(bearOffMove)}
                onBearOffClick={
                  bearOffMove
                    ? () => {
                        soundFx.cardFlip();
                        sendEvent('game:action', {
                          type: 'move',
                          from: bearOffMove.from,
                          to: bearOffMove.to,
                        });
                        setBgSelected(null);
                      }
                    : undefined
                }
              />
            </div>
          );
        })()}

        {/* 3) AUTHORITATIVE MULTIPLAYER 4-SEAT HOKM WITH TRICK SWEEP */}
        {match?.kind === 'hokm' && (() => {
          const seatIdx = match.seatNames.indexOf(playerName);
          const mySeat = seatIdx === -1 ? 0 : seatIdx;
          const rightSeat = (mySeat + 1) % 4;
          const partnerSeat = (mySeat + 2) % 4;
          const leftSeat = (mySeat + 3) % 4;
          const leadSuit = match.currentTrick.length > 0 ? match.currentTrick[0].card.suit : null;
          const myHand = match.hands[mySeat] || [];
          const legalIds = new Set(getLegalHokmCards(myHand, leadSuit).map((c) => c.id));
          const displayPlays = sweepingTrick ? sweepingTrick.plays : match.currentTrick;
          const cardAt = (s: number) => displayPlays.find((p) => p.player === s)?.card;

          const seatVector = (seat: number) => {
            if (seat === partnerSeat) return { x: 0, y: -64 };
            if (seat === leftSeat) return { x: -72, y: 0 };
            if (seat === rightSeat) return { x: 72, y: 0 };
            return { x: 0, y: 64 };
          };
          const sweepTarget = sweepingTrick ? seatVector(sweepingTrick.winnerSeat) : { x: 0, y: 0 };

          return (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 px-3 py-2.5 rounded-2xl bg-[#120e24] border border-purple-500/30 text-center">
                <div>
                  <div className="text-[11px] text-slate-400">
                    {match.seatNames[0]} و {match.seatNames[2]}
                  </div>
                  <div className="text-sm font-black text-emerald-300 tabular-nums">
                    {match.ourSets}/7 (دست {match.ourTricks})
                  </div>
                </div>
                <div className="border-x border-white/10">
                  <div className="text-[11px] text-slate-400">حکم</div>
                  <div className="text-sm font-black text-amber-300">
                    {match.trumpSuit
                      ? `${SUIT_LABELS[match.trumpSuit].name} ${SUIT_LABELS[match.trumpSuit].symbol}`
                      : 'انتخاب نشده'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">
                    {match.seatNames[1]} و {match.seatNames[3]}
                  </div>
                  <div className="text-sm font-black text-rose-300 tabular-nums">
                    {match.theirSets}/7 (دست {match.theirTricks})
                  </div>
                </div>
              </div>

              {match.trumpSuit &&
                !match.winnerTeam &&
                ((match.ourTricks >= 3 && match.theirTricks === 0) ||
                  (match.theirTricks >= 3 && match.ourTricks === 0)) && (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/45 px-3 py-1.5 text-center text-xs font-black text-amber-200 tabular-nums">
                    {match.ourTricks >= 3 && match.theirTricks === 0
                      ? `در مسیر کُت! ${match.ourTricks} از ۷ دست پیاپی بدون باخت`
                      : `خطر کُت! تیم مقابل ${match.theirTricks} از ۷ دست پیاپی را برده`}
                  </div>
                )}

              <div className="relative rounded-3xl bg-[radial-gradient(circle_at_center,#1b4d3e_0%,#0f2d27_65%,#081716_100%)] border-4 border-amber-900/70 p-4 space-y-4 overflow-hidden">
                <div className="text-center">
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-xs font-bold transition-all ${
                      sweepingTrick?.winnerSeat === partnerSeat
                        ? 'bg-amber-400 text-slate-950 border-white scale-105'
                        : 'bg-black/35 border-white/15 text-slate-200'
                    }`}
                  >
                    {match.hakem === partnerSeat ? '👑 ' : ''}
                    {match.seatNames[partnerSeat]} (یار · {match.hands[partnerSeat].length})
                  </span>
                </div>

                {!match.trumpSuit ? (
                  <div className="py-4 text-center space-y-3 bg-black/25 rounded-2xl px-3">
                    {match.hakem === mySeat && seatIdx !== -1 ? (
                      <>
                        <p className="text-sm font-bold text-white">حاکم شمایید! خال حکم را انتخاب کنید:</p>
                        <div className="flex justify-center gap-2 flex-wrap">
                          {(['spades', 'hearts', 'clubs', 'diamonds'] as Suit[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                soundFx.success();
                                sendEvent('game:action', { type: 'pickTrump', suit: s });
                              }}
                              className="px-4 py-2 rounded-xl bg-white text-slate-900 font-extrabold text-xs cursor-pointer flex items-center gap-1"
                            >
                              <span className={SUIT_LABELS[s].color}>{SUIT_LABELS[s].symbol}</span>
                              <span>{SUIT_LABELS[s].name}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs font-bold text-amber-200">{match.statusText}</p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all ${
                        sweepingTrick?.winnerSeat === rightSeat
                          ? 'bg-amber-400 text-slate-950 scale-105'
                          : 'text-slate-200 bg-black/35'
                      }`}
                    >
                      {match.hakem === rightSeat ? '👑 ' : ''}
                      {match.seatNames[rightSeat]} ({match.hands[rightSeat].length})
                    </span>
                    <div dir="ltr" className="grid grid-cols-3 grid-rows-3 gap-1.5 items-center justify-items-center">
                      {[
                        { seat: partnerSeat, pos: 'col-start-2 row-start-1' },
                        { seat: leftSeat, pos: 'col-start-1 row-start-2' },
                        { seat: rightSeat, pos: 'col-start-3 row-start-2' },
                        { seat: mySeat, pos: 'col-start-2 row-start-3' },
                      ].map(({ seat, pos }) => {
                        const c = cardAt(seat);
                        const isWinnerCard = sweepingTrick?.winnerSeat === seat;
                        return (
                          <div key={seat} className={pos}>
                            <AnimatePresence mode="popLayout">
                              {c ? (
                                <motion.div
                                  key={`${c.id}-${sweepingTrick?.seq || 'live'}`}
                                  initial={{ scale: 0.72, opacity: 0.4 }}
                                  animate={
                                    sweepingTrick
                                      ? {
                                          x: sweepTarget.x,
                                          y: sweepTarget.y,
                                          scale: isWinnerCard ? 1.05 : 0.35,
                                          opacity: 0,
                                        }
                                      : { x: 0, y: 0, scale: 1, opacity: 1 }
                                  }
                                  transition={{ duration: sweepingTrick ? 0.85 : 0.25, ease: 'easeInOut' }}
                                  className={`w-13 h-18 rounded-xl bg-white border flex flex-col justify-between p-1 shadow-lg ${
                                    isWinnerCard ? 'border-amber-400 ring-2 ring-amber-300' : 'border-slate-300'
                                  }`}
                                >
                                  <span className={`text-[11px] font-black ${SUIT_LABELS[c.suit].color}`}>
                                    {c.label}
                                  </span>
                                  <span className={`text-xl self-center ${SUIT_LABELS[c.suit].color}`}>
                                    {SUIT_LABELS[c.suit].symbol}
                                  </span>
                                </motion.div>
                              ) : (
                                <div className="w-13 h-18 rounded-xl border border-dashed border-white/20 flex items-center justify-center text-[9px] text-slate-400">
                                  {match.seatNames[seat]}
                                </div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-all ${
                        sweepingTrick?.winnerSeat === leftSeat
                          ? 'bg-amber-400 text-slate-950 scale-105'
                          : 'text-slate-200 bg-black/35'
                      }`}
                    >
                      {match.hakem === leftSeat ? '👑 ' : ''}
                      {match.seatNames[leftSeat]} ({match.hands[leftSeat].length})
                    </span>
                  </div>
                )}

                {sweepingTrick && (
                  <div className="text-center text-xs font-black text-amber-300">
                    دست رسید به {match.seatNames[sweepingTrick.winnerSeat]}!
                  </div>
                )}

                {match.winnerTeam && (
                  <div className="rounded-xl bg-amber-500/20 border border-amber-300/60 p-3 text-center text-sm font-black text-amber-100">
                    {match.statusText}
                  </div>
                )}
              </div>

              <div dir="ltr" className="flex flex-wrap justify-center gap-1.5">
                {myHand.map((card) => {
                  const sInfo = SUIT_LABELS[card.suit];
                  const canPlay =
                    !!match.trumpSuit &&
                    seatIdx !== -1 &&
                    match.turn === mySeat &&
                    legalIds.has(card.id) &&
                    !match.winnerTeam;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      disabled={!canPlay}
                      onClick={() => {
                        soundFx.cardFlip();
                        sendEvent('game:action', { type: 'playCard', cardId: card.id });
                      }}
                      className={`w-13 h-19 rounded-xl bg-white border-2 flex flex-col justify-between p-1.5 transition-all ${
                        canPlay
                          ? 'border-purple-400 hover:-translate-y-1.5 cursor-pointer shadow-lg'
                          : 'border-slate-300 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <span className={`text-xs font-black ${sInfo.color}`}>{card.label}</span>
                      <span className={`text-xl self-center ${sInfo.color}`}>{sInfo.symbol}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* 3B) AUTHORITATIVE MULTIPLAYER VOICE MAFIA */}
        {match?.kind === 'mafia' && (() => {
          const me = match.players.find((p) => p.name === playerName);
          const myRole = me?.role || 'تماشاگر';
          const isNight = match.phase === 'night';
          const myDetectiveNote = match.detectiveLog?.[playerName];
          const needsNightRole =
            isNight &&
            me?.alive &&
            (me.isMafia || me.role === 'دکتر' || me.role === 'کارآگاه');

          return (
            <div className="space-y-3.5">
              {/* Role & Voice Strip */}
              <div className="rounded-2xl bg-[#120e24] border border-red-500/35 p-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setMafiaRolePeek((v) => !v);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-red-600/20 border border-red-400/40 text-xs font-extrabold text-white cursor-pointer"
                >
                  نقش مخفی شما: {mafiaRolePeek ? myRole : '•••••• (بزنید)'}
                </button>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={voice.toggleVoiceRecording}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      voice.voiceRecording
                        ? 'bg-rose-600 text-white shadow-[0_0_16px_rgba(225,29,72,0.6)]'
                        : 'bg-emerald-500 text-slate-950'
                    }`}
                  >
                    {voice.voiceRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{voice.voiceRecording ? 'توقف و ارسال ویس' : 'ارسال ویس صوتی'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      voice.inVoiceChannel ? voice.leaveVoiceChannel() : voice.joinVoiceChannel()
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      voice.inVoiceChannel
                        ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-200'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{voice.inVoiceChannel ? 'خروج از ویس زنده' : 'کانال ویس زنده'}</span>
                  </button>
                </div>
              </div>

              {voice.voiceError && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs text-amber-200">
                  {voice.voiceError}
                </div>
              )}

              {/* Atmospheric Circular Friends Table */}
              <div
                className={`rounded-3xl border-2 p-4 space-y-3 ${
                  isNight
                    ? 'bg-[radial-gradient(circle_at_center,#141638_0%,#090a19_80%)] border-indigo-400/45'
                    : 'bg-[radial-gradient(circle_at_center,#3b1220_0%,#140915_80%)] border-rose-500/40'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-white">
                  <span className="inline-flex items-center gap-1.5">
                    {isNight ? <Moon className="w-4 h-4 text-indigo-300" /> : <Sun className="w-4 h-4 text-amber-300" />}
                    <span>{match.statusText}</span>
                  </span>
                  <span className="text-[11px] text-slate-300">روز {match.dayNumber}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {match.players.map((p) => {
                    const speakingNow = voice.activeVoiceSpeakers[p.name] || voice.liveMicPeers[p.name];
                    const canVoteDay = match.phase === 'day' && me?.alive && p.alive && p.name !== playerName;
                    const canActNight = needsNightRole && p.alive && (p.name !== playerName || me?.role === 'دکتر');
                    const votedByMe = match.dayVotes?.[playerName] === p.name;

                    return (
                      <div
                        key={p.name}
                        className={`rounded-2xl p-3 border flex flex-col justify-between gap-2 transition-all ${
                          !p.alive
                            ? 'bg-black/45 border-white/5 opacity-45'
                            : speakingNow
                            ? 'bg-emerald-950/60 border-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.45)]'
                            : p.name === playerName
                            ? 'bg-violet-600/20 border-violet-400/50'
                            : 'bg-black/35 border-white/15'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              {p.name} {p.isBot ? '🤖' : ''}
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">
                              {!p.alive ? `حذف‌شده · ${p.role}` : p.role !== 'مخفی' ? p.role : 'نقش مخفی'}
                            </div>
                          </div>
                          {!p.alive ? (
                            <Skull className="w-4 h-4 text-slate-400 shrink-0" />
                          ) : speakingNow ? (
                            <Volume2 className="w-4 h-4 text-emerald-300 animate-pulse shrink-0" />
                          ) : null}
                        </div>

                        {canVoteDay && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.gavel();
                              sendEvent('game:action', {
                                type: 'vote',
                                targetName: p.name,
                                finalizeNow: match.players.filter((x) => x.alive && !x.isBot).length <= 1,
                              });
                            }}
                            className={`w-full py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                              votedByMe
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-rose-600/85 hover:bg-rose-500 text-white'
                            }`}
                          >
                            {votedByMe ? 'رأی ثبت شد ✓' : 'رأی خروج'}
                          </button>
                        )}

                        {canActNight && (
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.cardFlip();
                              sendEvent('game:action', {
                                type: 'nightAction',
                                targetName: p.name,
                              });
                            }}
                            className="w-full py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            {me?.isMafia ? (
                              <Skull className="w-3 h-3" />
                            ) : me?.role === 'دکتر' ? (
                              <Shield className="w-3 h-3" />
                            ) : (
                              <Search className="w-3 h-3" />
                            )}
                            <span>
                              {me?.isMafia ? 'شلیک شب' : me?.role === 'دکتر' ? 'نجات دکتر' : 'استعلام شب'}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-black/40 border border-white/10 p-3 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-100">{match.nightReport}</p>
                  {isNight && !needsNightRole && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.nightBell();
                        sendEvent('game:action', { type: 'resolveNightNow' });
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                    >
                      اعلام نتیجه شب و شروع روز
                    </button>
                  )}
                </div>

                {myDetectiveNote && (
                  <div className="rounded-xl bg-sky-500/20 border border-sky-400/40 px-3 py-2 text-xs font-bold text-sky-200 text-center">
                    {myDetectiveNote}
                  </div>
                )}
              </div>

              {room && room.messages.some((m) => Boolean(m.voice)) && (
                <div className="rounded-2xl bg-[#100d1f] border border-white/10 p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-emerald-300">پیام‌های صوتی اخیر میز:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {room.messages
                      .filter((m) => Boolean(m.voice))
                      .slice(-6)
                      .reverse()
                      .map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => voice.togglePlayMessageVoice(m.id, m.voice!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3 text-emerald-400" />
                          <span>
                            {m.sender} ({Math.max(1, Math.round((m.voice!.durationMs || 2000) / 1000))}ث)
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 3.5) AUTHORITATIVE MULTIPLAYER LUDO */}
        {match?.kind === 'ludo' && (() => {
          const mySeat = match.seatNames.indexOf(playerName);
          const myColor = mySeat >= 0 ? match.colors[mySeat] : null;
          const isMyTurn = mySeat === match.turn && !match.winner;
          const activeColor = match.colors[match.turn];
          const legalMoves =
            isMyTurn && myColor && match.die !== null
              ? getLegalLudoMoves(match.tokens, myColor, match.die)
              : [];
          const legalSet = new Set(legalMoves.map((m) => m.tokenIndex));

          const ringMap = new Map<string, number>();
          LUDO_RING_COORDS.forEach(([r, c], idx) => ringMap.set(`${r},${c}`, idx));
          const homeMap = new Map<string, LudoColor>();
          (Object.keys(LUDO_HOME_STRETCH_COORDS) as LudoColor[]).forEach((c) => {
            LUDO_HOME_STRETCH_COORDS[c].forEach(([r, col]) => homeMap.set(`${r},${col}`, c));
          });

          const dotColors: Record<LudoColor, string> = {
            r: 'bg-rose-500 border-rose-200',
            g: 'bg-emerald-500 border-emerald-200',
            y: 'bg-amber-400 border-amber-100',
            b: 'bg-sky-500 border-sky-200',
          };

          return (
            <div className="grid lg:grid-cols-[1fr_280px] gap-4 items-start">
              <div className="rounded-3xl bg-[#131029]/95 border border-white/10 p-3 sm:p-4">
                <div className="relative mx-auto w-full max-w-[440px] aspect-square rounded-2xl overflow-hidden border border-white/15 bg-[#121528] select-none">
                  <div
                    dir="ltr"
                    className="grid w-full h-full"
                    style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))', gridTemplateRows: 'repeat(15, minmax(0, 1fr))' }}
                  >
                    {Array.from({ length: 225 }).map((_, idx) => {
                      const r = Math.floor(idx / 15);
                      const c = idx % 15;
                      const key = `${r},${c}`;
                      if ((r < 6 && c < 6) || (r < 6 && c >= 9) || (r >= 9 && c < 6) || (r >= 9 && c >= 9) || (r >= 6 && r <= 8 && c >= 6 && c <= 8)) {
                        return <div key={key} />;
                      }
                      const rIdx = ringMap.get(key);
                      const hCol = homeMap.get(key);
                      const isSafe = rIdx !== undefined && LUDO_SAFE_RING_INDICES.has(rIdx);
                      let bg = 'bg-[#1c2038]';
                      if (rIdx === 0 || hCol === 'r') bg = 'bg-rose-500/28 ring-1 ring-inset ring-rose-400/20';
                      else if (rIdx === 13 || hCol === 'g') bg = 'bg-emerald-500/28 ring-1 ring-inset ring-emerald-400/20';
                      else if (rIdx === 26 || hCol === 'y') bg = 'bg-amber-400/25 ring-1 ring-inset ring-amber-300/20';
                      else if (rIdx === 39 || hCol === 'b') bg = 'bg-sky-500/28 ring-1 ring-inset ring-sky-400/20';
                      else if (isSafe) bg = 'bg-[#2a244c]';
                      return <div key={key} className={`border border-white/10 ${bg}`} />;
                    })}
                  </div>
                  <div className="absolute top-0 left-0 w-[40%] h-[40%] bg-[#103028] border-b border-r border-white/15" />
                  <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-[#332712] border-b border-l border-white/15" />
                  <div className="absolute bottom-0 left-0 w-[40%] h-[40%] bg-[#351322] border-t border-r border-white/15" />
                  <div className="absolute bottom-0 right-0 w-[40%] h-[40%] bg-[#12253e] border-t border-l border-white/15" />
                  <div className="absolute top-[40%] left-[40%] w-[20%] h-[20%] bg-[#14172b] border border-amber-300/35 flex items-center justify-center">
                    <Crown className="w-5 h-5 text-amber-300" />
                  </div>

                  {match.colors.flatMap((color) =>
                    match.tokens[color].map((prog, tIdx) => {
                      const pos = getLudoTokenGridPos(color, tIdx, prog);
                      const canMove = isMyTurn && color === myColor && legalSet.has(tIdx);
                      return (
                        <button
                          key={`${color}-${tIdx}`}
                          type="button"
                          disabled={!canMove}
                          onClick={() => {
                            soundFx.click();
                            sendEvent('game:action', { type: 'move', tokenIndex: tIdx });
                          }}
                          style={{
                            top: `${((pos[0] + 0.5) / 15) * 100}%`,
                            left: `${((pos[1] + 0.5) / 15) * 100}%`,
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-[5.8%] h-[5.8%] rounded-full border-2 ${dotColors[color]} ${
                            canMove ? 'z-30 scale-125 ring-4 ring-white animate-bounce cursor-pointer' : 'z-10'
                          }`}
                        />
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-3xl bg-[#131029]/95 border border-white/10 p-4 space-y-3 text-center">
                <div className="text-xs font-bold text-violet-300">{match.statusText}</div>
                <div className="text-3xl font-black text-white tabular-nums">
                  {match.die ?? '—'}
                </div>
                <button
                  type="button"
                  disabled={!isMyTurn || match.die !== null}
                  onClick={() => {
                    soundFx.diceRoll();
                    sendEvent('game:action', { type: 'roll' });
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-sm font-extrabold text-white cursor-pointer"
                >
                  {isMyTurn ? (match.die === null ? 'ریختن تاس' : 'مهره را حرکت دهید') : `نوبت ${match.seatNames[match.turn]}`}
                </button>
                <div className="space-y-1.5 pt-2 text-right">
                  {match.seatNames.map((nm, idx) => {
                    const col = match.colors[idx];
                    const homeCount = match.tokens[col].filter((p) => p === 56).length;
                    return (
                      <div key={nm} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white/5">
                        <span className="font-bold text-white truncate">
                          {nm} ({LUDO_COLOR_INFO[col].name})
                        </span>
                        <span className="text-amber-300 font-bold tabular-nums">{homeCount}/4</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* 3.6) AUTHORITATIVE MULTIPLAYER PASOOR (TO 63 POINTS) */}
        {match?.kind === 'pasoor' && (() => {
          const myIdx = match.players.indexOf(playerName);
          const oppIdx = myIdx === 0 ? 1 : 0;
          const pState = match.state;
          const isMyTurn = myIdx === pState.turn && !pState.finished && !pState.handFinished;
          const myHand = myIdx >= 0 ? pState.hands[myIdx] : [];
          const selected = myHand.find((c) => c.id === pasoorSelectedId) || null;
          const opts = selected ? getPasoorCaptureOptions(selected, pState.floor) : [];
          const breakdown = scorePasoorMatch(pState);

          return (
            <div className="grid lg:grid-cols-[1fr_270px] gap-4 items-start">
              <div className="rounded-3xl bg-[#0c3527] border-2 border-emerald-500/35 p-4 space-y-4">
                <div className="flex items-center justify-between text-xs text-emerald-100 tabular-nums">
                  <span className="font-bold">حریف: {match.players[oppIdx]}</span>
                  <span>
                    دست {pState.handNumber || 1} (تا {pState.targetScore || 63}) · دور {pState.roundNumber} از ۶
                  </span>
                </div>

                <div className="rounded-2xl bg-black/25 p-3 min-h-[120px] flex flex-wrap items-center justify-center gap-2" dir="ltr">
                  {pState.floor.length === 0 ? (
                    <span className="text-xs text-emerald-200/70">زمین خالی است</span>
                  ) : (
                    pState.floor.map((c) => {
                      const info = SUIT_LABELS[c.suit];
                      const rankStr = c.rank === 14 ? 'A' : c.rank === 13 ? 'K' : c.rank === 12 ? 'Q' : c.rank === 11 ? 'J' : String(c.rank);
                      return (
                        <div key={c.id} className="w-14 h-20 rounded-xl bg-white border border-slate-300 p-1.5 flex flex-col justify-between shadow">
                          <span className={`text-xs font-black ${info.color}`}>{rankStr}{info.symbol}</span>
                          <span className={`text-xl text-center ${info.color}`}>{info.symbol}</span>
                        </div>
                      );
                    })
                  )}
                </div>

                {selected && opts.length > 1 && (
                  <div className="flex flex-wrap justify-center gap-2">
                    {opts.map((sub, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          soundFx.cardFlip();
                          setPasoorSelectedId(null);
                          sendEvent('game:action', {
                            type: 'playCard',
                            cardId: selected.id,
                            subsetIds: sub.map((x) => x.id),
                          });
                        }}
                        className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        {sub.map((x) => `${x.rank}${SUIT_LABELS[x.suit].symbol}`).join('+')}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2 text-center">
                  <div className="text-xs font-bold text-white">{pState.statusText}</div>
                  <div className="flex flex-wrap justify-center gap-2" dir="ltr">
                    {myHand.map((card) => {
                      const info = SUIT_LABELS[card.suit];
                      const rankStr = card.rank === 14 ? 'A' : card.rank === 13 ? 'K' : card.rank === 12 ? 'Q' : card.rank === 11 ? 'J' : String(card.rank);
                      const canCap = getPasoorCaptureOptions(card, pState.floor).length > 0;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          disabled={!isMyTurn}
                          onClick={() => {
                            const o = getPasoorCaptureOptions(card, pState.floor);
                            if (o.length <= 1 || pasoorSelectedId === card.id) {
                              soundFx.cardFlip();
                              setPasoorSelectedId(null);
                              sendEvent('game:action', {
                                type: 'playCard',
                                cardId: card.id,
                                subsetIds: o.length > 0 ? pickBestCaptureSubset(o).map((x) => x.id) : undefined,
                              });
                            } else {
                              setPasoorSelectedId(card.id);
                            }
                          }}
                          className={`w-16 h-24 rounded-xl bg-white border-2 p-1.5 flex flex-col justify-between shadow-lg ${
                            canCap && isMyTurn ? 'border-emerald-400 ring-2 ring-emerald-400/50' : 'border-slate-300'
                          } ${isMyTurn ? 'cursor-pointer hover:-translate-y-1' : 'opacity-65'}`}
                        >
                          <span className={`text-xs font-black ${info.color}`}>{rankStr}</span>
                          <span className={`text-2xl text-center ${info.color}`}>{info.symbol}</span>
                          <span className={`text-[10px] ${info.color}`}>{info.symbol}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-3xl bg-[#131029]/95 border border-amber-400/30 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-extrabold text-amber-300">
                    <span>امتیاز کل تا {pState.targetScore || 63}</span>
                    <span className="text-slate-300 tabular-nums">دست {pState.handNumber || 1}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-300 font-bold">{match.players[0]}</span>
                    <span className="font-black tabular-nums text-white">
                      {pState.matchScores?.[0] ?? 0} / {pState.targetScore || 63} (این دست: {breakdown.totals[0]})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-rose-300 font-bold">{match.players[1]}</span>
                    <span className="font-black tabular-nums text-white">
                      {pState.matchScores?.[1] ?? 0} / {pState.targetScore || 63} (این دست: {breakdown.totals[1]})
                    </span>
                  </div>
                </div>

                {pState.handFinished && !pState.finished && (
                  <div className="rounded-3xl bg-amber-500/15 border border-amber-400/40 p-4 text-center space-y-2">
                    <div className="text-xs font-extrabold text-white">
                      دست {pState.handNumber} به پایان رسید!
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.cardFlip();
                        sendEvent('game:action', { type: 'nextHand' });
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      شروع دست {(pState.handNumber || 1) + 1}
                    </button>
                  </div>
                )}

                {pState.finished && pState.matchWinner !== null && (
                  <div className="rounded-3xl bg-emerald-500/20 border border-emerald-400/45 p-4 text-center space-y-1.5">
                    <Trophy className="w-7 h-7 text-amber-300 mx-auto" />
                    <div className="text-sm font-black text-white">
                      {match.players[pState.matchWinner]} قهرمان ۶۳ امتیازی شد!
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* 3.7) AUTHORITATIVE MULTIPLAYER CONNECT 4 */}
        {match?.kind === 'connect4' && (() => {
          const myNum = playerName === match.players[0] ? 1 : playerName === match.players[1] ? 2 : null;
          const isMyTurn = myNum === match.turn && !match.winner;
          const winSet = new Set(match.winLine.map(([r, c]) => `${r},${c}`));

          return (
            <div className="max-w-xl mx-auto space-y-3">
              <div className="flex items-center justify-between text-xs font-bold px-3 py-2 rounded-xl bg-[#131029] border border-white/10">
                <span className="text-amber-300">زرد: {match.players[0]}</span>
                <span className="text-white">{match.statusText}</span>
                <span className="text-rose-400">قرمز: {match.players[1]}</span>
              </div>

              <div dir="ltr" className="rounded-3xl bg-blue-950/90 border-2 border-sky-400/30 p-3 grid grid-cols-7 gap-2">
                {Array.from({ length: CONNECT4_ROWS }).flatMap((_, r) =>
                  Array.from({ length: CONNECT4_COLS }).map((__, c) => {
                    const cell = match.board[r][c];
                    const canDrop = isMyTurn && getAvailableConnect4Row(match.board, c) !== -1;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        disabled={!canDrop}
                        onClick={() => {
                          soundFx.click();
                          sendEvent('game:action', { type: 'drop', col: c });
                        }}
                        className={`aspect-square rounded-full bg-slate-950 p-1 ${
                          canDrop ? 'cursor-pointer hover:ring-2 hover:ring-sky-300/60' : ''
                        }`}
                      >
                        {cell !== 0 && (
                          <div
                            className={`w-full h-full rounded-full ${
                              cell === 1 ? 'bg-amber-400' : 'bg-rose-500'
                            } ${winSet.has(`${r},${c}`) ? 'ring-4 ring-white animate-pulse' : ''}`}
                          />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}

        {/* 3.8) AUTHORITATIVE MULTIPLAYER ESM-FAMIL */}
        {match?.kind === 'esm-famil' && (() => {
          const alreadySubmitted = Boolean(match.submissions[playerName]);
          return (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="rounded-2xl bg-[#131029] border border-violet-400/30 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center text-2xl font-black">
                    {match.letter}
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      دور {match.round} از {match.totalRounds} · حرف «{match.letter}»
                    </div>
                    <div className="text-xs text-slate-300">{match.statusText}</div>
                  </div>
                </div>
                <div className="text-xs font-black text-emerald-300 tabular-nums">
                  امتیاز شما: {match.totals[playerName] || 0}
                </div>
              </div>

              {!match.lastRoundResult ? (
                <div className="rounded-2xl bg-[#131029] border border-white/10 p-4 space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    {ESM_FAMIL_CATEGORIES.map((cat) => {
                      const val = efEntry[cat.id];
                      const chk = val.trim()
                        ? validateEsmFamilEntry(match.letter, cat.id, val, efExtraValid)
                        : null;
                      const isVerifying = Boolean(efVerifyingMap[cat.id]);
                      const isPlausiblePending =
                        Boolean(chk) &&
                        !chk!.valid &&
                        chk!.reason === 'not-in-dict' &&
                        looksLikePlausiblePersianWord(val) &&
                        efServerRejected[cat.id] !== chk!.normalized;
                      return (
                        <label key={cat.id} className="block space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-300">{cat.label}</span>
                            {chk && chk.reason !== 'too-short' && (
                              <span
                                className={
                                  chk.valid
                                    ? 'text-emerald-400'
                                    : isVerifying || isPlausiblePending
                                    ? 'text-amber-300'
                                    : 'text-rose-400'
                                }
                              >
                                {chk.valid
                                  ? 'معتبر ✓'
                                  : isVerifying
                                  ? 'در حال بررسی...'
                                  : isPlausiblePending
                                  ? 'بررسی واژه...'
                                  : chk.reason === 'wrong-letter'
                                  ? `با «${match.letter}» شروع شود`
                                  : 'واژه معتبر در این دسته نیست'}
                              </span>
                            )}
                          </div>
                          <input
                            type="text"
                            disabled={alreadySubmitted}
                            value={val}
                            onChange={(e) => setEfEntry((p) => ({ ...p, [cat.id]: e.target.value }))}
                            placeholder={`با ${match.letter}...`}
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-sm text-white"
                          />
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={alreadySubmitted}
                      onClick={() => {
                        soundFx.click();
                        sendEvent('game:action', { type: 'submit', entry: efEntry });
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-500 disabled:opacity-50 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      {alreadySubmitted ? 'ثبت شد — منتظر حریف...' : 'استپ! ثبت کلمات'}
                    </button>
                    {alreadySubmitted && (
                      <button
                        type="button"
                        onClick={() => sendEvent('game:action', { type: 'submit', entry: efEntry, forceEnd: true })}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
                      >
                        پایان دور
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#131029] border border-white/10 p-4 space-y-3">
                  <div className="text-sm font-extrabold text-white">نتیجه دور {match.round}</div>
                  <div className="flex flex-wrap gap-2">
                    {match.players.map((p) => (
                      <div key={p} className="px-3 py-1.5 rounded-xl bg-white/5 text-xs font-bold text-white tabular-nums">
                        {p}: +{match.lastRoundResult!.playerTotals[p] || 0} (کل: {match.totals[p] || 0})
                      </div>
                    ))}
                  </div>
                  {!match.finished && (
                    <button
                      type="button"
                      onClick={() => {
                        setEfEntry({ name: '', family: '', city: '', fruit: '', animal: '', object: '' });
                        sendEvent('game:action', { type: 'nextRound' });
                      }}
                      className="w-full py-2.5 rounded-xl bg-violet-600 text-white text-xs font-black cursor-pointer"
                    >
                      دور بعدی
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* 3.9) AUTHORITATIVE MULTIPLAYER UNO */}
        {match?.kind === 'uno' && (() => {
          const st = match.state;
          const mySeat = st.seatNames.indexOf(playerName);
          const isMyTurn = st.winnerSeat === null && mySeat !== -1 && st.turn === mySeat;
          const topCard = st.discardPile[st.discardPile.length - 1];
          const activeColorMeta = UNO_COLOR_META[st.activeColor];
          const myHand = mySeat !== -1 ? st.hands[mySeat] : [];

          return (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {st.seatNames.map((name, idx) => {
                  const isTurn = st.winnerSeat === null && st.turn === idx;
                  return (
                    <div
                      key={`${name}-${idx}`}
                      className={`rounded-xl p-2.5 border text-xs ${
                        isTurn
                          ? 'bg-emerald-950/75 border-amber-400 text-white'
                          : 'bg-[#131029] border-white/10 text-slate-300'
                      }`}
                    >
                      <div className="font-extrabold truncate">{name}</div>
                      <div className="tabular-nums mt-0.5">{st.hands[idx].length} کارت</div>
                    </div>
                  );
                })}
              </div>

              <div className="relative overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_center,#0f5132_0%,#062c1c_65%,#04170f_100%)] border border-emerald-400/25 p-5 space-y-4">
                <div className="text-xs text-slate-200 flex flex-wrap justify-between gap-2">
                  <span className="font-bold">{st.lastActionText}</span>
                  <span className="font-bold text-amber-200">
                    جهت: {st.direction === 1 ? 'ساعتگرد ↻' : 'پادساعتگرد ↺'}
                  </span>
                </div>

                {st.lastEvent && st.lastEvent.type !== 'start' && (
                  <div className="flex justify-center">
                    <motion.span
                      key={st.lastEvent.seq}
                      initial={{ opacity: 0, y: 8, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`px-3 py-1 rounded-xl text-xs font-black border ${
                        st.lastEvent.type === 'draw2' || st.lastEvent.type === 'wild4' || st.lastEvent.type === 'skip'
                          ? 'bg-rose-600/90 border-rose-200 text-white'
                          : st.lastEvent.type === 'reverse' || st.lastEvent.type === 'wild'
                          ? 'bg-amber-400 border-amber-100 text-slate-950'
                          : 'bg-slate-900/90 border-white/25 text-white'
                      }`}
                    >
                      {st.lastEvent.label}
                    </motion.span>
                  </div>
                )}

                <div className="flex items-center justify-center gap-6">
                  <button
                    type="button"
                    disabled={!isMyTurn}
                    onClick={() => {
                      soundFx.cardFlip();
                      sendEvent('game:action', { type: 'draw' });
                    }}
                    className={`w-20 h-28 rounded-2xl bg-slate-900 border-2 border-white/30 text-xs font-black text-amber-300 flex flex-col items-center justify-center ${
                      isMyTurn ? 'cursor-pointer hover:-translate-y-1' : 'opacity-60'
                    }`}
                  >
                    <span>کشیدن کارت</span>
                  </button>

                  <div className="flex flex-col items-center gap-1.5">
                    <div className={`p-1.5 rounded-3xl ring-4 ${activeColorMeta.ring} bg-black/25`}>
                      <AnimatePresence mode="popLayout">
                        <motion.div
                          key={topCard.id}
                          initial={{ scale: 0.7, y: -20, opacity: 0 }}
                          animate={{ scale: 1, y: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                        >
                          <UnoCardTile card={topCard} />
                        </motion.div>
                      </AnimatePresence>
                    </div>
                    <span className="text-xs font-bold text-white">
                      رنگ فعال: {activeColorMeta.name}
                    </span>
                  </div>
                </div>

                {pendingUnoWildId && (
                  <div className="rounded-2xl bg-slate-950/95 border border-white/20 p-3 text-center space-y-2">
                    <div className="text-xs font-bold text-white">رنگ بعدی را انتخاب کنید</div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {UNO_COLORS.map((c: UnoColor) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            soundFx.cardFlip();
                            sendEvent('game:action', {
                              type: 'play',
                              cardId: pendingUnoWildId,
                              chosenColor: c,
                            });
                            setPendingUnoWildId(null);
                          }}
                          className={`px-4 py-2 rounded-xl text-xs font-black text-white cursor-pointer ${UNO_COLOR_META[c].bg}`}
                        >
                          {UNO_COLOR_META[c].name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {mySeat !== -1 && (
                <div className="rounded-2xl bg-[#131029] border border-white/10 p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>دست شما ({myHand.length} کارت)</span>
                    {myHand.length <= 2 && !st.unoCalled[mySeat] && (
                      <button
                        type="button"
                        onClick={() => sendEvent('game:action', { type: 'callUno' })}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black cursor-pointer"
                      >
                        فریاد اونو!
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {myHand.map((card) => {
                      const ok = isMyTurn && isUnoCardPlayable(card, topCard, st.activeColor);
                      return (
                        <UnoCardTile
                          key={card.id}
                          card={card}
                          compact
                          playable={ok}
                          disabled={!ok}
                          onClick={() => {
                            if (!ok) return;
                            if (card.color === 'wild') {
                              setPendingUnoWildId(card.id);
                              return;
                            }
                            soundFx.cardFlip();
                            sendEvent('game:action', { type: 'play', cardId: card.id });
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 3.10) AUTHORITATIVE MULTIPLAYER BATTLESHIP */}
        {match?.kind === 'battleship' && (() => {
          const myIdx = playerName === match.players[0] ? 0 : playerName === match.players[1] ? 1 : -1;
          const enemyIdx = myIdx === 0 ? 1 : 0;
          const bothReady = match.ready[0] && match.ready[1];
          const isMyTurn = bothReady && myIdx !== -1 && match.turn === myIdx && match.winner === null;
          const myFleet = myIdx !== -1 ? match.fleets[myIdx] : [];
          const myShots = myIdx !== -1 ? match.shots[myIdx] : [];
          const enemyShots = myIdx !== -1 ? match.shots[enemyIdx] : [];
          const myShipMap = new Set(myFleet.flatMap((s) => s.cells.map(([r, c]) => `${r},${c}`)));

          return (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="rounded-2xl bg-[#131029] border border-sky-400/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-white">
                <span>{match.statusText}</span>
                {myIdx !== -1 && !match.ready[myIdx] && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => sendEvent('game:action', { type: 'randomizeFleet' })}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 border border-white/15 cursor-pointer"
                    >
                      چیدمان تصادفی
                    </button>
                    <button
                      type="button"
                      onClick={() => sendEvent('game:action', { type: 'ready' })}
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black cursor-pointer"
                    >
                      آماده نبرد
                    </button>
                  </div>
                )}
              </div>

              {myIdx !== -1 && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-[#071a2f] border border-sky-400/25 p-3 space-y-2">
                    <div className="text-xs font-extrabold text-rose-300">
                      رادار شلیک به {match.players[enemyIdx]}
                    </div>
                    <div dir="ltr" className="grid grid-cols-8 gap-1">
                      {Array.from({ length: BATTLESHIP_SIZE }).flatMap((_, r) =>
                        Array.from({ length: BATTLESHIP_SIZE }).map((__, c) => {
                          const cell = myShots[r]?.[c] || 'unknown';
                          const canShoot = isMyTurn && cell === 'unknown';
                          return (
                            <button
                              key={`obs-${r}-${c}`}
                              type="button"
                              disabled={!canShoot}
                              onClick={() => sendEvent('game:action', { type: 'fire', row: r, col: c })}
                              className={`aspect-square rounded border text-xs font-black flex items-center justify-center ${
                                cell === 'sunk'
                                  ? 'bg-rose-700 border-rose-300 text-white'
                                  : cell === 'hit'
                                  ? 'bg-orange-500 border-amber-200 text-slate-950'
                                  : cell === 'miss'
                                  ? 'bg-slate-800 border-slate-700 text-sky-400'
                                  : canShoot
                                  ? 'bg-[#0c2947] border-sky-500/35 hover:bg-sky-700/50 cursor-crosshair'
                                  : 'bg-[#0a223b] border-sky-500/20 opacity-70'
                              }`}
                            >
                              {cell === 'sunk' ? '✕' : cell === 'hit' ? '●' : cell === 'miss' ? '•' : ''}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#081526] border border-white/15 p-3 space-y-2">
                    <div className="text-xs font-extrabold text-emerald-300">
                      ناوگان شما (غرق‌شده: {myFleet.filter((s) => isShipSunk(s, enemyShots)).length}/5)
                    </div>
                    <div dir="ltr" className="grid grid-cols-8 gap-1">
                      {Array.from({ length: BATTLESHIP_SIZE }).flatMap((_, r) =>
                        Array.from({ length: BATTLESHIP_SIZE }).map((__, c) => {
                          const hasShip = myShipMap.has(`${r},${c}`);
                          const shot = enemyShots[r]?.[c] || 'unknown';
                          return (
                            <div
                              key={`mbs-${r}-${c}`}
                              className={`aspect-square rounded border text-xs font-black flex items-center justify-center ${
                                shot === 'sunk'
                                  ? 'bg-rose-800 border-rose-300 text-white'
                                  : shot === 'hit'
                                  ? 'bg-orange-500 border-amber-200 text-slate-950'
                                  : hasShip
                                  ? 'bg-sky-500/80 border-sky-200 text-slate-950'
                                  : shot === 'miss'
                                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                                  : 'bg-slate-900 border-white/10'
                              }`}
                            >
                              {shot === 'sunk' || shot === 'hit' ? '💥' : shot === 'miss' ? '•' : hasShip ? '■' : ''}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 3.11) AUTHORITATIVE MULTIPLAYER OTHELLO */}
        {match?.kind === 'othello' && (() => {
          const myDisc =
            playerName === match.players[0] ? 'B' : playerName === match.players[1] ? 'W' : null;
          const isMyTurn =
            myDisc !== null && match.state.turn === myDisc && match.state.winner === null;
          const legalMoves =
            match.state.winner === null
              ? getLegalOthelloMoves(match.state.board, match.state.turn)
              : [];
          const counts = countOthelloDiscs(match.state.board);

          return (
            <div className="space-y-3 max-w-xl mx-auto">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#131029] border border-white/10 p-2.5 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white truncate">
                    ⚫ {match.players[0]}
                  </span>
                  <span className="text-lg font-black text-emerald-300 tabular-nums">
                    {counts.black.toLocaleString('fa-IR')}
                  </span>
                </div>
                <div className="rounded-xl bg-[#131029] border border-white/10 p-2.5 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-white truncate">
                    ⚪ {match.players[1]}
                  </span>
                  <span className="text-lg font-black text-amber-300 tabular-nums">
                    {counts.white.toLocaleString('fa-IR')}
                  </span>
                </div>
              </div>

              <OthelloBoardView
                board={match.state.board}
                legalMoves={isMyTurn ? legalMoves : []}
                lastMove={match.state.lastMove}
                canInteract={isMyTurn}
                activeTurn={match.state.turn}
                onSelectCell={(row, col) => {
                  soundFx.cardFlip();
                  sendEvent('game:action', { type: 'move', row, col });
                }}
              />
            </div>
          );
        })()}

        {/* 3.12) AUTHORITATIVE MULTIPLAYER SNAKES & LADDERS */}
        {match?.kind === 'snakes-ladders' && (() => {
          const activeSeat = match.state.seats[match.state.turn];
          const isMyTurn =
            match.state.winnerSeat === null && activeSeat?.name === playerName;

          return (
            <div className="space-y-3 max-w-2xl mx-auto">
              <div className="rounded-2xl bg-[#131029] border border-amber-400/25 p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{match.statusText}</span>
                <div className="flex items-center gap-2">
                  {match.state.lastDie !== null && (
                    <span className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-black text-amber-300 tabular-nums">
                      تاس: {match.state.lastDie.toLocaleString('fa-IR')}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={!isMyTurn || snakesAnimating}
                    onClick={() => {
                      soundFx.diceRoll();
                      sendEvent('game:action', { type: 'roll' });
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-black min-h-[38px] ${
                      isMyTurn && !snakesAnimating
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {snakesAnimating
                      ? 'در حال حرکت...'
                      : isMyTurn
                      ? 'ریختن تاس'
                      : `نوبت ${activeSeat?.name || '...'}`}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {match.state.seats.map((seat) => (
                  <div
                    key={seat.id}
                    className={`rounded-xl border p-2 flex items-center justify-between text-xs ${
                      seat.id === match.state.turn && match.state.winnerSeat === null
                        ? 'bg-amber-500/15 border-amber-400/60 text-white'
                        : 'bg-[#120e24] border-white/10 text-slate-200'
                    }`}
                  >
                    <span className="truncate font-bold">{seat.name}</span>
                    <span className="font-black text-emerald-300 tabular-nums">
                      {seat.position.toLocaleString('fa-IR')}
                    </span>
                  </div>
                ))}
              </div>

              <SnakesLaddersBoardView
                seats={match.state.seats}
                activeTurn={match.state.turn}
                lastEvent={match.state.lastEvent}
                onAnimatingChange={setSnakesAnimating}
              />
            </div>
          );
        })()}

        {/* 3.13) AUTHORITATIVE MULTIPLAYER SHELEM */}
        {match?.kind === 'shelem' && (() => {
          const mySeatIdx = match.seatNames.indexOf(playerName);
          const viewerSeat = mySeatIdx >= 0 ? mySeatIdx : 0;

          return (
            <div className="space-y-3">
              <ShelemTableView
                state={match.state}
                viewerSeat={viewerSeat}
                seatNames={match.seatNames}
                onBid={(amount) => {
                  soundFx.click();
                  sendEvent('game:action', { type: 'bid', amount });
                }}
                onPassBid={() => {
                  soundFx.click();
                  sendEvent('game:action', { type: 'passBid' });
                }}
                onConfirmKitty={(discardIds, trumpSuit) => {
                  soundFx.success();
                  sendEvent('game:action', { type: 'kittyDiscard', discardIds, trumpSuit });
                }}
                onPlayCard={(cardId) => {
                  soundFx.cardFlip();
                  sendEvent('game:action', { type: 'playCard', cardId });
                }}
              />
              {match.state.phase === 'hand-end' && (
                <div className="rounded-2xl bg-[#161130] border border-emerald-400/45 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{match.state.lastMessage}</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      sendEvent('game:action', { type: 'nextHand' });
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black min-h-[38px] cursor-pointer"
                  >
                    شروع دست بعدی
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* 3.14) AUTHORITATIVE MULTIPLAYER DOMINO */}
        {match?.kind === 'domino' && (() => {
          const mySeatIdx = match.state.seats.findIndex((s) => s.name === playerName);
          const viewerSeat = mySeatIdx >= 0 ? mySeatIdx : 0;
          const isMyTurn =
            mySeatIdx >= 0 &&
            match.state.phase === 'playing' &&
            match.state.turn === mySeatIdx;

          return (
            <div className="space-y-3 max-w-3xl mx-auto">
              <div
                className={`grid gap-2 ${
                  match.state.seats.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
                }`}
              >
                {match.state.seats.map((seat, idx) => (
                  <div
                    key={seat.id}
                    className={`rounded-xl border p-2.5 flex items-center justify-between text-xs ${
                      match.state.phase === 'playing' && match.state.turn === idx
                        ? 'bg-amber-500/15 border-amber-400/60 text-white'
                        : 'bg-[#120e24] border-white/10 text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{seat.name}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {seat.hand.length.toLocaleString('fa-IR')} مهره
                      </div>
                    </div>
                    <span className="font-black text-emerald-300 tabular-nums">
                      {seat.score.toLocaleString('fa-IR')}
                    </span>
                  </div>
                ))}
              </div>

              <DominoBoardView
                chain={match.state.chain}
                leftEnd={match.state.leftEnd}
                rightEnd={match.state.rightEnd}
                myHand={match.state.seats[viewerSeat]?.hand || []}
                boneyardCount={match.state.boneyard.length}
                isMyTurn={isMyTurn}
                onPlayTile={(tileId, side) => {
                  soundFx.cardFlip();
                  sendEvent('game:action', { type: 'play', tileId, side });
                }}
                onDraw={() => {
                  soundFx.click();
                  sendEvent('game:action', { type: 'draw' });
                }}
                onPass={() => {
                  soundFx.click();
                  sendEvent('game:action', { type: 'pass' });
                }}
              />

              {match.state.phase === 'round-end' && (
                <div className="rounded-2xl bg-[#161130] border border-emerald-400/45 p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{match.state.lastAction}</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      sendEvent('game:action', { type: 'nextRound' });
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black min-h-[38px] cursor-pointer"
                  >
                    شروع دور بعدی
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* 3.15) AUTHORITATIVE MULTIPLAYER DOTS & BOXES */}
        {match?.kind === 'dots-boxes' && (() => {
          const myIdx =
            playerName === match.players[0] ? 0 : playerName === match.players[1] ? 1 : -1;
          const isMyTurn = myIdx !== -1 && match.state.turn === myIdx && match.state.winner === null;

          return (
            <div className="space-y-3 max-w-xl mx-auto">
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  className={`rounded-xl border p-2.5 flex items-center justify-between ${
                    match.state.turn === 0 && match.state.winner === null
                      ? 'bg-emerald-500/15 border-emerald-400/60'
                      : 'bg-[#120e24] border-white/10'
                  }`}
                >
                  <span className="text-xs font-extrabold text-emerald-300 truncate">
                    ۱ · {match.players[0]}
                  </span>
                  <span className="text-lg font-black text-white tabular-nums">
                    {match.state.scores[0].toLocaleString('fa-IR')}
                  </span>
                </div>
                <div
                  className={`rounded-xl border p-2.5 flex items-center justify-between ${
                    match.state.turn === 1 && match.state.winner === null
                      ? 'bg-rose-500/15 border-rose-400/60'
                      : 'bg-[#120e24] border-white/10'
                  }`}
                >
                  <span className="text-xs font-extrabold text-rose-300 truncate">
                    ۲ · {match.players[1]}
                  </span>
                  <span className="text-lg font-black text-white tabular-nums">
                    {match.state.scores[1].toLocaleString('fa-IR')}
                  </span>
                </div>
              </div>

              <DotsBoxesBoardView
                state={match.state}
                canInteract={isMyTurn}
                playerLabels={['۱', '۲']}
                onSelectLine={(move) => {
                  soundFx.click();
                  sendEvent('game:action', {
                    type: 'line',
                    orientation: move.orientation,
                    r: move.r,
                    c: move.c,
                  });
                }}
              />
            </div>
          );
        })()}

        {/* 4) AUTHORITATIVE MULTIPLAYER DUEL (Trivia / WordGuess / GuessSong) */}
        {match?.kind === 'duel' && (() => {
          const scoreboard = Object.entries(match.scores).sort((a, b) => b[1] - a[1]);

          return (
            <div className="space-y-3">
              {/* Live Friend Leaderboard */}
              <div className="rounded-2xl bg-[#120e24] border border-blue-500/35 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-300">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="w-4 h-4" />
                    <span>جدول امتیاز لحظه‌ای دوستان</span>
                  </span>
                  <span className="text-[11px] text-slate-400">{match.statusText}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {scoreboard.map(([name, sc]) => (
                    <div
                      key={name}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums ${
                        name === playerName
                          ? 'bg-violet-600/25 border-violet-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-200'
                      }`}
                    >
                      {name}: {sc}{' '}
                      {match.finishedPlayers.includes(name) ? '✓' : `(مرحله ${match.progress[name] || 0})`}
                    </div>
                  ))}
                </div>
              </div>

              {match.gameId === 'trivia' && (() => {
                const questions = (match.payload.questions || []) as LiveTriviaItem[];
                const q = questions[duelIdx];
                if (!q) {
                  return (
                    <div className="rounded-2xl bg-[#120e24] p-6 text-center text-sm font-bold text-emerald-300">
                      مسابقه شما تمام شد! امتیاز ثبت‌شده: {duelScore}
                    </div>
                  );
                }
                return (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-[#131029] border border-blue-500/35 p-4">
                      <div className="text-[11px] text-blue-300 mb-1">
                        سوال {duelIdx + 1} از {questions.length}
                      </div>
                      <h3 className="text-sm font-extrabold text-white leading-relaxed">{q.q}</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, idx) => {
                        const isRight = idx === q.correctIdx;
                        const isChosen = idx === duelSelected;
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={duelSelected !== null}
                            onClick={() => {
                              setDuelSelected(idx);
                              const gained = isRight ? 150 : 0;
                              const nextScore = duelScore + gained;
                              const isLast = duelIdx + 1 >= questions.length;
                              if (!isLast) {
                                if (isRight) soundFx.success();
                                else soundFx.error();
                              }
                              setDuelScore(nextScore);
                              sendEvent('game:action', {
                                type: 'progress',
                                score: nextScore,
                                step: duelIdx + 1,
                                finished: isLast,
                              });
                              if (isLast) {
                                onComplete({
                                  won: nextScore >= 300,
                                  score: nextScore,
                                  coinsEarned: game.rewardCoins,
                                  xpEarned: game.rewardXp,
                                });
                              }
                            }}
                            className={`p-3 rounded-xl border text-right text-xs font-bold flex items-center justify-between cursor-pointer ${
                              duelSelected !== null
                                ? isRight
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                  : isChosen
                                  ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                                  : 'bg-[#120e24] border-white/10 text-slate-400'
                                : 'bg-[#120e24] border-white/15 hover:border-blue-400 text-white'
                            }`}
                          >
                            <span>{opt}</span>
                            {duelSelected !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                            {duelSelected !== null && isChosen && !isRight && <XCircle className="w-4 h-4 text-rose-400" />}
                          </button>
                        );
                      })}
                    </div>
                    {duelSelected !== null && duelIdx + 1 < questions.length && (
                      <button
                        type="button"
                        onClick={() => {
                          setDuelIdx((i) => i + 1);
                          setDuelSelected(null);
                        }}
                        className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                      >
                        سوال بعدی
                      </button>
                    )}
                  </div>
                );
              })()}

              {match.gameId === 'word-guess' && (() => {
                const wordItem = match.payload.wordItem as LiveWordItem | null;
                const target = duelWordTarget || 'آسمان';
                const keyStats = duelKeyStats;

                const fbStyle = (fb: LetterFeedback) =>
                  fb === 'correct'
                    ? 'bg-emerald-500 border-emerald-300 text-white'
                    : fb === 'present'
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : 'bg-slate-800 border-slate-600 text-slate-300';

                return (
                  <div className="flex flex-col items-center gap-3">
                    {wordItem && (
                      <p className="text-xs text-amber-200 text-center">{wordItem.hint}</p>
                    )}
                    <div className="grid grid-rows-6 gap-1.5 w-full max-w-[290px]">
                      {Array.from({ length: 6 }).map((_, rIdx) => {
                        const w =
                          rIdx < duelGuesses.length
                            ? duelGuesses[rIdx]
                            : rIdx === duelGuesses.length
                            ? duelCurrentWord
                            : '';
                        const chars = Array.from(w);
                        const ev = rIdx < duelGuesses.length ? evaluateGuess(w, target) : null;
                        return (
                          <div key={rIdx} className="grid grid-cols-5 gap-1.5">
                            {Array.from({ length: 5 }).map((__, cIdx) => (
                              <div
                                key={cIdx}
                                className={`h-11 rounded-xl border-2 flex items-center justify-center text-base font-black ${
                                  ev ? fbStyle(ev[cIdx]) : 'bg-[#100d1f] border-white/15 text-white'
                                }`}
                              >
                                {chars[cIdx] || ''}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>

                    {duelWordStatus === 'playing' ? (
                      <div className="w-full space-y-1">
                        {PERSIAN_KEYBOARD_ROWS.map((row, rIdx) => (
                          <div key={rIdx} className="flex justify-center gap-1">
                            {row.map((ch) => (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => {
                                  if (Array.from(duelCurrentWord).length < 5) {
                                    soundFx.click();
                                    setDuelCurrentWord((p) => p + ch);
                                  }
                                }}
                                className={`h-9 min-w-[24px] sm:min-w-[32px] px-1 rounded-lg border text-xs font-bold cursor-pointer ${
                                  keyStats[ch] ? fbStyle(keyStats[ch]) : 'bg-[#1a1530] border-white/10 text-white'
                                }`}
                              >
                                {ch}
                              </button>
                            ))}
                          </div>
                        ))}
                        <div className="flex justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (Array.from(duelCurrentWord).length !== 5) return;
                              const nextG = [...duelGuesses, duelCurrentWord];
                              setDuelGuesses(nextG);
                              setDuelCurrentWord('');
                              const solved = duelCurrentWord === target;
                              const lost = !solved && nextG.length >= 6;
                              const sc = solved ? (7 - nextG.length) * 140 : nextG.length * 20;
                              if (solved) {
                                setDuelWordStatus('won');
                                onComplete({ won: true, score: sc, coinsEarned: game.rewardCoins, xpEarned: game.rewardXp });
                              } else if (lost) {
                                setDuelWordStatus('lost');
                                onComplete({ won: false, score: sc, coinsEarned: 35, xpEarned: 25 });
                              }
                              sendEvent('game:action', {
                                type: 'progress',
                                score: sc,
                                step: nextG.length,
                                finished: solved || lost,
                              });
                            }}
                            className="px-5 h-10 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
                          >
                            ثبت کلمه
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDuelCurrentWord((p) => Array.from(p).slice(0, -1).join(''))
                            }
                            className="px-3 h-10 rounded-xl bg-white/10 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Delete className="w-4 h-4" />
                            <span>پاک</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm font-black text-amber-300">
                        {duelWordStatus === 'won' ? `آفرین! کلمه «${target}» بود.` : `کلمه «${target}» بود.`}
                      </div>
                    )}
                  </div>
                );
              })()}

              {match.gameId === 'guess-song' && (() => {
                const rounds = (match.payload.rounds || []) as LiveSongRound[];
                const current = rounds[duelIdx];
                if (!current) {
                  return (
                    <div className="rounded-2xl bg-[#120e24] p-6 text-center text-sm font-bold text-indigo-200">
                      مسابقه موسیقی تمام شد! امتیاز شما: {duelScore}
                    </div>
                  );
                }
                return (
                  <div className="space-y-3">
                    <audio
                      ref={audioRef}
                      onLoadedMetadata={(e) => {
                        if (songSeekPendingRef.current !== null) {
                          const el = e.currentTarget;
                          const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 30;
                          el.currentTime = Math.min(songSeekPendingRef.current, Math.max(0, dur - 8));
                          songSeekPendingRef.current = null;
                        }
                      }}
                      onEnded={() => setSongPlaying(false)}
                    />
                    <div className="rounded-2xl bg-indigo-950/60 border border-indigo-500/35 p-4 text-center space-y-3">
                      <Disc3 className={`w-10 h-10 text-indigo-300 mx-auto ${songPlaying ? 'animate-spin' : ''}`} />
                      <button
                        type="button"
                        onClick={() => {
                          if (!audioRef.current) return;
                          if (songPlaying) {
                            audioRef.current.pause();
                            setSongPlaying(false);
                          } else {
                            const startAt = current.suggestedStartSec ?? 8;
                            if (audioRef.current.src !== current.previewUrl) {
                              songSeekPendingRef.current = startAt;
                              audioRef.current.src = current.previewUrl;
                            }
                            audioRef.current.volume = soundFx.getEffectiveMusicVolume();
                            audioRef.current.play().then(() => setSongPlaying(true)).catch(() => {});
                          }
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        {songPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        <span>{songPlaying ? 'توقف' : 'پخش بخش ووکال'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {current.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={duelSelected !== null}
                          onClick={() => {
                            setDuelSelected(idx);
                            const ok = idx === current.correctIdx;
                            const nextScore = duelScore + (ok ? 200 : 0);
                            const isLast = duelIdx + 1 >= rounds.length;
                            if (!isLast) {
                              if (ok) soundFx.success();
                              else soundFx.error();
                            }
                            setDuelScore(nextScore);
                            sendEvent('game:action', {
                              type: 'progress',
                              score: nextScore,
                              step: duelIdx + 1,
                              finished: isLast,
                            });
                            if (isLast) {
                              onComplete({
                                won: nextScore >= 400,
                                score: nextScore,
                                coinsEarned: game.rewardCoins,
                                xpEarned: game.rewardXp,
                              });
                            }
                          }}
                          dir="auto"
                          className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${
                            duelSelected !== null
                              ? idx === current.correctIdx
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                : idx === duelSelected
                                ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                                : 'bg-[#120e24] border-white/10 text-slate-500'
                              : 'bg-[#120e24] border-white/15 hover:border-indigo-400 text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {duelSelected !== null && duelIdx + 1 < rounds.length && (
                      <button
                        type="button"
                        onClick={() => {
                          if (audioRef.current) audioRef.current.pause();
                          setSongPlaying(false);
                          setDuelIdx((i) => i + 1);
                          setDuelSelected(null);
                        }}
                        className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        آهنگ بعدی
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          );
        })()}
      </div>
    </GameArenaShell>
  );
};

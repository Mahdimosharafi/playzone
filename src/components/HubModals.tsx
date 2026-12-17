import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Gift,
  Music,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameId } from '../data/gamesCatalog';
import { GAMES_CATALOG } from '../data/gamesCatalog';
import {
  AMBIENT_MUSIC_TRACKS,
  LOSE_SOUND_PRESETS,
  UI_SOUND_PRESETS,
  WIN_SOUND_PRESETS,
  type AmbientMusicTrackId,
  type LoseSoundEffectId,
  type UiSoundEffectId,
  type WinSoundEffectId,
} from '../logic/audioPresets';
import type { AvatarId, StickerPackId } from '../logic/cosmeticsCatalog';
import type { MissionActionTarget, MissionEvent } from '../logic/dailyMissions';
import type { PlayerState } from '../logic/playerProgress';
import {
  createLiveRoom,
  fetchLiveRooms,
  fetchServerLeaderboard,
  joinLiveRoom,
  type LiveGameRoom,
  type ServerLeaderboardEntry,
} from '../services/liveApi';
import { useRoomSocket } from '../services/roomSocket';
import { buildInviteShareUrl } from '../services/apiBase';
import { useLobbyVoice } from '../services/useLobbyVoice';
import { soundFx } from '../utils/soundFx';
import { CosmeticsShop, type ShopSectionTab } from './CosmeticsShop';
import { DailyMissionsPanel } from './DailyMissionsPanel';
import { GamesGuideSection } from './GamesGuideSection';
import { saveActiveVoiceHandoffRoom } from '../logic/lobbyVoiceUtils';
import { LobbyChatPanel } from './LobbyChatPanel';
import { UserAvatar } from './artwork/UserAvatar';

const MULTIPLAYER_GAME_IDS: GameId[] = [
  'mafia',
  'hokm',
  'shelem',
  'uno',
  'ludo',
  'snakes-ladders',
  'domino',
  'dots-boxes',
  'othello',
  'pasoor',
  'battleship',
  'connect4',
  'esm-famil',
  'backgammon',
  'chess',
  'trivia',
  'word-guess',
  'guess-song',
];
const MULTIPLAYER_GAMES = GAMES_CATALOG.filter((g) => MULTIPLAYER_GAME_IDS.includes(g.id));

export type ActiveModal =
  | null
  | 'daily-reward'
  | 'missions'
  | 'leaderboard'
  | 'friends-play'
  | 'settings'
  | 'shop'
  | 'guides'
  | 'notifications';

interface HubModalsProps {
  modal: ActiveModal;
  shopInitialTab?: ShopSectionTab;
  player: PlayerState;
  onClose: () => void;
  onClaimDaily: () => void;
  onClaimMission: (missionId: string) => void;
  onClaimMissionChest: () => void;
  onMissionAction: (action: MissionActionTarget) => void;
  onOpenMissionsModal: () => void;
  onMissionEvent?: (event: MissionEvent) => void;
  onExchangeGems: (gems: number, coins: number) => void;
  onBuyOrEquipAvatar: (avatarId: AvatarId) => { ok: boolean; message: string };
  onBuyStickerPack: (packId: StickerPackId) => { ok: boolean; message: string };
  onOpenShopTab?: (tab: ShopSectionTab) => void;
  onToggleSound: () => void;
  onUpdateAudioSettings?: (patch: {
    soundEnabled?: boolean;
    sfxVolume?: number;
    musicEnabled?: boolean;
    musicVolume?: number;
    winSoundEffect?: WinSoundEffectId;
    loseSoundEffect?: LoseSoundEffectId;
    uiSoundEffect?: UiSoundEffectId;
    ambientTrack?: AmbientMusicTrackId;
  }) => void;
  onToggleAnimations: () => void;
  onResetProgress: () => void;
  onMarkNotificationsRead: () => void;
  onInviteFriend: (friendId: string) => void;
  onLaunchRoomGame?: (gameId: GameId, roomCode?: string) => void;
  onOpenTournaments?: () => void;
}

export const HubModals: React.FC<HubModalsProps> = ({
  modal,
  shopInitialTab = 'avatars',
  player,
  onClose,
  onClaimDaily,
  onClaimMission,
  onClaimMissionChest,
  onMissionAction,
  onOpenMissionsModal,
  onMissionEvent,
  onExchangeGems,
  onBuyOrEquipAvatar,
  onBuyStickerPack,
  onOpenShopTab,
  onToggleSound,
  onUpdateAudioSettings,
  onToggleAnimations,
  onResetProgress,
  onMarkNotificationsRead,
  onInviteFriend,
  onLaunchRoomGame,
  onOpenTournaments,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Live Leaderboard state
  const [leaderboard, setLeaderboard] = useState<ServerLeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbError, setLbError] = useState<string | null>(null);

  // Live Rooms state (WebSocket synced when activeRoomCode is set)
  const [rooms, setRooms] = useState<LiveGameRoom[]>([]);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<GameId>('chess');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [roomsError, setRoomsError] = useState<string | null>(null);

  const socketRoomCode = modal === 'friends-play' ? activeRoomCode : null;
  const {
    room: activeRoom,
    status: socketStatus,
    socketError,
    sendEvent,
    registerVoiceListeners,
  } = useRoomSocket(socketRoomCode, player.name);

  const voice = useLobbyVoice({
    roomCode: socketRoomCode,
    playerName: player.name,
    equippedAvatarId: player.equippedAvatar,
    voicePeers: activeRoom?.voicePeers,
    socketStatus,
    sendEvent,
    registerVoiceListeners,
    onVoiceSent: () => onMissionEvent?.({ type: 'lobby_chat_sent' }),
  });

  const loadLeaderboard = useCallback(async () => {
    setLbLoading(true);
    setLbError(null);
    try {
      const data = await fetchServerLeaderboard();
      setLeaderboard(data);
    } catch (err) {
      setLbError(err instanceof Error ? err.message : 'خطا در دریافت جدول امتیازات');
    } finally {
      setLbLoading(false);
    }
  }, []);

  const loadRooms = useCallback(async () => {
    setRoomsLoading(true);
    setRoomsError(null);
    try {
      const data = await fetchLiveRooms();
      setRooms(data);
    } catch (err) {
      setRoomsError(err instanceof Error ? err.message : 'خطا در دریافت اتاق‌های آنلاین');
    } finally {
      setRoomsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (modal === 'leaderboard') {
      loadLeaderboard();
    } else if (modal === 'friends-play') {
      loadRooms();
    }
  }, [modal, loadLeaderboard, loadRooms]);

  // Auto-enter LiveRoomArena when any player starts the match in the room
  useEffect(() => {
    if (modal === 'friends-play' && activeRoom?.status === 'playing' && onLaunchRoomGame) {
      onClose();
      onLaunchRoomGame(activeRoom.gameId as GameId, activeRoom.code);
    }
  }, [modal, activeRoom?.status, activeRoom?.gameId, activeRoom?.code, onClose, onLaunchRoomGame]);

  if (!modal) return null;

  const handleCreateRoom = async () => {
    const gameMeta = MULTIPLAYER_GAMES.find((g) => g.id === selectedGameId) || MULTIPLAYER_GAMES[0];
    setRoomsError(null);
    setRoomsLoading(true);
    try {
      const created = await createLiveRoom({
        gameId: gameMeta.id,
        gameTitle: gameMeta.title,
        hostName: player.name,
        avatarId: player.equippedAvatar,
      });
      setActiveRoomCode(created.code);
      setRooms((prev) => [created, ...prev.filter((r) => r.code !== created.code)]);
    } catch (err) {
      setRoomsError(err instanceof Error ? err.message : 'خطا در ساخت اتاق');
    } finally {
      setRoomsLoading(false);
    }
  };

  const handleJoinRoom = async (codeToJoin: string) => {
    const cleaned = codeToJoin.trim().toUpperCase();
    if (!cleaned) return;
    setRoomsError(null);
    setRoomsLoading(true);
    try {
      const joined = await joinLiveRoom(cleaned, player.name, player.equippedAvatar);
      setActiveRoomCode(joined.code);
      setJoinCodeInput('');
    } catch (err) {
      setRoomsError(err instanceof Error ? err.message : 'اتاق با این کد پیدا نشد');
    } finally {
      setRoomsLoading(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyLink = (code: string) => {
    const url = buildInviteShareUrl(code);
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full ${
          modal === 'guides'
            ? 'max-w-5xl'
            : modal === 'shop' || modal === 'missions'
            ? 'max-w-2xl'
            : modal === 'settings'
            ? 'max-w-xl'
            : 'max-w-md'
        } rounded-3xl bg-[#120e24] border border-violet-500/35 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-5 sm:p-6 text-right max-h-[88vh] overflow-y-auto`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن پنجره"
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {modal === 'daily-reward' && (
          <div>
            <div className="flex items-center gap-2.5 text-amber-400 mb-2">
              <Gift className="w-6 h-6" />
              <h2 className="text-xl font-extrabold text-white">جوایز روزانه</h2>
            </div>
            <p className="text-sm text-slate-300 mb-4">
              سلسله ورود متوالی شما: <strong className="text-amber-300 tabular-nums">{player.streakDays} روز</strong>
            </p>
            <div className="grid grid-cols-4 gap-2 mb-5">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const claimed = day <= player.streakDays;
                const isToday = !player.dailyRewardClaimed && day === ((player.streakDays % 7) + 1);
                return (
                  <div
                    key={day}
                    className={`rounded-2xl p-2.5 text-center border ${
                      isToday
                        ? 'bg-violet-600/30 border-violet-400 shadow-[0_0_16px_rgba(139,92,246,0.45)]'
                        : claimed
                        ? 'bg-emerald-500/15 border-emerald-500/40'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="text-[11px] text-slate-300">روز {day}</div>
                    <div className="mt-1 text-sm font-extrabold text-amber-300 tabular-nums">
                      +{450 + day * 50}
                    </div>
                    <div className="text-[10px] text-slate-400">سکه</div>
                  </div>
                );
              })}
              <div className="rounded-2xl p-2.5 text-center bg-fuchsia-500/15 border border-fuchsia-400/40">
                <div className="text-[11px] text-fuchsia-200">ویژه</div>
                <div className="mt-1 text-sm font-extrabold text-fuchsia-300 tabular-nums">+15</div>
                <div className="text-[10px] text-fuchsia-200">الماس</div>
              </div>
            </div>
            <button
              type="button"
              disabled={player.dailyRewardClaimed}
              onClick={onClaimDaily}
              className={`w-full py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
                player.dailyRewardClaimed
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.5)]'
              }`}
            >
              {player.dailyRewardClaimed
                ? 'جایزه امروز دریافت شد'
                : `دریافت ${500 + player.streakDays * 50} سکه و ۱۵ الماس`}
            </button>
            <button
              type="button"
              onClick={onOpenMissionsModal}
              className="mt-2.5 w-full py-2.5 rounded-2xl bg-white/10 hover:bg-violet-600/30 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer transition-colors"
            >
              مشاهده ماموریت‌ها و چالش‌های روزانه
            </button>
          </div>
        )}

        {modal === 'missions' && (
          <DailyMissionsPanel
            player={player}
            onClaimMission={onClaimMission}
            onClaimBonusChest={onClaimMissionChest}
            onNavigateAction={onMissionAction}
          />
        )}

        {modal === 'leaderboard' && (
          <div>
            <div className="flex items-center justify-between mb-4 pl-10">
              <div className="flex items-center gap-2.5 text-amber-400">
                <Trophy className="w-6 h-6" />
                <h2 className="text-xl font-extrabold text-white">جدول رتبه‌بندی زنده</h2>
              </div>
              <button
                type="button"
                onClick={loadLeaderboard}
                disabled={lbLoading}
                aria-label="بروزرسانی جدول"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${lbLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {lbError && (
              <div className="mb-3 rounded-xl bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs text-rose-200">
                {lbError}
              </div>
            )}

            <div className="space-y-2.5">
              {lbLoading && leaderboard.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">در حال دریافت رتبه‌های سرور...</div>
              ) : (
                leaderboard.map((entry, idx) => {
                  const isMe = entry.name.toLowerCase() === player.name.toLowerCase();
                  return (
                    <div
                      key={`${entry.name}-${idx}`}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
                        isMe
                          ? 'bg-violet-600/25 border-violet-400'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black tabular-nums ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-950'
                              : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <UserAvatar
                          avatarId={isMe ? player.equippedAvatar : entry.avatarId}
                          size={34}
                        />
                        <div>
                          <div className="text-sm font-bold text-white flex items-center gap-1.5">
                            <span>{entry.name}</span>
                            {isMe && <span className="text-[11px] text-violet-300">(شما)</span>}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            Level {entry.level} · {entry.wins} برد از {entry.gamesPlayed} بازی
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-amber-300 font-bold text-sm tabular-nums">
                        <Crown className="w-3.5 h-3.5" />
                        <span>{entry.score.toLocaleString('en-US')}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {onOpenTournaments && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTournaments();
                }}
                className="mt-4 w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                <span>ورود به تورنمنت‌های هفتگی و جوایز سکه و الماس</span>
              </button>
            )}
          </div>
        )}

        {modal === 'friends-play' && (
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5 text-violet-400">
              <Users className="w-6 h-6" />
              <h2 className="text-xl font-extrabold text-white">اتاق‌های آنلاین با دوستان</h2>
            </div>

            {(roomsError || socketError) && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs text-rose-200">
                {roomsError || socketError}
              </div>
            )}

            {activeRoomCode ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#1a1533] border border-violet-500/40">
                  <div>
                    <div className="text-[11px] text-violet-200 flex items-center gap-1.5">
                      <span>
                        اتاق {activeRoom?.gameTitle || '...'} · میزبان: {activeRoom?.hostName || player.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                          socketStatus === 'connected'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {socketStatus === 'connected' ? 'آنلاین' : 'در حال اتصال'}
                      </span>
                    </div>
                    <div dir="ltr" className="text-lg font-display font-extrabold tracking-widest text-white">
                      {activeRoomCode}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(activeRoomCode)}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'کپی شد' : 'کد'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyLink(activeRoomCode)}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <span>{copiedLink ? 'لینک کپی شد' : 'لینک دعوت'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        saveActiveVoiceHandoffRoom(null);
                        setActiveRoomCode(null);
                      }}
                      className="px-2.5 py-2 rounded-xl bg-white/10 text-slate-200 text-[11px] font-bold cursor-pointer"
                    >
                      خروج
                    </button>
                  </div>
                </div>

                {/* Room Players with online & ready indicators */}
                {activeRoom && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeRoom.players.map((p) => {
                      const online = activeRoom.onlinePlayers?.includes(p);
                      const ready = activeRoom.readyPlayers?.includes(p);
                      const pAvatar =
                        activeRoom.playerAvatars?.[p] ||
                        (p === player.name ? player.equippedAvatar : 'classic-neon');
                      return (
                        <span
                          key={p}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${
                            online
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                              : 'bg-white/5 border-white/15 text-slate-300'
                          }`}
                        >
                          <UserAvatar avatarId={pAvatar} size={20} />
                          <span>{p}</span>
                          {ready && <span className="text-[10px] text-emerald-300">✓ آماده</span>}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Live Text, Sticker & Voice Chat */}
                <LobbyChatPanel
                  compact
                  messages={activeRoom?.messages || []}
                  playerName={player.name}
                  equippedAvatarId={player.equippedAvatar}
                  ownedStickerPacks={player.ownedStickerPacks}
                  playerAvatars={activeRoom?.playerAvatars}
                  voicePeers={activeRoom?.voicePeers}
                  voice={voice}
                  onSendChat={(text) => {
                    sendEvent('room:chat', { text, avatarId: player.equippedAvatar });
                    onMissionEvent?.({ type: 'lobby_chat_sent' });
                  }}
                  onSendSticker={(stickerId) => {
                    sendEvent('room:chat', { stickerId, avatarId: player.equippedAvatar });
                    onMissionEvent?.({ type: 'sticker_sent' });
                  }}
                  onOpenStickerShop={
                    onOpenShopTab ? () => onOpenShopTab('stickers') : undefined
                  }
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => sendEvent('room:ready')}
                    className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                  >
                    {activeRoom?.readyPlayers?.includes(player.name) ? 'لغو آمادگی' : 'آماده هستم'}
                  </button>
                  {onLaunchRoomGame && activeRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        sendEvent('room:start');
                        onClose();
                        onLaunchRoomGame(activeRoom.gameId as GameId, activeRoom.code);
                      }}
                      className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-slate-950" />
                      <span>شروع بازی آنلاین با هم ({activeRoom.gameTitle})</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Create New Room */}
                <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-2">
                  <div className="text-xs font-bold text-slate-200">ساخت اتاق آنلاین چندنفره:</div>
                  <div className="flex gap-2">
                    <select
                      aria-label="انتخاب بازی برای اتاق"
                      value={selectedGameId}
                      onChange={(e) => setSelectedGameId(e.target.value as GameId)}
                      className="flex-1 h-10 px-2.5 rounded-xl bg-[#090713] border border-white/15 text-xs text-white focus:outline-none"
                    >
                      {MULTIPLAYER_GAMES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={roomsLoading}
                      onClick={handleCreateRoom}
                      className="px-4 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      ساخت اتاق
                    </button>
                  </div>
                </div>

                {/* Join by Code */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="PZ-2026"
                    className="flex-1 h-10 px-3 rounded-xl bg-[#090713] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinRoom(joinCodeInput)}
                    className="px-4 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    ورود با کد
                  </button>
                </div>

                {/* Active Public Rooms */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>اتاق‌های فعال روی سرور:</span>
                    <button
                      type="button"
                      onClick={loadRooms}
                      className="text-violet-300 hover:text-violet-200 cursor-pointer"
                    >
                      بروزرسانی
                    </button>
                  </div>
                  {rooms.slice(0, 4).map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-white/5 border border-white/10"
                    >
                      <div>
                        <div className="text-xs font-extrabold text-white">
                          {r.gameTitle} · <span dir="ltr">{r.code}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          میزبان: {r.hostName} ({r.players.length} بازیکن)
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJoinRoom(r.code)}
                        className="px-3 py-1.5 rounded-xl bg-violet-600/80 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                      >
                        عضویت
                      </button>
                    </div>
                  ))}
                </div>

                {/* Quick Friends Invite */}
                <div className="space-y-2 pt-1 border-t border-white/10">
                  {player.friends.slice(0, 2).map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between px-3 py-2 rounded-2xl bg-white/5 border border-white/10"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{f.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {f.status} · {f.favoriteGame}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={f.invited}
                        onClick={() => onInviteFriend(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          f.invited
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-white/10 hover:bg-violet-600 text-white'
                        }`}
                      >
                        {f.invited ? 'دعوت شد' : 'دعوت'}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {modal === 'settings' && (() => {
          const effectiveSfx = player.soundEnabled ? player.sfxVolume : 0;
          const effectiveMusic = player.musicEnabled ? player.musicVolume : 0;

          return (
          <div>
            <div className="flex items-center gap-2.5 text-slate-300 mb-4">
              <Settings className="w-6 h-6 text-violet-400" />
              <h2 className="text-xl font-extrabold text-white">تنظیمات</h2>
            </div>
            <div className="space-y-3">
              {/* Sound Effects Volume Control */}
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {effectiveSfx > 0 ? (
                      <Volume2 className="w-5 h-5 text-violet-400 shrink-0" />
                    ) : (
                      <VolumeX className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <label
                      htmlFor="settings-sfx-volume"
                      className="text-sm font-bold text-white cursor-pointer"
                    >
                      افکت‌های صوتی
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      dir="ltr"
                      data-testid="sfx-volume-value"
                      className="text-xs font-black text-violet-200 tabular-nums min-w-[36px] text-center"
                    >
                      {effectiveSfx}%
                    </span>
                    <button
                      type="button"
                      onClick={() => soundFx.previewSfx()}
                      disabled={effectiveSfx === 0}
                      aria-label="تست صدای افکت‌ها"
                      className="px-2 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-40 border border-violet-400/35 text-violet-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      تست صدا
                    </button>
                    <button
                      type="button"
                      onClick={onToggleSound}
                      aria-label={player.soundEnabled ? 'قطع افکت‌های صوتی' : 'روشن کردن افکت‌های صوتی'}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                        player.soundEnabled
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {player.soundEnabled ? 'روشن' : 'خاموش'}
                    </button>
                  </div>
                </div>

                <div dir="ltr" className="flex items-center gap-2">
                  <input
                    id="settings-sfx-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={effectiveSfx}
                    aria-label="اسلایدر بلندی صدای افکت‌های صوتی"
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      onUpdateAudioSettings?.({ sfxVolume: next });
                    }}
                    className="w-full h-2 rounded-lg bg-white/15 accent-violet-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Music Volume & Background Ambient Track Selector */}
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Music
                      className={`w-5 h-5 shrink-0 ${
                        effectiveMusic > 0 ? 'text-cyan-400' : 'text-slate-400'
                      }`}
                    />
                    <label
                      htmlFor="settings-music-volume"
                      className="text-sm font-bold text-white cursor-pointer"
                    >
                      موسیقی و پس‌زمینه
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      dir="ltr"
                      data-testid="music-volume-value"
                      className="text-xs font-black text-cyan-200 tabular-nums min-w-[36px] text-center"
                    >
                      {effectiveMusic}%
                    </span>
                    <button
                      type="button"
                      onClick={() => soundFx.previewMusic(player.ambientTrack)}
                      disabled={effectiveMusic === 0}
                      aria-label="تست صدای موسیقی"
                      className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      تست موزیک
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAudioSettings?.({ musicEnabled: !player.musicEnabled })
                      }
                      aria-label={player.musicEnabled ? 'قطع صدای موسیقی' : 'روشن کردن صدای موسیقی'}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                        player.musicEnabled
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {player.musicEnabled ? 'روشن' : 'خاموش'}
                    </button>
                  </div>
                </div>

                <div dir="ltr" className="flex items-center gap-2">
                  <input
                    id="settings-music-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={effectiveMusic}
                    aria-label="اسلایدر بلندی صدای موسیقی"
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      onUpdateAudioSettings?.({ musicVolume: next });
                    }}
                    className="w-full h-2 rounded-lg bg-white/15 accent-cyan-400 cursor-pointer"
                  />
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-cyan-200">
                      آهنگ پس‌زمینه ({AMBIENT_MUSIC_TRACKS.length - 1} قطعه)
                    </span>
                    {player.ambientTrack !== 'off' && (
                      <span
                        data-testid="active-ambient-track"
                        className="text-[11px] font-bold text-emerald-300"
                      >
                        {effectiveMusic > 0
                          ? `در حال پخش: ${
                              AMBIENT_MUSIC_TRACKS.find((t) => t.id === player.ambientTrack)?.label
                            }`
                          : 'صدای موسیقی خاموش است'}
                      </span>
                    )}
                  </div>

                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                    role="group"
                    aria-label="آهنگ‌های پس‌زمینه محیطی"
                  >
                    {AMBIENT_MUSIC_TRACKS.map((track) => {
                      const selected = player.ambientTrack === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            if (track.id === 'off') {
                              onUpdateAudioSettings?.({ ambientTrack: 'off' });
                              return;
                            }
                            onUpdateAudioSettings?.({
                              ambientTrack: track.id,
                              musicEnabled: true,
                            });
                            soundFx.resumeAmbientOnGesture();
                          }}
                          className={`flex flex-col items-start text-right px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-cyan-500/18 border-cyan-400/60 text-white'
                              : 'bg-[#090713]/80 border-white/10 hover:border-cyan-400/35 text-slate-200'
                          }`}
                        >
                          <div className="w-full flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold">{track.label}</span>
                            <span
                              className={`text-[10px] font-bold ${
                                selected ? 'text-cyan-200' : 'text-slate-400'
                              }`}
                            >
                              {track.bpmLabel}
                            </span>
                          </div>
                          <span className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                            {track.mood}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Custom UI, Win & Loss Sound Effect Presets */}
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>پیش‌تنظیم افکت‌های صوتی</span>
                  </div>
                  {effectiveSfx === 0 && (
                    <span className="text-[11px] text-slate-400">صدای افکت‌ها خاموش است</span>
                  )}
                </div>

                {/* UI Click Sound Preset */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-violet-300">
                      صدای کلیک و رابط کاربری
                    </span>
                    <button
                      type="button"
                      disabled={effectiveSfx === 0 || player.uiSoundEffect === 'silent'}
                      onClick={() => soundFx.previewUiEffect(player.uiSoundEffect)}
                      aria-label="تست صدای کلیک"
                      className="px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-40 border border-violet-400/35 text-violet-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      تست کلیک
                    </button>
                  </div>
                  <div
                    className="grid grid-cols-2 sm:grid-cols-3 gap-1.5"
                    role="group"
                    aria-label="انتخاب افکت صدای کلیک"
                  >
                    {UI_SOUND_PRESETS.map((preset) => {
                      const active = player.uiSoundEffect === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onUpdateAudioSettings?.({ uiSoundEffect: preset.id });
                            if (effectiveSfx > 0 && preset.id !== 'silent') {
                              soundFx.previewUiEffect(preset.id);
                            }
                          }}
                          title={preset.description}
                          className={`px-2.5 py-2 rounded-xl border text-right transition-colors cursor-pointer ${
                            active
                              ? 'bg-violet-500/25 border-violet-400/65 text-white'
                              : 'bg-[#090713]/80 border-white/10 hover:border-violet-400/35 text-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold truncate">{preset.label}</div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {preset.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Win Sound Effect */}
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="settings-win-sound"
                      className="text-xs font-bold text-emerald-300"
                    >
                      صدای برد (پیروزی) · {WIN_SOUND_PRESETS.length} مدل
                    </label>
                    <button
                      type="button"
                      disabled={effectiveSfx === 0 || player.winSoundEffect === 'silent'}
                      onClick={() => soundFx.previewWinEffect(player.winSoundEffect)}
                      aria-label="تست صدای برد"
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      تست صدای برد
                    </button>
                  </div>
                  <select
                    id="settings-win-sound"
                    aria-label="انتخاب افکت صوتی برد"
                    value={player.winSoundEffect}
                    onChange={(e) => {
                      const next = e.target.value as WinSoundEffectId;
                      onUpdateAudioSettings?.({ winSoundEffect: next });
                      if (effectiveSfx > 0 && next !== 'silent') {
                        soundFx.previewWinEffect(next);
                      }
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-[#090713] border border-white/15 focus:border-emerald-400 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    {WIN_SOUND_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label} — {preset.description}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Lose Sound Effect */}
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="settings-lose-sound"
                      className="text-xs font-bold text-rose-300"
                    >
                      صدای باخت (شکست) · {LOSE_SOUND_PRESETS.length} مدل
                    </label>
                    <button
                      type="button"
                      disabled={effectiveSfx === 0 || player.loseSoundEffect === 'silent'}
                      onClick={() => soundFx.previewLoseEffect(player.loseSoundEffect)}
                      aria-label="تست صدای باخت"
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-40 border border-rose-400/35 text-rose-200 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      تست صدای باخت
                    </button>
                  </div>
                  <select
                    id="settings-lose-sound"
                    aria-label="انتخاب افکت صوتی باخت"
                    value={player.loseSoundEffect}
                    onChange={(e) => {
                      const next = e.target.value as LoseSoundEffectId;
                      onUpdateAudioSettings?.({ loseSoundEffect: next });
                      if (effectiveSfx > 0 && next !== 'silent') {
                        soundFx.previewLoseEffect(next);
                      }
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-[#090713] border border-white/15 focus:border-rose-400 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    {LOSE_SOUND_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label} — {preset.description}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleAnimations}
                className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-400/40 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-violet-400" />
                  <span className="text-sm font-bold text-white">انیمیشن‌های رابط کاربری</span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    player.animationsEnabled
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {player.animationsEnabled ? 'روشن' : 'خاموش'}
                </span>
              </button>

              <div className="pt-2 border-t border-white/10">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-sm font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>بازنشانی پیشرفت و امتیازها</span>
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                    >
                      تایید بازنشانی
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-2.5 rounded-xl bg-white/10 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      انصراف
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          );
        })()}

        {modal === 'shop' && (
          <CosmeticsShop
            player={player}
            initialTab={shopInitialTab}
            onBuyOrEquipAvatar={onBuyOrEquipAvatar}
            onBuyStickerPack={onBuyStickerPack}
            onExchangeGems={onExchangeGems}
          />
        )}

        {modal === 'guides' && (
          <GamesGuideSection
            compact
            onPlayGame={(game) => {
              onClose();
              onLaunchRoomGame?.(game.id);
            }}
          />
        )}

        {modal === 'notifications' && (
          <div>
            <div className="flex items-center justify-between mb-4 pl-10">
              <h2 className="text-xl font-extrabold text-white">اعلان‌ها</h2>
              <button
                type="button"
                onClick={onMarkNotificationsRead}
                className="text-xs text-violet-300 hover:text-violet-200 font-semibold cursor-pointer"
              >
                همه خوانده شد
              </button>
            </div>
            <div className="space-y-2.5">
              {player.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-2xl border ${
                    n.read
                      ? 'bg-white/5 border-white/10 opacity-75'
                      : 'bg-violet-600/15 border-violet-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{n.title}</span>
                    <span className="text-[11px] text-slate-400">{n.time}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

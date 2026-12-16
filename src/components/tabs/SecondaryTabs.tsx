import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Crown,
  Flame,
  Gamepad2,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Smile,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CATEGORY_FILTERS,
  GAMES_CATALOG,
  type GameCategory,
  type GameId,
  type GameMeta,
} from '../../data/gamesCatalog';
import {
  getAvatarMeta,
  getOwnedAvatarList,
  getOwnedStickerPackList,
  type AvatarId,
} from '../../logic/cosmeticsCatalog';
import {
  ensureCurrentDayMissions,
  getClaimableMissionsCount,
  getMissionStatusList,
  type MissionEvent,
} from '../../logic/dailyMissions';
import type { PlayerState } from '../../logic/playerProgress';
import {
  createLiveRoom,
  fetchLiveRooms,
  joinLiveRoom,
  type LiveGameRoom,
} from '../../services/liveApi';
import { useRoomSocket } from '../../services/roomSocket';
import { buildInviteShareUrl } from '../../services/apiBase';
import { useLobbyVoice } from '../../services/useLobbyVoice';
import { GameCard } from '../GameCard';
import { saveActiveVoiceHandoffRoom } from '../../logic/lobbyVoiceUtils';
import { LobbyChatPanel } from '../LobbyChatPanel';
import { UserAvatar } from '../artwork/UserAvatar';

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

export const GamesCatalogTab: React.FC<{
  onSelectGame: (game: GameMeta) => void;
  onOpenGuides?: () => void;
}> = ({ onSelectGame, onOpenGuides }) => {
  const [category, setCategory] = useState<GameCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = GAMES_CATALOG.filter((g) => {
    const matchesCat = category === 'all' || g.category === category;
    const q = query.trim();
    const matchesSearch =
      !q || g.title.includes(q) || g.subtitle.includes(q) || g.categoryLabel.includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-violet-400" />
            <span>همه بازی‌ها</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            بازی دلخواه خود را انتخاب کنید و سکه و امتیاز بگیرید.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {onOpenGuides && (
            <button
              type="button"
              onClick={onOpenGuides}
              className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>راهنمای بازی‌ها</span>
            </button>
          )}
          <label className="relative block flex-1 sm:w-64">
            <span className="sr-only">جستجوی بازی</span>
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی بازی..."
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#120e24] border border-white/10 focus:border-violet-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </label>
        </div>
      </div>

      {/* Category segmented filter tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORY_FILTERS.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(124,58,237,0.45)]'
                  : 'bg-[#120e24] text-slate-300 border border-white/10 hover:border-violet-400/40'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#110e1f] border border-white/10 p-8 text-center">
          <p className="text-sm text-slate-300">هیچ بازی با این جستجو پیدا نشد.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setQuery('');
            }}
            className="mt-3 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
          >
            نمایش همه بازی‌ها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {filtered.map((game) => (
            <GameCard key={game.id} game={game} onSelect={onSelectGame} />
          ))}
        </div>
      )}
    </div>
  );
};

export const StatsTab: React.FC<{ player: PlayerState }> = ({ player }) => {
  const entries = GAMES_CATALOG.map((g) => ({
    game: g,
    stat: player.stats[g.id],
  }));

  const totalPlayed = entries.reduce((sum, e) => sum + e.stat.played, 0);
  const totalWins = entries.reduce((sum, e) => sum + e.stat.wins, 0);
  const winRate = totalPlayed > 0 ? Math.round((totalWins / totalPlayed) * 100) : 0;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
        <Trophy className="w-5 h-5 text-amber-400" />
        <span>آمار و رکوردها</span>
      </h2>

      {/* Summary KPIs */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 text-center">
          <div className="text-xs text-slate-400">کل بازی‌ها</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-white tabular-nums">
            {totalPlayed}
          </div>
        </div>
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 text-center">
          <div className="text-xs text-slate-400">بردهای کل</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-emerald-400 tabular-nums">
            {totalWins}
          </div>
        </div>
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 text-center">
          <div className="text-xs text-slate-400">نرخ پیروزی</div>
          <div className="mt-1 text-xl sm:text-2xl font-black text-violet-300 tabular-nums">
            {winRate}%
          </div>
        </div>
      </div>

      {/* Per-game breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {entries.map(({ game, stat }) => {
          const rate = stat.played > 0 ? Math.round((stat.wins / stat.played) * 100) : 0;
          return (
            <div
              key={game.id}
              className="rounded-2xl bg-[#120e24] border border-white/10 p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-extrabold text-white">{game.title}</div>
                <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {stat.played} بازی · {stat.wins} برد ({rate}%)
                </div>
              </div>
              <div className="text-left">
                <div className="text-[11px] text-slate-400">بهترین رکورد</div>
                <div className="text-sm font-black text-amber-300 tabular-nums">
                  {stat.bestScore.toLocaleString('en-US')}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const FriendsTab: React.FC<{
  player: PlayerState;
  onInviteFriend: (friendId: string) => void;
  onAddFriend: (name: string) => void;
  onLaunchRoomGame?: (gameId: GameId, roomCode?: string) => void;
  onOpenStickerShop?: () => void;
  onMissionEvent?: (event: MissionEvent) => void;
}> = ({
  player,
  onInviteFriend,
  onAddFriend,
  onLaunchRoomGame,
  onOpenStickerShop,
  onMissionEvent,
}) => {
  const [newFriendName, setNewFriendName] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [rooms, setRooms] = useState<LiveGameRoom[]>([]);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [selectedGameId, setSelectedGameId] = useState<GameId>('chess');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    room: activeRoom,
    status: socketStatus,
    socketError,
    sendEvent,
    registerVoiceListeners,
  } = useRoomSocket(activeRoomCode, player.name);

  const voice = useLobbyVoice({
    roomCode: activeRoomCode,
    playerName: player.name,
    equippedAvatarId: player.equippedAvatar,
    voicePeers: activeRoom?.voicePeers,
    socketStatus,
    sendEvent,
    registerVoiceListeners,
    onVoiceSent: () => onMissionEvent?.({ type: 'lobby_chat_sent' }),
  });

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchLiveRooms();
      setRooms(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در دریافت لیست لابی‌ها');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    if (activeRoom?.status === 'playing' && onLaunchRoomGame) {
      onLaunchRoomGame(activeRoom.gameId as GameId, activeRoom.code);
    }
  }, [activeRoom?.status, activeRoom?.gameId, activeRoom?.code, onLaunchRoomGame]);

  const handleSubmitFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFriendName.trim();
    if (!trimmed) return;
    onAddFriend(trimmed);
    setNewFriendName('');
  };

  const handleCreateRoom = async () => {
    const meta = MULTIPLAYER_GAMES.find((g) => g.id === selectedGameId) || MULTIPLAYER_GAMES[0];
    setLoading(true);
    setErrorMsg(null);
    try {
      const created = await createLiveRoom({
        gameId: meta.id,
        gameTitle: meta.title,
        hostName: player.name,
        avatarId: player.equippedAvatar,
      });
      setActiveRoomCode(created.code);
      setRooms((prev) => [created, ...prev.filter((r) => r.code !== created.code)]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در ساخت اتاق');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (code: string) => {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const joined = await joinLiveRoom(cleaned, player.name, player.equippedAvatar);
      setActiveRoomCode(joined.code);
      setJoinCodeInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'اتاق با این کد پیدا نشد');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-violet-400" />
          <span>دوستان و لابی آنلاین</span>
        </h2>
        <button
          type="button"
          onClick={loadRooms}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>بروزرسانی</span>
        </button>
      </div>

      {(errorMsg || socketError) && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs text-rose-200">
          {errorMsg || socketError}
        </div>
      )}

      {/* Live Room Lobby / Active Room */}
      {activeRoomCode ? (
        <div className="rounded-2xl bg-gradient-to-l from-[#1a1333] to-[#110d22] border border-violet-500/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-violet-200 font-semibold flex items-center gap-2">
                <span>
                  لابی فعال {activeRoom?.gameTitle || '...'} · میزبان: {activeRoom?.hostName || player.name}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] ${
                    socketStatus === 'connected'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {socketStatus === 'connected' ? 'متصل آنلاین' : 'در حال اتصال...'}
                </span>
              </div>
              <div dir="ltr" className="text-xl font-display font-black tracking-widest text-white mt-0.5">
                {activeRoomCode}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeRoomCode).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'کپی شد' : 'کپی کد'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const link = buildInviteShareUrl(activeRoomCode);
                  navigator.clipboard?.writeText(link).catch(() => {});
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                {copiedLink ? 'لینک کپی شد' : 'لینک دعوت'}
              </button>
              <button
                type="button"
                onClick={() => sendEvent('room:ready')}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
              >
                {activeRoom?.readyPlayers?.includes(player.name) ? 'لغو آمادگی' : 'آماده هستم'}
              </button>
              {onLaunchRoomGame && activeRoom && (
                <button
                  type="button"
                  onClick={() => {
                    sendEvent('room:start');
                    onLaunchRoomGame(activeRoom.gameId as GameId, activeRoom.code);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  <span>شروع بازی آنلاین با هم</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  saveActiveVoiceHandoffRoom(null);
                  setActiveRoomCode(null);
                }}
                className="px-3 py-2 rounded-xl bg-white/10 text-slate-200 text-xs font-bold cursor-pointer"
              >
                خروج
              </button>
            </div>
          </div>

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
                    {ready && <span className="text-[10px] text-emerald-300">✓</span>}
                  </span>
                );
              })}
            </div>
          )}

          <LobbyChatPanel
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
            onOpenStickerShop={onOpenStickerShop}
          />
        </div>
      ) : (
        <div className="rounded-2xl bg-gradient-to-l from-[#1a1333] to-[#110d22] border border-violet-500/30 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex gap-2">
              <select
                aria-label="بازی اتاق جدید"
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
                onClick={handleCreateRoom}
                className="inline-flex items-center gap-1 px-3.5 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>ساخت لابی</span>
              </button>
            </div>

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
                className="px-4 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ورود با کد
              </button>
            </div>
          </div>

          {rooms.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {rooms.slice(0, 4).map((r) => (
                <div
                  key={r.code}
                  className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      {r.gameTitle} · <span dir="ltr">{r.code}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {r.hostName} ({r.players.length} بازیکن)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleJoinRoom(r.code)}
                    className="px-3 py-1.5 rounded-lg bg-violet-600/80 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                  >
                    عضویت
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add friend form */}
      <form onSubmit={handleSubmitFriend} className="flex gap-2">
        <label className="sr-only" htmlFor="add-friend-input">نام کاربری دوست</label>
        <input
          id="add-friend-input"
          type="text"
          value={newFriendName}
          onChange={(e) => setNewFriendName(e.target.value)}
          placeholder="افزودن دوست با نام..."
          className="flex-1 h-11 px-3.5 rounded-xl bg-[#120e24] border border-white/10 focus:border-violet-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 h-11 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>افزودن</span>
        </button>
      </form>

      {/* Friends list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {player.friends.map((friend) => (
          <div
            key={friend.id}
            className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-violet-600/25 border border-violet-400/40 flex items-center justify-center text-sm font-extrabold text-violet-200">
                {friend.name.slice(0, 1)}
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <span>{friend.name}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">Lv.{friend.level}</span>
                </div>
                <div className="text-xs text-slate-400">
                  {friend.status} · علاقه‌مند به {friend.favoriteGame}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={friend.invited}
              onClick={() => onInviteFriend(friend.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                friend.invited
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/10 hover:bg-violet-600 text-white transition-colors'
              }`}
            >
              {friend.invited ? 'دعوت ارسال شد' : 'دعوت به بازی'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProfileTab: React.FC<{
  player: PlayerState;
  onUpdateName: (name: string) => void;
  onOpenSettings: () => void;
  onEquipAvatar?: (avatarId: AvatarId) => void;
  onOpenShopTab?: (tab: 'avatars' | 'stickers') => void;
  onOpenMissions?: () => void;
}> = ({
  player,
  onUpdateName,
  onOpenSettings,
  onEquipAvatar,
  onOpenShopTab,
  onOpenMissions,
}) => {
  const [nameInput, setNameInput] = useState(player.name);
  const [savedNotice, setSavedNotice] = useState(false);

  const xpPercent = Math.min(100, Math.round((player.xp / player.xpToNext) * 100));
  const totalWins = Object.values(player.stats).reduce((sum, s) => sum + s.wins, 0);
  const ownedAvatars = getOwnedAvatarList(player.ownedAvatars);
  const ownedStickerPacks = getOwnedStickerPackList(player.ownedStickerPacks);
  const missionsState = ensureCurrentDayMissions(player.missions);
  const missionList = getMissionStatusList(missionsState);
  const completedMissions = missionList.filter((m) => m.completed).length;
  const claimableMissions = getClaimableMissionsCount(missionsState);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    onUpdateName(cleaned);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-[#191233] to-[#0f0c1d] border border-violet-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <UserAvatar avatarId={player.equippedAvatar} size={68} />
          <div>
            <h2 className="text-xl font-black text-white">{player.name}</h2>
            <div className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet-600/25 border border-violet-400/40 text-xs font-bold text-violet-200 tabular-nums">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>Level {player.level}</span>
            </div>
            <div className="mt-2.5 w-48 sm:w-64">
              <div className="flex justify-between text-[11px] text-slate-300 mb-1 tabular-nums">
                <span>تجربه (XP)</span>
                <span>
                  {player.xp} / {player.xpToNext}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {onOpenShopTab && (
            <button
              type="button"
              onClick={() => onOpenShopTab('avatars')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>فروشگاه آواتار و استیکر</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
          >
            تنظیمات حساب
          </button>
        </div>
      </div>

      {/* Owned Avatars Quick Wardrobe & Sticker Packs Summary */}
      <div className="rounded-2xl bg-[#120e24] border border-white/10 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-extrabold text-white">کمد آواتار و استیکرهای چت</div>
            <div className="text-xs text-slate-400">
              {ownedAvatars.length.toLocaleString('fa-IR')} آواتار باز شده ·{' '}
              {ownedStickerPacks.length.toLocaleString('fa-IR')} پک استیکر فعال
            </div>
          </div>
          {onOpenShopTab && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenShopTab('avatars')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-violet-600 text-xs font-bold text-white cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>خرید آواتار</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenShopTab('stickers')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-bold text-amber-200 cursor-pointer"
              >
                <Smile className="w-3.5 h-3.5" />
                <span>پک استیکرها</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {ownedAvatars.map((avId) => {
            const meta = getAvatarMeta(avId);
            const active = player.equippedAvatar === avId;
            return (
              <button
                key={avId}
                type="button"
                onClick={() => onEquipAvatar?.(avId)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-violet-600/25 border-violet-400 text-white'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <UserAvatar avatarId={avId} size={28} />
                <span>{meta.title}</span>
                {active && <span className="text-[11px] text-emerald-300">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Missions Progress Summary */}
      {onOpenMissions && (
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-extrabold text-white">ماموریت‌ها و چالش‌های روزانه</div>
            <div className="text-xs text-slate-400 tabular-nums mt-0.5">
              {completedMissions.toLocaleString('fa-IR')} از {missionList.length.toLocaleString('fa-IR')} ماموریت امروز تکمیل‌شده
              {claimableMissions > 0 && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-bold">
                    {claimableMissions.toLocaleString('fa-IR')} جایزه آماده دریافت
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMissions}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>مشاهده ماموریت‌ها</span>
          </button>
        </div>
      )}

      {/* Edit Name */}
      <form onSubmit={handleSave} className="rounded-2xl bg-[#120e24] border border-white/10 p-4 space-y-2.5">
        <label htmlFor="profile-name" className="block text-xs font-bold text-slate-300">
          تغییر نام نمایشی
        </label>
        <div className="flex gap-2">
          <input
            id="profile-name"
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="flex-1 h-10 px-3 rounded-xl bg-[#090712] border border-white/15 focus:border-violet-400 focus:outline-none text-sm text-white"
          />
          <button
            type="submit"
            className="px-4 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
          >
            {savedNotice ? 'ذخیره شد' : 'ذخیره'}
          </button>
        </div>
      </form>

      {/* Achievements */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
          <Award className="w-4 h-4 text-amber-400" />
          <span>نشان‌ها و دستاوردها</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              title: 'قهرمان میدان',
              desc: 'بیش از ۵۰ برد ثبت‌شده',
              unlocked: totalWins >= 50,
              icon: Trophy,
            },
            {
              title: 'وفادار پیاپی',
              desc: 'حداقل ۵ روز ورود متوالی',
              unlocked: player.streakDays >= 5,
              icon: Flame,
            },
            {
              title: 'کلکسیونر سکه',
              desc: 'بیش از ۱۰٬۰۰۰ سکه ذخیره',
              unlocked: player.coins >= 10000,
              icon: Sparkles,
            },
          ].map((ach) => {
            const Icon = ach.icon;
            return (
              <div
                key={ach.title}
                className={`rounded-2xl p-3.5 border ${
                  ach.unlocked
                    ? 'bg-violet-600/15 border-violet-400/40'
                    : 'bg-white/5 border-white/10 opacity-50'
                }`}
              >
                <Icon className="w-5 h-5 text-amber-400 mb-1.5" />
                <div className="text-sm font-bold text-white">{ach.title}</div>
                <div className="text-xs text-slate-400 mt-0.5">{ach.desc}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

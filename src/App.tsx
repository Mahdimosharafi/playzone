import { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, Flame, ShoppingBag, Target, Trophy } from 'lucide-react';
import { GAMES_CATALOG, type GameId, type GameMeta } from './data/gamesCatalog';
import {
  normalizeAmbientMusicTrack,
  normalizeLoseSoundEffect,
  normalizeUiSoundEffect,
  normalizeWinSoundEffect,
} from './logic/audioPresets';
import {
  DEFAULT_AVATAR_ID,
  equipAvatar,
  getOwnedAvatarList,
  getOwnedStickerPackList,
  purchaseAvatar,
  purchaseStickerPack,
  type AvatarId,
  type StickerPackId,
} from './logic/cosmeticsCatalog';
import {
  applyMissionEvent,
  claimBonusChest,
  claimMissionById,
  ensureCurrentDayMissions,
  getClaimableMissionsCount,
  getMissionStatusList,
  type MissionActionTarget,
  type MissionEvent,
} from './logic/dailyMissions';
import {
  applyGameResult,
  claimDailyReward,
  createInitialPlayerState,
  exchangeGemsForCoins,
  grantCurrencyReward,
  markAllNotificationsRead,
  normalizeVolumePercent,
  updateAudioSettings,
  type PlayerState,
} from './logic/playerProgress';
import {
  joinLiveRoom,
  submitServerMatchResult,
  syncServerPlayerAvatar,
} from './services/liveApi';
import { soundFx } from './utils/soundFx';
import { TopHeader } from './components/TopHeader';
import { HeroBanner } from './components/HeroBanner';
import { QuickActionsBar, type QuickActionType } from './components/QuickActionsBar';
import { GameCard } from './components/GameCard';
import { BottomNav, DesktopNavStrip, type NavTab } from './components/BottomNav';
import { HubModals, type ActiveModal } from './components/HubModals';
import type { ShopSectionTab } from './components/CosmeticsShop';
import { TournamentsHub } from './components/TournamentsHub';
import { UserAvatar } from './components/artwork/UserAvatar';
import {
  FriendsTab,
  GamesCatalogTab,
  ProfileTab,
  StatsTab,
} from './components/tabs/SecondaryTabs';
import type { GameOutcome } from './components/games/GameArenaShell';
import { WordGuessGame } from './components/games/WordGuessGame';
import { TriviaGame } from './components/games/TriviaGame';
import { ChessGame } from './components/games/ChessGame';
import { HokmGame } from './components/games/HokmGame';
import { MafiaGame } from './components/games/MafiaGame';
import { TruthDareGame } from './components/games/TruthDareGame';
import { GuessSongGame } from './components/games/GuessSongGame';
import { BackgammonGame } from './components/games/BackgammonGame';
import { LudoGame } from './components/games/LudoGame';
import { PasoorGame } from './components/games/PasoorGame';
import { Connect4Game } from './components/games/Connect4Game';
import { EsmFamilGame } from './components/games/EsmFamilGame';
import { UnoGame } from './components/games/UnoGame';
import { BattleshipGame } from './components/games/BattleshipGame';
import { PantomimeGame } from './components/games/PantomimeGame';
import { SpyGame } from './components/games/SpyGame';
import { OthelloGame } from './components/games/OthelloGame';
import { SnakesLaddersGame } from './components/games/SnakesLaddersGame';
import { ShelemGame } from './components/games/ShelemGame';
import { DominoGame } from './components/games/DominoGame';
import { DotsBoxesGame } from './components/games/DotsBoxesGame';
import { LiveRoomArena } from './components/games/LiveRoomArena';

const STORAGE_KEY = 'playzone_player_v1';

function loadPlayerState(): PlayerState {
  if (typeof window === 'undefined') return createInitialPlayerState();
  const params = new URLSearchParams(window.location.search);
  const queryPlayer = params.get('player')?.trim().slice(0, 24);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const defaults = createInitialPlayerState();
    const parsed = raw ? (JSON.parse(raw) as Partial<PlayerState>) : {};
    const ownedAvatars = getOwnedAvatarList(parsed.ownedAvatars);
    const equippedAvatar =
      parsed.equippedAvatar && ownedAvatars.includes(parsed.equippedAvatar as AvatarId)
        ? parsed.equippedAvatar
        : DEFAULT_AVATAR_ID;
    const soundEnabled = typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : defaults.soundEnabled;
    const sfxVolume = normalizeVolumePercent(parsed.sfxVolume, soundEnabled ? defaults.sfxVolume : 0);
    const musicEnabled = typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : defaults.musicEnabled;
    const musicVolume = normalizeVolumePercent(parsed.musicVolume, musicEnabled ? defaults.musicVolume : 0);
    const winSoundEffect = normalizeWinSoundEffect(parsed.winSoundEffect, defaults.winSoundEffect);
    const loseSoundEffect = normalizeLoseSoundEffect(parsed.loseSoundEffect, defaults.loseSoundEffect);
    const uiSoundEffect = normalizeUiSoundEffect(parsed.uiSoundEffect, defaults.uiSoundEffect);
    const ambientTrack = normalizeAmbientMusicTrack(parsed.ambientTrack, defaults.ambientTrack);
    return {
      ...defaults,
      ...parsed,
      name: queryPlayer || parsed.name || defaults.name,
      soundEnabled,
      sfxVolume,
      musicEnabled,
      musicVolume,
      winSoundEffect,
      loseSoundEffect,
      uiSoundEffect,
      ambientTrack,
      equippedAvatar,
      ownedAvatars,
      ownedStickerPacks: getOwnedStickerPackList(parsed.ownedStickerPacks),
      missions: ensureCurrentDayMissions(parsed.missions),
      stats: { ...defaults.stats, ...(parsed.stats || {}) },
      friends: parsed.friends || defaults.friends,
      notifications: parsed.notifications || defaults.notifications,
    };
  } catch {
    const defaults = createInitialPlayerState();
    return queryPlayer ? { ...defaults, name: queryPlayer } : defaults;
  }
}

export default function App() {
  const [player, setPlayer] = useState<PlayerState>(loadPlayerState);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeGame, setActiveGame] = useState<GameMeta | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return GAMES_CATALOG.find((g) => g.id === 'trivia') || GAMES_CATALOG[0];
      }
    }
    return null;
  });
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [shopInitialTab, setShopInitialTab] = useState<ShopSectionTab>('avatars');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
    } catch {
      // Ignore storage quota errors
    }
    soundFx.setAudioSettings({
      soundEnabled: player.soundEnabled,
      sfxVolume: player.sfxVolume,
      musicEnabled: player.musicEnabled,
      musicVolume: player.musicVolume,
      winSoundEffect: player.winSoundEffect,
      loseSoundEffect: player.loseSoundEffect,
      uiSoundEffect: player.uiSoundEffect,
      ambientTrack: player.ambientTrack,
    });
  }, [player]);

  // Auto-join multiplayer room if ?room=PZ-XXXX invite link is opened + sync initial avatar
  useEffect(() => {
    syncServerPlayerAvatar(player.name, player.equippedAvatar);
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room')?.trim().toUpperCase();
    if (!roomParam) return;
    joinLiveRoom(roomParam, player.name, player.equippedAvatar)
      .then((joined) => {
        const meta = GAMES_CATALOG.find((g) => g.id === joined.gameId) || GAMES_CATALOG[0];
        setActiveRoomCode(joined.code);
        setActiveGame(meta);
      })
      .catch(() => {
        setToast(`اتاق ${roomParam} پیدا نشد.`);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.body.dataset.state = activeGame ? 'playing' : 'hub';
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeGame]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleLaunchGame = (gameIdOrMeta: GameId | GameMeta, roomCode?: string) => {
    soundFx.click();
    const found =
      typeof gameIdOrMeta === 'string'
        ? GAMES_CATALOG.find((g) => g.id === gameIdOrMeta) || GAMES_CATALOG[0]
        : gameIdOrMeta;
    setActiveRoomCode(roomCode || null);
    setActiveGame(found);
  };

  const handleGameComplete = (outcome: GameOutcome) => {
    if (!activeGame) return;
    if (outcome.won) soundFx.playWinEffect();
    else soundFx.playLoseEffect();
    const resultState = applyGameResult(player, activeGame.id, outcome);
    const missionRes = applyMissionEvent(resultState.missions, {
      type: 'game_complete',
      gameId: activeGame.id,
      won: outcome.won,
    });
    const nextState: PlayerState = {
      ...resultState,
      missions: missionRes.nextMissions,
    };
    setPlayer(nextState);
    submitServerMatchResult({
      playerName: nextState.name,
      level: nextState.level,
      gameId: activeGame.id,
      won: outcome.won,
      score: outcome.score,
      totalCoins: nextState.coins,
    })
      .then((res) => {
        if (res.tournamentPointsAdded && res.tournamentPointsAdded > 0) {
          showToast(
            outcome.won
              ? `عالی بود! +${outcome.coinsEarned} سکه و +${res.tournamentPointsAdded} امتیاز تورنمنت هفتگی!`
              : `+${outcome.coinsEarned} سکه و +${res.tournamentPointsAdded} امتیاز تورنمنت دریافت شد.`
          );
        }
      })
      .catch(() => {
        // Non-fatal if offline; local progress still saved
      });
    if (missionRes.newlyCompleted.length > 0) {
      showToast(
        `ماموریت «${missionRes.newlyCompleted[0].title}» تکمیل شد! جایزه سکه و الماس آماده دریافت است.`
      );
    } else {
      showToast(
        outcome.won
          ? `عالی بود! +${outcome.coinsEarned} سکه و +${outcome.xpEarned} تجربه دریافت شد.`
          : `+${outcome.coinsEarned} سکه تجربه دریافت شد.`
      );
    }
  };

  const handleQuickAction = (action: QuickActionType) => {
    soundFx.click();
    setActiveModal(action);
  };

  const handleClaimDaily = () => {
    const res = claimDailyReward(player);
    if (res.coinsGranted > 0) {
      soundFx.success();
      setPlayer(res.nextState);
      showToast(`جایزه روزانه دریافت شد: +${res.coinsGranted} سکه و +${res.gemsGranted} الماس!`);
    }
  };

  const handleExchangeGems = (gems: number, coins: number) => {
    const updated = exchangeGemsForCoins(player, gems, coins);
    if (updated) {
      soundFx.success();
      setPlayer(updated);
    } else {
      soundFx.error();
    }
  };

  const openShop = (tab: ShopSectionTab = 'avatars') => {
    soundFx.click();
    setShopInitialTab(tab);
    setActiveModal('shop');
  };

  const handleBuyOrEquipAvatar = (avatarId: AvatarId): { ok: boolean; message: string } => {
    const owned = getOwnedAvatarList(player.ownedAvatars);
    const alreadyOwned = owned.includes(avatarId);
    const res = purchaseAvatar(player, avatarId);
    if (res.error) {
      soundFx.error();
      return { ok: false, message: res.error };
    }
    soundFx.success();
    setPlayer(res.nextState);
    syncServerPlayerAvatar(res.nextState.name, res.nextState.equippedAvatar);
    const msg = alreadyOwned
      ? `آواتار «${res.item?.title || ''}» انتخاب شد!`
      : `آواتار «${res.item?.title || ''}» خریداری و فعال شد!`;
    showToast(msg);
    return { ok: true, message: msg };
  };

  const handleEquipAvatar = (avatarId: AvatarId) => {
    const res = equipAvatar(player, avatarId);
    if (res.error) {
      soundFx.error();
      showToast(res.error);
      return;
    }
    soundFx.success();
    setPlayer(res.nextState);
    syncServerPlayerAvatar(res.nextState.name, res.nextState.equippedAvatar);
    showToast('آواتار پروفایل تغییر کرد.');
  };

  const handleBuyStickerPack = (packId: StickerPackId): { ok: boolean; message: string } => {
    const res = purchaseStickerPack(player, packId);
    if (res.error) {
      soundFx.error();
      return { ok: false, message: res.error };
    }
    soundFx.success();
    setPlayer(res.nextState);
    const msg = `پک «${res.pack?.title || ''}» برای چت بازی‌های آنلاین باز شد!`;
    showToast(msg);
    return { ok: true, message: msg };
  };

  const handleMissionEvent = (event: MissionEvent) => {
    const preview = applyMissionEvent(player.missions, event);
    setPlayer((prev) => {
      const res = applyMissionEvent(prev.missions, event);
      return { ...prev, missions: res.nextMissions };
    });
    if (preview.newlyCompleted.length > 0) {
      soundFx.success();
      showToast(
        `ماموریت «${preview.newlyCompleted[0].title}» تکمیل شد! جایزه آماده دریافت است.`
      );
    }
  };

  const handleClaimMission = (missionId: string) => {
    const res = claimMissionById(player.missions, missionId);
    if (res.error) {
      soundFx.error();
      showToast(res.error);
      return;
    }
    soundFx.success();
    setPlayer((prev) => ({
      ...grantCurrencyReward(prev, res.coinsGranted, res.gemsGranted),
      missions: res.nextMissions,
    }));
    showToast(
      `جایزه «${res.mission?.title || 'ماموریت'}»: +${res.coinsGranted.toLocaleString('en-US')} سکه و +${res.gemsGranted} الماس!`
    );
  };

  const handleClaimMissionChest = () => {
    const res = claimBonusChest(player.missions);
    if (res.error) {
      soundFx.error();
      showToast(res.error);
      return;
    }
    soundFx.success();
    setPlayer((prev) => ({
      ...grantCurrencyReward(prev, res.coinsGranted, res.gemsGranted),
      missions: res.nextMissions,
    }));
    showToast(
      `صندوق ویژه باز شد! +${res.coinsGranted.toLocaleString('en-US')} سکه و +${res.gemsGranted} الماس دریافت کردید.`
    );
  };

  const handleMissionAction = (action: MissionActionTarget) => {
    setActiveModal(null);
    if (action.kind === 'game') {
      handleLaunchGame(action.gameId);
    } else if (action.kind === 'friends') {
      soundFx.click();
      setActiveTab('friends');
    } else {
      soundFx.click();
      setActiveTab('games');
    }
  };

  const handleInviteFriend = (friendId: string) => {
    soundFx.success();
    setPlayer((prev) => ({
      ...prev,
      friends: prev.friends.map((f) => (f.id === friendId ? { ...f, invited: true } : f)),
    }));
    showToast('دعوت‌نامه بازی ارسال شد!');
  };

  const handleAddFriend = (name: string) => {
    soundFx.success();
    setPlayer((prev) => ({
      ...prev,
      friends: [
        {
          id: `f-${Date.now()}`,
          name,
          level: Math.max(1, prev.level - 2),
          status: 'آنلاین',
          favoriteGame: 'حکم',
        },
        ...prev.friends,
      ],
    }));
    showToast(`${name} به لیست دوستان اضافه شد.`);
  };

  const unreadCount = player.notifications.filter((n) => !n.read).length;
  const currentMissions = ensureCurrentDayMissions(player.missions);
  const missionStatuses = getMissionStatusList(currentMissions);
  const completedMissionsCount = missionStatuses.filter((m) => m.completed).length;
  const claimableMissionsCount = getClaimableMissionsCount(currentMissions);

  const renderActiveGame = () => {
    if (!activeGame) return null;
    const props = {
      game: activeGame,
      onBack: () => {
        soundFx.click();
        setActiveRoomCode(null);
        setActiveGame(null);
      },
      onComplete: handleGameComplete,
    };

    if (activeRoomCode) {
      return (
        <LiveRoomArena
          game={activeGame}
          roomCode={activeRoomCode}
          playerName={player.name}
          equippedAvatarId={player.equippedAvatar}
          ownedStickerPacks={player.ownedStickerPacks}
          onOpenStickerShop={() => openShop('stickers')}
          onMissionEvent={handleMissionEvent}
          onBack={props.onBack}
          onComplete={handleGameComplete}
        />
      );
    }

    switch (activeGame.id) {
      case 'word-guess':
        return <WordGuessGame {...props} />;
      case 'trivia':
        return <TriviaGame {...props} />;
      case 'chess':
        return <ChessGame {...props} />;
      case 'hokm':
        return <HokmGame {...props} />;
      case 'mafia':
        return <MafiaGame {...props} />;
      case 'truth-dare':
        return <TruthDareGame {...props} />;
      case 'guess-song':
        return <GuessSongGame {...props} />;
      case 'backgammon':
        return <BackgammonGame {...props} />;
      case 'ludo':
        return <LudoGame {...props} />;
      case 'pasoor':
        return <PasoorGame {...props} />;
      case 'connect4':
        return <Connect4Game {...props} />;
      case 'esm-famil':
        return <EsmFamilGame {...props} />;
      case 'uno':
        return <UnoGame {...props} />;
      case 'battleship':
        return <BattleshipGame {...props} />;
      case 'pantomime':
        return <PantomimeGame {...props} />;
      case 'spy':
        return <SpyGame {...props} />;
      case 'othello':
        return <OthelloGame {...props} />;
      case 'snakes-ladders':
        return <SnakesLaddersGame {...props} />;
      case 'shelem':
        return <ShelemGame {...props} />;
      case 'domino':
        return <DominoGame {...props} />;
      case 'dots-boxes':
        return <DotsBoxesGame {...props} />;
    }
  };

  return (
    <div className="min-h-screen w-full text-white">
      <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pb-24 lg:pb-28">
        {activeGame ? (
          <main className="pt-3">{renderActiveGame()}</main>
        ) : (
          <>
            <TopHeader
              playerName={player.name}
              level={player.level}
              coins={player.coins}
              gems={player.gems}
              equippedAvatar={player.equippedAvatar}
              unreadNotifications={unreadCount}
              onOpenProfile={() => {
                soundFx.click();
                setActiveTab('profile');
              }}
              onOpenShop={() => openShop('avatars')}
              onOpenNotifications={() => {
                soundFx.click();
                setActiveModal('notifications');
              }}
            />

            <DesktopNavStrip
              activeTab={activeTab}
              onChangeTab={(tab) => {
                soundFx.click();
                setActiveTab(tab);
              }}
            />

            <main className="mt-2.5 space-y-4 sm:space-y-5">
              {activeTab === 'home' && (
                <>
                  <HeroBanner
                    onStartGame={handleLaunchGame}
                    onOpenTournaments={() => {
                      soundFx.click();
                      setActiveTab('tournaments');
                    }}
                    animationsEnabled={player.animationsEnabled}
                  />

                  <QuickActionsBar
                    dailyRewardAvailable={!player.dailyRewardClaimed}
                    onAction={handleQuickAction}
                  />

                  {/* Weekly Tournaments + Daily Missions + Avatars & Stickers Shop + Games Guide */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setActiveTab('tournaments');
                      }}
                      className="w-full text-right rounded-2xl bg-gradient-to-l from-amber-500/20 via-[#191233] to-violet-600/20 border border-amber-400/40 hover:border-amber-300/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/45 flex items-center justify-center text-amber-300 shrink-0">
                          <Trophy className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-white">
                            تورنمنت‌ها و مسابقات هفتگی
                          </div>
                          <div className="text-[11px] text-amber-200/90">
                            ۳ لیگ هفتگی · جایزه تا ۱۵,۰۰۰ سکه و ۱۲۰ الماس
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black whitespace-nowrap">
                        <span>جدول و جوایز</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setActiveModal('missions');
                      }}
                      className="w-full text-right rounded-2xl bg-gradient-to-l from-emerald-500/15 via-[#141129] to-cyan-500/10 border border-emerald-400/40 hover:border-emerald-300/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shrink-0">
                          <Target className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-white">
                            ماموریت‌ها و چالش‌های روزانه
                          </div>
                          <div className="text-[11px] text-emerald-200/90 tabular-nums">
                            {claimableMissionsCount > 0
                              ? `${claimableMissionsCount.toLocaleString('fa-IR')} جایزه سکه و الماس آماده دریافت`
                              : `${completedMissionsCount.toLocaleString('fa-IR')} از ${missionStatuses.length.toLocaleString('fa-IR')} ماموریت امروز`}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-black whitespace-nowrap">
                        <span>{claimableMissionsCount > 0 ? 'دریافت جایزه' : 'مشاهده ماموریت‌ها'}</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openShop('avatars')}
                      className="w-full text-right rounded-2xl bg-[#131024] border border-white/15 hover:border-violet-400/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <UserAvatar avatarId={player.equippedAvatar} size={38} />
                        <div>
                          <div className="text-xs sm:text-sm font-black text-white">
                            فروشگاه آواتار و استیکرهای چت
                          </div>
                          <div className="text-[11px] text-slate-300">
                            ۱۰ آواتار سفارشی و ۱۶ استیکر ویژه اتاق‌های آنلاین
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-black whitespace-nowrap">
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>ورود به فروشگاه</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setActiveModal('guides');
                      }}
                      className="w-full text-right rounded-2xl bg-gradient-to-l from-sky-500/15 via-[#131024] to-indigo-500/15 border border-sky-400/40 hover:border-sky-300/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/45 flex items-center justify-center text-sky-300 shrink-0">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs sm:text-sm font-black text-white">
                            راهنمای بازی‌ها
                          </div>
                          <div className="text-[11px] text-sky-200/90">
                            آموزش کامل قوانین، روش بازی و ترفندهای ۲۱ بازی
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-400 text-slate-950 text-xs font-black whitespace-nowrap">
                        <span>ورود به راهنما</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  </div>

                  {/* Popular Games Section Header */}
                  <section aria-label="بازی‌های محبوب" className="space-y-3">
                    <div className="flex items-center justify-between pt-0.5">
                      <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                        <span>بازی‌های محبوب</span>
                        <Flame className="w-5 h-5 text-violet-400 fill-violet-500/70" />
                      </h2>

                      <button
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setActiveTab('games');
                        }}
                        className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-bold text-violet-400 hover:text-violet-300 cursor-pointer"
                      >
                        <span>مشاهده همه</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>

                    {/* 2-col on mobile (matches screenshot), 4-col on desktop; dir=ltr matches exact reference card order */}
                    <div dir="ltr" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                      {GAMES_CATALOG.map((game) => (
                        <GameCard
                          key={game.id}
                          game={game}
                          onSelect={handleLaunchGame}
                        />
                      ))}
                    </div>
                  </section>
                </>
              )}

              {activeTab === 'games' && (
                <GamesCatalogTab
                  onSelectGame={handleLaunchGame}
                  onOpenGuides={() => {
                    soundFx.click();
                    setActiveModal('guides');
                  }}
                />
              )}

              {activeTab === 'tournaments' && (
                <TournamentsHub
                  player={player}
                  onStartGame={(gid) => handleLaunchGame(gid)}
                  onGrantReward={(coins, gems, label) => {
                    setPlayer((prev) => grantCurrencyReward(prev, coins, gems));
                    showToast(`${label}: +${coins.toLocaleString('en-US')} سکه و +${gems} الماس دریافت شد!`);
                  }}
                />
              )}

              {activeTab === 'stats' && <StatsTab player={player} />}

              {activeTab === 'friends' && (
                <FriendsTab
                  player={player}
                  onInviteFriend={handleInviteFriend}
                  onAddFriend={handleAddFriend}
                  onLaunchRoomGame={handleLaunchGame}
                  onOpenStickerShop={() => openShop('stickers')}
                  onMissionEvent={handleMissionEvent}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileTab
                  player={player}
                  onUpdateName={(name) => {
                    soundFx.success();
                    setPlayer((prev) => ({ ...prev, name }));
                    showToast('نام پروفایل ذخیره شد.');
                  }}
                  onOpenSettings={() => {
                    soundFx.click();
                    setActiveModal('settings');
                  }}
                  onEquipAvatar={handleEquipAvatar}
                  onOpenShopTab={(tab) => openShop(tab)}
                  onOpenMissions={() => {
                    soundFx.click();
                    setActiveModal('missions');
                  }}
                />
              )}
            </main>
          </>
        )}
      </div>

      {!activeGame && (
        <BottomNav
          activeTab={activeTab}
          onChangeTab={(tab) => {
            soundFx.click();
            setActiveTab(tab);
          }}
        />
      )}

      <HubModals
        modal={activeModal}
        shopInitialTab={shopInitialTab}
        player={player}
        onClose={() => setActiveModal(null)}
        onClaimDaily={handleClaimDaily}
        onClaimMission={handleClaimMission}
        onClaimMissionChest={handleClaimMissionChest}
        onMissionAction={handleMissionAction}
        onOpenMissionsModal={() => {
          soundFx.click();
          setActiveModal('missions');
        }}
        onMissionEvent={handleMissionEvent}
        onExchangeGems={handleExchangeGems}
        onBuyOrEquipAvatar={handleBuyOrEquipAvatar}
        onBuyStickerPack={handleBuyStickerPack}
        onOpenShopTab={(tab) => openShop(tab)}
        onToggleSound={() =>
          setPlayer((prev) =>
            updateAudioSettings(prev, { soundEnabled: !prev.soundEnabled })
          )
        }
        onUpdateAudioSettings={(patch) =>
          setPlayer((prev) => updateAudioSettings(prev, patch))
        }
        onToggleAnimations={() =>
          setPlayer((prev) => ({
            ...prev,
            animationsEnabled: !prev.animationsEnabled,
          }))
        }
        onResetProgress={() => {
          const fresh = createInitialPlayerState();
          setPlayer(fresh);
          syncServerPlayerAvatar(fresh.name, fresh.equippedAvatar);
          showToast('پیشرفت بازی‌ها به حالت اولیه بازگشت.');
        }}
        onMarkNotificationsRead={() =>
          setPlayer((prev) => markAllNotificationsRead(prev))
        }
        onInviteFriend={handleInviteFriend}
        onLaunchRoomGame={handleLaunchGame}
        onOpenTournaments={() => {
          soundFx.click();
          setActiveTab('tournaments');
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-violet-600/95 border border-violet-300/40 shadow-[0_10px_30px_rgba(124,58,237,0.5)] text-xs sm:text-sm font-bold text-white whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

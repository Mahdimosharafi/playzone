import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flame,
  Gem,
  Medal,
  Play,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { GAMES_CATALOG, type GameId } from '../data/gamesCatalog';
import type { PlayerState } from '../logic/playerProgress';
import type { EnrichedTournamentView, TournamentId } from '../logic/tournamentEngine';
import {
  claimWeeklyTournamentReward,
  fetchWeeklyTournaments,
  joinWeeklyTournament,
  type TournamentOverviewResponse,
} from '../services/liveApi';
import { soundFx } from '../utils/soundFx';

interface TournamentsHubProps {
  player: PlayerState;
  onStartGame: (gameId: GameId) => void;
  onGrantReward: (coins: number, gems: number, label: string) => void;
}

const ACCENT_STYLES: Record<
  'amber' | 'cyan' | 'fuchsia',
  {
    borderActive: string;
    bgActive: string;
    badgeBg: string;
    iconColor: string;
  }
> = {
  amber: {
    borderActive: 'border-amber-400/75 shadow-[0_0_24px_rgba(245,158,11,0.25)]',
    bgActive: 'bg-gradient-to-br from-amber-500/20 via-[#17122b] to-[#120e24]',
    badgeBg: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    iconColor: 'text-amber-400',
  },
  cyan: {
    borderActive: 'border-cyan-400/75 shadow-[0_0_24px_rgba(34,211,238,0.22)]',
    bgActive: 'bg-gradient-to-br from-cyan-500/20 via-[#17122b] to-[#120e24]',
    badgeBg: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    iconColor: 'text-cyan-300',
  },
  fuchsia: {
    borderActive: 'border-fuchsia-400/75 shadow-[0_0_24px_rgba(217,70,239,0.22)]',
    bgActive: 'bg-gradient-to-br from-fuchsia-500/20 via-[#17122b] to-[#120e24]',
    badgeBg: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
    iconColor: 'text-fuchsia-300',
  },
};

export const TournamentsHub: React.FC<TournamentsHubProps> = ({
  player,
  onStartGame,
  onGrantReward,
}) => {
  const [data, setData] = useState<TournamentOverviewResponse | null>(null);
  const [selectedId, setSelectedId] = useState<TournamentId>('hokm-cup');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTournaments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchWeeklyTournaments(player.name);
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات تورنمنت‌ها');
    } finally {
      setLoading(false);
    }
  }, [player.name]);

  useEffect(() => {
    loadTournaments();
  }, [loadTournaments]);

  const handleJoin = async (tournamentId: TournamentId) => {
    setBusyAction(`join-${tournamentId}`);
    setErrorMsg(null);
    try {
      const res = await joinWeeklyTournament(tournamentId, player.name, player.level);
      setData(res);
      soundFx.success();
    } catch (err) {
      soundFx.error();
      setErrorMsg(err instanceof Error ? err.message : 'ثبت‌نام انجام نشد');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClaimMilestone = async (
    tournamentId: TournamentId,
    milestoneId: string,
    label: string,
    weekKey?: string
  ) => {
    setBusyAction(`claim-${tournamentId}-${milestoneId}`);
    setErrorMsg(null);
    try {
      const res = await claimWeeklyTournamentReward(tournamentId, player.name, milestoneId, weekKey);
      setData(res);
      if (res.coinsGranted > 0 || res.gemsGranted > 0) {
        soundFx.success();
        onGrantReward(res.coinsGranted, res.gemsGranted, label);
      }
    } catch (err) {
      soundFx.error();
      setErrorMsg(err instanceof Error ? err.message : 'دریافت جایزه انجام نشد');
    } finally {
      setBusyAction(null);
    }
  };

  const tournaments: EnrichedTournamentView[] = data?.tournaments || [];
  const activeTournament =
    tournaments.find((t) => t.definition.id === selectedId) || tournaments[0] || null;
  const unclaimedPastClaims = (data?.previousWeekClaims || []).filter((c) => !c.claimed);
  const totalWeeklyPoints = tournaments.reduce((sum, t) => sum + t.playerPoints, 0);
  const readyClaimsCount = tournaments.reduce(
    (sum, t) => sum + t.milestones.filter((m) => m.unlocked && !m.claimed).length,
    0
  );

  return (
    <div className="space-y-4">
      {/* Header & Season Status */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1d1339] via-[#120e24] to-[#1a1030] border border-amber-400/35 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/45 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white flex flex-wrap items-center gap-2">
                <span>تورنمنت‌ها و مسابقات هفتگی</span>
                <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-bold whitespace-nowrap">
                  جوایز سکه و الماس
                </span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                با هر بازی و پیروزی امتیاز هفتگی بگیرید، در جدول رده‌بندی صعود کنید و جوایز ویژه برنده شوید.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {data && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#090713] border border-white/15 text-xs text-slate-200">
                <Clock className="w-3.5 h-3.5 text-cyan-300" />
                <span>پایان هفته: {data.remainingLabel}</span>
              </div>
            )}
            <button
              type="button"
              onClick={loadTournaments}
              disabled={loading}
              aria-label="بروزرسانی تورنمنت‌ها"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          <div className="rounded-2xl bg-[#0b0818]/80 border border-white/10 px-3 py-2.5 flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
            <span className="text-[11px] text-slate-400">مجموع امتیاز هفته</span>
            <span className="text-sm sm:text-base font-black text-amber-300 tabular-nums whitespace-nowrap">
              {totalWeeklyPoints.toLocaleString('en-US')}
            </span>
          </div>
          <div className="rounded-2xl bg-[#0b0818]/80 border border-white/10 px-3 py-2.5 flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
            <span className="text-[11px] text-slate-400">لیگ‌های فعال</span>
            <span className="text-sm sm:text-base font-black text-cyan-300 tabular-nums whitespace-nowrap">
              {tournaments.length.toLocaleString('fa-IR')} لیگ
            </span>
          </div>
          <div className="rounded-2xl bg-[#0b0818]/80 border border-white/10 px-3 py-2.5 flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2">
            <span className="text-[11px] text-slate-400">پاداش آماده دریافت</span>
            <span className="text-sm sm:text-base font-black text-emerald-300 tabular-nums whitespace-nowrap">
              {(readyClaimsCount + unclaimedPastClaims.length).toLocaleString('fa-IR')}
            </span>
          </div>
        </div>
      </div>

      {/* Previous Week Unclaimed Winner Prizes */}
      {unclaimedPastClaims.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-l from-amber-500/20 to-orange-500/15 border border-amber-400/50 p-3.5 space-y-2">
          <div className="text-xs font-black text-amber-200 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-300" />
            <span>جایزه پایان هفته گذشته شما آماده دریافت است!</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unclaimedPastClaims.map((claim) => (
              <div
                key={`${claim.weekKey}-${claim.tournamentId}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#0d0a1a] border border-amber-400/35 px-3 py-2 flex-1 min-w-[240px]"
              >
                <div>
                  <div className="text-xs font-extrabold text-white">
                    {claim.tournamentTitle} · رتبه {claim.rank.toLocaleString('fa-IR')}
                  </div>
                  <div className="text-[11px] text-amber-200 tabular-nums">
                    +{claim.coins.toLocaleString('en-US')} سکه · +{claim.gems} الماس
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    handleClaimMilestone(
                      claim.tournamentId,
                      'weekly-final',
                      `جایزه پایان هفته ${claim.tournamentTitle}`,
                      claim.weekKey
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  دریافت جایزه
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3.5 py-2 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Tournament League Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {tournaments.map((item) => {
          const def = item.definition;
          const isSelected = activeTournament?.definition.id === def.id;
          const accent = ACCENT_STYLES[def.accentColor];
          const topPrize = def.prizeTiers[0];
          return (
            <button
              key={def.id}
              type="button"
              onClick={() => {
                soundFx.click();
                setSelectedId(def.id);
              }}
              className={`text-right rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? `${accent.bgActive} ${accent.borderActive}`
                  : 'bg-[#120e24] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-black text-white">{def.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{def.subtitle}</div>
                </div>
                <Trophy className={`w-5 h-5 shrink-0 ${accent.iconColor}`} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px]">
                <span className="inline-flex items-center gap-1 text-amber-300 font-bold tabular-nums">
                  <Crown className="w-3.5 h-3.5" />
                  <span>نفر اول: {topPrize.coins.toLocaleString('en-US')} سکه + {topPrize.gems} الماس</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-lg border font-bold tabular-nums ${
                    item.enrolled
                      ? accent.badgeBg
                      : 'bg-white/5 border-white/15 text-slate-300'
                  }`}
                >
                  {item.playerRank ? `رتبه #${item.playerRank}` : 'آماده ثبت‌نام'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Tournament Detail Workspace */}
      {loading && !activeTournament ? (
        <div className="rounded-3xl bg-[#120e24] border border-white/10 p-10 text-center text-sm text-slate-300">
          در حال بارگذاری جدول رده‌بندی تورنمنت‌ها...
        </div>
      ) : activeTournament ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Right Column (7 cols): Actions, Podium, Live Leaderboard */}
          <div className="lg:col-span-7 space-y-3.5">
            {/* Enrollment & Direct Play-to-Earn Bar */}
            <div className="rounded-2xl bg-[#120e24] border border-violet-500/35 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <div className="text-sm font-black text-white">
                    {activeTournament.definition.title}
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5 tabular-nums">
                    {activeTournament.enrolled ? (
                      <>
                        رتبه فعلی شما:{' '}
                        <strong className="text-amber-300">#{activeTournament.playerRank}</strong> · امتیاز:{' '}
                        <strong className="text-cyan-300">
                          {activeTournament.playerPoints.toLocaleString('en-US')}
                        </strong>{' '}
                        ({activeTournament.playerWins} برد)
                      </>
                    ) : (
                      'هنوز در این لیگ شرکت نکرده‌اید؛ با یک کلیک رایگان عضو شوید!'
                    )}
                  </div>
                </div>

                {!activeTournament.enrolled ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleJoin(activeTournament.definition.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    <Flame className="w-4 h-4 fill-slate-950" />
                    <span>ثبت‌نام رایگان در تورنمنت</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-extrabold whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>عضو فعال تورنمنت</span>
                  </span>
                )}
              </div>

              {/* Eligible Games Quick Launch */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                <span className="text-[11px] font-bold text-slate-400 ml-1">بازی و کسب امتیاز:</span>
                {activeTournament.definition.gameIds.map((gid) => {
                  const meta = GAMES_CATALOG.find((g) => g.id === gid);
                  if (!meta) return null;
                  return (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => onStartGame(gid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/35 border border-violet-400/35 text-xs font-bold text-violet-100 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current text-violet-300" />
                      <span>{meta.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Top 3 Podium Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              {activeTournament.leaderboard.slice(0, 3).map((top, idx) => {
                const isMe = top.name.toLowerCase() === player.name.toLowerCase();
                const styles =
                  idx === 0
                    ? 'bg-gradient-to-b from-amber-500/25 to-[#120e24] border-amber-400/60'
                    : idx === 1
                    ? 'bg-gradient-to-b from-slate-300/15 to-[#120e24] border-slate-300/45'
                    : 'bg-gradient-to-b from-orange-600/20 to-[#120e24] border-orange-400/45';
                return (
                  <div
                    key={top.name}
                    className={`rounded-2xl border p-3 text-center space-y-1.5 ${styles} ${
                      isMe ? 'ring-2 ring-cyan-400/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-xs font-black text-white">
                      <Medal
                        className={`w-4 h-4 ${
                          idx === 0 ? 'text-amber-300' : idx === 1 ? 'text-slate-200' : 'text-orange-300'
                        }`}
                      />
                      <span>نفر {(idx + 1).toLocaleString('fa-IR')}</span>
                    </div>
                    <div className="text-xs sm:text-sm font-black text-white truncate">
                      {top.name} {isMe ? '(شما)' : ''}
                    </div>
                    <div className="text-xs font-extrabold text-cyan-300 tabular-nums">
                      {top.points.toLocaleString('en-US')} امتیاز
                    </div>
                    <div className="rounded-lg bg-black/35 border border-white/10 px-1.5 py-1 text-[10px] font-bold text-amber-200 tabular-nums">
                      {top.projectedCoins.toLocaleString('en-US')} سکه · {top.projectedGems} الماس
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ranked Leaderboard Table */}
            <div className="rounded-2xl bg-[#120e24] border border-white/10 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-xs font-extrabold text-white">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-violet-400" />
                  <span>جدول رده‌بندی زنده ({activeTournament.leaderboard.length} بازیکن)</span>
                </span>
                <span className="text-[11px] text-slate-400 font-semibold">
                  هر برد: ۱۶۰+ امتیاز
                </span>
              </div>

              <div className="divide-y divide-white/5 max-h-[380px] overflow-y-auto">
                {activeTournament.leaderboard.map((row) => {
                  const isMe = row.name.toLowerCase() === player.name.toLowerCase();
                  return (
                    <div
                      key={row.name}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                        isMe ? 'bg-violet-600/20' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-black tabular-nums shrink-0 ${
                            row.rank === 1
                              ? 'bg-amber-400 text-slate-950'
                              : row.rank === 2
                              ? 'bg-slate-200 text-slate-950'
                              : row.rank === 3
                              ? 'bg-orange-400 text-slate-950'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {row.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="font-extrabold text-white truncate flex items-center gap-1.5">
                            <span>{row.name}</span>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold">
                                شما
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            Lv.{row.level} · {row.wins} برد از {row.matches} بازی
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {row.projectedCoins > 0 && (
                          <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold bg-[#090713] border border-white/10 rounded-lg px-2 py-1 tabular-nums">
                            <span className="text-amber-300 inline-flex items-center gap-0.5">
                              <Coins className="w-3 h-3" />
                              {row.projectedCoins.toLocaleString('en-US')}
                            </span>
                            <span className="text-fuchsia-300 inline-flex items-center gap-0.5">
                              <Gem className="w-3 h-3" />
                              {row.projectedGems}
                            </span>
                          </div>
                        )}
                        <div className="text-left min-w-[68px]">
                          <div className="font-black text-white tabular-nums">
                            {row.points.toLocaleString('en-US')}
                          </div>
                          <div className="text-[10px] text-slate-400">امتیاز</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Left Column (5 cols): Prize Tiers & Claimable Milestones */}
          <div className="lg:col-span-5 space-y-3.5">
            {/* End-of-Week Top Players Prize Tiers */}
            <div className="rounded-2xl bg-[#120e24] border border-amber-400/30 p-3.5 space-y-2.5">
              <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                <span>جوایز ویژه پایان هفته رتبه‌های برتر</span>
              </h3>

              <div className="space-y-2">
                {activeTournament.definition.prizeTiers.map((tier) => {
                  const isMyCurrentTier =
                    activeTournament.playerRank !== null &&
                    activeTournament.playerRank >= tier.minRank &&
                    activeTournament.playerRank <= tier.maxRank;
                  return (
                    <div
                      key={tier.rankLabel}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                        isMyCurrentTier
                          ? 'bg-amber-500/15 border-amber-400/60'
                          : 'bg-[#090713] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                          <span>{tier.rankLabel}</span>
                          {isMyCurrentTier && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-200 font-bold">
                              جایگاه فعلی شما
                            </span>
                          )}
                        </div>
                        {tier.badgeTitle && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            نشان افتخار: {tier.badgeTitle}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 text-xs font-black tabular-nums shrink-0">
                        <span className="text-amber-300 inline-flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5" />
                          {tier.coins.toLocaleString('en-US')}
                        </span>
                        <span className="text-fuchsia-300 inline-flex items-center gap-1">
                          <Gem className="w-3.5 h-3.5" />
                          {tier.gems}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Instant Rank Milestones Chests */}
            <div className="rounded-2xl bg-[#120e24] border border-cyan-400/30 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  <span>پاداش‌های فوری صعود در جدول</span>
                </h3>
                <span className="text-[11px] text-slate-400">با صعود در همین هفته بگیرید</span>
              </div>

              <div className="space-y-2">
                {activeTournament.milestones.map((m) => {
                  const isBusy = busyAction === `claim-${activeTournament.definition.id}-${m.id}`;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${
                        m.claimed
                          ? 'bg-emerald-500/10 border-emerald-400/30'
                          : m.unlocked
                          ? 'bg-cyan-500/15 border-cyan-400/50'
                          : 'bg-[#090713] border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white">{m.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{m.description}</div>
                        <div className="flex items-center gap-2.5 mt-1 text-[11px] font-black tabular-nums">
                          <span className="text-amber-300 inline-flex items-center gap-1">
                            <Coins className="w-3 h-3" />+{m.coins.toLocaleString('en-US')} سکه
                          </span>
                          <span className="text-fuchsia-300 inline-flex items-center gap-1">
                            <Gem className="w-3 h-3" />+{m.gems} الماس
                          </span>
                        </div>
                      </div>

                      {m.claimed ? (
                        <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                          دریافت شد ✓
                        </span>
                      ) : m.unlocked ? (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            handleClaimMilestone(activeTournament.definition.id, m.id, m.title)
                          }
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isBusy ? '...' : 'دریافت جایزه'}
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 text-[11px] font-bold whitespace-nowrap shrink-0">
                          {m.requiredMaxRank
                            ? `رتبه ۱ تا ${m.requiredMaxRank.toLocaleString('fa-IR')}`
                            : '۱ بازی'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

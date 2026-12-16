import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Atom,
  Award,
  Briefcase,
  Check,
  Clock,
  Compass,
  Cpu,
  Crown,
  Drama,
  Dumbbell,
  Eye,
  EyeOff,
  Film,
  Flame,
  Landmark,
  Laugh,
  Music,
  Package,
  Pause,
  PawPrint,
  Play,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shuffle,
  SmilePlus,
  Sparkles,
  Trophy,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  addPantomimeFoul,
  advanceNextPantomimeTurn,
  computePotentialPantomimePoints,
  createInitialPantomimeMatch,
  getFoulPenaltyPerFoul,
  getPantomimeRankings,
  getRemainingWordCount,
  getTimeForDifficulty,
  hasTopScoreTie,
  PANTOMIME_CATEGORIES,
  PANTOMIME_DIFFICULTY_META,
  PANTOMIME_GOLDEN_WORDS,
  resolvePantomimeTurn,
  revealPantomimeWord,
  selectGoldenChallenge,
  selectPantomimeCategory,
  selectPantomimeDifficulty,
  STANDARD_DIFFICULTIES,
  startPantomimeActing,
  startTieBreakerRound,
  swapPantomimeWord,
  TEAM_COLOR_PALETTE,
  type PantomimeCategoryId,
  type PantomimeMatchState,
} from '../../logic/pantomimeEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

const CATEGORY_ICONS: Record<PantomimeCategoryId, React.ReactNode> = {
  cinema: <Film className="w-5 h-5" />,
  proverbs: <ScrollText className="w-5 h-5" />,
  jobs: <Briefcase className="w-5 h-5" />,
  objects: <Package className="w-5 h-5" />,
  food: <UtensilsCrossed className="w-5 h-5" />,
  animals: <PawPrint className="w-5 h-5" />,
  sports: <Dumbbell className="w-5 h-5" />,
  places: <Compass className="w-5 h-5" />,
  tech: <Cpu className="w-5 h-5" />,
  music: <Music className="w-5 h-5" />,
  history: <Landmark className="w-5 h-5" />,
  emotions: <SmilePlus className="w-5 h-5" />,
  science: <Atom className="w-5 h-5" />,
  funny: <Laugh className="w-5 h-5" />,
};

const DEFAULT_TEAM_NAMES = ['تیم قرمز', 'تیم آبی', 'تیم سبز', 'تیم طلایی'];

export const PantomimeGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  // Pre-match setup controls
  const [teamCount, setTeamCount] = useState<number>(2);
  const [teamNames, setTeamNames] = useState<string[]>([...DEFAULT_TEAM_NAMES]);
  const [roundsPerTeam, setRoundsPerTeam] = useState<number>(3);
  const [baseSeconds, setBaseSeconds] = useState<number>(60);
  const [enabledCategories, setEnabledCategories] = useState<PantomimeCategoryId[]>(
    () => PANTOMIME_CATEGORIES.map((c) => c.id)
  );

  // Active match state (null while in Setup screen)
  const [match, setMatch] = useState<PantomimeMatchState | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [paused, setPaused] = useState<boolean>(false);
  const [peekWord, setPeekWord] = useState<boolean>(false);
  const [rewarded, setRewarded] = useState<boolean>(false);

  // Countdown loop while acting
  useEffect(() => {
    if (!match || match.phase !== 'acting' || paused) return;
    if (timeLeft <= 0) return;

    const timer = setTimeout(() => {
      const nextSec = timeLeft - 1;
      setTimeLeft(nextSec);
      if (nextSec > 0 && nextSec <= 10) {
        soundFx.playTone(nextSec <= 3 ? 980 : 760, 0.045, 'sine', 0.055);
      } else if (nextSec === 0) {
        soundFx.hitImpact();
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [match, paused, timeLeft]);

  // Grant PlayZone coin/XP reward once when match finishes
  useEffect(() => {
    if (!match || match.phase !== 'finished' || rewarded) return;
    setRewarded(true);
    soundFx.trickSweep();
    const rankings = getPantomimeRankings(match.teams);
    const topScore = rankings[0]?.score ?? 0;
    onComplete({
      won: topScore > 0,
      score: Math.max(120, topScore * 30),
      coinsEarned: game.rewardCoins,
      xpEarned: game.rewardXp,
    });
  }, [match, rewarded, game.rewardCoins, game.rewardXp, onComplete]);

  const handleToggleCategory = (catId: PantomimeCategoryId) => {
    soundFx.click();
    setEnabledCategories((prev) => {
      if (prev.includes(catId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((c) => c !== catId);
      }
      return [...prev, catId];
    });
  };

  const handleEnableAllCategories = () => {
    soundFx.click();
    setEnabledCategories(PANTOMIME_CATEGORIES.map((c) => c.id));
  };

  const handleStartMatch = () => {
    soundFx.success();
    const activeNames = teamNames.slice(0, teamCount);
    const created = createInitialPantomimeMatch({
      teamNames: activeNames,
      roundsPerTeam,
      baseSeconds,
      enabledCategories,
    });
    setMatch(created);
    setPaused(false);
    setPeekWord(false);
    setRewarded(false);
  };

  const handleResetToSetup = () => {
    soundFx.click();
    setMatch(null);
    setPaused(false);
    setPeekWord(false);
    setRewarded(false);
  };

  const handleReplaySameConfig = () => {
    soundFx.click();
    handleStartMatch();
  };

  const handlePickCategory = (catId: PantomimeCategoryId) => {
    if (!match) return;
    soundFx.cardFlip();
    setMatch(selectPantomimeCategory(match, catId));
  };

  const handlePickGolden = () => {
    if (!match) return;
    const team = match.teams[match.activeTeamIdx];
    if (!team || team.goldenUsed) return;
    soundFx.trickSweep();
    const next = selectGoldenChallenge(match);
    setMatch(next);
    setTimeLeft(next.turnDurationSec);
    setPaused(false);
    setPeekWord(false);
  };

  const handlePickRandomCategory = () => {
    if (!match) return;
    const pool = match.enabledCategories;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    handlePickCategory(chosen);
  };

  const handlePickDifficulty = (diff: 3 | 5 | 7) => {
    if (!match) return;
    soundFx.cardFlip();
    const next = selectPantomimeDifficulty(match, diff);
    setMatch(next);
    setTimeLeft(next.turnDurationSec);
    setPaused(false);
    setPeekWord(false);
  };

  const handleRevealWord = () => {
    if (!match) return;
    soundFx.cardFlip();
    setMatch(revealPantomimeWord(match));
  };

  const handleSwapWord = () => {
    if (!match || match.swapsLeft <= 0) return;
    soundFx.diceRoll();
    setMatch(swapPantomimeWord(match));
  };

  const handleBeginActing = () => {
    if (!match) return;
    soundFx.success();
    setMatch(startPantomimeActing(match));
    setTimeLeft(match.turnDurationSec);
    setPaused(false);
    setPeekWord(false);
  };

  const handleFoul = () => {
    if (!match) return;
    soundFx.hitImpact();
    setMatch(addPantomimeFoul(match));
  };

  const handleFinishTurn = (guessed: boolean) => {
    if (!match) return;
    if (guessed) soundFx.success();
    else soundFx.error();
    setPaused(false);
    setPeekWord(false);
    setMatch(resolvePantomimeTurn(match, guessed, timeLeft));
  };

  const handleAdvanceNext = () => {
    if (!match) return;
    soundFx.click();
    setMatch(advanceNextPantomimeTurn(match));
  };

  const handleStartTieBreaker = () => {
    if (!match) return;
    soundFx.diceRoll();
    setRewarded(false);
    setMatch(startTieBreakerRound(match));
  };

  const activeTeam = match ? match.teams[match.activeTeamIdx] : null;
  const selectedCatTitle =
    match?.selectedCategory === 'golden'
      ? 'موضوع طلایی (فوق‌سخت)'
      : PANTOMIME_CATEGORIES.find((c) => c.id === match?.selectedCategory)?.title ?? '';
  const selectedCatAccent =
    match?.selectedCategory === 'golden'
      ? '#fbbf24'
      : PANTOMIME_CATEGORIES.find((c) => c.id === match?.selectedCategory)?.accentHex ?? '#d946ef';

  const statusBadge = !match
    ? 'تنظیم تیم‌ها · امتیاز ۳ / ۵ / ۷ و طلایی ۳۰'
    : match.phase === 'finished'
    ? 'پایان مسابقه پانتومیم'
    : `${activeTeam?.name ?? ''} · دور ${match.currentRound} از ${match.totalRounds}`;

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusBadge}
      onBack={onBack}
      onRestart={handleResetToSetup}
    >
      <div className="max-w-4xl mx-auto w-full space-y-5">
        {/* SETUP SCREEN */}
        {!match && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Stage Hero Header */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2c0d36] via-[#170c29] to-[#0c081a] border border-fuchsia-400/30 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-300">
                    <Drama className="w-4 h-4" />
                    <span>سبک ادابازی · ۱۴ موضوع متنوع</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    تیم‌ها را بچینید و پانتومیم را شروع کنید!
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                    در هر نوبت، بین <strong className="text-emerald-300">۳</strong>،{' '}
                    <strong className="text-amber-300">۵</strong> و{' '}
                    <strong className="text-rose-300">۷ امتیازی</strong> انتخاب کنید—یا در کل بازی فقط ۱ بار شانس{' '}
                    <strong className="text-yellow-300">موضوع طلایی ۳۰ امتیازی</strong> فوق‌سخت را بزنید!
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {[
                    { pts: '۳', label: 'ساده', cls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' },
                    { pts: '۵', label: 'متوسط', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
                    { pts: '۷', label: 'سخت', cls: 'bg-rose-500/20 border-rose-400/50 text-rose-200' },
                    { pts: '۳۰', label: 'طلایی', cls: 'bg-yellow-400/25 border-yellow-300 text-yellow-200' },
                  ].map((item) => (
                    <div
                      key={item.pts}
                      className={`w-12 h-14 rounded-2xl border flex flex-col items-center justify-center ${item.cls}`}
                    >
                      <span className="text-base font-black tabular-nums leading-none">{item.pts}</span>
                      <span className="text-[10px] font-bold mt-1">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Teams & Match Settings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Teams Panel */}
              <div className="rounded-3xl bg-[#120e24] border border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-fuchsia-400" />
                    <span>تیم‌های شرکت‌کننده</span>
                  </h3>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
                    {[2, 3, 4].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setTeamCount(cnt);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                          teamCount === cnt
                            ? 'bg-fuchsia-500 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {cnt} تیم
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {Array.from({ length: teamCount }).map((_, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: TEAM_COLOR_PALETTE[idx] }}
                        aria-hidden="true"
                      />
                      <label htmlFor={`panto-team-${idx}`} className="sr-only">
                        نام تیم {idx + 1}
                      </label>
                      <input
                        id={`panto-team-${idx}`}
                        type="text"
                        maxLength={22}
                        value={teamNames[idx]}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTeamNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
                        }}
                        placeholder={DEFAULT_TEAM_NAMES[idx]}
                        className="flex-1 h-10 px-3 rounded-xl bg-[#080612] border border-white/15 focus:border-fuchsia-400 focus:outline-none text-sm font-bold text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Rounds & Time Panel */}
              <div className="rounded-3xl bg-[#120e24] border border-white/10 p-5 space-y-4">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>قوانین دور و زمان اجرا</span>
                </h3>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-300">تعداد دور برای هر تیم:</div>
                  <div className="grid grid-cols-4 gap-2">
                    {[2, 3, 4, 5].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setRoundsPerTeam(r);
                        }}
                        className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer whitespace-nowrap ${
                          roundsPerTeam === r
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-black/30 text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {r} دور
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-300">
                    زمان پایه (سطح ۵ و ۷ و طلایی زمان اضافه می‌گیرند):
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[45, 60, 75, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setBaseSeconds(sec);
                        }}
                        className={`py-2 rounded-xl text-xs font-extrabold border cursor-pointer tabular-nums whitespace-nowrap ${
                          baseSeconds === sec
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-black/30 text-slate-300 border-white/10 hover:border-white/25'
                        }`}
                      >
                        {sec} ثانیه
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400 pt-1">
                    زمان سطوح: ساده {baseSeconds}ث · متوسط {baseSeconds + 15}ث · حرفه‌ای {baseSeconds + 30}ث · طلایی ۳۰ امتیازی {baseSeconds + 60}ث
                  </p>
                </div>
              </div>
            </div>

            {/* Categories Filter Grid (All 14 Topics) */}
            <div className="rounded-3xl bg-[#120e24] border border-white/10 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white">
                  موضوعات فعال در مسابقه ({enabledCategories.length} از {PANTOMIME_CATEGORIES.length})
                </h3>
                <div className="flex items-center gap-3">
                  {enabledCategories.length < PANTOMIME_CATEGORIES.length && (
                    <button
                      type="button"
                      onClick={handleEnableAllCategories}
                      className="text-xs font-bold text-fuchsia-300 hover:text-fuchsia-200 cursor-pointer"
                    >
                      انتخاب همه ({PANTOMIME_CATEGORIES.length})
                    </button>
                  )}
                  <span className="text-[11px] text-slate-400">حداقل ۱ موضوع باید فعال باشد</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {PANTOMIME_CATEGORIES.map((cat) => {
                  const active = enabledCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleToggleCategory(cat.id)}
                      className={`p-3 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-white/10 border-fuchsia-400/55 text-white'
                          : 'bg-black/30 border-white/10 text-slate-400 opacity-65'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span style={{ color: cat.accentHex }} className="shrink-0">
                          {CATEGORY_ICONS[cat.id]}
                        </span>
                        <span className="text-xs font-extrabold truncate">{cat.title}</span>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={handleStartMatch}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-500 hover:brightness-110 text-white text-sm sm:text-base font-black shadow-[0_12px_30px_-8px_rgba(236,72,153,0.65)] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>شروع مسابقه پانتومیم</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* LIVE MATCH ARENA */}
        {match && (
          <>
            {/* Live Team Scoreboard */}
            <div
              className={`grid gap-2.5 ${
                match.teams.length === 2
                  ? 'grid-cols-2'
                  : match.teams.length === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {match.teams.map((team, idx) => {
                const isActive = match.phase !== 'finished' && match.activeTeamIdx === idx;
                return (
                  <div
                    key={team.id}
                    className={`rounded-2xl p-3 border transition-all flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-[#211338] border-amber-400 shadow-[0_0_20px_-6px_rgba(251,191,36,0.5)]'
                        : 'bg-[#120e24] border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: team.colorHex }}
                          aria-hidden="true"
                        />
                        <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                          {team.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5 whitespace-nowrap">
                        {isActive ? (
                          <span className="text-amber-300 font-bold">در حال نوبت</span>
                        ) : (
                          <span>{team.roundsWon} برد</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            team.goldenUsed ? 'text-slate-500' : 'text-yellow-300 font-bold'
                          }
                        >
                          {team.goldenUsed ? 'طلایی مصرف شد' : 'طلایی ۳۰ آماده'}
                        </span>
                      </div>
                    </div>
                    <div className="text-lg sm:text-xl font-black text-white tabular-nums shrink-0">
                      {team.score}
                    </div>
                  </div>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {/* PHASE 1: PICK CATEGORY OR GOLDEN 30 */}
              {match.phase === 'pick-category' && activeTeam && (
                <motion.div
                  key="pick-category"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-3xl bg-[#120e24] border border-white/10 p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-extrabold text-amber-300">
                        {match.isTieBreaker
                          ? 'راند طلایی تساوی‌شکن!'
                          : `دور ${match.currentRound} از ${match.totalRounds}`}
                      </div>
                      <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                        نوبت <span style={{ color: activeTeam.colorHex }}>{activeTeam.name}</span> — موضوع را انتخاب کنید
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={handlePickRandomCategory}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="w-4 h-4 text-fuchsia-300" />
                      <span>موضوع تصادفی</span>
                    </button>
                  </div>

                  {/* Golden 30-Point Once-Per-Team Boss Card */}
                  <button
                    type="button"
                    disabled={activeTeam.goldenUsed}
                    onClick={handlePickGolden}
                    className={`w-full rounded-2xl border p-4 sm:p-5 text-right transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      activeTeam.goldenUsed
                        ? 'bg-black/30 border-white/10 opacity-50 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-950/65 border-amber-300/75 hover:border-amber-200 shadow-[0_0_28px_-8px_rgba(251,191,36,0.55)] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                          activeTeam.goldenUsed
                            ? 'bg-white/5 border-white/10 text-slate-400'
                            : 'bg-amber-400/20 border-amber-300 text-amber-300'
                        }`}
                      >
                        <Crown className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm sm:text-base font-black text-amber-200 flex flex-wrap items-center gap-2">
                          <span>موضوع طلایی · ۳۰ امتیازی (فوق‌سخت)</span>
                          <span className="text-xs font-bold text-amber-300">
                            · {PANTOMIME_GOLDEN_WORDS.length} عبارت تخصصی
                          </span>
                        </div>
                        <p className="text-xs text-slate-200/85 leading-relaxed">
                          {activeTeam.goldenUsed
                            ? 'این تیم شانس موضوع طلایی ۳۰ امتیازی خود را در این مسابقه استفاده کرده است.'
                            : `فقط ۱ بار در کل مسابقه! بدون امکان تعویض کارت و با ${getTimeForDifficulty(match.baseSeconds, 30)} ثانیه زمان اجرا (هر خطا ۵ امتیاز کم می‌کند).`}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap shrink-0 self-start sm:self-center ${
                        activeTeam.goldenUsed
                          ? 'bg-white/10 text-slate-400'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {activeTeam.goldenUsed ? 'مصرف شده' : 'انتخاب چالش ۳۰ امتیازی'}
                    </div>
                  </button>

                  {/* Diverse 14-Topic Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {PANTOMIME_CATEGORIES.filter((c) =>
                      match.enabledCategories.includes(c.id)
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handlePickCategory(cat.id)}
                        className="group rounded-2xl bg-[#1a1333] hover:bg-[#231945] border border-white/10 hover:border-fuchsia-400/60 p-4 text-right transition-all cursor-pointer space-y-2"
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center bg-black/35 border border-white/10"
                          style={{ color: cat.accentHex }}
                        >
                          {CATEGORY_ICONS[cat.id]}
                        </div>
                        <div className="text-sm font-black text-white">{cat.title}</div>
                        <div className="text-[11px] text-slate-400 leading-relaxed">
                          {cat.subtitle}
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* PHASE 2: PICK 3 / 5 / 7 DIFFICULTY TIER */}
              {match.phase === 'pick-difficulty' &&
                activeTeam &&
                match.selectedCategory &&
                match.selectedCategory !== 'golden' && (
                  <motion.div
                    key="pick-difficulty"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-3xl bg-[#120e24] border border-white/10 p-5 sm:p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                          <span style={{ color: selectedCatAccent }}>
                            {CATEGORY_ICONS[match.selectedCategory]}
                          </span>
                          <span>موضوع: {selectedCatTitle}</span>
                        </div>
                        <h2 className="text-lg sm:text-xl font-black text-white mt-1">
                          سطح امتیاز را انتخاب کنید (۳، ۵ یا ۷ امتیازی)
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setMatch((prev) =>
                            prev ? { ...prev, phase: 'pick-category', selectedCategory: null } : prev
                          )
                        }
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        تغییر موضوع
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {STANDARD_DIFFICULTIES.map((diff) => {
                        const meta = PANTOMIME_DIFFICULTY_META[diff];
                        const duration = getTimeForDifficulty(match.baseSeconds, diff);
                        const freshCount = getRemainingWordCount(
                          match.selectedCategory as PantomimeCategoryId,
                          diff,
                          match.usedWords
                        );
                        return (
                          <motion.button
                            key={diff}
                            type="button"
                            whileHover={{ y: -4 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handlePickDifficulty(diff)}
                            className={`rounded-3xl bg-gradient-to-b ${meta.accentClass} border p-5 text-right cursor-pointer space-y-3 transition-shadow hover:shadow-xl`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-3xl font-black tabular-nums">{diff}</span>
                              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-black/35 text-white tabular-nums">
                                {duration} ثانیه
                              </span>
                            </div>
                            <div className="text-base font-black text-white">{meta.title}</div>
                            <p className="text-xs text-slate-200/85 leading-relaxed">
                              {meta.subtitle}
                            </p>
                            <div className="text-[11px] text-white/70 pt-1 tabular-nums">
                              {freshCount} کارت آماده در این سطح
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

              {/* PHASE 3: READY & SECRET WORD REVEAL */}
              {match.phase === 'ready-reveal' && activeTeam && match.selectedDifficulty && (
                <motion.div
                  key="ready-reveal"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className={`rounded-3xl border p-6 sm:p-8 text-center space-y-5 ${
                    match.selectedDifficulty === 30
                      ? 'bg-gradient-to-b from-amber-950/60 via-[#1f1338] to-[#110c21] border-amber-300/65'
                      : 'bg-gradient-to-b from-[#1f1338] to-[#110c21] border-fuchsia-400/40'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-300">
                    {activeTeam.name} · {selectedCatTitle} ·{' '}
                    <span className="text-amber-300 font-black">
                      {match.selectedDifficulty} امتیاز
                    </span>{' '}
                    · {match.turnDurationSec} ثانیه
                  </div>

                  {!match.wordRevealed ? (
                    <div className="space-y-4 py-4">
                      <div
                        className={`w-16 h-16 rounded-2xl border flex items-center justify-center mx-auto ${
                          match.selectedDifficulty === 30
                            ? 'bg-amber-400/20 border-amber-300/60 text-amber-300'
                            : 'bg-fuchsia-500/20 border-fuchsia-400/40 text-fuchsia-300'
                        }`}
                      >
                        {match.selectedDifficulty === 30 ? (
                          <Crown className="w-8 h-8" />
                        ) : (
                          <EyeOff className="w-8 h-8" />
                        )}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-white">
                        {match.selectedDifficulty === 30
                          ? `کارت طلایی ۳۰ امتیازی برای مجری ${activeTeam.name}!`
                          : `فقط مجری ${activeTeam.name} صفحه را ببیند!`}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
                        وقتی مطمئن شدید بقیه اعضا صفحه را نمی‌بینند، دکمه زیر را بزنید تا عبارت محرمانه نمایش داده شود.
                      </p>
                      <button
                        type="button"
                        onClick={handleRevealWord}
                        className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-sm font-black cursor-pointer whitespace-nowrap ${
                          match.selectedDifficulty === 30
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.5)]'
                            : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-[0_0_24px_rgba(192,38,211,0.5)]'
                        }`}
                      >
                        <Eye className="w-4 h-4" />
                        <span>نمایش کلمه</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-5 py-2">
                      <div className="rounded-2xl bg-black/45 border border-amber-300/35 px-5 py-7 max-w-lg mx-auto">
                        <div className="text-[11px] font-bold text-amber-300 mb-2">
                          {match.selectedDifficulty === 30
                            ? 'چالش طلایی ۳۰ امتیازی (بسیار سخت):'
                            : 'کلمه محرمانه شما برای اجرا:'}
                        </div>
                        <div className="text-xl sm:text-3xl font-black text-white leading-snug">
                          {match.currentWord}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {match.selectedDifficulty !== 30 ? (
                          <button
                            type="button"
                            disabled={match.swapsLeft <= 0}
                            onClick={handleSwapWord}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                          >
                            <RefreshCw className="w-4 h-4" />
                            <span>
                              {match.swapsLeft > 0
                                ? 'تعویض کلمه (۱ شانس رایگان)'
                                : 'شانس تعویض مصرف شد'}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-amber-300/90">
                            چالش طلایی یک‌باره است و امکان تعویض ندارد
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={handleBeginActing}
                          className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black shadow-[0_0_24px_rgba(16,185,129,0.5)] cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>شروع اجرا و تایمر!</span>
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* PHASE 4: LIVE ACTING & COUNTDOWN */}
              {match.phase === 'acting' && activeTeam && match.selectedDifficulty && (() => {
                const potentialPts = computePotentialPantomimePoints(
                  match.selectedDifficulty,
                  match.turnFouls
                );
                const foulPenalty = getFoulPenaltyPerFoul(match.selectedDifficulty);
                return (
                  <motion.div
                    key="acting"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className={`rounded-3xl border p-5 sm:p-7 space-y-5 text-center transition-colors ${
                      timeLeft <= 10
                        ? 'bg-gradient-to-b from-rose-950/80 to-[#110c21] border-rose-400/60'
                        : match.selectedDifficulty === 30
                        ? 'bg-gradient-to-b from-amber-950/45 via-[#181330] to-[#0e0c1f] border-amber-300/50'
                        : 'bg-gradient-to-b from-[#161b3a] to-[#0e0c1f] border-white/15'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 border-b border-white/10 pb-3">
                      <span className="font-bold">
                        {activeTeam.name} · {selectedCatTitle}
                      </span>
                      <span className="font-black text-amber-300 tabular-nums">
                        امتیاز قابل دریافت: {potentialPts} از {match.selectedDifficulty}
                      </span>
                    </div>

                    {/* Circular Countdown Gauge */}
                    <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                        <circle
                          cx="60"
                          cy="60"
                          r="52"
                          fill="none"
                          stroke="rgba(255,255,255,0.1)"
                          strokeWidth="8"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="52"
                          fill="none"
                          stroke={
                            timeLeft <= 10 ? '#f43f5e' : timeLeft <= 25 ? '#f59e0b' : '#10b981'
                          }
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 52}
                          strokeDashoffset={
                            2 *
                            Math.PI *
                            52 *
                            (1 - Math.max(0, timeLeft) / Math.max(1, match.turnDurationSec))
                          }
                          className="transition-[stroke-dashoffset] duration-700 ease-linear"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span
                          className={`text-4xl font-black tabular-nums leading-none ${
                            timeLeft <= 10 ? 'text-rose-300' : 'text-white'
                          }`}
                        >
                          {timeLeft}
                        </span>
                        <span className="text-[11px] font-bold text-slate-400 mt-1">
                          {timeLeft === 0 ? 'وقت تمام!' : paused ? 'متوقف شد' : 'ثانیه'}
                        </span>
                      </div>
                    </div>

                    {/* Masked Word Quick Peek */}
                    <div className="max-w-md mx-auto rounded-2xl bg-black/35 border border-white/10 p-3 flex items-center justify-between gap-3">
                      <span className="text-sm font-black text-white truncate">
                        {peekWord ? match.currentWord : 'کلمه حین اجرا مخفی است'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setPeekWord((v) => !v);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {peekWord ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{peekWord ? 'مخفی کن' : 'یادآوری کلمه'}</span>
                      </button>
                    </div>

                    {/* Referee Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
                      <button
                        type="button"
                        onClick={() => handleFinishTurn(true)}
                        className="py-3.5 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-[0_8px_24px_-6px_rgba(16,185,129,0.55)]"
                      >
                        <Check className="w-5 h-5" />
                        <span>درست حدس زدند! (+{potentialPts})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFinishTurn(false)}
                        className="py-3.5 px-5 rounded-2xl bg-rose-600/85 hover:bg-rose-500 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <Flame className="w-4 h-4" />
                        <span>انصراف / تمام شدن وقت (۰)</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        disabled={potentialPts === 0}
                        onClick={handleFoul}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-xs font-extrabold text-amber-200 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>
                          ثبت خطا (-{foulPenalty} امتیاز) · {match.turnFouls} خطا
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setPaused((p) => !p);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                        <span>{paused ? 'ادامه تایمر' : 'توقف موقت'}</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })()}

              {/* PHASE 5: ROUND RESULT */}
              {match.phase === 'round-result' && match.lastTurn && (
                <motion.div
                  key="round-result"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-3xl bg-[#120e24] border border-white/15 p-6 sm:p-7 text-center space-y-5"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-400">
                      نتیجه نوبت {match.lastTurn.teamName}
                    </div>
                    <h2 className="text-2xl font-black text-white">
                      {match.lastTurn.guessed && match.lastTurn.pointsEarned > 0
                        ? `آفرین! +${match.lastTurn.pointsEarned} امتیاز ثبت شد`
                        : 'امتیازی برای این نوبت ثبت نشد'}
                    </h2>
                  </div>

                  <div className="max-w-md mx-auto rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2">
                    <div className="text-xs text-slate-400">
                      {match.lastTurn.difficulty === 30
                        ? 'عبارت چالش طلایی ۳۰ امتیازی:'
                        : 'کلمه این نوبت:'}
                    </div>
                    <div className="text-xl font-black text-amber-300">
                      {match.lastTurn.word}
                    </div>
                    <div className="text-xs text-slate-300 tabular-nums pt-1">
                      {match.lastTurn.difficulty === 30
                        ? 'چالش طلایی ۳۰ امتیازی'
                        : `سطح ${match.lastTurn.difficulty} امتیازی`}{' '}
                      · خطا: {match.lastTurn.fouls} · زمان باقی‌مانده:{' '}
                      {match.lastTurn.remainingSec} ثانیه
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdvanceNext}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-black cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {match.activeTeamIdx === match.teams.length - 1 &&
                      match.currentRound >= match.totalRounds
                        ? 'مشاهده رتبه‌بندی نهایی'
                        : 'نوبت تیم بعدی'}
                    </span>
                  </button>
                </motion.div>
              )}

              {/* PHASE 6: FINISHED / CHAMPION */}
              {match.phase === 'finished' && (() => {
                const rankings = getPantomimeRankings(match.teams);
                const tied = hasTopScoreTie(match.teams);
                const champion = rankings[0];
                return (
                  <motion.div
                    key="finished"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-5"
                  >
                    <div className="rounded-3xl bg-gradient-to-b from-[#2b123c] to-[#110c21] border border-amber-400/50 p-6 sm:p-8 text-center space-y-4">
                      <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
                      <h2 className="text-2xl sm:text-3xl font-black text-white">
                        {tied
                          ? 'مسابقه در صدر جدول مساوی شد!'
                          : `قهرمان پانتومیم: ${champion.name}`}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300">
                        {tied
                          ? 'امتیاز تیم‌های اول برابر است. می‌توانید یک راند طلایی تساوی‌شکن بازی کنید!'
                          : `با ${champion.score} امتیاز و ${champion.roundsWon} اجرای موفق، برنده این دوره شد.`}
                      </p>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        {tied && (
                          <button
                            type="button"
                            onClick={handleStartTieBreaker}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer whitespace-nowrap"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>راند طلایی تساوی‌شکن!</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleReplaySameConfig}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>مسابقه دوباره</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleResetToSetup}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                        >
                          <span>تغییر تیم‌ها و تنظیمات</span>
                        </button>
                      </div>
                    </div>

                    {/* Full Rankings Table */}
                    <div className="rounded-3xl bg-[#120e24] border border-white/10 p-5 space-y-3">
                      <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                        <Award className="w-4 h-4" />
                        <span>جدول نهایی تیم‌ها</span>
                      </h3>
                      <div className="space-y-2">
                        {rankings.map((team, idx) => (
                          <div
                            key={team.id}
                            className="rounded-2xl bg-black/30 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-xs font-black text-amber-300 tabular-nums shrink-0">
                                {idx + 1}
                              </span>
                              <span
                                className="w-3 h-3 rounded-sm shrink-0"
                                style={{ backgroundColor: team.colorHex }}
                              />
                              <span className="text-sm font-extrabold text-white truncate">
                                {team.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-slate-300 tabular-nums shrink-0">
                              <span>{team.roundsWon} برد</span>
                              <span>{team.foulsCommitted} خطا</span>
                              <span className="text-base font-black text-emerald-300">
                                {team.score} امتیاز
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Word History Log */}
                    {match.history.length > 0 && (
                      <div className="rounded-3xl bg-[#120e24] border border-white/10 p-5 space-y-3">
                        <h3 className="text-sm font-extrabold text-white">
                          مرور کلمات اجراشده ({match.history.length})
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pl-1">
                          {match.history.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-xl bg-black/30 border border-white/5 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">{item.word}</div>
                                <div className="text-[11px] text-slate-400">
                                  {item.teamName} ·{' '}
                                  {item.difficulty === 30 ? 'طلایی ۳۰' : `سطح ${item.difficulty}`}
                                </div>
                              </div>
                              <span
                                className={`font-black tabular-nums shrink-0 ${
                                  item.pointsEarned > 0 ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                {item.pointsEarned > 0 ? `+${item.pointsEarned}` : '۰'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })()}
            </AnimatePresence>
          </>
        )}
      </div>
    </GameArenaShell>
  );
};

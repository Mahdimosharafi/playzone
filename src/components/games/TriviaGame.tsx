import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import type { LiveTriviaItem } from '../../logic/liveParsers';
import { fetchLiveWikiTrivia } from '../../services/liveApi';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

const QUESTION_SECONDS = 22;

export const TriviaGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [difficulty, setDifficulty] = useState<'balanced' | 'challenging'>('balanced');
  const [questions, setQuestions] = useState<LiveTriviaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rivalEnabled, setRivalEnabled] = useState(true);
  const [rivalScore, setRivalScore] = useState(0);
  const [rivalPick, setRivalPick] = useState<number | null>(null);
  const [rivalMsg, setRivalMsg] = useState('آماده‌ام! ببینیم کی سریع‌تره.');

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [removedIndices, setRemovedIndices] = useState<number[]>([]);
  const [fiftyUsed, setFiftyUsed] = useState(false);
  const [extraTimeUsed, setExtraTimeUsed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [finished, setFinished] = useState(false);

  const loadQuestions = async (diff: 'balanced' | 'challenging' = difficulty) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchLiveWikiTrivia(diff);
      setQuestions(list);
      setIndex(0);
      setScore(0);
      setRivalScore(0);
      setRivalPick(null);
      setRivalMsg('آماده‌ام! ببینیم کی سریع‌تره.');
      setCorrectCount(0);
      setStreak(0);
      setSelected(null);
      setRemovedIndices([]);
      setFiftyUsed(false);
      setExtraTimeUsed(false);
      setTimeLeft(QUESTION_SECONDS);
      setFinished(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در دریافت سوالات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions('balanced');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = questions[index];

  // Human-like AI rival answer timer per question
  useEffect(() => {
    if (!rivalEnabled || loading || errorMsg || finished || !current || rivalPick !== null) return;
    const thinkMs = 4200 + Math.floor(Math.random() * 3400);
    const timer = setTimeout(() => {
      const isRight = Math.random() < 0.7;
      const wrongChoices = [0, 1, 2, 3].filter((i) => i !== current.correctIdx);
      const choice = isRight
        ? current.correctIdx
        : wrongChoices[Math.floor(Math.random() * wrongChoices.length)];
      setRivalPick(choice);
      if (isRight) {
        const gained = 100 + Math.max(4, Math.round((QUESTION_SECONDS - thinkMs / 1000) * 4));
        setRivalScore((s) => s + gained);
        setRivalMsg(
          thinkMs < 5200 ? 'آرمان: سریع زدمش! مطمئن بودم همینه.' : 'آرمان: یه لحظه فکر کردم ولی درست بود!'
        );
      } else {
        setRivalMsg('آرمان: ای بابا، اشتباه حدس زدم!');
      }
    }, thinkMs);
    return () => clearTimeout(timer);
  }, [rivalEnabled, loading, errorMsg, finished, current, rivalPick, index]);

  useEffect(() => {
    if (loading || errorMsg || finished || selected !== null || !current) return;
    if (timeLeft <= 0) {
      setSelected(-1);
      setStreak(0);
      soundFx.error();
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, loading, errorMsg, finished, selected, current]);

  const handleRestart = () => {
    soundFx.click();
    loadQuestions(difficulty);
  };

  const handleSelect = (optIdx: number) => {
    if (selected !== null || removedIndices.includes(optIdx) || !current) return;
    setSelected(optIdx);

    if (optIdx === current.correctIdx) {
      soundFx.success();
      const nextStreak = streak + 1;
      const gained = 100 + timeLeft * 5 + nextStreak * 20;
      setScore((s) => s + gained);
      setCorrectCount((c) => c + 1);
      setStreak(nextStreak);
    } else {
      soundFx.error();
      setStreak(0);
    }
  };

  const handleNext = () => {
    soundFx.click();
    if (index + 1 >= questions.length) {
      setFinished(true);
      const won = rivalEnabled
        ? score >= rivalScore && correctCount >= Math.ceil(questions.length / 2)
        : correctCount >= Math.ceil(questions.length / 2);
      onComplete({
        won,
        score,
        coinsEarned: won ? game.rewardCoins : 40,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      setRivalPick(null);
      setRivalMsg('در حال خوندن سوال بعدی...');
      setRemovedIndices([]);
      setTimeLeft(QUESTION_SECONDS);
    }
  };

  const handleFiftyFifty = () => {
    if (fiftyUsed || selected !== null || !current) return;
    soundFx.click();
    setFiftyUsed(true);
    const wrong = [0, 1, 2, 3].filter((i) => i !== current.correctIdx);
    setRemovedIndices(wrong.slice(0, 2));
  };

  const handleExtraTime = () => {
    if (extraTimeUsed || selected !== null) return;
    soundFx.click();
    setExtraTimeUsed(true);
    setTimeLeft((t) => t + 10);
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={
        finished
          ? 'پایان مسابقه'
          : questions.length > 0
          ? `سوال ${index + 1} از ${questions.length} · امتیاز: ${score}`
          : 'در حال دریافت سوالات زنده...'
      }
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="max-w-xl mx-auto w-full space-y-4">
        {/* Live Trivia Source, Difficulty & Rival Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#120e24] border border-white/10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/20 border border-blue-400/30 text-blue-200 text-xs font-bold">
            <Globe className="w-3.5 h-3.5 text-blue-300" />
            <span>سوالات زنده ویکی‌پدیا</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-xl bg-black/30 p-0.5 border border-white/10">
              {(
                [
                  { id: 'balanced', label: 'متعادل و شیرین' },
                  { id: 'challenging', label: 'چالشی' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setDifficulty(d.id);
                    loadQuestions(d.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    difficulty === d.id ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setRivalEnabled((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                rivalEnabled
                  ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              {rivalEnabled ? 'دوئل با حریف (آرمان)' : 'تک‌نفره'}
            </button>
          </div>
        </div>

        {/* Live AI Rival Duel Bar */}
        {rivalEnabled && !loading && !errorMsg && (
          <div className="rounded-2xl bg-gradient-to-l from-[#181331] to-[#110e22] border border-blue-500/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 tabular-nums">
              <span className="font-black text-emerald-300">شما: {score}</span>
              <span className="text-slate-500">vs</span>
              <span className="font-black text-amber-300">آرمان: {rivalScore}</span>
            </div>
            <div className="text-[11px] text-slate-300 truncate max-w-[210px]">
              {rivalPick === null && !finished && selected === null
                ? 'آرمان در حال فکر کردن...'
                : rivalMsg}
            </div>
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl bg-[#120e24] border border-blue-500/35 p-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-blue-400 animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-200">
              در حال دریافت سوالات جذاب و خوش‌خوان...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="rounded-3xl bg-rose-950/30 border border-rose-500/40 p-6 text-center space-y-3">
            <p className="text-sm font-bold text-rose-200">{errorMsg}</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => loadQuestions(difficulty)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تلاش مجدد</span>
              </button>
            </div>
          </div>
        ) : finished ? (
          <div className="rounded-3xl bg-[#120e24] border border-blue-500/40 p-6 text-center space-y-4">
            <Award className="w-12 h-12 text-amber-400 mx-auto" />
            <h2 className="text-2xl font-black text-white">
              {rivalEnabled
                ? score >= rivalScore
                  ? 'برنده دوئل با آرمان شدید!'
                  : 'آرمان این دست را جلو افتاد!'
                : 'نتیجه مسابقه زنده'}
            </h2>
            <p className="text-sm text-slate-300 tabular-nums">
              پاسخ درست: <strong className="text-emerald-400">{correctCount}</strong> از{' '}
              {questions.length} سوال
            </p>
            <div className="inline-block px-5 py-2.5 rounded-2xl bg-blue-600/20 border border-blue-400/40 text-xl font-black text-blue-200 tabular-nums">
              امتیاز شما: {score} {rivalEnabled ? `· آرمان: ${rivalScore}` : ''}
            </div>
            <div>
              <button
                type="button"
                onClick={handleRestart}
                className="px-6 py-3 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold cursor-pointer"
              >
                سوالات جدید بگیر
              </button>
            </div>
          </div>
        ) : current ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-blue-300">
                منبع: {current.category}
              </span>
              <div className="flex items-center gap-3">
                {streak > 1 && (
                  <span className="text-xs font-black text-amber-300">کمبو x{streak}</span>
                )}
                <span
                  className={`text-sm font-black tabular-nums ${
                    timeLeft <= 6 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {timeLeft} ثانیه
                </span>
              </div>
            </div>

            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${Math.min(100, (timeLeft / QUESTION_SECONDS) * 100)}%` }}
              />
            </div>

            <div className="rounded-3xl bg-[#131029] border border-blue-500/35 p-5 shadow-lg">
              <h2 className="text-sm sm:text-base font-extrabold text-white leading-relaxed whitespace-pre-line">
                {current.q}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {current.options.map((opt, optIdx) => {
                const isRemoved = removedIndices.includes(optIdx);
                const isCorrect = optIdx === current.correctIdx;
                const isChosen = optIdx === selected;
                const isRivalChoice = selected !== null && rivalEnabled && rivalPick === optIdx;

                let style =
                  'bg-[#120e24] border-white/15 hover:border-blue-400/60 text-white';
                if (isRemoved) {
                  style = 'bg-white/5 border-white/5 text-slate-600 opacity-40 cursor-not-allowed';
                } else if (selected !== null) {
                  if (isCorrect) style = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                  else if (isChosen) style = 'bg-rose-500/25 border-rose-400 text-rose-100';
                  else style = 'bg-[#120e24] border-white/10 text-slate-400';
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={selected !== null || isRemoved}
                    onClick={() => handleSelect(optIdx)}
                    className={`min-h-[54px] px-4 py-3 rounded-2xl border text-right text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${style}`}
                  >
                    <span>{opt}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {isRivalChoice && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200">
                          آرمان
                        </span>
                      )}
                      {selected !== null && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      )}
                      {selected !== null && isChosen && !isCorrect && (
                        <XCircle className="w-5 h-5 text-rose-400" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {selected !== null && current.explanation && (
              <div className="rounded-2xl bg-blue-950/35 border border-blue-500/30 p-3.5 text-xs text-slate-200 leading-relaxed">
                <strong className="text-blue-300">دانستنی: </strong>
                {current.explanation}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={fiftyUsed || selected !== null}
                  onClick={handleFiftyFifty}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    fiftyUsed || selected !== null
                      ? 'bg-white/5 text-slate-500'
                      : 'bg-amber-500/20 border border-amber-400/40 text-amber-300'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>۵۰/۵۰</span>
                </button>
                <button
                  type="button"
                  disabled={extraTimeUsed || selected !== null}
                  onClick={handleExtraTime}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    extraTimeUsed || selected !== null
                      ? 'bg-white/5 text-slate-500'
                      : 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>+۱۰ ثانیه</span>
                </button>
              </div>

              {selected !== null && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {index + 1 >= questions.length ? 'مشاهده نتیجه' : 'سوال بعدی'}
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </GameArenaShell>
  );
};

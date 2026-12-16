import React, { useEffect, useMemo, useState } from 'react';
import { Delete, Globe, Lightbulb, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import type { LiveWordItem } from '../../logic/liveParsers';
import {
  PERSIAN_KEYBOARD_ROWS,
  evaluateGuess,
  getKeyboardStatuses,
  type LetterFeedback,
} from '../../logic/wordGuess';
import { fetchLiveWikiWords } from '../../services/liveApi';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

interface WordGuessGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

const MAX_ATTEMPTS = 6;

export const WordGuessGame: React.FC<WordGuessGameProps> = ({
  game,
  onBack,
  onComplete,
}) => {
  const [liveWords, setLiveWords] = useState<LiveWordItem[]>([]);
  const [wordIdx, setWordIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [revealedLetterPos, setRevealedLetterPos] = useState<number | null>(null);
  const [winStreak, setWinStreak] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  // Human-like rival "Sara" racing to solve the same 5-letter word
  const [rivalEnabled, setRivalEnabled] = useState(true);
  const [rivalRows, setRivalRows] = useState<LetterFeedback[][]>([]);
  const [rivalSolvedAt, setRivalSolvedAt] = useState<number | null>(null);

  const loadLiveWords = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const words = await fetchLiveWikiWords();
      setLiveWords(words);
      setWordIdx(0);
      setGuesses([]);
      setCurrentGuess('');
      setShowHint(false);
      setRevealedLetterPos(null);
      setRivalRows([]);
      setRivalSolvedAt(null);
      setStatus('playing');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در دریافت کلمه زنده');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLiveWords();
  }, []);

  const entry = liveWords[wordIdx];
  const target = entry?.word || '';

  const keyStatuses = useMemo(
    () => (target ? getKeyboardStatuses(guesses, target) : {}),
    [guesses, target]
  );

  const handleRestart = () => {
    soundFx.click();
    if (wordIdx + 1 < liveWords.length) {
      setWordIdx((i) => i + 1);
      setGuesses([]);
      setCurrentGuess('');
      setShowHint(false);
      setRevealedLetterPos(null);
      setRivalRows([]);
      setRivalSolvedAt(null);
      setStatus('playing');
    } else {
      loadLiveWords();
    }
  };

  const handleChar = (ch: string) => {
    if (status !== 'playing' || !target) return;
    if (Array.from(currentGuess).length >= 5) return;
    soundFx.click();
    setCurrentGuess((prev) => prev + ch);
  };

  const handleBackspace = () => {
    if (status !== 'playing') return;
    const chars = Array.from(currentGuess);
    if (chars.length === 0) return;
    soundFx.click();
    setCurrentGuess(chars.slice(0, -1).join(''));
  };

  const handleRevealOneLetter = () => {
    if (!target || revealedLetterPos !== null || status !== 'playing') return;
    soundFx.click();
    const pos = Math.floor(Math.random() * 5);
    setRevealedLetterPos(pos);
  };

  const stepRivalFeedback = (attemptNum: number): LetterFeedback[] => {
    const prev = rivalRows[rivalRows.length - 1] || [];
    const next: LetterFeedback[] = [];
    let greenCount = 0;
    for (let i = 0; i < 5; i++) {
      if (prev[i] === 'correct') {
        next.push('correct');
        greenCount += 1;
      } else if (Math.random() < 0.22 + attemptNum * 0.14) {
        next.push('correct');
        greenCount += 1;
      } else if (prev[i] === 'present' || Math.random() < 0.32) {
        next.push('present');
      } else {
        next.push('absent');
      }
    }
    if (greenCount === 5 && rivalSolvedAt === null) {
      setRivalSolvedAt(attemptNum);
    }
    return next;
  };

  const handleSubmit = () => {
    if (status !== 'playing' || !target) return;
    const chars = Array.from(currentGuess);
    if (chars.length !== 5) {
      soundFx.error();
      return;
    }
    const nextGuesses = [...guesses, currentGuess];
    setGuesses(nextGuesses);
    setCurrentGuess('');

    if (rivalEnabled && rivalSolvedAt === null) {
      const rivalEval = stepRivalFeedback(nextGuesses.length);
      setRivalRows((prev) => [...prev, rivalEval]);
    }

    if (currentGuess === target) {
      setStatus('won');
      const nextStreak = winStreak + 1;
      setWinStreak(nextStreak);
      const score = (MAX_ATTEMPTS - nextGuesses.length + 1) * 120 + nextStreak * 30;
      onComplete({
        won: true,
        score,
        coinsEarned: game.rewardCoins,
        xpEarned: game.rewardXp,
      });
    } else if (nextGuesses.length >= MAX_ATTEMPTS) {
      setStatus('lost');
      setWinStreak(0);
      onComplete({
        won: false,
        score: 40,
        coinsEarned: 25,
        xpEarned: 20,
      });
    } else {
      soundFx.cardFlip();
    }
  };

  const feedbackStyle = (fb: LetterFeedback) => {
    if (fb === 'correct') return 'bg-emerald-500 border-emerald-300 text-white';
    if (fb === 'present') return 'bg-amber-500 border-amber-300 text-slate-950';
    return 'bg-slate-800 border-slate-600 text-slate-300';
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={
        target
          ? `تلاش ${Math.min(guesses.length + 1, MAX_ATTEMPTS)} از ${MAX_ATTEMPTS} · برد پیاپی: ${winStreak}`
          : 'در حال استخراج کلمه از ویکی‌پدیا...'
      }
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="flex flex-col items-center gap-3.5 max-w-lg mx-auto w-full">
        {loading ? (
          <div className="w-full rounded-3xl bg-[#120e24] border border-amber-400/30 p-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-200">
              در حال دریافت کلمات زنده فارسی از ویکی‌پدیا...
            </p>
          </div>
        ) : errorMsg ? (
          <div className="w-full rounded-3xl bg-rose-950/30 border border-rose-500/40 p-6 text-center space-y-3">
            <p className="text-sm font-bold text-rose-200">{errorMsg}</p>
            <button
              type="button"
              onClick={loadLiveWords}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تلاش مجدد</span>
            </button>
          </div>
        ) : entry ? (
          <>
            {/* Live Wikipedia Clue, Rival Toggle & Letter Reveal */}
            <div className="w-full rounded-2xl bg-[#120e24] border border-amber-400/25 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                  <Globe className="w-3.5 h-3.5" />
                  <span>کلمه زنده از ویکی‌پدیا ({entry.sourceTitle})</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setRivalEnabled((v) => !v);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      rivalEnabled
                        ? 'bg-emerald-500/20 border border-emerald-400/35 text-emerald-200'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {rivalEnabled ? 'مسابقه با سارا' : 'تک‌نفره'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setShowHint(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold cursor-pointer"
                  >
                    سرنخ متن
                  </button>
                  <button
                    type="button"
                    disabled={revealedLetterPos !== null || status !== 'playing'}
                    onClick={handleRevealOneLetter}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600/30 disabled:opacity-40 text-violet-200 text-[11px] font-bold cursor-pointer"
                  >
                    <Lightbulb className="w-3 h-3" />
                    <span>کشف ۱ حرف</span>
                  </button>
                </div>
              </div>
              {showHint && (
                <p className="text-xs text-slate-200 leading-relaxed">{entry.hint}</p>
              )}
              {revealedLetterPos !== null && (
                <p className="text-xs text-emerald-300 font-bold">
                  حرف شماره {revealedLetterPos + 1}: «{Array.from(target)[revealedLetterPos]}»
                </p>
              )}

              {rivalEnabled && (
                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-slate-300">
                    {rivalSolvedAt
                      ? `سارا در حدس ${rivalSolvedAt} کلمه را پیدا کرد!`
                      : rivalRows.length > 0
                      ? `پیشرفت سارا (${rivalRows.length}/${MAX_ATTEMPTS}):`
                      : 'سارا منتظر اولین حدس شماست تا رقابت شروع بشه'}
                  </span>
                  <div className="flex gap-1">
                    {rivalRows.slice(-2).map((row, rIdx) => (
                      <div key={rIdx} className="flex gap-0.5">
                        {row.map((st, cIdx) => (
                          <span
                            key={cIdx}
                            className={`w-2.5 h-2.5 rounded-sm ${
                              st === 'correct'
                                ? 'bg-emerald-400'
                                : st === 'present'
                                ? 'bg-amber-400'
                                : 'bg-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 6x5 Grid */}
            <div className="grid grid-rows-6 gap-2 w-full max-w-[320px]">
              {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
                const guessWord =
                  rowIdx < guesses.length
                    ? guesses[rowIdx]
                    : rowIdx === guesses.length
                    ? currentGuess
                    : '';
                const chars = Array.from(guessWord);
                const isSubmitted = rowIdx < guesses.length;
                const evals = isSubmitted ? evaluateGuess(guessWord, target) : null;

                return (
                  <div key={rowIdx} className="grid grid-cols-5 gap-2">
                    {Array.from({ length: 5 }).map((__, colIdx) => {
                      const ch = chars[colIdx] || '';
                      const cellClass = evals
                        ? feedbackStyle(evals[colIdx])
                        : ch
                        ? 'bg-[#1e1838] border-violet-400 text-white'
                        : 'bg-[#100d1f] border-white/15 text-white';

                      return (
                        <div
                          key={colIdx}
                          className={`h-12 rounded-xl border-2 flex items-center justify-center text-lg sm:text-xl font-black transition-colors ${cellClass}`}
                        >
                          {ch}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {status !== 'playing' && (
              <div
                className={`w-full rounded-2xl p-4 text-center border ${
                  status === 'won'
                    ? 'bg-emerald-500/15 border-emerald-400/50'
                    : 'bg-rose-500/15 border-rose-400/50'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 text-base font-extrabold text-white">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  <span>
                    {status === 'won'
                      ? `آفرین! کلمه «${target}» را پیدا کردید (+${game.rewardCoins} سکه)`
                      : `کلمه درست «${target}» بود!`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="mt-3 px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                >
                  کلمه زنده بعدی
                </button>
              </div>
            )}

            {/* Persian Virtual Keyboard */}
            <div className="w-full space-y-1.5 pt-1">
              {PERSIAN_KEYBOARD_ROWS.map((row, rIdx) => (
                <div key={rIdx} className="flex justify-center gap-1">
                  {row.map((ch) => {
                    const st = keyStatuses[ch];
                    const btnStyle = st
                      ? feedbackStyle(st)
                      : 'bg-[#1a1530] border-white/10 text-slate-100 hover:bg-[#251f42]';
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleChar(ch)}
                        className={`h-10 min-w-[26px] sm:min-w-[34px] px-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${btnStyle}`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-6 h-11 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-sm font-black cursor-pointer"
                >
                  ثبت کلمه
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label="پاک کردن حرف"
                  className="px-4 h-11 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                  <span>پاک</span>
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </GameArenaShell>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, RotateCcw, Send, Sparkles, Trophy } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  ESM_FAMIL_CATEGORIES,
  ESM_FAMIL_LETTERS,
  generateBotEsmFamilAnswers,
  looksLikePlausiblePersianWord,
  normalizePersianWord,
  scoreEsmFamilRound,
  validateEsmFamilEntry,
  type EsmFamilCategoryId,
  type EsmFamilEntry,
} from '../../logic/esmFamilEngine';
import { verifyEsmFamilEntries } from '../../services/liveApi';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

const TOTAL_ROUNDS = 3;
const ROUND_SECONDS = 45;

function createEmptyEntry(): EsmFamilEntry {
  return { name: '', family: '', city: '', fruit: '', animal: '', object: '' };
}

function pickRandomLetter(exclude: string[]): string {
  const pool = ESM_FAMIL_LETTERS.filter((l) => !exclude.includes(l));
  const list = pool.length > 0 ? pool : [...ESM_FAMIL_LETTERS];
  return list[Math.floor(Math.random() * list.length)];
}

interface RoundSummary {
  round: number;
  letter: string;
  human: EsmFamilEntry;
  bot: EsmFamilEntry;
  humanScore: number;
  botScore: number;
  rows: Array<{ category: EsmFamilCategoryId; humanPts: number; botPts: number }>;
}

export const EsmFamilGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [round, setRound] = useState(1);
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  const [letter, setLetter] = useState<string>(() => pickRandomLetter([]));
  const [phase, setPhase] = useState<'typing' | 'review' | 'finished'>('typing');
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [entry, setEntry] = useState<EsmFamilEntry>(createEmptyEntry);
  const [totals, setTotals] = useState<{ human: number; bot: number }>({ human: 0, bot: 0 });
  const [lastSummary, setLastSummary] = useState<RoundSummary | null>(null);
  const [extraValid, setExtraValid] = useState<Partial<Record<EsmFamilCategoryId, string[]>>>({});
  const [serverRejected, setServerRejected] = useState<Partial<Record<EsmFamilCategoryId, string>>>({});
  const [verifyingMap, setVerifyingMap] = useState<Partial<Record<EsmFamilCategoryId, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);

  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Live debounced verification for plausible words not yet in the fast local dictionary
  useEffect(() => {
    if (phase !== 'typing') return;
    const pending: Partial<Record<EsmFamilCategoryId, string>> = {};
    for (const cat of ESM_FAMIL_CATEGORIES) {
      const raw = entry[cat.id].trim();
      if (!raw) continue;
      const localCheck = validateEsmFamilEntry(letter, cat.id, raw, extraValid);
      if (localCheck.valid || localCheck.reason !== 'not-in-dict') continue;
      if (!looksLikePlausiblePersianWord(raw)) continue;
      if (serverRejected[cat.id] === localCheck.normalized) continue;
      pending[cat.id] = raw;
    }
    const keys = Object.keys(pending) as EsmFamilCategoryId[];
    if (keys.length === 0) return;

    const timer = setTimeout(async () => {
      setVerifyingMap((prev) => {
        const next = { ...prev };
        for (const k of keys) next[k] = true;
        return next;
      });
      const validMap = await verifyEsmFamilEntries(letter, pending);
      setExtraValid((prev) => {
        const next = { ...prev };
        for (const k of keys) {
          if (validMap[k] && pending[k]) {
            next[k] = Array.from(new Set([...(next[k] || []), pending[k]!]));
          }
        }
        return next;
      });
      setServerRejected((prev) => {
        const next = { ...prev };
        for (const k of keys) {
          if (validMap[k] === false && pending[k]) {
            next[k] = normalizePersianWord(pending[k]!);
          }
        }
        return next;
      });
      setVerifyingMap((prev) => {
        const next = { ...prev };
        for (const k of keys) next[k] = false;
        return next;
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [entry, letter, phase, extraValid, serverRejected]);

  const submitCurrentRound = async () => {
    if (phase !== 'typing' || submitting) return;
    setSubmitting(true);

    let mergedExtra: Partial<Record<EsmFamilCategoryId, string[]>> = { ...extraValid };
    try {
      const unverified: Partial<Record<EsmFamilCategoryId, string>> = {};
      for (const cat of ESM_FAMIL_CATEGORIES) {
        const raw = entry[cat.id].trim();
        if (!raw) continue;
        const chk = validateEsmFamilEntry(letter, cat.id, raw, mergedExtra);
        if (!chk.valid && chk.reason === 'not-in-dict' && looksLikePlausiblePersianWord(raw)) {
          unverified[cat.id] = raw;
        }
      }
      if (Object.keys(unverified).length > 0) {
        const validMap = await verifyEsmFamilEntries(letter, unverified);
        for (const [k, isOk] of Object.entries(validMap) as Array<[EsmFamilCategoryId, boolean]>) {
          if (isOk && unverified[k]) {
            mergedExtra[k] = Array.from(new Set([...(mergedExtra[k] || []), unverified[k]!]));
          }
        }
        setExtraValid(mergedExtra);
      }
    } finally {
      setSubmitting(false);
    }

    soundFx.cardFlip();
    const botEntry = generateBotEsmFamilAnswers(letter);
    const scored = scoreEsmFamilRound(letter, { human: entry, bot: botEntry }, mergedExtra);

    const humanPts = scored.playerTotals.human || 0;
    const botPts = scored.playerTotals.bot || 0;
    const nextHuman = totals.human + humanPts;
    const nextBot = totals.bot + botPts;

    setTotals({ human: nextHuman, bot: nextBot });
    setLastSummary({
      round,
      letter,
      human: entry,
      bot: botEntry,
      humanScore: humanPts,
      botScore: botPts,
      rows: scored.perCategory.map((r) => ({
        category: r.category,
        humanPts: r.scores.human || 0,
        botPts: r.scores.bot || 0,
      })),
    });

    if (round >= TOTAL_ROUNDS) {
      setPhase('finished');
      const won = nextHuman >= nextBot;
      onComplete({
        won,
        score: Math.max(150, nextHuman * 8),
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else {
      setPhase('review');
    }
  };

  useEffect(() => {
    if (phase !== 'typing') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'typing' && secondsLeft === 0) {
      void submitCurrentRound();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, phase]);

  const startNextRound = () => {
    soundFx.click();
    const nextUsed = [...usedLetters, letter];
    const nextLetter = pickRandomLetter(nextUsed);
    setUsedLetters(nextUsed);
    setLetter(nextLetter);
    setRound((r) => r + 1);
    setEntry(createEmptyEntry());
    setExtraValid({});
    setServerRejected({});
    setVerifyingMap({});
    setSecondsLeft(ROUND_SECONDS);
    setPhase('typing');
  };

  const restartMatch = () => {
    soundFx.click();
    const first = pickRandomLetter([]);
    setRound(1);
    setUsedLetters([]);
    setLetter(first);
    setEntry(createEmptyEntry());
    setExtraValid({});
    setServerRejected({});
    setVerifyingMap({});
    setSecondsLeft(ROUND_SECONDS);
    setTotals({ human: 0, bot: 0 });
    setLastSummary(null);
    setPhase('typing');
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={`دور ${round} از ${TOTAL_ROUNDS} · حرف «${letter}» · امتیاز شما ${totals.human} به ${totals.bot}`}
      onBack={onBack}
      onRestart={restartMatch}
    >
      <div className="max-w-3xl w-full mx-auto space-y-4">
        {/* Top Letter & Timer Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-violet-950/90 via-[#171235] to-fuchsia-950/90 border border-violet-400/30 p-4 flex items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 flex items-center justify-center text-3xl font-black shadow-lg">
              {letter}
            </div>
            <div>
              <div className="text-sm sm:text-base font-extrabold text-white">
                حرف این دور: «{letter}»
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                کلمه تکی ۱۰ امتیاز · کلمه مشترک ۵ امتیاز · نامعتبر ۰
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-center">
            <div className="px-3.5 py-2 rounded-2xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                <span>زمان</span>
              </div>
              <div
                className={`text-xl font-black tabular-nums ${
                  secondsLeft <= 10 ? 'text-rose-400 animate-pulse' : 'text-emerald-300'
                }`}
              >
                {secondsLeft}s
              </div>
            </div>
          </div>
        </div>

        {/* Typing Phase */}
        {phase === 'typing' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCurrentRound();
            }}
            className="rounded-3xl bg-[#131029]/95 border border-white/10 p-4 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="grid sm:grid-cols-2 gap-3.5">
              {ESM_FAMIL_CATEGORIES.map((cat, idx) => {
                const value = entry[cat.id];
                const check = value.trim()
                  ? validateEsmFamilEntry(letter, cat.id, value, extraValid)
                  : null;
                const isVerifying = Boolean(verifyingMap[cat.id]);
                const isConfirmedInvalid =
                  check &&
                  !check.valid &&
                  check.reason === 'not-in-dict' &&
                  (!looksLikePlausiblePersianWord(value) || serverRejected[cat.id] === check.normalized);

                return (
                  <label key={cat.id} className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-200">{cat.label}</span>
                      {check && (
                        check.valid ? (
                          <span className="text-emerald-400">معتبر ✓</span>
                        ) : check.reason === 'wrong-letter' ? (
                          <span className="text-rose-400">با «{letter}» شروع شود</span>
                        ) : isVerifying ? (
                          <span className="text-amber-300">در حال بررسی...</span>
                        ) : isConfirmedInvalid ? (
                          <span className="text-rose-400">واژه معتبر در این دسته نیست</span>
                        ) : null
                      )}
                    </div>
                    <input
                      ref={(el) => {
                        inputRefs.current[cat.id] = el;
                      }}
                      type="text"
                      value={value}
                      onChange={(e) =>
                        setEntry((prev) => ({ ...prev, [cat.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && idx < ESM_FAMIL_CATEGORIES.length - 1) {
                          e.preventDefault();
                          const nextId = ESM_FAMIL_CATEGORIES[idx + 1].id;
                          inputRefs.current[nextId]?.focus();
                        }
                      }}
                      placeholder={`مثلاً با ${letter}...`}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/15 focus:border-violet-400 outline-none text-sm text-white placeholder:text-slate-500"
                    />
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-65 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'در حال بررسی واژگان...' : 'استپ! ثبت و محاسبه امتیاز'}</span>
            </button>
          </form>
        )}

        {/* Review / Match Finished Scorecard */}
        {phase !== 'typing' && lastSummary && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-[#131029]/95 border border-white/10 p-4 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>نتیجه دور {lastSummary.round} (حرف «{lastSummary.letter}»)</span>
              </h3>
              <div className="text-xs sm:text-sm font-black tabular-nums">
                <span className="text-emerald-300">شما +{lastSummary.humanScore}</span>
                <span className="mx-2 text-slate-500">|</span>
                <span className="text-rose-300">آرمان +{lastSummary.botScore}</span>
              </div>
            </div>

            <div className="divide-y divide-white/10 rounded-2xl border border-white/10 overflow-hidden bg-slate-950/50">
              <div className="grid grid-cols-[90px_1fr_1fr] bg-white/5 px-3 py-2 text-[11px] font-bold text-slate-400">
                <span>دسته‌بندی</span>
                <span>پاسخ شما</span>
                <span>پاسخ آرمان</span>
              </div>

              {ESM_FAMIL_CATEGORIES.map((cat) => {
                const row = lastSummary.rows.find((r) => r.category === cat.id)!;
                const hWord = lastSummary.human[cat.id].trim() || '—';
                const bWord = lastSummary.bot[cat.id].trim() || '—';
                return (
                  <div
                    key={cat.id}
                    className="grid grid-cols-[90px_1fr_1fr] items-center px-3 py-2.5 text-xs gap-2"
                  >
                    <span className="font-bold text-slate-300">{cat.label}</span>
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-white font-semibold truncate">{hWord}</span>
                      <span
                        className={`font-black tabular-nums shrink-0 ${
                          row.humanPts === 10
                            ? 'text-emerald-400'
                            : row.humanPts === 5
                            ? 'text-amber-300'
                            : 'text-rose-400/80'
                        }`}
                      >
                        +{row.humanPts}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-slate-300 font-semibold truncate">{bWord}</span>
                      <span
                        className={`font-black tabular-nums shrink-0 ${
                          row.botPts === 10
                            ? 'text-emerald-400'
                            : row.botPts === 5
                            ? 'text-amber-300'
                            : 'text-slate-500'
                        }`}
                      >
                        +{row.botPts}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {phase === 'review' ? (
              <button
                type="button"
                onClick={startNextRound}
                className="w-full py-3 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>شروع دور {round + 1} از {TOTAL_ROUNDS}</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-gradient-to-r from-emerald-900/60 to-violet-900/60 border border-emerald-400/40 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Trophy className="w-8 h-8 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-base font-extrabold text-white">
                      {totals.human >= totals.bot
                        ? 'تبریک! شما برنده اسم و فامیل شدید!'
                        : 'آرمان این مسابقه را برد!'}
                    </div>
                    <div className="text-xs text-slate-300 tabular-nums">
                      امتیاز کل: شما {totals.human} — آرمان {totals.bot}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={restartMatch}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>مسابقه جدید</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </GameArenaShell>
  );
};

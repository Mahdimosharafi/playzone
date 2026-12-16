import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyPasoorPlay,
  chooseBotPasoorCard,
  createInitialPasoorMatch,
  dealNextPasoorHand,
  getPasoorCaptureOptions,
  pickBestCaptureSubset,
  scorePasoorMatch,
  SUIT_LABELS,
  type PasoorMatchState,
  type PlayingCard,
} from '../../logic/pasoorEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

function formatRank(rank: number): string {
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

const PasoorCardFace: React.FC<{
  card: PlayingCard;
  highlighted?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md';
}> = ({ card, highlighted, selected, disabled, onClick, size = 'md' }) => {
  const suitInfo = SUIT_LABELS[card.suit];
  const isSpecial =
    (card.suit === 'diamonds' && card.rank === 10) ||
    (card.suit === 'clubs' && card.rank === 2);

  return (
    <motion.button
      type="button"
      whileHover={!disabled && onClick ? { y: -6 } : undefined}
      whileTap={!disabled && onClick ? { scale: 0.95 } : undefined}
      disabled={disabled || !onClick}
      onClick={onClick}
      aria-label={`${formatRank(card.rank)} ${suitInfo.name}`}
      className={`relative rounded-xl bg-white border-2 flex flex-col justify-between p-1.5 sm:p-2 shadow-lg transition-all select-none ${
        size === 'sm' ? 'w-14 h-20 sm:w-16 sm:h-24' : 'w-16 h-24 sm:w-20 sm:h-28'
      } ${
        selected
          ? 'border-amber-400 ring-4 ring-amber-400/50 -translate-y-2'
          : highlighted
          ? 'border-emerald-400 ring-2 ring-emerald-400/60 shadow-[0_0_18px_rgba(16,185,129,0.5)]'
          : 'border-slate-300'
      } ${onClick && !disabled ? 'cursor-pointer' : 'cursor-default'} ${
        disabled ? 'opacity-65' : ''
      }`}
    >
      <div className={`flex items-center justify-between text-xs sm:text-sm font-black ${suitInfo.color}`}>
        <span>{formatRank(card.rank)}</span>
        <span>{suitInfo.symbol}</span>
      </div>
      <div className={`text-2xl sm:text-3xl leading-none text-center ${suitInfo.color}`}>
        {suitInfo.symbol}
      </div>
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-bold ${suitInfo.color}`}>{suitInfo.symbol}</span>
        {isSpecial && (
          <span className="text-[9px] font-black text-amber-700 bg-amber-100 px-1 rounded">
            {card.rank === 10 ? '+۳' : '+۲'}
          </span>
        )}
      </div>
    </motion.button>
  );
};

export const PasoorGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [match, setMatch] = useState<PasoorMatchState>(() => createInitialPasoorMatch());
  const [selectedHandId, setSelectedHandId] = useState<string | null>(null);
  const [soorBanner, setSoorBanner] = useState<string | null>(null);

  const selectedCard = useMemo(
    () => match.hands[0].find((c) => c.id === selectedHandId) || null,
    [match.hands, selectedHandId]
  );

  const captureOptions = useMemo(
    () => (selectedCard ? getPasoorCaptureOptions(selectedCard, match.floor) : []),
    [selectedCard, match.floor]
  );

  const highlightIds = useMemo(() => {
    const ids = new Set<string>();
    captureOptions.forEach((opt) => opt.forEach((c) => ids.add(c.id)));
    return ids;
  }, [captureOptions]);

  const breakdown = useMemo(() => scorePasoorMatch(match), [match]);

  const restartGame = () => {
    soundFx.click();
    setMatch(createInitialPasoorMatch());
    setSelectedHandId(null);
    setSoorBanner(null);
  };

  const handleFinishOutcome = (nextState: PasoorMatchState) => {
    const won = nextState.matchWinner === 0;
    onComplete({
      won,
      score: Math.max(250, nextState.matchScores[0] * 20),
      coinsEarned: won ? game.rewardCoins : 45,
      xpEarned: won ? game.rewardXp : 30,
    });
  };

  const startNextHand = () => {
    if (!match.handFinished || match.finished) return;
    soundFx.cardFlip();
    setSelectedHandId(null);
    setSoorBanner(null);
    setMatch((prev) => dealNextPasoorHand(prev));
  };

  const playHumanCard = (card: PlayingCard, subset?: PlayingCard[]) => {
    if (match.turn !== 0 || match.finished || match.handFinished) return;
    const chosenIds = subset?.map((c) => c.id);
    const res = applyPasoorPlay(match, 0, card.id, chosenIds);
    if (res.error) return;

    if (res.scoredSoor) {
      soundFx.trickSweep();
      setSoorBanner('سور! (+۵ امتیاز)');
      setTimeout(() => setSoorBanner(null), 1600);
    } else if (res.capturedCount > 0) {
      soundFx.cardFlip();
    } else {
      soundFx.click();
    }

    setSelectedHandId(null);
    setMatch(res.nextState);
    if (res.nextState.finished) {
      handleFinishOutcome(res.nextState);
    }
  };

  const handleHandCardClick = (card: PlayingCard) => {
    if (match.turn !== 0 || match.finished || match.handFinished) return;
    const opts = getPasoorCaptureOptions(card, match.floor);
    if (opts.length <= 1) {
      // Directly capture (or drop onto floor if 0 captures)
      playHumanCard(card, opts[0]);
      return;
    }
    // Multiple capture combinations exist: select card so user can pick combination or click again for best
    if (selectedHandId === card.id) {
      playHumanCard(card, pickBestCaptureSubset(opts));
    } else {
      soundFx.click();
      setSelectedHandId(card.id);
    }
  };

  // Bot turn automation
  useEffect(() => {
    if (match.finished || match.handFinished || match.turn !== 1 || match.hands[1].length === 0) return;
    const timer = setTimeout(() => {
      const chosen = chooseBotPasoorCard(match.hands[1], match.floor);
      const res = applyPasoorPlay(match, 1, chosen.id);
      if (res.scoredSoor) {
        soundFx.trickSweep();
        setSoorBanner('سور برای آرمان!');
        setTimeout(() => setSoorBanner(null), 1600);
      } else {
        soundFx.cardFlip();
      }
      setMatch(res.nextState);
      if (res.nextState.finished) {
        handleFinishOutcome(res.nextState);
      }
    }, 820);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match]);

  return (
    <GameArenaShell
      game={game}
      statusBadge={match.statusText}
      onBack={onBack}
      onRestart={restartGame}
    >
      <div className="grid lg:grid-cols-[1fr_310px] gap-4 items-start">
        {/* Main Felt Table */}
        <div className="relative rounded-3xl bg-gradient-to-b from-[#0f4432] via-[#0c3527] to-[#08261c] border-2 border-emerald-500/30 p-4 sm:p-6 shadow-2xl space-y-5 overflow-hidden">
          {soorBanner && (
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 font-black text-sm shadow-xl"
            >
              {soorBanner}
            </motion.div>
          )}

          {/* Top Bot Hand (Back Faces) */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold text-white">آرمان (حریف)</span>
              <span className="text-xs text-emerald-200/80 tabular-nums">
                ({match.captured[1].length} کارت جمع‌شده)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {match.hands[1].map((c) => (
                <div
                  key={c.id}
                  className="w-10 h-14 sm:w-12 sm:h-16 rounded-lg bg-gradient-to-br from-violet-700 to-indigo-900 border border-violet-300/40 shadow"
                />
              ))}
            </div>
          </div>

          {/* Center Floor */}
          <div className="rounded-2xl bg-black/25 border border-white/10 p-4 min-h-[150px] flex flex-col items-center justify-center gap-3">
            <div className="text-[11px] font-bold text-emerald-200/80 tabular-nums">
              دست {match.handNumber} (تا امتیاز {match.targetScore}) · دور {match.roundNumber} از ۶ · کارت‌های زمین ({match.floor.length})
            </div>

            {match.floor.length === 0 ? (
              <p className="text-xs text-emerald-100/70">زمین خالی است</p>
            ) : (
              <div dir="ltr" className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                {match.floor.map((c) => (
                  <PasoorCardFace
                    key={c.id}
                    card={c}
                    size="sm"
                    highlighted={highlightIds.has(c.id)}
                  />
                ))}
              </div>
            )}

            {/* Multi-combination selector when player holds a card matching 2+ floor combos */}
            {selectedCard && captureOptions.length > 1 && (
              <div className="w-full pt-2 border-t border-white/10 space-y-1.5 text-center">
                <p className="text-xs font-bold text-amber-300">
                  چند ترکیب جمع‌آوری برای {formatRank(selectedCard.rank)} وجود دارد — یکی را بزنید:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {captureOptions.map((subset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => playHumanCard(selectedCard, subset)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      {subset.map((x) => `${formatRank(x.rank)}${SUIT_LABELS[x.suit].symbol}`).join(' + ')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Human Hand */}
          <div className="space-y-2 text-center">
            <div className="flex items-center justify-between text-xs text-emerald-100">
              <span className="font-extrabold">
                دست شما ({match.turn === 0 && !match.finished && !match.handFinished ? 'نوبت شماست' : match.handFinished ? 'پایان دست' : 'صبر کنید...'})
              </span>
              <span className="tabular-nums">بانک باقی‌مانده: {match.deck.length} کارت</span>
            </div>

            <div dir="ltr" className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1">
              {match.hands[0].map((card) => (
                <PasoorCardFace
                  key={card.id}
                  card={card}
                  selected={selectedHandId === card.id}
                  highlighted={
                    match.turn === 0 &&
                    !match.handFinished &&
                    !match.finished &&
                    getPasoorCaptureOptions(card, match.floor).length > 0
                  }
                  disabled={match.turn !== 0 || match.finished || match.handFinished}
                  onClick={() => handleHandCardClick(card)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Live Scoreboard Sidebar */}
        <div className="space-y-3">
          {/* Cumulative 63-Point Match Progress */}
          <div className="rounded-3xl bg-[#161130]/95 border border-amber-400/30 p-4 space-y-2.5 shadow-xl">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-amber-300">مسابقه کل تا {match.targetScore} امتیاز</span>
              <span className="text-slate-300 tabular-nums">دست {match.handNumber}</span>
            </div>
            {[
              { label: 'شما', score: match.matchScores[0], bar: 'bg-emerald-400', text: 'text-emerald-300' },
              { label: 'آرمان', score: match.matchScores[1], bar: 'bg-rose-400', text: 'text-rose-300' },
            ].map((item) => {
              const pct = Math.min(100, Math.round((item.score / match.targetScore) * 100));
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={item.text}>{item.label}</span>
                    <span className="text-white tabular-nums">
                      {item.score} / {match.targetScore}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-3xl bg-[#131029]/95 border border-white/10 p-4 space-y-3 shadow-xl">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>جدول امتیاز دست {match.handNumber}</span>
            </h3>

            <div className="grid grid-cols-[1.6fr_52px_52px] text-[11px] font-bold text-slate-400 pb-1 border-b border-white/10">
              <span>آیتم</span>
              <span className="text-center text-emerald-300">شما</span>
              <span className="text-center text-rose-300">آرمان</span>
            </div>

            {[
              { label: '۷+ گشنیز (+۷)', a: breakdown.clubsCount[0], b: breakdown.clubsCount[1] },
              { label: '۱۰ خشت (+۳)', a: breakdown.tenDiamonds[0], b: breakdown.tenDiamonds[1] },
              { label: '۲ گشنیز (+۲)', a: breakdown.twoClubs[0], b: breakdown.twoClubs[1] },
              { label: 'آس‌ها (+۱)', a: breakdown.aces[0], b: breakdown.aces[1] },
              { label: 'سربازها (+۱)', a: breakdown.jacks[0], b: breakdown.jacks[1] },
              { label: 'سور (+۵)', a: breakdown.soorPoints[0], b: breakdown.soorPoints[1] },
            ].map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[1.6fr_52px_52px] text-xs items-center py-1 border-b border-white/5"
              >
                <span className="text-slate-300 font-semibold whitespace-nowrap">{row.label}</span>
                <span className="text-center font-extrabold tabular-nums text-white">{row.a}</span>
                <span className="text-center font-extrabold tabular-nums text-white">{row.b}</span>
              </div>
            ))}

            <div className="grid grid-cols-[1.6fr_52px_52px] items-center pt-1 text-sm font-black">
              <span className="text-amber-300">مجموع این دست</span>
              <span className="text-center tabular-nums text-emerald-300">
                {breakdown.totals[0]}
              </span>
              <span className="text-center tabular-nums text-rose-300">
                {breakdown.totals[1]}
              </span>
            </div>
          </div>

          {match.handFinished && !match.finished && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-gradient-to-br from-amber-900/60 to-slate-900 border border-amber-400/40 p-4 text-center space-y-2.5"
            >
              <div className="text-sm font-extrabold text-white">
                دست {match.handNumber} تمام شد!
              </div>
              <p className="text-xs text-slate-200 tabular-nums">
                امتیاز این دست: شما +{match.lastHandBreakdown?.totals[0] ?? 0} — آرمان +{match.lastHandBreakdown?.totals[1] ?? 0}
              </p>
              <p className="text-xs text-amber-200 font-bold tabular-nums">
                مجموع کل: شما {match.matchScores[0]} از {match.targetScore} — آرمان {match.matchScores[1]} از {match.targetScore}
              </p>
              <button
                type="button"
                onClick={startNextHand}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer"
              >
                شروع دست {match.handNumber + 1}
              </button>
            </motion.div>
          )}

          {match.finished && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-gradient-to-br from-emerald-900/80 to-slate-900 border border-emerald-400/40 p-4 text-center space-y-3"
            >
              <Trophy className="w-9 h-9 text-amber-300 mx-auto" />
              <div className="text-base font-extrabold text-white">
                {match.matchWinner === 0
                  ? 'تبریک! در مسابقه ۶۳ امتیازی برنده شدید!'
                  : 'آرمان به امتیاز ۶۳ رسید و مسابقه را برد!'}
              </div>
              <p className="text-xs text-slate-300 tabular-nums">
                نتیجه نهایی کل: شما {match.matchScores[0]} — آرمان {match.matchScores[1]}
              </p>
              <button
                type="button"
                onClick={restartGame}
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>مسابقه جدید</span>
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </GameArenaShell>
  );
};

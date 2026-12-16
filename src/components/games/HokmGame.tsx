import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Crown, Flame, Sparkles, Trophy } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  SUIT_LABELS,
  chooseBotHokmCard,
  dealHokmTwoStage,
  determineTrickWinner,
  getHokmBotReaction,
  getLegalHokmCards,
  resolveHokmHandScore,
  sortHokmHand,
  type PlayingCard,
  type Suit,
  type TrickPlay,
} from '../../logic/hokmEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

const SEAT_NAMES = ['شما', 'کیان', 'سارا (یار)', 'پویا'];

// Entry offset from each seat & sweep target toward winner seat
const SEAT_VECTORS: Record<number, { x: number; y: number }> = {
  0: { x: 0, y: 85 },
  1: { x: 105, y: 0 },
  2: { x: 0, y: -85 },
  3: { x: -105, y: 0 },
};

function pickBotTrumpSuit(firstFive: PlayingCard[]): Suit {
  const scores: Record<Suit, number> = { spades: 0, hearts: 0, clubs: 0, diamonds: 0 };
  for (const card of firstFive) {
    scores[card.suit] += card.rank + 4;
  }
  return (Object.keys(scores) as Suit[]).sort((a, b) => scores[b] - scores[a])[0];
}

export const HokmGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const initialDeal = useMemo(() => dealHokmTwoStage(), []);

  const [hakem, setHakem] = useState<number>(0);
  const [hands, setHands] = useState<PlayingCard[][]>(initialDeal.firstFive);
  const [remainingEight, setRemainingEight] = useState<PlayingCard[][]>(initialDeal.remainingEight);
  const [trumpSuit, setTrumpSuit] = useState<Suit | null>(null);
  const [currentTrick, setCurrentTrick] = useState<TrickPlay[]>([]);
  const [playedCards, setPlayedCards] = useState<PlayingCard[]>([]);
  const [seatReaction, setSeatReaction] = useState<{ seat: number; text: string } | null>(null);
  const [trickSweep, setTrickSweep] = useState<{ winnerSeat: number; sweeping: boolean } | null>(null);
  const [seatTrickPiles, setSeatTrickPiles] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [turn, setTurn] = useState<number>(0);
  const [ourTricks, setOurTricks] = useState(0);
  const [theirTricks, setTheirTricks] = useState(0);
  const [ourSets, setOurSets] = useState(0);
  const [theirSets, setTheirSets] = useState(0);
  const [roundLog, setRoundLog] = useState('با توجه به ۵ کارت اول خود، حکم را انتخاب کنید!');
  const [handBanner, setHandBanner] = useState<string | null>(null);
  const [matchNote, setMatchNote] = useState<string | null>(null);
  const [matchOver, setMatchOver] = useState<'won' | 'lost' | null>(null);
  const nextHandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (nextHandTimerRef.current) {
        clearTimeout(nextHandTimerRef.current);
      }
    };
  }, []);

  const startNewHand = (nextHakem: number, resetSets: boolean) => {
    if (nextHandTimerRef.current) {
      clearTimeout(nextHandTimerRef.current);
      nextHandTimerRef.current = null;
    }
    const deal = dealHokmTwoStage();
    setHakem(nextHakem);
    setHands(deal.firstFive);
    setRemainingEight(deal.remainingEight);
    setTrumpSuit(null);
    setCurrentTrick([]);
    setPlayedCards([]);
    setSeatReaction(null);
    setTrickSweep(null);
    setSeatTrickPiles([0, 0, 0, 0]);
    setTurn(nextHakem);
    setOurTricks(0);
    setTheirTricks(0);
    setHandBanner(null);
    if (resetSets) {
      setOurSets(0);
      setTheirSets(0);
      setMatchNote(null);
      setMatchOver(null);
    }
    setRoundLog(
      nextHakem === 0
        ? 'شما حاکم هستید! با ۵ کارت اول خال حکم را تعیین کنید.'
        : `حاکم این دست ${SEAT_NAMES[nextHakem]} است؛ در حال بررسی کارت‌ها...`
    );
  };

  const handleRestart = () => {
    soundFx.click();
    startNewHand(0, true);
  };

  const finalizeTrumpSelection = (chosenSuit: Suit) => {
    soundFx.success();
    setTrumpSuit(chosenSuit);
    setHands((prev) =>
      prev.map((five, idx) => sortHokmHand([...five, ...remainingEight[idx]]))
    );
    setTurn(hakem);
    setRoundLog(
      `حکم ${SUIT_LABELS[chosenSuit].name} ${SUIT_LABELS[chosenSuit].symbol} اعلام شد و ۸ کارت باقی‌مانده پخش شد.`
    );
  };

  useEffect(() => {
    if (trumpSuit !== null || hakem === 0 || matchOver) return;
    const timer = setTimeout(() => {
      const botTrump = pickBotTrumpSuit(hands[hakem]);
      finalizeTrumpSelection(botTrump);
    }, 950);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trumpSuit, hakem, matchOver]);

  const leadSuit = currentTrick.length > 0 ? currentTrick[0].card.suit : null;
  const legalHumanIds = new Set(getLegalHokmCards(hands[0], leadSuit).map((c) => c.id));

  useEffect(() => {
    if (!trumpSuit || matchOver || handBanner) return;

    if (currentTrick.length === 4) {
      const winner = determineTrickWinner(currentTrick, trumpSuit);
      // Step 1: Spotlight winning card immediately
      setTrickSweep({ winnerSeat: winner, sweeping: false });
      setRoundLog(`${SEAT_NAMES[winner]} برنده این دست شد!`);

      // Step 2: Sweep all 4 cards flying toward the winner's name
      const sweepTimer = setTimeout(() => {
        soundFx.trickSweep();
        setTrickSweep({ winnerSeat: winner, sweeping: true });
      }, 450);

      // Step 3: Collect trick onto winner pile and advance state
      const resolveTimer = setTimeout(() => {
        const weWonTrick = winner === 0 || winner === 2;
        const nextOur = ourTricks + (weWonTrick ? 1 : 0);
        const nextTheir = theirTricks + (weWonTrick ? 0 : 1);

        setOurTricks(nextOur);
        setTheirTricks(nextTheir);
        setSeatTrickPiles((prev) => {
          const copy: [number, number, number, number] = [...prev] as [number, number, number, number];
          copy[winner] += 1;
          return copy;
        });
        setCurrentTrick([]);
        setTrickSweep(null);
        setSeatReaction(null);
        setTurn(winner);
        setRoundLog(`${SEAT_NAMES[winner]} دست را جمع کرد! نوبت اوست.`);

        const handRes = resolveHokmHandScore(
          nextOur,
          nextTheir,
          ourSets,
          theirSets,
          hakem,
          7
        );

        if (handRes) {
          setOurSets(handRes.nextTeam0Sets);
          setTheirSets(handRes.nextTeam1Sets);

          const weWonHand = handRes.winnerTeam === 'team0';
          const kotBanner = handRes.isHakemKot
            ? weWonHand
              ? 'حاکم کُت کردید! ۷ دست پیاپی (+۳ امتیاز کامل)'
              : 'حاکم کُت شدید! حریف ۷ دست پیاپی برد (+۳ امتیاز)'
            : handRes.isKot
            ? weWonHand
              ? 'کُت کردید! ۷ دست پیاپی (+۲ امتیاز کامل)'
              : 'کُت شدید! تیم حریف ۷ دست پیاپی برد (+۲ امتیاز)'
            : weWonHand
            ? 'این دست کامل را بردید! (+۱ امتیاز)'
            : 'تیم حریف این دست را برد (+۱ امتیاز).';

          setHandBanner(kotBanner);

          if (handRes.matchWinner) {
            const matchWon = handRes.matchWinner === 'team0';
            setMatchNote(kotBanner);
            setMatchOver(matchWon ? 'won' : 'lost');
            onComplete({
              won: matchWon,
              score: handRes.nextTeam0Sets * 100 + nextOur * 10,
              coinsEarned: matchWon
                ? game.rewardCoins + (handRes.isHakemKot ? 180 : handRes.isKot ? 120 : 0)
                : 40,
              xpEarned: matchWon ? game.rewardXp : 35,
            });
          } else {
            const nextHakem = handRes.nextHakemSeat;
            if (nextHandTimerRef.current) {
              clearTimeout(nextHandTimerRef.current);
            }
            nextHandTimerRef.current = setTimeout(() => {
              nextHandTimerRef.current = null;
              startNewHand(nextHakem, false);
            }, 1900);
          }
        }
      }, 980);

      return () => {
        clearTimeout(sweepTimer);
        clearTimeout(resolveTimer);
      };
    }

    if (turn !== 0) {
      const thinkDelay = 480 + Math.floor(Math.random() * 340);
      const timer = setTimeout(() => {
        const botHand = hands[turn];
        if (!botHand || botHand.length === 0) return;
        const card = chooseBotHokmCard(botHand, currentTrick, trumpSuit, { playedCards });
        const banter = getHokmBotReaction(turn, card, currentTrick, trumpSuit);
        soundFx.cardFlip();
        if (banter) setSeatReaction({ seat: turn, text: banter });
        setHands((prev) =>
          prev.map((h, i) => (i === turn ? h.filter((c) => c.id !== card.id) : h))
        );
        setPlayedCards((prev) => [...prev, card]);
        setCurrentTrick((prev) => [...prev, { player: turn, card }]);
        setTurn((turn + 1) % 4);
      }, thinkDelay);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trumpSuit, matchOver, handBanner, currentTrick, turn, hands, ourTricks, theirTricks]);

  const handlePlayCard = (card: PlayingCard) => {
    if (!trumpSuit || turn !== 0 || currentTrick.length >= 4 || matchOver || handBanner) return;
    if (!legalHumanIds.has(card.id)) {
      soundFx.error();
      return;
    }
    soundFx.cardFlip();
    setHands((prev) => prev.map((h, i) => (i === 0 ? h.filter((c) => c.id !== card.id) : h)));
    setPlayedCards((prev) => [...prev, card]);
    setCurrentTrick((prev) => [...prev, { player: 0, card }]);
    setTurn(1);
  };

  const trickBySeat = (seat: number) => currentTrick.find((p) => p.player === seat)?.card;

  const renderSeatBadge = (seat: number) => {
    const isTurn = turn === seat && !!trumpSuit && !trickSweep;
    const isTrickWinner = trickSweep?.winnerSeat === seat;
    return (
      <motion.div
        animate={isTrickWinner ? { scale: [1, 1.12, 1] } : { scale: 1 }}
        transition={{ duration: 0.4 }}
        className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-colors ${
          isTrickWinner
            ? 'bg-amber-400 text-slate-950 border-white shadow-[0_0_20px_rgba(251,191,36,0.85)]'
            : isTurn
            ? 'bg-amber-400/20 border-amber-300 text-amber-200'
            : 'bg-black/35 border-white/15 text-slate-200'
        }`}
      >
        {hakem === seat && <Crown className="w-3.5 h-3.5 text-amber-400" />}
        <span>{SEAT_NAMES[seat]}</span>
        <span className="text-[10px] opacity-80 tabular-nums">({hands[seat].length})</span>
        {seatTrickPiles[seat] > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-[10px] font-black tabular-nums">
            +{seatTrickPiles[seat]}
          </span>
        )}
      </motion.div>
    );
  };

  const renderTableCard = (seat: number, card: PlayingCard | undefined, placeholder: string, active: boolean) => {
    if (!card) {
      return (
        <div
          className={`w-14 h-20 rounded-xl border border-dashed flex items-center justify-center text-[10px] font-bold transition-colors ${
            active
              ? 'border-amber-400/80 bg-amber-400/10 text-amber-200 animate-pulse'
              : 'border-white/15 bg-black/20 text-slate-500'
          }`}
        >
          {placeholder}
        </div>
      );
    }

    const suitInfo = SUIT_LABELS[card.suit];
    const origin = SEAT_VECTORS[seat] || { x: 0, y: 40 };
    const sweepDest =
      trickSweep?.sweeping && trickSweep.winnerSeat !== null
        ? SEAT_VECTORS[trickSweep.winnerSeat]
        : null;
    const isWinningCard = trickSweep?.winnerSeat === seat;

    return (
      <motion.div
        key={card.id}
        initial={{ opacity: 0, scale: 0.72, x: origin.x, y: origin.y }}
        animate={
          sweepDest
            ? {
                opacity: 0,
                scale: 0.38,
                x: sweepDest.x * 1.15,
                y: sweepDest.y * 1.15,
                rotate: seat === trickSweep?.winnerSeat ? 0 : 12,
              }
            : { opacity: 1, scale: isWinningCard ? 1.1 : 1, x: 0, y: 0 }
        }
        transition={{ duration: sweepDest ? 0.48 : 0.25, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-14 h-20 rounded-xl bg-gradient-to-b from-white to-slate-100 border-2 flex flex-col justify-between p-1.5 ${
          isWinningCard
            ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.9)] z-20'
            : 'border-slate-300 shadow-[0_8px_20px_rgba(0,0,0,0.45)]'
        }`}
      >
        {isWinningCard && (
          <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
            <Crown className="w-3 h-3" />
          </span>
        )}
        <span className={`text-xs font-black leading-none ${suitInfo.color}`}>{card.label}</span>
        <span className={`text-2xl leading-none self-center ${suitInfo.color}`}>
          {suitInfo.symbol}
        </span>
        <span className={`text-[10px] font-bold leading-none self-end ${suitInfo.color}`}>
          {suitInfo.symbol}
        </span>
      </motion.div>
    );
  };

  const renderCardBackFan = (count: number) => (
    <div dir="ltr" className="flex items-center justify-center">
      {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
        <span
          key={i}
          className="w-3.5 h-5 -ml-1.5 first:ml-0 rounded-[3px] bg-gradient-to-br from-indigo-700 to-purple-900 border border-indigo-300/40 shadow-sm"
        />
      ))}
    </div>
  );

  return (
    <GameArenaShell
      game={game}
      statusBadge={
        trumpSuit
          ? `حکم: ${SUIT_LABELS[trumpSuit].name} ${SUIT_LABELS[trumpSuit].symbol} · دست ${ourTricks}-${theirTricks} · امتیاز کل ${ourSets}-${theirSets}`
          : `امتیاز کل: شما ${ourSets} - ${theirSets} حریف`
      }
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="max-w-2xl mx-auto w-full space-y-3.5">
        {/* Score & Match Strip */}
        <div className="grid grid-cols-3 gap-2 px-3 py-2.5 rounded-2xl bg-[#120e24] border border-purple-500/30 text-center">
          <div>
            <div className="text-[11px] text-slate-400">تیم شما و سارا</div>
            <div className="text-sm font-black text-emerald-300 tabular-nums">
              {ourSets} / 7 <span className="text-xs text-slate-400">(دست {ourTricks})</span>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center border-x border-white/10">
            <span className="text-[11px] text-slate-400">خال حکم</span>
            <span className="text-sm font-black text-amber-300">
              {trumpSuit ? `${SUIT_LABELS[trumpSuit].name} ${SUIT_LABELS[trumpSuit].symbol}` : 'نامشخص'}
            </span>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">تیم کیان و پویا</div>
            <div className="text-sm font-black text-rose-300 tabular-nums">
              {theirSets} / 7 <span className="text-xs text-slate-400">(دست {theirTricks})</span>
            </div>
          </div>
        </div>

        {/* Live 7-Consecutive Kot Threat Bar */}
        {trumpSuit && !matchOver && ((ourTricks >= 3 && theirTricks === 0) || (theirTricks >= 3 && ourTricks === 0)) && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/45 px-3 py-1.5 flex items-center justify-center gap-1.5 text-xs font-black text-amber-200">
            <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="tabular-nums">
              {ourTricks >= 3 && theirTricks === 0
                ? `در مسیر کُت! ${ourTricks} از ۷ دست پشت‌سرهم بدون باخت`
                : `خطر کُت! حریف ${theirTricks} از ۷ دست پشت‌سرهم را برده`}
            </span>
          </div>
        )}

        {/* Realistic 4-Seat Velvet Card Table with Trick Sweep */}
        <div className="relative rounded-3xl bg-[radial-gradient(circle_at_center,#1b4d3e_0%,#0f2d27_65%,#081716_100%)] border-4 border-amber-900/70 shadow-2xl p-4 sm:p-5 space-y-4 overflow-hidden">
          {/* North Seat (Partner) */}
          <div className="flex flex-col items-center gap-1 relative">
            {renderSeatBadge(2)}
            {seatReaction?.seat === 2 && (
              <motion.span
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="px-2.5 py-0.5 rounded-full bg-white text-slate-950 text-[10px] font-black shadow-md"
              >
                {seatReaction.text}
              </motion.span>
            )}
            {renderCardBackFan(hands[2].length)}
          </div>

          {!trumpSuit ? (
            <div className="py-5 text-center space-y-3 bg-black/25 rounded-2xl border border-white/10 px-4">
              {hakem === 0 ? (
                <>
                  <p className="text-sm font-extrabold text-white">
                    ۵ کارت اول شما آماده است! خال «حکم» را انتخاب کنید تا ۸ کارت بعدی پخش شود:
                  </p>
                  <div className="flex justify-center gap-2.5 flex-wrap">
                    {(['spades', 'hearts', 'clubs', 'diamonds'] as Suit[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => finalizeTrumpSelection(s)}
                        className="px-4 py-2.5 rounded-2xl bg-white text-slate-900 font-extrabold text-sm hover:scale-105 transition-transform cursor-pointer flex items-center gap-1.5 shadow-lg"
                      >
                        <span className={SUIT_LABELS[s].color}>{SUIT_LABELS[s].symbol}</span>
                        <span>{SUIT_LABELS[s].name}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm font-bold text-amber-200 animate-pulse">{roundLog}</p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 relative">
              <div className="flex flex-col items-center gap-1.5 w-24">
                {renderSeatBadge(1)}
                {seatReaction?.seat === 1 && (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="px-2 py-0.5 rounded-full bg-white text-slate-950 text-[10px] font-black shadow"
                  >
                    {seatReaction.text}
                  </motion.span>
                )}
                {renderCardBackFan(hands[1].length)}
              </div>

              <div dir="ltr" className="grid grid-cols-3 grid-rows-3 gap-1.5 items-center justify-items-center relative">
                <div className="col-start-2 row-start-1">
                  {renderTableCard(2, trickBySeat(2), 'سارا', turn === 2)}
                </div>
                <div className="col-start-1 row-start-2">
                  {renderTableCard(3, trickBySeat(3), 'پویا', turn === 3)}
                </div>
                <div className="col-start-3 row-start-2">
                  {renderTableCard(1, trickBySeat(1), 'کیان', turn === 1)}
                </div>
                <div className="col-start-2 row-start-3">
                  {renderTableCard(0, trickBySeat(0), 'شما', turn === 0)}
                </div>
              </div>

              <div className="flex flex-col items-center gap-1.5 w-24">
                {renderSeatBadge(3)}
                {seatReaction?.seat === 3 && (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="px-2 py-0.5 rounded-full bg-white text-slate-950 text-[10px] font-black shadow"
                  >
                    {seatReaction.text}
                  </motion.span>
                )}
                {renderCardBackFan(hands[3].length)}
              </div>
            </div>
          )}

          {/* Trick Winner Floating Callout */}
          <AnimatePresence>
            {trickSweep && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex justify-center"
              >
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/95 text-slate-950 text-xs font-black shadow-[0_0_20px_rgba(251,191,36,0.75)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{SEAT_NAMES[trickSweep.winnerSeat]} دست را جمع کرد!</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom South Seat Badge + Piles */}
          <div className="flex justify-center">{renderSeatBadge(0)}</div>

          {handBanner && (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-xl bg-amber-500/25 border border-amber-300/60 px-3 py-2 text-center text-xs font-extrabold text-amber-100"
            >
              {handBanner}
            </motion.div>
          )}
        </div>

        {matchOver && (
          <div className="rounded-2xl bg-purple-600/20 border border-purple-400/50 p-4 text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-amber-300 font-black text-base">
              <Trophy className="w-5 h-5" />
              <span>
                {matchOver === 'won'
                  ? `قهرمان میز شدید! (+${game.rewardCoins} سکه)`
                  : 'تیم حریف به ۷ امتیاز کامل رسید!'}
              </span>
            </div>
            {matchNote && <p className="text-xs font-bold text-amber-100">{matchNote}</p>}
            <div>
              <button
                type="button"
                onClick={handleRestart}
                className="px-6 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
              >
                مسابقه جدید حکم
              </button>
            </div>
          </div>
        )}

        {/* Human Hand */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              {hakem === 0 && <Crown className="w-3.5 h-3.5 text-amber-400" />}
              <span>
                کارت‌های شما ({trumpSuit ? (turn === 0 ? 'نوبت شماست' : `نوبت ${SEAT_NAMES[turn]}...`) : `${hands[0].length} کارت اول`})
              </span>
            </span>
            <span className="text-[11px] text-slate-400">{roundLog}</span>
          </div>
          <div dir="ltr" className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
            {hands[0].map((card) => {
              const suitInfo = SUIT_LABELS[card.suit];
              const isTrumpCard = trumpSuit === card.suit;
              const playable =
                !!trumpSuit && turn === 0 && legalHumanIds.has(card.id) && !matchOver && !handBanner && !trickSweep;
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={!playable}
                  onClick={() => handlePlayCard(card)}
                  className={`w-13 sm:w-15 h-19 sm:h-22 rounded-xl bg-gradient-to-b from-white to-slate-100 border-2 flex flex-col justify-between p-1.5 transition-all ${
                    playable
                      ? isTrumpCard
                        ? 'border-amber-400 hover:-translate-y-2 shadow-[0_6px_18px_rgba(245,158,11,0.45)] cursor-pointer'
                        : 'border-purple-400 hover:-translate-y-2 shadow-[0_6px_16px_rgba(168,85,247,0.4)] cursor-pointer'
                      : 'border-slate-300 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <span className={`text-xs sm:text-sm font-black leading-none ${suitInfo.color}`}>
                    {card.label}
                  </span>
                  <span className={`text-xl sm:text-2xl leading-none self-center ${suitInfo.color}`}>
                    {suitInfo.symbol}
                  </span>
                  <span className={`text-[10px] font-bold leading-none self-end ${suitInfo.color}`}>
                    {suitInfo.symbol}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GameArenaShell>
  );
};

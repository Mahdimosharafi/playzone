import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  chooseBotUnoMove,
  createInitialUnoMatch,
  drawUnoCard,
  getUnoCardLabel,
  getUnoCardShort,
  isUnoCardPlayable,
  playUnoCard,
  UNO_COLOR_META,
  UNO_COLORS,
  type UnoCard,
  type UnoColor,
  type UnoEventInfo,
  type UnoMatchState,
} from '../../logic/unoEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

export const UnoCardTile: React.FC<{
  card: UnoCard;
  playable?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onClick?: () => void;
}> = ({ card, playable = false, disabled = false, compact = false, onClick }) => {
  const colorMeta = card.color === 'wild' ? null : UNO_COLOR_META[card.color];
  const colorBg = colorMeta
    ? `${colorMeta.bg} ${colorMeta.border}`
    : 'bg-slate-900 border-amber-300/70';

  const sizeCls = compact
    ? 'w-14 h-20 rounded-xl'
    : 'w-16 sm:w-[74px] h-24 sm:h-[108px] rounded-2xl';

  return (
    <motion.button
      type="button"
      whileHover={playable && !disabled ? { y: -8, scale: 1.05 } : undefined}
      whileTap={playable && !disabled ? { scale: 0.95 } : undefined}
      disabled={disabled || !onClick}
      onClick={onClick}
      aria-label={`کارت ${colorMeta ? colorMeta.name : 'جوکر'} ${getUnoCardLabel(card.value)}`}
      className={`relative ${sizeCls} border-2 ${colorBg} flex flex-col items-center justify-between p-1.5 text-white select-none transition-opacity duration-150 ${
        playable && !disabled
          ? 'cursor-pointer shadow-lg ring-2 ring-white/80'
          : onClick
          ? 'opacity-45 cursor-not-allowed'
          : 'cursor-default shadow-xl'
      }`}
    >
      <span className="self-start text-[11px] font-black leading-none tabular-nums">
        {getUnoCardShort(card.value)}
      </span>

      <div className="w-10 h-11 rounded-full bg-white/15 flex items-center justify-center">
        {!colorMeta ? (
          <div className="grid grid-cols-2 w-7 h-7 rounded-full overflow-hidden border border-white/50">
            <span className="bg-rose-500" />
            <span className="bg-sky-500" />
            <span className="bg-amber-400" />
            <span className="bg-emerald-500" />
          </div>
        ) : (
          <span className="text-xl sm:text-2xl font-black tracking-tight tabular-nums">
            {getUnoCardShort(card.value)}
          </span>
        )}
      </div>

      <span className="text-[10px] font-bold leading-none whitespace-nowrap">
        {getUnoCardLabel(card.value)}
      </span>
    </motion.button>
  );
};

export const UnoGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [match, setMatch] = useState<UnoMatchState>(() =>
    createInitialUnoMatch(['شما', 'آرمان', 'سارا', 'کیان'], [false, true, true, true])
  );
  const [pendingWildId, setPendingWildId] = useState<string | null>(null);
  const [rewarded, setRewarded] = useState(false);
  const [paceMode, setPaceMode] = useState<'normal' | 'fast'>('normal');
  const [activeFx, setActiveFx] = useState<UnoEventInfo | null>(null);
  const lastSeqRef = useRef<number>(1);

  const topCard = match.discardPile[match.discardPile.length - 1];
  const isHumanTurn = match.winnerSeat === null && match.turn === 0;
  const humanHand = match.hands[0];

  // Visual + audio FX burst whenever match.lastEvent advances
  useEffect(() => {
    const ev = match.lastEvent;
    if (!ev || ev.seq <= lastSeqRef.current) return;
    lastSeqRef.current = ev.seq;
    setActiveFx(ev);

    if (ev.type === 'draw2' || ev.type === 'wild4' || ev.type === 'skip') {
      soundFx.hitImpact();
    } else if (ev.type === 'uno' || ev.type === 'win') {
      soundFx.success();
    } else if (ev.type === 'reverse' || ev.type === 'wild') {
      soundFx.trickSweep();
    } else {
      soundFx.cardFlip();
    }

    const t = setTimeout(() => setActiveFx(null), 1500);
    return () => clearTimeout(t);
  }, [match.lastEvent]);

  // Trigger completion reward once
  useEffect(() => {
    if (match.winnerSeat === null || rewarded) return;
    setRewarded(true);
    const won = match.winnerSeat === 0;
    onComplete({
      won,
      score: won ? 680 : 190,
      coinsEarned: won ? game.rewardCoins : 45,
      xpEarned: won ? game.rewardXp : 30,
    });
  }, [match.winnerSeat, rewarded, game.rewardCoins, game.rewardXp, onComplete]);

  // Paced bot turn runner so every play/effect is clearly visible
  useEffect(() => {
    if (match.winnerSeat !== null) return;
    if (!match.botSeats[match.turn]) return;
    const seatIdx = match.turn;
    const delayMs = paceMode === 'normal' ? 1850 : 1050;
    const timer = setTimeout(() => {
      const move = chooseBotUnoMove(match, seatIdx);
      if (move.action === 'draw') {
        const res = drawUnoCard(match, seatIdx);
        setMatch(res.nextState);
      } else {
        const res = playUnoCard(match, seatIdx, move.cardId, move.chosenColor);
        if (!res.error) setMatch(res.nextState);
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [match, paceMode]);

  const handleCardClick = (card: UnoCard) => {
    if (!isHumanTurn) return;
    if (!isUnoCardPlayable(card, topCard, match.activeColor)) {
      soundFx.error();
      return;
    }
    if (card.color === 'wild') {
      soundFx.click();
      setPendingWildId(card.id);
      return;
    }
    const res = playUnoCard(match, 0, card.id);
    if (!res.error) setMatch(res.nextState);
  };

  const handleChooseWildColor = (color: UnoColor) => {
    if (!pendingWildId) return;
    const res = playUnoCard(match, 0, pendingWildId, color);
    setPendingWildId(null);
    if (!res.error) setMatch(res.nextState);
  };

  const handleDraw = () => {
    if (!isHumanTurn) return;
    const res = drawUnoCard(match, 0);
    setMatch(res.nextState);
  };

  const handleCallUno = () => {
    if (humanHand.length > 2 || match.unoCalled[0]) return;
    setMatch((prev) => {
      const nextCalled = [...prev.unoCalled];
      nextCalled[0] = true;
      return {
        ...prev,
        unoCalled: nextCalled,
        lastActionText: 'شما فریاد زدید: هفت‌خبیث (یک کارت)!',
        lastEvent: {
          seq: (prev.lastEvent?.seq || 1) + 1,
          actorSeat: 0,
          type: 'uno',
          label: 'فریاد اونو! ۱ کارت مانده',
          color: prev.activeColor,
        },
      };
    });
  };

  const handleRestart = () => {
    soundFx.click();
    setPendingWildId(null);
    setRewarded(false);
    setActiveFx(null);
    lastSeqRef.current = 1;
    setMatch(createInitialUnoMatch(['شما', 'آرمان', 'سارا', 'کیان'], [false, true, true, true]));
  };

  const activeColorMeta = UNO_COLOR_META[match.activeColor];

  return (
    <GameArenaShell
      game={game}
      statusBadge={`نوبت: ${match.seatNames[match.turn]} · رنگ فعال: ${activeColorMeta.name}`}
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Opponent seats row with active/victim FX */}
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((seatIdx) => {
            const isTurn = match.winnerSeat === null && match.turn === seatIdx;
            const isRecentActor = activeFx?.actorSeat === seatIdx;
            const isRecentVictim = activeFx?.victimSeat === seatIdx;
            const count = match.hands[seatIdx].length;
            return (
              <motion.div
                key={seatIdx}
                animate={{
                  scale: isRecentVictim ? [1, 1.04, 1] : isTurn ? 1.02 : 1,
                }}
                transition={{ duration: 0.25 }}
                className={`rounded-2xl p-3 border transition-colors flex items-center justify-between gap-2 ${
                  isRecentVictim
                    ? 'bg-rose-950/75 border-rose-400'
                    : isTurn
                    ? 'bg-emerald-950/80 border-amber-400 shadow-[0_0_20px_-6px_rgba(251,191,36,0.55)]'
                    : isRecentActor
                    ? 'bg-slate-800/90 border-sky-400/60'
                    : 'bg-slate-900/80 border-white/10'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                      {match.seatNames[seatIdx]}
                    </span>
                    {isTurn && (
                      <span className="text-[10px] font-black text-amber-300 whitespace-nowrap shrink-0">
                        · نوبت
                      </span>
                    )}
                    {count === 1 && (
                      <span className="text-[10px] font-black text-rose-300 whitespace-nowrap shrink-0">
                        · اونو!
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-300 tabular-nums mt-0.5 whitespace-nowrap">
                    {count} کارت
                  </div>
                </div>
                <div className="flex items-center -space-x-1.5 space-x-reverse shrink-0" aria-hidden="true">
                  {Array.from({ length: Math.min(3, count) }).map((_, i) => (
                    <div
                      key={i}
                      className="w-4 h-6 rounded bg-slate-800 border border-white/25"
                    />
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Felt tabletop arena */}
        <div className="relative overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_center,#0f5132_0%,#062c1c_65%,#04170f_100%)] border border-emerald-400/25 p-5 sm:p-7 space-y-5">
          {/* Dynamic ambient color spotlight */}
          <motion.div
            aria-hidden="true"
            animate={{ opacity: [0.16, 0.28, 0.16] }}
            transition={{ duration: 2.2, repeat: Infinity }}
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 52%, ${activeColorMeta.hex}44 0%, transparent 56%)`,
            }}
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-slate-100 border-b border-white/10 pb-3">
            <span className="font-bold">{match.lastActionText}</span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/35 border border-white/10">
                <button
                  type="button"
                  onClick={() => setPaceMode('normal')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    paceMode === 'normal' ? 'bg-white text-slate-950' : 'text-slate-300'
                  }`}
                >
                  سرعت عادی
                </button>
                <button
                  type="button"
                  onClick={() => setPaceMode('fast')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    paceMode === 'fast' ? 'bg-white text-slate-950' : 'text-slate-300'
                  }`}
                >
                  سریع
                </button>
              </div>
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-200 whitespace-nowrap">
                <span>جهت بازی: {match.direction === 1 ? 'ساعتگرد' : 'پادساعتگرد'}</span>
                <motion.span
                  key={match.direction}
                  initial={{ scale: 0.7, rotate: match.direction === 1 ? -120 : 120 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.3 }}
                  className="inline-block text-sm leading-none"
                >
                  {match.direction === 1 ? '↻' : '↺'}
                </motion.span>
              </span>
            </div>
          </div>

          {/* Floating Special Action Event Callout */}
          <div className="relative min-h-[34px] flex items-center justify-center">
            <AnimatePresence mode="wait">
              {activeFx && activeFx.type !== 'start' && (
                <motion.div
                  key={activeFx.seq}
                  initial={{ opacity: 0, y: 12, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  className={`px-4 py-1.5 rounded-xl border text-xs sm:text-sm font-black shadow-lg ${
                    activeFx.type === 'draw2' || activeFx.type === 'wild4' || activeFx.type === 'skip'
                      ? 'bg-rose-600/90 border-rose-200 text-white'
                      : activeFx.type === 'reverse' || activeFx.type === 'wild'
                      ? 'bg-amber-400 text-slate-950 border-amber-100'
                      : activeFx.type === 'uno' || activeFx.type === 'win'
                      ? 'bg-emerald-400 text-slate-950 border-white'
                      : 'bg-slate-900/90 border-white/25 text-white'
                  }`}
                >
                  {activeFx.label}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative flex items-center justify-center gap-6 sm:gap-10 py-1">
            {/* Draw deck */}
            <motion.button
              type="button"
              whileTap={isHumanTurn ? { scale: 0.93 } : undefined}
              animate={activeFx?.type === 'draw' ? { scale: [1, 1.07, 1] } : undefined}
              disabled={!isHumanTurn}
              onClick={handleDraw}
              className={`group relative w-20 sm:w-24 h-28 sm:h-32 rounded-2xl bg-slate-900 border-2 border-white/30 flex flex-col items-center justify-center text-white transition-transform ${
                isHumanTurn
                  ? 'cursor-pointer hover:-translate-y-1 ring-2 ring-emerald-300/50'
                  : 'opacity-65 cursor-not-allowed'
              }`}
            >
              <span className="text-xs font-black text-amber-300">کشیدن کارت</span>
              <span className="text-[11px] text-slate-300 mt-1 tabular-nums">
                {match.deck.length} کارت
              </span>
            </motion.button>

            {/* Center animated discard card & active color */}
            <div className="flex flex-col items-center gap-2">
              <div className={`relative p-1.5 rounded-3xl ring-4 ${activeColorMeta.ring} bg-black/30`}>
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={topCard.id}
                    initial={{ scale: 0.65, y: -28, opacity: 0, rotate: -10 }}
                    animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  >
                    <UnoCardTile card={topCard} />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <span className={`w-3 h-3 rounded-sm ${activeColorMeta.bg} inline-block`} />
                <span>رنگ فعال: {activeColorMeta.name}</span>
              </div>
            </div>
          </div>

          {/* Wild Color Picker */}
          {pendingWildId && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative rounded-2xl bg-slate-950/95 border border-white/20 p-4 text-center space-y-3"
            >
              <div className="text-sm font-extrabold text-white">رنگ بعدی بازی را انتخاب کنید</div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {UNO_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleChooseWildColor(c)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black text-white cursor-pointer border ${UNO_COLOR_META[c].bg} ${UNO_COLOR_META[c].border} hover:brightness-110`}
                  >
                    {UNO_COLOR_META[c].name}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Winner Banner */}
          {match.winnerSeat !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative rounded-2xl bg-slate-950/90 border border-amber-400/50 p-5 text-center space-y-3"
            >
              <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
              <div className="text-lg font-black text-white">
                {match.winnerSeat === 0
                  ? 'تبریک! شما برنده میز هفت‌خبیث شدید!'
                  : `${match.seatNames[match.winnerSeat]} دست را برد!`}
              </div>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>شروع دست جدید</span>
              </button>
            </motion.div>
          )}
        </div>

        {/* Human Player Hand */}
        <div
          className={`rounded-3xl bg-slate-900/90 border p-4 space-y-3 transition-colors ${
            activeFx?.victimSeat === 0
              ? 'border-rose-400 bg-rose-950/35'
              : isHumanTurn
              ? 'border-emerald-400/50'
              : 'border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-extrabold text-white tabular-nums">
              دست شما ({humanHand.length} کارت) ·{' '}
              <span className={isHumanTurn ? 'text-emerald-400' : 'text-slate-300'}>
                {isHumanTurn ? 'نوبت شماست — کارت هماهنگ بازی کنید' : `منتظر حرکت ${match.seatNames[match.turn]}`}
              </span>
            </div>
            {humanHand.length <= 2 && !match.unoCalled[0] && match.winnerSeat === null && (
              <button
                type="button"
                onClick={handleCallUno}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-black cursor-pointer animate-bounce whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>فریاد اونو!</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-1">
            {humanHand.map((card) => {
              const playable = isHumanTurn && isUnoCardPlayable(card, topCard, match.activeColor);
              return (
                <UnoCardTile
                  key={card.id}
                  card={card}
                  playable={playable}
                  disabled={!playable}
                  onClick={() => handleCardClick(card)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </GameArenaShell>
  );
};

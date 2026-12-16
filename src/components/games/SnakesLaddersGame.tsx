import React, { useEffect, useRef, useState } from 'react';
import { Bot, Dices, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applySnakesLaddersRoll,
  createInitialSnakesLaddersState,
  type SnakesLaddersState,
} from '../../logic/snakesLaddersEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';
import { SnakesLaddersBoardView } from './SnakesLaddersBoardView';

interface SnakesLaddersGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

export const SnakesLaddersGame: React.FC<SnakesLaddersGameProps> = ({
  game,
  onBack,
  onComplete,
}) => {
  const [mode, setMode] = useState<'bots' | 'local'>('bots');
  const [match, setMatch] = useState<SnakesLaddersState>(() =>
    createInitialSnakesLaddersState()
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const reportedRef = useRef(false);

  const currentSeat = match.seats[match.turn];
  const isHumanTurn =
    match.winnerSeat === null && Boolean(currentSeat && !currentSeat.isBot);

  const startFresh = (nextMode: 'bots' | 'local' = mode) => {
    soundFx.click();
    reportedRef.current = false;
    setIsAnimating(false);
    setMode(nextMode);
    if (nextMode === 'bots') {
      setMatch(createInitialSnakesLaddersState());
    } else {
      setMatch(
        createInitialSnakesLaddersState([
          { name: 'بازیکن ۱', isBot: false },
          { name: 'بازیکن ۲', isBot: false },
        ])
      );
    }
  };

  useEffect(() => {
    if (match.winnerSeat === null || isAnimating || reportedRef.current) return;
    reportedRef.current = true;
    const humanWon = mode === 'bots' ? match.winnerSeat === 0 : true;

    onComplete({
      won: humanWon,
      score: humanWon ? 820 : Math.max(180, match.seats[0].position * 5),
      coinsEarned: humanWon ? game.rewardCoins : 45,
      xpEarned: humanWon ? game.rewardXp : 35,
    });
  }, [match.winnerSeat, match.seats, isAnimating, mode, game.rewardCoins, game.rewardXp, onComplete]);

  useEffect(() => {
    if (match.winnerSeat !== null || !currentSeat?.isBot || isAnimating) return;
    const timer = setTimeout(() => {
      soundFx.diceRoll();
      setMatch((prev) => applySnakesLaddersRoll(prev));
    }, 1100);
    return () => clearTimeout(timer);
  }, [match, currentSeat, isAnimating]);

  const handleRoll = () => {
    if (!isHumanTurn || isAnimating) return;
    soundFx.diceRoll();
    setMatch((prev) => applySnakesLaddersRoll(prev));
  };

  const statusLabel =
    match.winnerSeat !== null && !isAnimating
      ? `قهرمان: ${match.seats[match.winnerSeat]?.name}`
      : `نوبت ${currentSeat?.name || 'بازیکن'}`;

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusLabel}
      onBack={onBack}
      onRestart={() => startFresh(mode)}
    >
      <div className="max-w-3xl mx-auto w-full space-y-4">
        {/* Mode & Dice Bar */}
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => startFresh('bots')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                mode === 'bots'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>رقابت ۴ نفره با ربات</span>
            </button>
            <button
              type="button"
              onClick={() => startFresh('local')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                mode === 'local'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>دونفره دوستانه</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {match.lastDie !== null && (
              <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-black text-amber-300 tabular-nums">
                تاس: {match.lastDie.toLocaleString('fa-IR')}
              </div>
            )}
            <button
              type="button"
              disabled={!isHumanTurn || isAnimating}
              onClick={handleRoll}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black min-h-[42px] transition-all ${
                isHumanTurn && !isAnimating
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Dices className="w-4 h-4" />
              <span>
                {isAnimating ? 'در حال حرکت...' : isHumanTurn ? 'ریختن تاس' : 'نوبت ربات...'}
              </span>
            </button>
          </div>
        </div>

        {/* Player Positions Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {match.seats.map((seat, idx) => {
            const isTurn = match.turn === idx && match.winnerSeat === null;
            return (
              <div
                key={seat.id}
                className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                  isTurn
                    ? 'bg-amber-500/15 border-amber-400/60'
                    : 'bg-[#120e24] border-white/10'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    style={{ backgroundColor: seat.colorHex }}
                    className="w-5 h-5 rounded-full border-2 border-white text-[10px] font-black text-white flex items-center justify-center shrink-0"
                  >
                    {seat.id + 1}
                  </span>
                  <span className="text-xs font-bold text-white truncate">{seat.name}</span>
                </div>
                <span className="text-xs font-black text-emerald-300 tabular-nums shrink-0">
                  {seat.position.toLocaleString('fa-IR')}/۱۰۰
                </span>
              </div>
            );
          })}
        </div>

        {/* Board + Live Event Feed */}
        <div className="grid lg:grid-cols-[1fr_240px] gap-4 items-start">
          <SnakesLaddersBoardView
            seats={match.seats}
            activeTurn={match.turn}
            lastEvent={match.lastEvent}
            onAnimatingChange={setIsAnimating}
          />

          <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-amber-300">گزارش لحظه‌ای بازی</div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {match.history.map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl p-2 text-xs leading-relaxed ${
                    idx === 0
                      ? 'bg-violet-500/15 border border-violet-400/35 text-white font-bold'
                      : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        {match.winnerSeat !== null && !isAnimating && (
          <div className="rounded-2xl bg-gradient-to-l from-amber-500/20 via-[#15112a] to-emerald-500/20 border border-amber-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
              <div>
                <div className="text-sm font-black text-white">
                  {match.seats[match.winnerSeat]?.name} به خانه ۱۰۰ رسید و قهرمان شد!
                </div>
                <div className="text-xs text-slate-300">
                  می‌توانید بلافاصله یک دست جدید را شروع کنید.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => startFresh(mode)}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
            >
              شروع مجدد
            </button>
          </div>
        )}
      </div>
    </GameArenaShell>
  );
};

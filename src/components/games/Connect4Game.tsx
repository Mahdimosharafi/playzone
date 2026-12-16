import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bot, RotateCcw, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  CONNECT4_COLS,
  CONNECT4_ROWS,
  createInitialConnect4Board,
  dropConnect4Disc,
  getAvailableConnect4Row,
  pickBestConnect4Col,
  type Connect4Board,
  type Connect4Difficulty,
} from '../../logic/connect4Engine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

export const Connect4Game: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [mode, setMode] = useState<'bot' | 'local'>('bot');
  const [difficulty, setDifficulty] = useState<Connect4Difficulty>('medium');
  const [board, setBoard] = useState<Connect4Board>(createInitialConnect4Board);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [winLine, setWinLine] = useState<Array<[number, number]>>([]);
  const [winner, setWinner] = useState<1 | 2 | 'draw' | null>(null);
  const [scores, setScores] = useState<{ p1: number; p2: number }>({ p1: 0, p2: 0 });

  const winKeySet = useMemo(() => new Set(winLine.map(([r, c]) => `${r},${c}`)), [winLine]);

  const resetBoard = (nextMode: 'bot' | 'local' = mode, nextDiff: Connect4Difficulty = difficulty) => {
    soundFx.click();
    setMode(nextMode);
    setDifficulty(nextDiff);
    setBoard(createInitialConnect4Board());
    setTurn(1);
    setWinLine([]);
    setWinner(null);
  };

  const makeDrop = (col: number, player: 1 | 2) => {
    if (winner) return;
    const res = dropConnect4Disc(board, col, player);
    if (!res) return;

    soundFx.click();
    setBoard(res.nextBoard);

    if (res.win) {
      setWinner(res.win.winner);
      setWinLine(res.win.line);
      setScores((prev) => ({
        p1: prev.p1 + (res.win!.winner === 1 ? 1 : 0),
        p2: prev.p2 + (res.win!.winner === 2 ? 1 : 0),
      }));

      const humanWon = mode === 'local' ? true : res.win.winner === 1;

      onComplete({
        won: humanWon,
        score: humanWon ? (difficulty === 'hard' ? 1100 : 750) : 220,
        coinsEarned: humanWon ? game.rewardCoins : 40,
        xpEarned: humanWon ? game.rewardXp : 25,
      });
      return;
    }

    if (res.isDraw) {
      setWinner('draw');
      onComplete({
        won: false,
        score: 360,
        coinsEarned: 55,
        xpEarned: 35,
      });
      return;
    }

    setTurn(player === 1 ? 2 : 1);
  };

  // Bot automated turn
  useEffect(() => {
    if (mode !== 'bot' || turn !== 2 || winner) return;
    const timer = setTimeout(() => {
      const col = pickBestConnect4Col(board, 2, difficulty);
      if (col !== -1) makeDrop(col, 2);
    }, 520);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, turn, winner, board, difficulty]);

  const statusBadge = winner
    ? winner === 'draw'
      ? 'تساوی! تمام خانه‌ها پر شدند.'
      : mode === 'bot'
      ? winner === 1
        ? 'تبریک! شما برنده دوز شدید!'
        : 'آرمان ۴ مهره را ردیف کرد!'
      : `بازیکن ${winner === 1 ? 'اول (زرد)' : 'دوم (قرمز)'} برنده شد!`
    : turn === 1
    ? 'نوبت شماست (مهره زرد طلایی)'
    : mode === 'bot'
    ? 'آرمان در حال محاسبه بهترین ستون...'
    : 'نوبت بازیکن دوم (مهره قرمز)';

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusBadge}
      onBack={onBack}
      onRestart={() => resetBoard()}
    >
      <div className="max-w-3xl w-full mx-auto space-y-4">
        {/* Top Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#131029]/95 border border-white/10 p-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/5">
            <button
              type="button"
              onClick={() => resetBoard('bot', difficulty)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'bot' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>مقابل ربات</span>
            </button>
            <button
              type="button"
              onClick={() => resetBoard('local', difficulty)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'local' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>دو نفره حضوری</span>
            </button>
          </div>

          {mode === 'bot' && (
            <div className="flex items-center gap-1.5">
              {(['easy', 'medium', 'hard'] as Connect4Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => resetBoard('bot', diff)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    difficulty === diff
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {diff === 'easy' ? 'آسان' : diff === 'medium' ? 'متوسط' : 'حرفه‌ای'}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 text-xs font-extrabold tabular-nums">
            <span className="text-amber-300">شما: {scores.p1}</span>
            <span className="text-slate-500">/</span>
            <span className="text-rose-400">{mode === 'bot' ? 'آرمان' : 'حریف'}: {scores.p2}</span>
          </div>
        </div>

        {/* Connect 4 Rack */}
        <div className="max-w-[560px] mx-auto rounded-3xl bg-gradient-to-b from-blue-900/95 via-indigo-950 to-slate-950 border-2 border-sky-400/30 p-3 sm:p-4 shadow-[0_24px_60px_rgba(14,116,144,0.35)]">
          {/* Interactive Column Drop Buttons */}
          <div dir="ltr" className="grid grid-cols-7 gap-2 mb-2">
            {Array.from({ length: CONNECT4_COLS }).map((_, col) => {
              const canDrop = !winner && !(mode === 'bot' && turn === 2) && getAvailableConnect4Row(board, col) !== -1;
              return (
                <button
                  key={`drop-${col}`}
                  type="button"
                  disabled={!canDrop}
                  onMouseEnter={() => setHoverCol(col)}
                  onMouseLeave={() => setHoverCol(null)}
                  onClick={() => makeDrop(col, turn)}
                  aria-label={`انداختن مهره در ستون ${col + 1}`}
                  className={`h-9 sm:h-10 rounded-xl flex items-center justify-center transition-all ${
                    canDrop
                      ? 'hover:bg-white/10 cursor-pointer'
                      : 'opacity-25 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full transition-transform ${
                      hoverCol === col && canDrop ? 'scale-110 opacity-100' : 'opacity-45'
                    } ${
                      turn === 1
                        ? 'bg-gradient-to-br from-amber-300 to-amber-500 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                        : 'bg-gradient-to-br from-rose-400 to-rose-600 shadow-[0_0_12px_rgba(244,63,94,0.65)]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* 7x6 Disc Grid */}
          <div dir="ltr" className="grid grid-cols-7 gap-2 sm:gap-2.5 bg-blue-950/80 p-2.5 sm:p-3.5 rounded-2xl border border-sky-300/20">
            {Array.from({ length: CONNECT4_ROWS }).flatMap((_, r) =>
              Array.from({ length: CONNECT4_COLS }).map((__, c) => {
                const cell = board[r][c];
                const isWinCell = winKeySet.has(`${r},${c}`);
                const canClick =
                  !winner && !(mode === 'bot' && turn === 2) && getAvailableConnect4Row(board, c) !== -1;

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={!canClick}
                    onMouseEnter={() => setHoverCol(c)}
                    onMouseLeave={() => setHoverCol(null)}
                    onClick={() => makeDrop(c, turn)}
                    aria-label={`خانه ردیف ${r + 1} ستون ${c + 1}`}
                    className={`aspect-square rounded-full bg-slate-950/95 border border-sky-300/15 p-1 flex items-center justify-center ${
                      canClick ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {cell !== 0 && (
                      <motion.div
                        initial={{ y: -90, opacity: 0.7 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                        className={`w-full h-full rounded-full ${
                          cell === 1
                            ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 shadow-[inset_0_-4px_8px_rgba(0,0,0,0.28)]'
                            : 'bg-gradient-to-br from-rose-400 via-rose-500 to-red-700 shadow-[inset_0_-4px_8px_rgba(0,0,0,0.3)]'
                        } ${isWinCell ? 'ring-4 ring-white animate-pulse scale-105' : ''}`}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {winner && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl bg-[#161233] border border-violet-400/40 p-4 flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <Trophy className="w-8 h-8 text-amber-300 shrink-0" />
              <div>
                <div className="text-sm sm:text-base font-extrabold text-white">{statusBadge}</div>
                <p className="text-xs text-slate-300">می‌توانید بلافاصله دست بعدی را شروع کنید.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => resetBoard()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>بازی جدید</span>
            </button>
          </motion.div>
        )}
      </div>
    </GameArenaShell>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Bot, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyOthelloMove,
  chooseBotOthelloMove,
  countOthelloDiscs,
  createInitialOthelloState,
  getLegalOthelloMoves,
  type OthelloDifficulty,
  type OthelloMatchState,
} from '../../logic/othelloEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';
import { OthelloBoardView } from './OthelloBoardView';

interface OthelloGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

export const OthelloGame: React.FC<OthelloGameProps> = ({ game, onBack, onComplete }) => {
  const [mode, setMode] = useState<'bot' | 'local2p'>('bot');
  const [difficulty, setDifficulty] = useState<OthelloDifficulty>('medium');
  const [match, setMatch] = useState<OthelloMatchState>(() => createInitialOthelloState());
  const reportedRef = useRef(false);

  const counts = countOthelloDiscs(match.board);
  const legalMoves = match.winner ? [] : getLegalOthelloMoves(match.board, match.turn);
  const isHumanTurn =
    match.winner === null && (mode === 'local2p' || match.turn === 'B');

  const handleRestart = (nextMode = mode, nextDiff = difficulty) => {
    soundFx.click();
    reportedRef.current = false;
    setMode(nextMode);
    setDifficulty(nextDiff);
    setMatch(createInitialOthelloState());
  };

  useEffect(() => {
    if (match.winner === null || reportedRef.current) return;
    reportedRef.current = true;
    const playerWon =
      match.winner === 'B' || (mode === 'local2p' && match.winner !== 'draw');

    const diffScore = Math.max(120, counts.black * 16 + (playerWon ? 350 : 0));
    onComplete({
      won: match.winner === 'B',
      score: diffScore,
      coinsEarned: match.winner === 'B' ? game.rewardCoins : match.winner === 'draw' ? 95 : 45,
      xpEarned: match.winner === 'B' ? game.rewardXp : 35,
    });
  }, [match.winner, mode, counts.black, game.rewardCoins, game.rewardXp, onComplete]);

  useEffect(() => {
    if (mode !== 'bot' || match.turn !== 'W' || match.winner !== null) return;
    const timer = setTimeout(() => {
      const botMove = chooseBotOthelloMove(match, difficulty);
      if (!botMove) return;
      soundFx.cardFlip();
      setMatch((prev) => applyOthelloMove(prev, botMove.row, botMove.col).nextState);
    }, 520);
    return () => clearTimeout(timer);
  }, [mode, match, difficulty]);

  const handleSelectCell = (row: number, col: number) => {
    if (!isHumanTurn) return;
    const res = applyOthelloMove(match, row, col);
    if (res.error) {
      soundFx.error();
      return;
    }
    soundFx.cardFlip();
    setMatch(res.nextState);
  };

  const turnLabel = match.winner
    ? match.winner === 'draw'
      ? 'تساوی کامل'
      : match.winner === 'B'
      ? mode === 'bot'
        ? 'شما برنده شدید!'
        : 'مهره سیاه برنده شد!'
      : mode === 'bot'
      ? 'ربات اتلو برنده شد!'
      : 'مهره سفید برنده شد!'
    : match.turn === 'B'
    ? mode === 'bot'
      ? 'نوبت شما (مهره سیاه)'
      : 'نوبت بازیکن سیاه'
    : mode === 'bot'
    ? 'در حال فکر کردن ربات (سفید)...'
    : 'نوبت بازیکن سفید';

  return (
    <GameArenaShell
      game={game}
      statusBadge={turnLabel}
      onBack={onBack}
      onRestart={() => handleRestart()}
    >
      <div className="max-w-2xl mx-auto w-full space-y-4">
        {/* Mode & Difficulty Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#120e24] border border-white/10 p-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleRestart('bot', difficulty)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                mode === 'bot'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>مقابل ربات</span>
            </button>
            <button
              type="button"
              onClick={() => handleRestart('local2p', difficulty)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                mode === 'local2p'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>دونفره روی یک صفحه</span>
            </button>
          </div>

          {mode === 'bot' && (
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'easy', label: 'آسان' },
                  { id: 'medium', label: 'متوسط' },
                  { id: 'hard', label: 'استاد' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleRestart('bot', d.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold min-h-[34px] cursor-pointer ${
                    difficulty === d.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scoreboard HUD */}
        <div className="grid grid-cols-2 gap-3">
          <div
            className={`rounded-2xl border p-3 flex items-center justify-between transition-colors ${
              match.turn === 'B' && !match.winner
                ? 'bg-emerald-500/15 border-emerald-400/60'
                : 'bg-[#120e24] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-700 to-black border border-slate-500 shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-white">
                  {mode === 'bot' ? 'شما (سیاه)' : 'بازیکن سیاه'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {match.turn === 'B' && !match.winner ? `${legalMoves.length} حرکت مجاز` : 'در انتظار'}
                </div>
              </div>
            </div>
            <span className="text-2xl font-black text-white tabular-nums">
              {counts.black.toLocaleString('fa-IR')}
            </span>
          </div>

          <div
            className={`rounded-2xl border p-3 flex items-center justify-between transition-colors ${
              match.turn === 'W' && !match.winner
                ? 'bg-amber-500/15 border-amber-400/60'
                : 'bg-[#120e24] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-white to-slate-300 border border-white shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-white">
                  {mode === 'bot' ? 'ربات اتلو (سفید)' : 'بازیکن سفید'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {match.turn === 'W' && !match.winner ? `${legalMoves.length} حرکت مجاز` : 'در انتظار'}
                </div>
              </div>
            </div>
            <span className="text-2xl font-black text-white tabular-nums">
              {counts.white.toLocaleString('fa-IR')}
            </span>
          </div>
        </div>

        {match.passNotice && !match.winner && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs font-bold text-amber-200 text-center">
            {match.passNotice}
          </div>
        )}

        {/* Board */}
        <OthelloBoardView
          board={match.board}
          legalMoves={legalMoves}
          lastMove={match.lastMove}
          canInteract={isHumanTurn}
          activeTurn={match.turn}
          onSelectCell={handleSelectCell}
        />

        {/* End of Game Banner */}
        {match.winner && (
          <div className="rounded-2xl bg-gradient-to-l from-emerald-500/20 via-[#15112a] to-amber-500/20 border border-emerald-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
              <div>
                <div className="text-sm font-black text-white">{turnLabel}</div>
                <div className="text-xs text-slate-300 tabular-nums">
                  نتیجه نهایی: سیاه {counts.black.toLocaleString('fa-IR')} — سفید{' '}
                  {counts.white.toLocaleString('fa-IR')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleRestart()}
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
            >
              بازی دوباره
            </button>
          </div>
        )}

        <p className="text-center text-xs text-slate-400">
          روی خانه‌های نقطه‌دار کلیک کنید تا مهره‌های حریف در ۸ جهت به رنگ شما برگردند؛ گوشه‌های صفحه بیشترین ارزش دفاعی را دارند.
        </p>
      </div>
    </GameArenaShell>
  );
};

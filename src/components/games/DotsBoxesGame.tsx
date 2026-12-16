import React, { useEffect, useRef, useState } from 'react';
import { Bot, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyDotsBoxesMove,
  createInitialDotsBoxesState,
  pickBestDotsBoxesMove,
  type DotsBoxesMove,
  type DotsBoxesState,
} from '../../logic/dotsBoxesEngine';
import { soundFx } from '../../utils/soundFx';
import { DotsBoxesBoardView } from './DotsBoxesBoardView';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

interface DotsBoxesGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

export const DotsBoxesGame: React.FC<DotsBoxesGameProps> = ({
  game,
  onBack,
  onComplete,
}) => {
  const [mode, setMode] = useState<'bot' | 'local2p'>('bot');
  const [difficulty, setDifficulty] = useState<'normal' | 'hard'>('hard');
  const [match, setMatch] = useState<DotsBoxesState>(() => createInitialDotsBoxesState(5, 5));
  const reportedRef = useRef(false);

  const isHumanTurn =
    match.winner === null && (mode === 'local2p' || match.turn === 0);

  const startFresh = (nextMode = mode, nextDiff = difficulty) => {
    soundFx.click();
    reportedRef.current = false;
    setMode(nextMode);
    setDifficulty(nextDiff);
    setMatch(createInitialDotsBoxesState(5, 5));
  };

  useEffect(() => {
    if (match.winner === null || reportedRef.current) return;
    reportedRef.current = true;
    const playerWon = match.winner === 0 || (mode === 'local2p' && match.winner !== 'draw');

    const score = Math.max(120, match.scores[0] * 28 + (playerWon ? 320 : 0));
    onComplete({
      won: match.winner === 0 || mode === 'local2p',
      score,
      coinsEarned: match.winner === 0 ? game.rewardCoins : match.winner === 'draw' ? 95 : 45,
      xpEarned: match.winner === 0 ? game.rewardXp : 35,
    });
  }, [match.winner, match.scores, mode, game.rewardCoins, game.rewardXp, onComplete]);

  useEffect(() => {
    if (mode !== 'bot' || match.turn !== 1 || match.winner !== null) return;
    const timer = setTimeout(() => {
      const move = pickBestDotsBoxesMove(match, difficulty);
      if (!move) return;
      const res = applyDotsBoxesMove(match, move);
      if (res.valid) {
        if (res.claimedCount > 0) soundFx.success();
        else soundFx.click();
        setMatch(res.state);
      }
    }, 520);
    return () => clearTimeout(timer);
  }, [mode, match, difficulty]);

  const handleSelectLine = (move: DotsBoxesMove) => {
    if (!isHumanTurn) return;
    const res = applyDotsBoxesMove(match, move);
    if (!res.valid) return;
    if (res.claimedCount > 0) soundFx.success();
    else soundFx.click();
    setMatch(res.state);
  };

  const statusText =
    match.winner !== null
      ? match.winner === 'draw'
        ? 'تساوی!'
        : match.winner === 0
        ? mode === 'bot'
          ? 'شما برنده شدید!'
          : 'بازیکن ۱ برنده شد!'
        : mode === 'bot'
        ? 'ربات برنده شد!'
        : 'بازیکن ۲ برنده شد!'
      : match.turn === 0
      ? mode === 'bot'
        ? 'نوبت شما (سبز)'
        : 'نوبت بازیکن ۱ (سبز)'
      : mode === 'bot'
      ? 'ربات در حال کشیدن خط...'
      : 'نوبت بازیکن ۲ (قرمز)';

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusText}
      onBack={onBack}
      onRestart={() => startFresh()}
    >
      <div className="max-w-2xl mx-auto w-full space-y-4">
        {/* Controls */}
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => startFresh('bot', difficulty)}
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
              onClick={() => startFresh('local2p', difficulty)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                mode === 'local2p'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>دونفره دوستانه</span>
            </button>
          </div>

          {mode === 'bot' && (
            <div className="flex items-center gap-1.5">
              {(['normal', 'hard'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => startFresh('bot', lvl)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold min-h-[36px] cursor-pointer ${
                    difficulty === lvl
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {lvl === 'normal' ? 'متوسط' : 'حرفه‌ای'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scores */}
        <div className="grid grid-cols-2 gap-3">
          <div
            className={`rounded-xl border p-3 flex items-center justify-between ${
              match.turn === 0 && match.winner === null
                ? 'bg-emerald-500/15 border-emerald-400/60'
                : 'bg-[#120e24] border-white/10'
            }`}
          >
            <span className="text-xs font-extrabold text-emerald-300">
              {mode === 'bot' ? 'شما (۱)' : 'بازیکن ۱'}
            </span>
            <span className="text-lg font-black text-white tabular-nums">
              {match.scores[0].toLocaleString('fa-IR')} / ۲۵
            </span>
          </div>
          <div
            className={`rounded-xl border p-3 flex items-center justify-between ${
              match.turn === 1 && match.winner === null
                ? 'bg-rose-500/15 border-rose-400/60'
                : 'bg-[#120e24] border-white/10'
            }`}
          >
            <span className="text-xs font-extrabold text-rose-300">
              {mode === 'bot' ? 'ربات (۲)' : 'بازیکن ۲'}
            </span>
            <span className="text-lg font-black text-white tabular-nums">
              {match.scores[1].toLocaleString('fa-IR')} / ۲۵
            </span>
          </div>
        </div>

        <DotsBoxesBoardView
          state={match}
          canInteract={isHumanTurn}
          onSelectLine={handleSelectLine}
          playerLabels={['۱', '۲']}
        />

        <div className="text-center text-xs text-slate-400">
          با بستن چهارمین ضلع هر خانه، صاحب آن می‌شوید و یک نوبت جایزه می‌گیرید.
        </div>

        {match.winner !== null && (
          <div className="rounded-2xl bg-gradient-to-l from-amber-500/20 via-[#15112a] to-emerald-500/20 border border-amber-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
              <div className="text-sm font-black text-white">{statusText}</div>
            </div>
            <button
              type="button"
              onClick={() => startFresh()}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
            >
              بازی مجدد
            </button>
          </div>
        )}
      </div>
    </GameArenaShell>
  );
};

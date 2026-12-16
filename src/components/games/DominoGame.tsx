import React, { useEffect, useRef, useState } from 'react';
import { Bot, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyDominoDraw,
  applyDominoPass,
  applyDominoPlay,
  createInitialDominoState,
  pickDominoBotAction,
  startNextDominoRound,
  type DominoSide,
  type DominoState,
} from '../../logic/dominoEngine';
import { soundFx } from '../../utils/soundFx';
import { DominoBoardView } from './DominoBoardView';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

interface DominoGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

export const DominoGame: React.FC<DominoGameProps> = ({ game, onBack, onComplete }) => {
  const [playerCount, setPlayerCount] = useState<2 | 4>(2);
  const [match, setMatch] = useState<DominoState>(() => createInitialDominoState());
  const reportedRef = useRef(false);

  const currentSeat = match.seats[match.turn];
  const isHumanTurn =
    match.phase === 'playing' && Boolean(currentSeat && !currentSeat.isBot);

  const startFresh = (nextCount: 2 | 4 = playerCount) => {
    soundFx.click();
    reportedRef.current = false;
    setPlayerCount(nextCount);
    const configs =
      nextCount === 2
        ? [
            { name: 'شما', isBot: false },
            { name: 'ربات سارا', isBot: true },
          ]
        : [
            { name: 'شما', isBot: false },
            { name: 'ربات آرمان', isBot: true },
            { name: 'ربات سارا', isBot: true },
            { name: 'ربات کیان', isBot: true },
          ];
    setMatch(createInitialDominoState(configs, 50));
  };

  useEffect(() => {
    if (match.winnerSeat === null || reportedRef.current) return;
    reportedRef.current = true;
    const won = match.winnerSeat === 0;

    onComplete({
      won,
      score: Math.max(150, match.seats[0].score * 12 + (won ? 350 : 0)),
      coinsEarned: won ? game.rewardCoins : 45,
      xpEarned: won ? game.rewardXp : 35,
    });
  }, [match.winnerSeat, match.seats, game.rewardCoins, game.rewardXp, onComplete]);

  useEffect(() => {
    if (match.phase !== 'playing' || !currentSeat?.isBot) return;
    const timer = setTimeout(() => {
      const action = pickDominoBotAction(match, match.turn);
      if (action.type === 'play') {
        soundFx.cardFlip();
        setMatch((prev) => applyDominoPlay(prev, prev.turn, action.tileId, action.side));
      } else if (action.type === 'draw') {
        soundFx.click();
        setMatch((prev) => applyDominoDraw(prev, prev.turn));
      } else {
        soundFx.click();
        setMatch((prev) => applyDominoPass(prev, prev.turn));
      }
    }, 680);
    return () => clearTimeout(timer);
  }, [match, currentSeat]);

  const handlePlayTile = (tileId: string, side: DominoSide) => {
    if (!isHumanTurn) return;
    soundFx.cardFlip();
    setMatch((prev) => applyDominoPlay(prev, 0, tileId, side));
  };

  const handleDraw = () => {
    if (!isHumanTurn) return;
    soundFx.click();
    setMatch((prev) => applyDominoDraw(prev, 0));
  };

  const handlePass = () => {
    if (!isHumanTurn) return;
    soundFx.click();
    setMatch((prev) => applyDominoPass(prev, 0));
  };

  const statusText =
    match.winnerSeat !== null
      ? `قهرمان: ${match.seats[match.winnerSeat]?.name}`
      : match.phase === 'round-end'
      ? `پایان دور ${match.roundNumber.toLocaleString('fa-IR')}`
      : `نوبت ${currentSeat?.name || '...'}`;

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusText}
      onBack={onBack}
      onRestart={() => startFresh(playerCount)}
    >
      <div className="max-w-3xl mx-auto w-full space-y-4">
        {/* Mode Bar */}
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => startFresh(2)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                playerCount === 2
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>دونفره با ربات</span>
            </button>
            <button
              type="button"
              onClick={() => startFresh(4)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] cursor-pointer ${
                playerCount === 4
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>۴ نفره با ربات</span>
            </button>
          </div>
          <span className="text-xs font-bold text-amber-300 tabular-nums">
            امتیاز هدف: {match.targetScore.toLocaleString('fa-IR')} · دور{' '}
            {match.roundNumber.toLocaleString('fa-IR')}
          </span>
        </div>

        {/* Scoreboard Strip */}
        <div
          className={`grid gap-2.5 ${
            match.seats.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {match.seats.map((seat, idx) => {
            const isTurn = match.phase === 'playing' && match.turn === idx;
            return (
              <div
                key={seat.id}
                className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                  isTurn
                    ? 'bg-amber-500/15 border-amber-400/60'
                    : 'bg-[#120e24] border-white/10'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{seat.name}</div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    {seat.hand.length.toLocaleString('fa-IR')} مهره
                  </div>
                </div>
                <span className="text-sm font-black text-emerald-300 tabular-nums">
                  {seat.score.toLocaleString('fa-IR')}
                </span>
              </div>
            );
          })}
        </div>

        {/* Last Action Banner */}
        <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-slate-200 text-center">
          {match.lastAction}
        </div>

        <DominoBoardView
          chain={match.chain}
          leftEnd={match.leftEnd}
          rightEnd={match.rightEnd}
          myHand={match.seats[0]?.hand || []}
          boneyardCount={match.boneyard.length}
          isMyTurn={isHumanTurn}
          onPlayTile={handlePlayTile}
          onDraw={handleDraw}
          onPass={handlePass}
        />

        {match.phase === 'round-end' && (
          <div className="rounded-2xl bg-[#161130] border border-emerald-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-white">{match.lastAction}</div>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMatch((prev) => startNextDominoRound(prev));
              }}
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
            >
              شروع دور بعدی
            </button>
          </div>
        )}

        {match.phase === 'match-end' && (
          <div className="rounded-2xl bg-gradient-to-l from-amber-500/20 via-[#15112a] to-emerald-500/20 border border-amber-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
              <div className="text-sm font-black text-white">{match.lastAction}</div>
            </div>
            <button
              type="button"
              onClick={() => startFresh(playerCount)}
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

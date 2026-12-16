import React, { useEffect, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyShelemBid,
  applyShelemKittyDiscard,
  applyShelemPlay,
  createInitialShelemState,
  pickShelemBotBid,
  pickShelemBotCard,
  pickShelemBotKittyDiscard,
  startNextShelemHand,
  type ShelemState,
  type ShelemSuit,
} from '../../logic/shelemEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';
import { ShelemTableView } from './ShelemTableView';

interface ShelemGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

const SEAT_NAMES = ['شما', 'سارا', 'آرش', 'کیان'];

export const ShelemGame: React.FC<ShelemGameProps> = ({ game, onBack, onComplete }) => {
  const [match, setMatch] = useState<ShelemState>(() => createInitialShelemState(300));
  const reportedRef = useRef(false);

  const handleRestart = () => {
    soundFx.click();
    reportedRef.current = false;
    setMatch(createInitialShelemState(300));
  };

  useEffect(() => {
    if (match.phase !== 'match-end' || match.winnerTeam === null || reportedRef.current) return;
    reportedRef.current = true;
    const won = match.winnerTeam === 0;

    onComplete({
      won,
      score: Math.max(180, match.matchScores[0] + (won ? 400 : 0)),
      coinsEarned: won ? game.rewardCoins : 55,
      xpEarned: won ? game.rewardXp : 40,
    });
  }, [match.phase, match.winnerTeam, match.matchScores, game.rewardCoins, game.rewardXp, onComplete]);

  // Bot turn automation for bidding, kitty discard, and trick play
  useEffect(() => {
    if (match.phase === 'hand-end' || match.phase === 'match-end') return;
    if (match.turn === 0) return;

    const timer = setTimeout(() => {
      setMatch((prev) => {
        if (prev.turn === 0 || prev.phase === 'hand-end' || prev.phase === 'match-end') {
          return prev;
        }
        if (prev.phase === 'bidding') {
          const decision = pickShelemBotBid(prev, prev.turn);
          soundFx.click();
          return applyShelemBid(prev, prev.turn, decision, SEAT_NAMES);
        }
        if (prev.phase === 'kitty') {
          const { discardIds, trumpSuit } = pickShelemBotKittyDiscard(prev.hands[prev.turn]);
          soundFx.success();
          return applyShelemKittyDiscard(prev, prev.turn, discardIds, trumpSuit, SEAT_NAMES);
        }
        if (prev.phase === 'playing') {
          const card = pickShelemBotCard(prev, prev.turn);
          if (!card) return prev;
          soundFx.cardFlip();
          return applyShelemPlay(prev, prev.turn, card.id, SEAT_NAMES);
        }
        return prev;
      });
    }, 680);

    return () => clearTimeout(timer);
  }, [match]);

  const statusBadge =
    match.phase === 'match-end'
      ? match.winnerTeam === 0
        ? 'تیم شما قهرمان شد!'
        : 'تیم حریف برنده شد'
      : match.phase === 'hand-end'
      ? `پایان دست ${match.handNumber.toLocaleString('fa-IR')}`
      : match.phase === 'bidding'
      ? `مزایده: نوبت ${SEAT_NAMES[match.turn]}`
      : match.phase === 'kitty'
      ? `چیدن زمین: ${SEAT_NAMES[match.turn]}`
      : `نوبت ${SEAT_NAMES[match.turn]}`;

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusBadge}
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="max-w-4xl mx-auto w-full space-y-4">
        <ShelemTableView
          state={match}
          viewerSeat={0}
          seatNames={SEAT_NAMES}
          onBid={(amount) => {
            soundFx.click();
            setMatch((prev) => applyShelemBid(prev, 0, { type: 'bid', amount }, SEAT_NAMES));
          }}
          onPassBid={() => {
            soundFx.click();
            setMatch((prev) => applyShelemBid(prev, 0, { type: 'pass' }, SEAT_NAMES));
          }}
          onConfirmKitty={(discardIds, trumpSuit: ShelemSuit) => {
            soundFx.success();
            setMatch((prev) =>
              applyShelemKittyDiscard(prev, 0, discardIds, trumpSuit, SEAT_NAMES)
            );
          }}
          onPlayCard={(cardId) => {
            soundFx.cardFlip();
            setMatch((prev) => applyShelemPlay(prev, 0, cardId, SEAT_NAMES));
          }}
        />

        {match.phase === 'hand-end' && (
          <div className="rounded-2xl bg-[#161130] border border-emerald-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-white">{match.lastMessage}</div>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMatch((prev) => startNextShelemHand(prev));
              }}
              className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
            >
              شروع دست بعدی
            </button>
          </div>
        )}

        {match.phase === 'match-end' && (
          <div className="rounded-2xl bg-gradient-to-l from-amber-500/20 via-[#15112a] to-emerald-500/20 border border-amber-400/45 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
              <div className="text-sm font-black text-white">{match.lastMessage}</div>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
            >
              شروع مسابقه جدید
            </button>
          </div>
        )}
      </div>
    </GameArenaShell>
  );
};

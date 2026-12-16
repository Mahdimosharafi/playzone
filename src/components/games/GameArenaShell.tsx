import React, { useState } from 'react';
import { ArrowRight, BookOpen, RotateCcw, X } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import { GamesGuideSection } from '../GamesGuideSection';

export interface GameOutcome {
  won: boolean;
  score: number;
  coinsEarned: number;
  xpEarned: number;
}

interface GameArenaShellProps {
  game: GameMeta;
  statusBadge?: string;
  onBack: () => void;
  onRestart: () => void;
  children: React.ReactNode;
}

export const GameArenaShell: React.FC<GameArenaShellProps> = ({
  game,
  statusBadge,
  onBack,
  onRestart,
  children,
}) => {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div className="min-h-[calc(100vh-2rem)] flex flex-col gap-4 pb-8">
      {/* Compact Game Top Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#120e24]/95 border border-violet-500/30 shadow-lg">
        <button
          type="button"
          onClick={onBack}
          aria-label="بازگشت به خانه"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer min-h-[40px]"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت</span>
        </button>

        <div className="text-center min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold text-white truncate">
            {game.title}
          </h1>
          {statusBadge && (
            <p className="text-[11px] text-violet-300 font-semibold truncate">{statusBadge}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            aria-label={`راهنمای بازی ${game.title}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-amber-200 cursor-pointer min-h-[40px]"
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">راهنمای بازی</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="شروع مجدد بازی"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600/80 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer min-h-[40px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">شروع مجدد</span>
          </button>
        </div>
      </div>

      {/* Main Game Playfield */}
      <div className="flex-1 flex flex-col">{children}</div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`راهنمای بازی ${game.title}`}
        >
          <div className="relative w-full max-w-4xl rounded-3xl bg-[#120e24] border border-violet-500/35 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-5 sm:p-6 text-right max-h-[88vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="بستن راهنما"
              className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <GamesGuideSection initialGameId={game.id} compact />
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { ChevronRight, Users } from 'lucide-react';
import type { GameMeta } from '../data/gamesCatalog';
import { GameCardArtwork } from './artwork/GameCardArtworks';

interface GameCardProps {
  game: GameMeta;
  onSelect: (game: GameMeta) => void;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onSelect }) => {
  return (
    <button
      type="button"
      dir="rtl"
      onClick={() => onSelect(game)}
      aria-label={`شروع بازی ${game.title} - ${game.subtitle}`}
      className={`group relative w-full aspect-[1.45/1] rounded-[20px] overflow-hidden border ${game.borderGlow} bg-[#110d1f] text-right transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400`}
    >
      {/* Artwork layer */}
      <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-105">
        <GameCardArtwork gameId={game.id} />
      </div>

      {/* Measured contrast scrim for crisp readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent"
      />

      {/* Top-right player count badge */}
      <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 text-[11px] font-semibold text-white tabular-nums">
        <Users className="w-3 h-3 text-slate-200" />
        <span dir="ltr">{game.players}</span>
      </div>

      {/* Bottom-right title & subtitle */}
      <div className="absolute bottom-2.5 right-3 left-11 text-right">
        <h3 className="text-[15px] sm:text-lg font-extrabold text-white leading-tight drop-shadow-sm">
          {game.title}
        </h3>
        <p className="mt-0.5 text-[11px] sm:text-xs text-slate-200/90 truncate">
          {game.subtitle}
        </p>
      </div>

      {/* Bottom-left circular action chevron */}
      <div
        aria-hidden="true"
        className="absolute bottom-2.5 left-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/55 border border-white/25 flex items-center justify-center text-white group-hover:bg-violet-600 group-hover:border-violet-400 transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </div>
    </button>
  );
};

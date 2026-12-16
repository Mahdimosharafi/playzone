import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Play,
  Search,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  CATEGORY_FILTERS,
  GAMES_CATALOG,
  type GameCategory,
  type GameId,
  type GameMeta,
} from '../data/gamesCatalog';
import { filterGameGuides, GAMES_GUIDE } from '../data/gamesGuide';
import { GameCardArtwork } from './artwork/GameCardArtworks';

interface GamesGuideSectionProps {
  initialGameId?: GameId;
  onPlayGame?: (game: GameMeta) => void;
  compact?: boolean;
}

export const GamesGuideSection: React.FC<GamesGuideSectionProps> = ({
  initialGameId = 'hokm',
  onPlayGame,
  compact = false,
}) => {
  const [selectedId, setSelectedId] = useState<GameId>(initialGameId);
  const [category, setCategory] = useState<GameCategory>('all');
  const [query, setQuery] = useState('');

  const filteredGames = useMemo(
    () => filterGameGuides(query, category),
    [query, category]
  );

  const selectedGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.id === selectedId) || GAMES_CATALOG[0],
    [selectedId]
  );

  const guide = GAMES_GUIDE[selectedGame.id];

  return (
    <div className="space-y-4 text-right">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5 pl-11 sm:pl-12">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center text-violet-300 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">راهنمای بازی‌ها</h2>
            <p className="text-xs text-slate-300">
              هر بازی را انتخاب کنید تا قوانین کامل، روش بازی و ترفندهای برد آن نمایش داده شود.
            </p>
          </div>
        </div>

        <label className="relative block w-full sm:w-64 shrink-0">
          <span className="sr-only">جستجو در راهنمای بازی‌ها</span>
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام بازی..."
            className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#0b0818] border border-white/15 focus:border-violet-400 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
          />
        </label>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORY_FILTERS.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px] ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-white/5 text-slate-300 border border-white/10 hover:border-violet-400/40 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Selector + Guide Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-4 items-start">
        {/* Game Picker List */}
        <div
          aria-label="فهرست انتخاب بازی برای آموزش"
          className={`flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto pb-1 lg:pb-0 lg:pl-1 ${
            compact ? 'lg:max-h-[430px]' : 'lg:max-h-[520px]'
          }`}
        >
          {filteredGames.length === 0 ? (
            <div className="w-full rounded-2xl bg-white/5 border border-white/10 p-4 text-center text-xs text-slate-300">
              بازی‌ای با این عبارت پیدا نشد.
            </div>
          ) : (
            filteredGames.map((game) => {
              const isSelected = game.id === selectedGame.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(game.id)}
                  className={`shrink-0 lg:w-full text-right rounded-xl px-3 py-2.5 border transition-colors cursor-pointer min-h-[44px] flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-violet-600/25 border-violet-400 text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold truncate">{game.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {game.categoryLabel} · {game.players} نفر
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-[11px] font-bold text-violet-200 shrink-0">انتخاب‌شده</span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Selected Game Guide Details */}
        <article
          aria-label={`آموزش بازی ${selectedGame.title}`}
          className="rounded-2xl bg-[#0d0a1b] border border-white/10 overflow-hidden"
        >
          {/* Visual Banner */}
          <div className="relative h-36 sm:h-44 overflow-hidden">
            <div className="absolute inset-0">
              <GameCardArtwork gameId={selectedGame.id} />
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0d0a1b] via-[#0d0a1b]/65 to-black/25"
            />
            <div className="relative h-full flex flex-wrap items-end justify-between gap-3 p-4 sm:p-5">
              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  آموزش بازی {selectedGame.title}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
                  <span>{selectedGame.categoryLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{selectedGame.players} بازیکن</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {guide.supportsOnline ? 'تک‌نفره با ربات و آنلاین چندنفره' : 'تک‌نفره و دورهمی'}
                  </span>
                </div>
              </div>

              {onPlayGame && (
                <button
                  type="button"
                  onClick={() => onPlayGame(selectedGame)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  <span>شروع بازی {selectedGame.title}</span>
                </button>
              )}
            </div>
          </div>

          {/* Guide Body */}
          <div className="p-4 sm:p-5 space-y-5">
            {/* Goal & Setup */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <section className="space-y-1.5">
                <h4 className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1.5">
                  <Target className="w-4 h-4 shrink-0" />
                  <span>هدف بازی</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{guide.goal}</p>
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs sm:text-sm font-black text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>شروع و چیدمان</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{guide.setup}</p>
              </section>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-2.5">
              <h4 className="text-xs sm:text-sm font-black text-violet-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>چگونه بازی کنیم؟ (مراحل و قوانین)</span>
              </h4>
              <ol className="space-y-2">
                {guide.howToPlay.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed"
                  >
                    <span className="w-5 h-5 rounded-md bg-violet-500/25 text-violet-200 text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {(idx + 1).toLocaleString('fa-IR')}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Win Condition & Pro Tips */}
            <div className="border-t border-white/10 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <section className="space-y-1.5">
                <h4 className="text-xs sm:text-sm font-black text-emerald-300 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 shrink-0" />
                  <span>شرط پیروزی</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {guide.winCondition}
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>نکات طلایی برای برد</span>
                </h4>
                <ul className="space-y-1.5">
                  {guide.proTips.map((tip, idx) => (
                    <li key={idx} className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      • {tip}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};

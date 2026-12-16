import React, { useState } from 'react';
import {
  getDominoFitSides,
  getPlayableDominoMoves,
  type DominoSide,
  type DominoTile,
  type PlacedDomino,
} from '../../logic/dominoEngine';

const PIP_POSITIONS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const PipFace: React.FC<{ value: number; compact?: boolean }> = ({ value, compact = false }) => {
  const pips = PIP_POSITIONS[value] || [];
  const pipColor =
    value === 6
      ? 'bg-amber-400'
      : value === 5
      ? 'bg-rose-400'
      : value === 4
      ? 'bg-sky-400'
      : value === 3
      ? 'bg-emerald-400'
      : 'bg-slate-100';

  return (
    <div
      className={`grid grid-cols-3 grid-rows-3 place-items-center ${
        compact ? 'w-6 h-6 p-0.5' : 'w-8 h-8 p-1'
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`rounded-full ${compact ? 'w-1 h-1' : 'w-1.5 h-1.5'} ${
            pips.includes(idx) ? pipColor : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
};

export const DominoTileChip: React.FC<{
  leftVal: number;
  rightVal: number;
  orientation?: 'horizontal' | 'vertical';
  compact?: boolean;
  highlight?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
}> = ({
  leftVal,
  rightVal,
  orientation = 'vertical',
  compact = false,
  highlight = false,
  dimmed = false,
  onClick,
}) => {
  const isHoriz = orientation === 'horizontal';
  const baseClass = `inline-flex ${
    isHoriz ? 'flex-row' : 'flex-col'
  } items-center justify-center rounded-xl border bg-[#1b1635] shadow-md transition-all select-none ${
    highlight
      ? 'border-amber-400 ring-2 ring-amber-400/40 -translate-y-0.5 cursor-pointer hover:bg-[#251f49]'
      : dimmed
      ? 'border-white/10 opacity-45 cursor-not-allowed'
      : onClick
      ? 'border-white/25 hover:border-amber-300 cursor-pointer'
      : 'border-white/20'
  }`;

  const dividerClass = isHoriz
    ? 'w-px h-5 bg-white/20'
    : 'h-px w-6 bg-white/20';

  if (onClick) {
    return (
      <button
        type="button"
        disabled={dimmed}
        onClick={onClick}
        aria-label={`مهره دومینو ${leftVal.toLocaleString('fa-IR')} و ${rightVal.toLocaleString('fa-IR')}`}
        className={baseClass}
      >
        <PipFace value={leftVal} compact={compact} />
        <span className={dividerClass} />
        <PipFace value={rightVal} compact={compact} />
      </button>
    );
  }

  return (
    <div className={baseClass}>
      <PipFace value={leftVal} compact={compact} />
      <span className={dividerClass} />
      <PipFace value={rightVal} compact={compact} />
    </div>
  );
};

interface DominoBoardViewProps {
  chain: PlacedDomino[];
  leftEnd: number | null;
  rightEnd: number | null;
  myHand: DominoTile[];
  boneyardCount: number;
  isMyTurn: boolean;
  onPlayTile: (tileId: string, side: DominoSide) => void;
  onDraw: () => void;
  onPass: () => void;
}

export const DominoBoardView: React.FC<DominoBoardViewProps> = ({
  chain,
  leftEnd,
  rightEnd,
  myHand,
  boneyardCount,
  isMyTurn,
  onPlayTile,
  onDraw,
  onPass,
}) => {
  const [ambiguousTile, setAmbiguousTile] = useState<DominoTile | null>(null);

  const playableMoves = isMyTurn
    ? getPlayableDominoMoves(myHand, leftEnd, rightEnd)
    : [];
  const playableIds = new Set(playableMoves.map((m) => m.tile.id));
  const mustDraw = isMyTurn && playableMoves.length === 0 && boneyardCount > 0;
  const mustPass = isMyTurn && playableMoves.length === 0 && boneyardCount === 0;

  const handleTileClick = (tile: DominoTile) => {
    if (!isMyTurn) return;
    const sides = getDominoFitSides(tile, leftEnd, rightEnd);
    if (sides.length === 0) return;
    if (sides.length === 1 || leftEnd === rightEnd) {
      setAmbiguousTile(null);
      onPlayTile(tile.id, sides[0]);
      return;
    }
    setAmbiguousTile(tile);
  };

  return (
    <div className="space-y-4">
      {/* Felt Table Chain */}
      <div className="rounded-2xl bg-[#0e2923] border border-emerald-400/25 p-4 shadow-[inset_0_2px_20px_rgba(0,0,0,0.45)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-emerald-200 tabular-nums">
            سر چپ: {leftEnd !== null ? leftEnd.toLocaleString('fa-IR') : '—'} · سر راست:{' '}
            {rightEnd !== null ? rightEnd.toLocaleString('fa-IR') : '—'}
          </span>
          <span className="text-amber-300 tabular-nums">
            بانک دومینو: {boneyardCount.toLocaleString('fa-IR')} مهره
          </span>
        </div>

        <div
          dir="ltr"
          className="min-h-[120px] rounded-xl bg-black/25 border border-white/10 p-3 flex flex-wrap items-center justify-center gap-1.5"
        >
          {chain.length === 0 ? (
            <span className="text-xs text-slate-300">
              میز خالی است — اولین مهره را بگذارید!
            </span>
          ) : (
            chain.map((placed, idx) => {
              const isDouble = placed.leftVal === placed.rightVal;
              return (
                <DominoTileChip
                  key={`${placed.id}-${idx}`}
                  leftVal={placed.leftVal}
                  rightVal={placed.rightVal}
                  orientation={isDouble ? 'vertical' : 'horizontal'}
                  compact
                />
              );
            })
          )}
        </div>

        {ambiguousTile && isMyTurn && (
          <div className="rounded-xl bg-[#141028] border border-amber-400/45 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-200">
              مهره [{ambiguousTile.a.toLocaleString('fa-IR')}·
              {ambiguousTile.b.toLocaleString('fa-IR')}] به هر دو طرف می‌خورد؛ کدام سمت قرار بگیرد؟
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = ambiguousTile.id;
                  setAmbiguousTile(null);
                  onPlayTile(id, 'left');
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black min-h-[36px] cursor-pointer"
              >
                سر چپ ({leftEnd?.toLocaleString('fa-IR')})
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = ambiguousTile.id;
                  setAmbiguousTile(null);
                  onPlayTile(id, 'right');
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black min-h-[36px] cursor-pointer"
              >
                سر راست ({rightEnd?.toLocaleString('fa-IR')})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Player Hand & Actions */}
      <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-200">
            مهره‌های دست شما ({myHand.length.toLocaleString('fa-IR')})
          </span>
          <div className="flex items-center gap-2">
            {mustDraw && (
              <button
                type="button"
                onClick={() => {
                  setAmbiguousTile(null);
                  onDraw();
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
              >
                برداشت از بانک ({boneyardCount.toLocaleString('fa-IR')})
              </button>
            )}
            {mustPass && (
              <button
                type="button"
                onClick={() => {
                  setAmbiguousTile(null);
                  onPass();
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black min-h-[40px] cursor-pointer"
              >
                پاس نوبت
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {myHand.map((tile) => {
            const canPlay = isMyTurn && playableIds.has(tile.id);
            return (
              <DominoTileChip
                key={tile.id}
                leftVal={tile.a}
                rightVal={tile.b}
                orientation="vertical"
                highlight={canPlay}
                dimmed={isMyTurn && !canPlay}
                onClick={() => handleTileClick(tile)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

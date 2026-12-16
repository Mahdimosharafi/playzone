import React from 'react';
import {
  OTHELLO_SIZE,
  type OthelloBoard,
  type OthelloDisc,
  type OthelloMove,
} from '../../logic/othelloEngine';

interface OthelloBoardViewProps {
  board: OthelloBoard;
  legalMoves: OthelloMove[];
  lastMove: { row: number; col: number; flipped: Array<[number, number]> } | null;
  canInteract: boolean;
  activeTurn: OthelloDisc;
  onSelectCell: (row: number, col: number) => void;
}

export const OthelloBoardView: React.FC<OthelloBoardViewProps> = ({
  board,
  legalMoves,
  lastMove,
  canInteract,
  activeTurn,
  onSelectCell,
}) => {
  const legalMap = new Map<string, OthelloMove>();
  for (const m of legalMoves) {
    legalMap.set(`${m.row},${m.col}`, m);
  }
  const flippedSet = new Set<string>(
    lastMove ? lastMove.flipped.map(([r, c]) => `${r},${c}`) : []
  );

  return (
    <div
      dir="ltr"
      className="w-full max-w-[440px] mx-auto p-2.5 sm:p-3 rounded-2xl bg-[#271d16] border border-amber-500/35 shadow-[0_14px_40px_rgba(0,0,0,0.55)]"
    >
      <div className="grid grid-cols-8 gap-1 bg-[#0a3622] p-1.5 rounded-xl border border-emerald-950">
        {Array.from({ length: OTHELLO_SIZE }).flatMap((_, r) =>
          Array.from({ length: OTHELLO_SIZE }).map((__, c) => {
            const cell = board[r][c];
            const move = legalMap.get(`${r},${c}`);
            const isLastPlaced = lastMove?.row === r && lastMove?.col === c;
            const isFlipped = flippedSet.has(`${r},${c}`);
            const clickable = canInteract && Boolean(move);

            const ariaLabel = cell
              ? `سطر ${r + 1} ستون ${c + 1} · مهره ${cell === 'B' ? 'سیاه' : 'سفید'}`
              : move
              ? `سطر ${r + 1} ستون ${c + 1} · حرکت مجاز (+${move.flips.length} مهره)`
              : `سطر ${r + 1} ستون ${c + 1} · خالی`;

            return (
              <button
                key={`othello-${r}-${c}`}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onSelectCell(r, c)}
                aria-label={ariaLabel}
                className={`group relative aspect-square rounded-md flex items-center justify-center transition-colors ${
                  isLastPlaced
                    ? 'bg-emerald-700/90 ring-2 ring-amber-400/90'
                    : isFlipped
                    ? 'bg-emerald-800/85 ring-1 ring-emerald-300/60'
                    : clickable
                    ? 'bg-[#0F5132] hover:bg-[#146c43] cursor-pointer'
                    : 'bg-[#0F5132]/90'
                }`}
              >
                {cell ? (
                  <span
                    className={`w-[78%] h-[78%] rounded-full transition-transform duration-200 ${
                      isFlipped ? 'scale-105' : 'scale-100'
                    } ${
                      cell === 'B'
                        ? 'bg-gradient-to-br from-slate-700 via-slate-900 to-black border border-slate-600/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.22),0_3px_6px_rgba(0,0,0,0.65)]'
                        : 'bg-gradient-to-br from-white via-slate-100 to-slate-300 border border-white shadow-[inset_0_-2px_4px_rgba(15,23,42,0.2),0_3px_6px_rgba(0,0,0,0.45)]'
                    }`}
                  />
                ) : move && canInteract ? (
                  <span className="flex items-center justify-center w-full h-full">
                    <span
                      className={`w-3 h-3 rounded-full transition-transform group-hover:scale-0 ${
                        activeTurn === 'B'
                          ? 'bg-slate-950/65 ring-2 ring-amber-300/80'
                          : 'bg-white/75 ring-2 ring-emerald-200/80'
                      }`}
                    />
                    <span className="hidden group-hover:flex group-focus-visible:flex items-center justify-center text-[10px] font-black text-amber-200 tabular-nums">
                      +{move.flips.length}
                    </span>
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

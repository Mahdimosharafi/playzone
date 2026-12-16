import React from 'react';
import { motion } from 'motion/react';
import type {
  ChessBoard,
  ChessMove,
  ChessPos,
  PieceColor,
  PieceType,
} from '../../logic/chessEngine';

export const ChessPieceArt: React.FC<{
  color: PieceColor;
  type: PieceType;
  className?: string;
}> = ({ color, type, className = 'w-[78%] h-[78%]' }) => {
  const isWhite = color === 'w';
  const fill = isWhite ? 'url(#pz-chess-white)' : 'url(#pz-chess-black)';
  const stroke = isWhite ? '#1e1b4b' : '#cbd5e1';
  const accent = isWhite ? '#f59e0b' : '#38bdf8';

  return (
    <svg
      viewBox="0 0 45 45"
      aria-hidden="true"
      className={`${className} select-none pointer-events-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]`}
    >
      <defs>
        <linearGradient id="pz-chess-white" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="pz-chess-black" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
      </defs>

      {type === 'p' && (
        <g stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="13" r="5.2" fill={fill} />
          <path
            d="M17.5 21.5c1.5-2 8.5-2 10 0l-1.5 6.5c2 1.8 4 4.2 4.5 7.5H14.5c.5-3.3 2.5-5.7 4.5-7.5l-1.5-6.5z"
            fill={fill}
          />
          <rect x="12" y="35.5" width="21" height="4" rx="1.6" fill={fill} />
          <line x1="16" y1="35.5" x2="29" y2="35.5" stroke={accent} strokeWidth="1.2" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M12 10h4.5v3.5h3.5V10h5v3.5h3.5V10H33v7l-3 2.5v12.5l2.5 3.5H12.5L15 32V19.5L12 17v-7z"
            fill={fill}
          />
          <rect x="10.5" y="35.5" width="24" height="4" rx="1.6" fill={fill} />
          <line x1="15.5" y1="19.5" x2="29.5" y2="19.5" stroke={accent} strokeWidth="1.3" />
          <line x1="15.5" y1="32" x2="29.5" y2="32" stroke={accent} strokeWidth="1.2" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M14 35.5c.5-6.5 3-10.5 6-14l-5.5 1-2.5-3 4.5-6.5c1.2-2.2 3.5-4.5 7-4.5l1.2-2.5 2.3 2.5c4 .8 7 5.5 7 12.5 0 5-1.5 9.5-3.5 14.5H14z"
            fill={fill}
          />
          <circle cx="20.5" cy="14" r="1.3" fill={accent} stroke="none" />
          <path d="M27.5 13.5c2 3 2.5 7 1.8 11" fill="none" stroke={accent} strokeWidth="1.2" />
          <rect x="11.5" y="35.5" width="22" height="4" rx="1.6" fill={fill} />
        </g>
      )}

      {type === 'b' && (
        <g stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="7.5" r="2.3" fill={accent} stroke={stroke} strokeWidth="1.2" />
          <path
            d="M22.5 10.5c-5.5 3.5-7.5 9.5-5 15.5 1.2 2.5 1.5 4.5 0 6.5h10c-1.5-2-1.2-4 0-6.5 2.5-6 .5-12-5-15.5z"
            fill={fill}
          />
          <path d="M19.5 17.5l6 6M22.5 14.5v9" stroke={accent} strokeWidth="1.4" />
          <path d="M13 35.5c2.8-2.2 16.2-2.2 19 0" fill={fill} />
          <rect x="11.5" y="35.5" width="22" height="4" rx="1.6" fill={fill} />
        </g>
      )}

      {type === 'q' && (
        <g stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9.5" cy="12" r="2" fill={accent} />
          <circle cx="16" cy="9" r="2" fill={accent} />
          <circle cx="22.5" cy="7.5" r="2.2" fill={accent} />
          <circle cx="29" cy="9" r="2" fill={accent} />
          <circle cx="35.5" cy="12" r="2" fill={accent} />
          <path
            d="M10.5 14l4.5 12 2.2-15 5.3 14.5 5.3-14.5L30 26l4.5-12-3 18.5H13.5l-3-18.5z"
            fill={fill}
          />
          <rect x="11.5" y="33" width="22" height="3.2" rx="1.2" fill={fill} />
          <rect x="10.5" y="36.2" width="24" height="3.5" rx="1.5" fill={fill} />
        </g>
      )}

      {type === 'k' && (
        <g stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 5.5v6M19.5 8.2h6" stroke={accent} strokeWidth="2.1" />
          <path
            d="M22.5 12c-3.5 0-5.5 2.5-5.5 5.2 0 1.2.4 2.4 1 3.3-3.8 1-6.5 4.2-6 8.3.4 3.2 2.4 5.2 4.5 6.2h12c2.1-1 4.1-3 4.5-6.2.5-4.1-2.2-7.3-6-8.3.6-.9 1-2.1 1-3.3 0-2.7-2-5.2-5.5-5.2z"
            fill={fill}
          />
          <line x1="16.5" y1="31.5" x2="28.5" y2="31.5" stroke={accent} strokeWidth="1.3" />
          <rect x="11" y="35.2" width="23" height="4.2" rx="1.6" fill={fill} />
        </g>
      )}
    </svg>
  );
};

interface ModernChessBoardProps {
  board: ChessBoard;
  turn: PieceColor;
  inCheck: boolean;
  selected: ChessPos | null;
  legalTargets: ChessMove[];
  lastMove: { from: ChessPos; to: ChessPos } | null;
  hintMove?: ChessMove | null;
  flipped?: boolean;
  onSquareClick: (r: number, c: number) => void;
  testId?: string;
}

export const ModernChessBoard: React.FC<ModernChessBoardProps> = ({
  board,
  turn,
  inCheck,
  selected,
  legalTargets,
  lastMove,
  hintMove = null,
  flipped = false,
  onSquareClick,
  testId = 'modern-chess-board',
}) => {
  const rowOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const fileLabels = colOrder.map((c) => String.fromCharCode(97 + c));

  return (
    <div
      dir="ltr"
      className="w-full max-w-[468px] mx-auto rounded-3xl p-2 sm:p-2.5 bg-gradient-to-br from-[#0e1224] via-[#151a34] to-[#090c18] border-2 border-amber-400/35 shadow-[0_20px_55px_rgba(0,0,0,0.82)]"
    >
      <div className="grid grid-cols-[16px_1fr] gap-1 items-stretch">
        {/* Rank Coordinates (1-8) */}
        <div className="grid grid-rows-8 text-[10px] font-black text-slate-400/80 tabular-nums select-none">
          {rowOrder.map((r) => (
            <span key={r} className="flex items-center justify-center">
              {8 - r}
            </span>
          ))}
        </div>

        {/* 8x8 Board Grid */}
        <div
          data-testid={testId}
          className="aspect-square rounded-2xl overflow-hidden border border-white/15 shadow-inner grid grid-cols-8 grid-rows-8"
        >
          {rowOrder.map((r) =>
            colOrder.map((c) => {
              const cell = board[r][c];
              const isLight = (r + c) % 2 === 0;
              const isSelected = selected?.r === r && selected?.c === c;
              const isLast =
                (lastMove?.from.r === r && lastMove?.from.c === c) ||
                (lastMove?.to.r === r && lastMove?.to.c === c);
              const isHint =
                (hintMove?.from.r === r && hintMove?.from.c === c) ||
                (hintMove?.to.r === r && hintMove?.to.c === c);
              const isCheckKing = cell?.type === 'k' && cell.color === turn && inCheck;
              const isTarget = legalTargets.some((m) => m.to.r === r && m.to.c === c);
              const fileChar = String.fromCharCode(97 + c);
              const rankChar = String(8 - r);

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => onSquareClick(r, c)}
                  data-square={`${fileChar}${rankChar}`}
                  aria-label={`مربع ${fileChar}${rankChar}`}
                  className={`relative flex items-center justify-center select-none cursor-pointer transition-colors duration-150 ${
                    isCheckKing
                      ? 'bg-[radial-gradient(circle,#f43f5e_0%,#9f1239_85%)]'
                      : isSelected
                      ? 'bg-amber-400/80 ring-2 ring-inset ring-amber-200'
                      : isHint
                      ? 'bg-cyan-400/45 ring-2 ring-inset ring-cyan-300'
                      : isLast
                      ? isLight
                        ? 'bg-[#e6d784]'
                        : 'bg-[#5c7849]'
                      : isLight
                      ? 'bg-[#dce4f0] hover:bg-[#e7eef8]'
                      : 'bg-[#2a4a5e] hover:bg-[#31556c]'
                  }`}
                >
                  {isTarget && (
                    <span
                      className={`absolute pointer-events-none z-20 ${
                        cell
                          ? 'inset-1 rounded-xl border-[3px] border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)]'
                          : 'w-3.5 h-3.5 rounded-full bg-emerald-400/90 shadow-[0_0_10px_rgba(52,211,153,0.9)] ring-2 ring-white/50'
                      }`}
                    />
                  )}

                  {cell && (
                    <motion.div
                      key={`${cell.color}-${cell.type}-${r}-${c}`}
                      initial={{ scale: 0.84, opacity: 0.75 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      className="w-full h-full flex items-center justify-center relative z-10"
                    >
                      <ChessPieceArt color={cell.color} type={cell.type} />
                    </motion.div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* File Coordinates (a-h) */}
      <div className="grid grid-cols-[16px_1fr] gap-1 mt-1">
        <span />
        <div className="grid grid-cols-8 text-[10px] font-black text-slate-400/80 uppercase select-none">
          {fileLabels.map((f) => (
            <span key={f} className="text-center">
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

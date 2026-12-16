import React from 'react';
import { motion } from 'motion/react';
import type { BackgammonMove, BackgammonState } from '../../logic/backgammonEngine';

const DIE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export const ModernDieFace: React.FC<{ value: number; rollKey?: number; delay?: number }> = ({
  value,
  rollKey = 0,
  delay = 0,
}) => {
  const pips = DIE_PIPS[value] || [4];
  return (
    <motion.div
      key={`${rollKey}-${value}-${delay}`}
      initial={{ rotate: -140, scale: 0.65, y: -10, opacity: 0.4 }}
      animate={{ rotate: 0, scale: 1, y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18, delay }}
      aria-label={`تاس ${value}`}
      className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-50 via-white to-amber-100 border border-amber-300/90 shadow-[0_6px_16px_rgba(245,158,11,0.3)] grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5"
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-1.5 h-1.5 rounded-full self-center justify-self-center ${
            pips.includes(idx) ? 'bg-slate-900' : 'bg-transparent'
          }`}
        />
      ))}
    </motion.div>
  );
};

interface ModernBackgammonBoardProps {
  board: BackgammonState;
  selectedFrom: number | 'bar' | null;
  legalMoves: BackgammonMove[];
  hitFlashPoint?: number | null;
  onPointClick: (ptIdx: number) => void;
  onBearOffClick?: () => void;
  canBearOff?: boolean;
}

export const ModernBackgammonBoard: React.FC<ModernBackgammonBoardProps> = ({
  board,
  selectedFrom,
  legalMoves,
  hitFlashPoint = null,
  onPointClick,
  onBearOffClick,
  canBearOff = false,
}) => {
  const topLeftPoints = [12, 13, 14, 15, 16, 17];
  const topRightPoints = [18, 19, 20, 21, 22, 23];
  const bottomLeftPoints = [11, 10, 9, 8, 7, 6];
  const bottomRightPoints = [5, 4, 3, 2, 1, 0];

  const renderPoint = (ptIdx: number, isTop: boolean) => {
    const count = board.points[ptIdx];
    const absCount = Math.abs(count);
    const isWhite = count > 0;
    const isSource = selectedFrom === ptIdx;
    const isDest =
      selectedFrom !== null &&
      legalMoves.some((m) => m.from === selectedFrom && m.to === ptIdx);
    const hasMovableChecker = legalMoves.some((m) => m.from === ptIdx);
    const isHitPoint = hitFlashPoint === ptIdx;
    const isEven = ptIdx % 2 === 0;

    return (
      <button
        key={ptIdx}
        type="button"
        onClick={() => onPointClick(ptIdx)}
        aria-label={`خانه ${ptIdx + 1}`}
        className={`relative h-34 sm:h-40 flex flex-col items-center ${
          isTop ? 'justify-start pt-1.5' : 'justify-end pb-1.5'
        } cursor-pointer transition-colors group ${
          isSource
            ? 'bg-amber-400/15'
            : isDest
            ? 'bg-emerald-500/15'
            : 'hover:bg-white/[0.03]'
        }`}
      >
        <svg
          viewBox="0 0 40 120"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id={`tri-gold-${ptIdx}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eab308" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#92400e" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id={`tri-slate-${ptIdx}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#312e81" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#17192e" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <polygon
            points={isTop ? '2,0 38,0 20,108' : '2,120 38,120 20,12'}
            fill={
              isSource
                ? '#f59e0b'
                : isDest
                ? '#10b981'
                : isEven
                ? `url(#tri-gold-${ptIdx})`
                : `url(#tri-slate-${ptIdx})`
            }
            stroke={isSource || isDest ? '#ffffff' : 'rgba(255,255,255,0.14)'}
            strokeWidth={isSource || isDest ? '1.2' : '0.6'}
            opacity={isSource || isDest ? '0.95' : '0.9'}
          />
        </svg>

        <span className="relative z-10 text-[9px] font-bold text-slate-300/60 tabular-nums">
          {ptIdx + 1}
        </span>

        <div className="relative z-10 flex flex-col items-center gap-0.5 my-0.5">
          {Array.from({ length: Math.min(absCount, 5) }).map((_, i) => (
            <motion.span
              key={`${ptIdx}-${i}-${isWhite ? 'w' : 'b'}`}
              initial={{ scale: 0.8, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className={`relative w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center ${
                isWhite
                  ? `bg-[radial-gradient(circle_at_30%_30%,#ffffff,#e2e8f0_60%,#cbd5e1)] border-amber-400 shadow-[0_3px_10px_rgba(0,0,0,0.65)] ${
                      hasMovableChecker
                        ? 'ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                        : ''
                    }`
                  : `bg-[radial-gradient(circle_at_30%_30%,#475569,#1e293b_60%,#090d1a)] border-cyan-400/75 shadow-[0_3px_10px_rgba(0,0,0,0.8)] ${
                      hasMovableChecker
                        ? 'ring-2 ring-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.75)]'
                        : ''
                    }`
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full border ${
                  isWhite ? 'border-amber-500/40' : 'border-cyan-300/30'
                }`}
              />
            </motion.span>
          ))}
          {absCount > 5 && (
            <span className="text-[10px] font-black text-amber-200 tabular-nums bg-slate-950/90 border border-amber-400/40 px-1.5 rounded-full">
              +{absCount - 5}
            </span>
          )}
        </div>

        {isDest && (
          <motion.span
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.95, 1.2, 0.95], opacity: 1 }}
            transition={{ repeat: Infinity, duration: 1.2 }}
            className="relative z-10 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-white/80 shadow-[0_0_14px_#34d399]"
          />
        )}

        {isHitPoint && (
          <motion.div
            initial={{ scale: 0.4, opacity: 1, y: 0 }}
            animate={{ scale: 1.3, opacity: 0, y: isTop ? 14 : -14 }}
            transition={{ duration: 0.85 }}
            className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          >
            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black shadow-[0_0_18px_rgba(244,63,94,0.9)]">
              ضربه!
            </span>
          </motion.div>
        )}
      </button>
    );
  };

  return (
    <div
      dir="ltr"
      className="rounded-3xl overflow-hidden border-2 border-amber-400/35 bg-gradient-to-br from-[#0e1222] via-[#13172b] to-[#0a0d18] shadow-[0_18px_50px_rgba(0,0,0,0.8)] p-2 sm:p-2.5"
    >
      <div className="grid grid-cols-[1fr_44px] sm:grid-cols-[1fr_54px] gap-2">
        {/* Main 24-Point Board */}
        <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0b0e1a]">
          {/* Top Half */}
          <div className="grid grid-cols-[1fr_28px_1fr]">
            <div className="grid grid-cols-6 border-r border-white/10">
              {topLeftPoints.map((pt) => renderPoint(pt, true))}
            </div>
            <div className="bg-gradient-to-b from-[#171b30] to-[#0d101d] border-x border-amber-400/20 flex flex-col items-center justify-center gap-1.5">
              {board.barBlack > 0 && (
                <motion.span
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  className="w-6 h-6 rounded-full bg-slate-900 border-2 border-cyan-400 text-[10px] font-black text-white flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.5)]"
                >
                  {board.barBlack}
                </motion.span>
              )}
            </div>
            <div className="grid grid-cols-6 border-l border-white/10">
              {topRightPoints.map((pt) => renderPoint(pt, true))}
            </div>
          </div>

          {/* Sleek Center Divider */}
          <div className="h-3 bg-gradient-to-r from-[#111528] via-amber-500/25 to-[#111528] border-y border-amber-400/20 flex items-center justify-center">
            <span className="w-16 h-0.5 rounded-full bg-amber-300/45" />
          </div>

          {/* Bottom Half */}
          <div className="grid grid-cols-[1fr_28px_1fr]">
            <div className="grid grid-cols-6 border-r border-white/10">
              {bottomLeftPoints.map((pt) => renderPoint(pt, false))}
            </div>
            <div className="bg-gradient-to-b from-[#0d101d] to-[#171b30] border-x border-amber-400/20 flex flex-col items-center justify-center gap-1.5">
              {board.barWhite > 0 && (
                <motion.span
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  className="w-6 h-6 rounded-full bg-amber-100 border-2 border-amber-500 text-[10px] font-black text-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(251,191,36,0.5)]"
                >
                  {board.barWhite}
                </motion.span>
              )}
            </div>
            <div className="grid grid-cols-6 border-l border-white/10">
              {bottomRightPoints.map((pt) => renderPoint(pt, false))}
            </div>
          </div>
        </div>

        {/* Modern Side Bear-Off Tray */}
        <div className="rounded-2xl bg-[#0b0e1a] border border-white/10 p-1.5 flex flex-col justify-between items-center">
          {/* Black Borne Off */}
          <div className="w-full flex-1 flex flex-col items-center justify-start gap-1 pt-1 border-b border-white/10">
            <span className="text-[9px] font-bold text-cyan-300 tabular-nums">
              {board.offBlack}/15
            </span>
            <div className="w-full flex flex-col gap-0.5 px-1">
              {Array.from({ length: Math.min(board.offBlack, 10) }).map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 border border-cyan-200/40"
                />
              ))}
            </div>
          </div>

          {/* Interactive Bear-Off Trigger */}
          {canBearOff && onBearOffClick ? (
            <button
              type="button"
              onClick={onBearOffClick}
              className="my-1 px-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black text-center leading-tight shadow-[0_0_14px_rgba(16,185,129,0.7)] cursor-pointer"
            >
              خروج
            </button>
          ) : (
            <span className="text-[9px] font-bold text-slate-500 py-1">خروج</span>
          )}

          {/* White Borne Off */}
          <div className="w-full flex-1 flex flex-col items-center justify-end gap-1 pb-1 border-t border-white/10">
            <div className="w-full flex flex-col gap-0.5 px-1">
              {Array.from({ length: Math.min(board.offWhite, 10) }).map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 w-full rounded-full bg-gradient-to-r from-amber-200 to-amber-400 border border-white/50"
                />
              ))}
            </div>
            <span className="text-[9px] font-bold text-amber-200 tabular-nums">
              {board.offWhite}/15
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

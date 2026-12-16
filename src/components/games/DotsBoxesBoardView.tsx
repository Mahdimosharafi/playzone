import React from 'react';
import type { DotsBoxesMove, DotsBoxesState } from '../../logic/dotsBoxesEngine';

interface DotsBoxesBoardViewProps {
  state: DotsBoxesState;
  canInteract: boolean;
  onSelectLine: (move: DotsBoxesMove) => void;
  playerLabels?: [string, string];
}

export const DotsBoxesBoardView: React.FC<DotsBoxesBoardViewProps> = ({
  state,
  canInteract,
  onSelectLine,
  playerLabels = ['۱', '۲'],
}) => {
  const { rows, cols, hLines, vLines, boxes, lastLine } = state;

  // Map grid coordinates inside viewBox 0..100 (padding 8 each side => 84 span)
  const pad = 8;
  const stepX = (100 - pad * 2) / cols;
  const stepY = (100 - pad * 2) / rows;

  const xPos = (c: number) => pad + c * stepX;
  const yPos = (r: number) => pad + r * stepY;

  return (
    <div className="relative w-full max-w-[440px] mx-auto aspect-square rounded-2xl bg-[#141028] border border-white/15 p-3 shadow-[0_14px_40px_rgba(0,0,0,0.45)] select-none">
      <div className="relative w-full h-full">
        {/* Visual SVG Board */}
        <svg viewBox="0 0 100 100" className="w-full h-full block" aria-hidden="true">
          {/* Claimed Boxes */}
          {boxes.map((row, r) =>
            row.map((owner, c) => {
              if (owner === null) return null;
              const bx = xPos(c) + 1.4;
              const by = yPos(r) + 1.4;
              const bw = stepX - 2.8;
              const bh = stepY - 2.8;
              const fill = owner === 0 ? 'rgba(16,185,129,0.26)' : 'rgba(244,63,94,0.26)';
              const stroke = owner === 0 ? 'rgba(52,211,153,0.55)' : 'rgba(251,113,133,0.55)';
              const textFill = owner === 0 ? '#6ee7b7' : '#fda4af';

              return (
                <g key={`box-${r}-${c}`}>
                  <rect
                    x={bx}
                    y={by}
                    width={bw}
                    height={bh}
                    rx="2"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="0.6"
                  />
                  <text
                    x={xPos(c) + stepX / 2}
                    y={yPos(r) + stepY / 2 + 2.2}
                    textAnchor="middle"
                    fontSize="6.5"
                    fontWeight="900"
                    fill={textFill}
                  >
                    {playerLabels[owner]}
                  </text>
                </g>
              );
            })
          )}

          {/* Horizontal Lines */}
          {hLines.map((row, r) =>
            row.map((drawn, c) => {
              const isLast =
                lastLine?.orientation === 'h' && lastLine.r === r && lastLine.c === c;
              const stroke = !drawn
                ? 'rgba(255,255,255,0.12)'
                : isLast
                ? '#fbbf24'
                : lastLine && isLast
                ? '#fbbf24'
                : '#e2e8f0';
              return (
                <line
                  key={`hl-${r}-${c}`}
                  x1={xPos(c)}
                  y1={yPos(r)}
                  x2={xPos(c + 1)}
                  y2={yPos(r)}
                  stroke={drawn ? (isLast ? '#fbbf24' : '#38bdf8') : stroke}
                  strokeWidth={drawn ? (isLast ? '2.6' : '2.1') : '1'}
                  strokeDasharray={drawn ? undefined : '1.4 1.8'}
                  strokeLinecap="round"
                />
              );
            })
          )}

          {/* Vertical Lines */}
          {vLines.map((row, r) =>
            row.map((drawn, c) => {
              const isLast =
                lastLine?.orientation === 'v' && lastLine.r === r && lastLine.c === c;
              return (
                <line
                  key={`vl-${r}-${c}`}
                  x1={xPos(c)}
                  y1={yPos(r)}
                  x2={xPos(c)}
                  y2={yPos(r + 1)}
                  stroke={drawn ? (isLast ? '#fbbf24' : '#38bdf8') : 'rgba(255,255,255,0.12)'}
                  strokeWidth={drawn ? (isLast ? '2.6' : '2.1') : '1'}
                  strokeDasharray={drawn ? undefined : '1.4 1.8'}
                  strokeLinecap="round"
                />
              );
            })
          )}

          {/* Dots */}
          {Array.from({ length: rows + 1 }).map((_, r) =>
            Array.from({ length: cols + 1 }).map((__, c) => (
              <circle
                key={`dot-${r}-${c}`}
                cx={xPos(c)}
                cy={yPos(r)}
                r="1.9"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="0.6"
              />
            ))
          )}
        </svg>

        {/* Generous Interactive Hit Targets */}
        {hLines.map((row, r) =>
          row.map((drawn, c) => {
            if (drawn) return null;
            const leftPct = xPos(c) + stepX * 0.14;
            const widthPct = stepX * 0.72;
            const topPct = yPos(r) - 5.2;
            return (
              <button
                key={`btn-h-${r}-${c}`}
                type="button"
                disabled={!canInteract}
                aria-label={`خط افقی ردیف ${r + 1} ستون ${c + 1}`}
                onClick={() => onSelectLine({ orientation: 'h', r, c })}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: '10.4%',
                }}
                className={`absolute rounded-full transition-colors ${
                  canInteract
                    ? 'cursor-pointer hover:bg-amber-400/35 focus-visible:ring-2 focus-visible:ring-amber-300'
                    : 'cursor-default'
                }`}
              />
            );
          })
        )}

        {vLines.map((row, r) =>
          row.map((drawn, c) => {
            if (drawn) return null;
            const leftPct = xPos(c) - 5.2;
            const topPct = yPos(r) + stepY * 0.14;
            const heightPct = stepY * 0.72;
            return (
              <button
                key={`btn-v-${r}-${c}`}
                type="button"
                disabled={!canInteract}
                aria-label={`خط عمودی ردیف ${r + 1} ستون ${c + 1}`}
                onClick={() => onSelectLine({ orientation: 'v', r, c })}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: '10.4%',
                  height: `${heightPct}%`,
                }}
                className={`absolute rounded-full transition-colors ${
                  canInteract
                    ? 'cursor-pointer hover:bg-amber-400/35 focus-visible:ring-2 focus-visible:ring-amber-300'
                    : 'cursor-default'
                }`}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

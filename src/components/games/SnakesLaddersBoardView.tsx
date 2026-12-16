import React, { useEffect, useRef, useState } from 'react';
import {
  buildSnakesLaddersGrid,
  buildSnakesLaddersMoveFrames,
  getJumpAtTile,
  SNAKES_LADDERS_LINKS,
  tileToBoardCoord,
  type SnakesLaddersSeat,
  type SnakesLaddersState,
} from '../../logic/snakesLaddersEngine';
import { soundFx } from '../../utils/soundFx';

interface SnakesLaddersBoardViewProps {
  seats: SnakesLaddersSeat[];
  activeTurn: number;
  lastEvent?: SnakesLaddersState['lastEvent'];
  onAnimatingChange?: (animating: boolean) => void;
}

const TOKEN_OFFSETS: Array<{ x: string; y: string }> = [
  { x: '-22%', y: '-22%' },
  { x: '22%', y: '-22%' },
  { x: '-22%', y: '22%' },
  { x: '22%', y: '22%' },
];

export const SnakesLaddersBoardView: React.FC<SnakesLaddersBoardViewProps> = ({
  seats,
  activeTurn,
  lastEvent = null,
  onAnimatingChange,
}) => {
  const grid = buildSnakesLaddersGrid();
  const [visualPositions, setVisualPositions] = useState<number[]>(() =>
    seats.map((s) => s.position)
  );
  const [animatingSeatId, setAnimatingSeatId] = useState<number | null>(null);
  const [animPhase, setAnimPhase] = useState<'step' | 'jump-pause' | 'jump' | null>(null);
  const [highlightedTile, setHighlightedTile] = useState<number | null>(null);

  const lastHandledSeqRef = useRef<number>(0);
  const seatsRef = useRef(seats);
  seatsRef.current = seats;
  const lastEventRef = useRef(lastEvent);
  lastEventRef.current = lastEvent;
  const onAnimatingChangeRef = useRef(onAnimatingChange);
  onAnimatingChangeRef.current = onAnimatingChange;

  useEffect(() => {
    const currentEvent = lastEventRef.current;
    const seq = currentEvent?.seq ?? 0;

    if (!currentEvent || seq === 0) {
      lastHandledSeqRef.current = 0;
      setVisualPositions(seatsRef.current.map((s) => s.position));
      setAnimatingSeatId(null);
      setAnimPhase(null);
      setHighlightedTile(null);
      onAnimatingChangeRef.current?.(false);
      return;
    }

    if (seq === lastHandledSeqRef.current) {
      return;
    }
    lastHandledSeqRef.current = seq;

    const latestSeats = seatsRef.current;
    const movingIdx =
      typeof currentEvent.seatId === 'number'
        ? latestSeats.findIndex((s) => s.id === currentEvent.seatId)
        : latestSeats.findIndex((s) => s.name === currentEvent.playerName);

    const frames = buildSnakesLaddersMoveFrames(currentEvent);
    if (movingIdx < 0 || frames.length === 0) {
      setVisualPositions(latestSeats.map((s) => s.position));
      setAnimatingSeatId(null);
      setAnimPhase(null);
      setHighlightedTile(null);
      onAnimatingChangeRef.current?.(false);
      return;
    }

    // Place moving pawn back on `from` tile so it steps forward tile-by-tile
    const startPositions = latestSeats.map((s, idx) =>
      idx === movingIdx ? currentEvent.from : s.position
    );
    setVisualPositions(startPositions);
    setAnimatingSeatId(latestSeats[movingIdx].id);
    setAnimPhase('step');
    setHighlightedTile(currentEvent.from);
    onAnimatingChangeRef.current?.(true);

    const timers: ReturnType<typeof setTimeout>[] = [];
    let elapsedMs = 120;

    frames.forEach((frame) => {
      const tId = setTimeout(() => {
        setVisualPositions((prev) =>
          prev.map((pos, idx) => (idx === movingIdx ? frame.tile : pos))
        );
        setAnimPhase(frame.phase);
        setHighlightedTile(frame.tile);

        if (frame.phase === 'step') {
          soundFx.playTone(430 + (frame.tile % 8) * 28, 0.038, 'sine', 0.035);
        } else if (frame.phase === 'jump-pause') {
          if (currentEvent.jump?.kind === 'ladder') {
            soundFx.success();
          } else if (currentEvent.jump?.kind === 'snake') {
            soundFx.error();
          }
        }
      }, elapsedMs);
      timers.push(tId);
      elapsedMs += frame.waitMs;
    });

    const endTimer = setTimeout(() => {
      setAnimatingSeatId(null);
      setAnimPhase(null);
      setHighlightedTile(null);
      setVisualPositions(seatsRef.current.map((s) => s.position));
      onAnimatingChangeRef.current?.(false);
    }, elapsedMs + 40);
    timers.push(endTimer);

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [lastEvent?.seq, seats.length]);

  useEffect(() => {
    if (!lastEvent?.seq) {
      setVisualPositions(seats.map((s) => s.position));
    }
  }, [seats, lastEvent?.seq]);

  const tileCenter = (tile: number) => {
    const { rowFromTop, colFromLeft } = tileToBoardCoord(tile);
    return {
      x: colFromLeft * 100 + 50,
      y: rowFromTop * 100 + 50,
    };
  };

  const getVisualPosition = (seat: SnakesLaddersSeat, idx: number) =>
    visualPositions[idx] ?? seat.position;

  return (
    <div className="relative w-full max-w-[520px] mx-auto aspect-square p-2 rounded-2xl bg-[#1b1433] border border-amber-400/35 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
      <div dir="ltr" className="relative w-full h-full rounded-xl overflow-hidden border border-white/15">
        {/* 10x10 Zig-Zag Tiles */}
        <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
          {grid.flatMap((row) =>
            row.map((tile) => {
              const link = getJumpAtTile(tile);
              const isGoal = tile === 100;
              const isStart = tile === 1;
              const isHighlighted = highlightedTile === tile;
              const checkerDark =
                (Math.floor((tile - 1) / 10) + ((tile - 1) % 10)) % 2 === 0;

              const highlightRingClass = !isHighlighted
                ? ''
                : animPhase === 'jump-pause' && lastEvent?.jump?.kind === 'ladder'
                ? 'ring-2 ring-inset ring-emerald-300 bg-emerald-400/30'
                : animPhase === 'jump-pause' && lastEvent?.jump?.kind === 'snake'
                ? 'ring-2 ring-inset ring-rose-300 bg-rose-500/30'
                : 'ring-2 ring-inset ring-amber-300 bg-amber-400/20';

              return (
                <div
                  key={`sl-tile-${tile}`}
                  className={`relative border border-white/10 flex flex-col justify-between p-0.5 sm:p-1 select-none transition-colors duration-150 ${
                    isGoal
                      ? 'bg-gradient-to-br from-amber-400/80 to-orange-600/80'
                      : isStart
                      ? 'bg-emerald-700/45'
                      : link?.kind === 'ladder'
                      ? 'bg-emerald-950/80'
                      : link?.kind === 'snake'
                      ? 'bg-rose-950/75'
                      : checkerDark
                      ? 'bg-[#1f193b]'
                      : 'bg-[#15112c]'
                  } ${highlightRingClass}`}
                >
                  <span
                    className={`relative z-[2] text-[9px] sm:text-[11px] font-bold leading-none tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                      isGoal ? 'text-slate-950 font-black drop-shadow-none' : 'text-slate-100'
                    }`}
                  >
                    {tile.toLocaleString('fa-IR')}
                  </span>
                  {isGoal && (
                    <span className="relative z-[2] text-[10px] sm:text-xs font-black text-slate-950 self-center">
                      ★
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* SVG Snakes & Ladders Overlay */}
        <svg
          viewBox="0 0 1000 1000"
          className="absolute inset-0 z-[1] w-full h-full pointer-events-none opacity-85"
          aria-hidden="true"
        >
          {/* Ladders */}
          {SNAKES_LADDERS_LINKS.filter((l) => l.kind === 'ladder').map((l) => {
            const p1 = tileCenter(l.from);
            const p2 = tileCenter(l.to);
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 13;
            const ny = (dx / len) * 13;
            const rungCount = Math.max(4, Math.floor(len / 34));

            return (
              <g key={`lad-${l.from}-${l.to}`} opacity={0.92}>
                <line
                  x1={p1.x + nx}
                  y1={p1.y + ny}
                  x2={p2.x + nx}
                  y2={p2.y + ny}
                  stroke="#f59e0b"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <line
                  x1={p1.x - nx}
                  y1={p1.y - ny}
                  x2={p2.x - nx}
                  y2={p2.y - ny}
                  stroke="#f59e0b"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                {Array.from({ length: rungCount }).map((_, idx) => {
                  const t = (idx + 1) / (rungCount + 1);
                  const rx = p1.x + dx * t;
                  const ry = p1.y + dy * t;
                  return (
                    <line
                      key={idx}
                      x1={rx + nx}
                      y1={ry + ny}
                      x2={rx - nx}
                      y2={ry - ny}
                      stroke="#fde68a"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Snakes */}
          {SNAKES_LADDERS_LINKS.filter((l) => l.kind === 'snake').map((s) => {
            const head = tileCenter(s.from);
            const tail = tileCenter(s.to);
            const dx = tail.x - head.x;
            const dy = tail.y - head.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 44;
            const ny = (dx / len) * 44;
            const c1x = head.x + dx * 0.33 + nx;
            const c1y = head.y + dy * 0.33 + ny;
            const c2x = head.x + dx * 0.66 - nx;
            const c2y = head.y + dy * 0.66 - ny;
            const d = `M ${head.x} ${head.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.x} ${tail.y}`;

            return (
              <g key={`snk-${s.from}-${s.to}`} opacity={0.9}>
                <path
                  d={d}
                  fill="none"
                  stroke="#090714"
                  strokeWidth="18"
                  strokeLinecap="round"
                  opacity={0.45}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.32}
                  strokeWidth="4"
                  strokeDasharray="10 12"
                  strokeLinecap="round"
                />
                {/* Snake Head at start tile */}
                <circle cx={head.x} cy={head.y} r="13" fill={s.color} stroke="#0f172a" strokeWidth="2.5" />
                <circle cx={head.x - 4} cy={head.y - 3} r="2.5" fill="#ffffff" />
                <circle cx={head.x + 4} cy={head.y - 3} r="2.5" fill="#ffffff" />
              </g>
            );
          })}
        </svg>

        {/* Player Tokens Overlay */}
        <div className="absolute inset-0 z-[3] pointer-events-none">
          {seats.map((seat, seatIdx) => {
            const tilePos = getVisualPosition(seat, seatIdx);
            const { rowFromTop, colFromLeft } = tileToBoardCoord(tilePos);
            const sameTileSeats = seats.filter(
              (s, sIdx) => getVisualPosition(s, sIdx) === tilePos
            );
            const slotIdx = sameTileSeats.findIndex((s) => s.id === seat.id);
            const offset =
              sameTileSeats.length > 1 ? TOKEN_OFFSETS[slotIdx % 4] : { x: '0%', y: '0%' };
            const isMoving = animatingSeatId === seat.id;
            const isCurrent = seat.id === activeTurn || isMoving;
            const transitionClass =
              isMoving && animPhase === 'jump'
                ? 'transition-all duration-700 ease-in-out z-20'
                : isMoving
                ? 'transition-all duration-200 ease-out z-20'
                : 'transition-all duration-300 ease-out z-10';

            return (
              <div
                key={`sl-pawn-${seat.id}`}
                style={{
                  left: `${colFromLeft * 10 + 5}%`,
                  top: `${rowFromTop * 10 + 5}%`,
                  transform: `translate(calc(-50% + ${offset.x}), calc(-50% + ${offset.y}))`,
                }}
                className={`absolute ${transitionClass}`}
              >
                <div
                  style={{ backgroundColor: seat.colorHex }}
                  className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.85)] flex items-center justify-center text-[8px] sm:text-[9px] font-black text-white transition-transform duration-200 ${
                    isMoving
                      ? 'ring-2 ring-amber-200 scale-125'
                      : isCurrent
                      ? 'ring-2 ring-amber-300 scale-110'
                      : ''
                  }`}
                >
                  {seat.id + 1}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

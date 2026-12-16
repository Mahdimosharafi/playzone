import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Crown, Dices, RotateCcw, Sparkles, Star, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyLudoMove,
  createInitialLudoTokens,
  getLegalLudoMoves,
  getLudoTokenGridPos,
  LUDO_COLOR_INFO,
  LUDO_HOME_STRETCH_COORDS,
  LUDO_RING_COORDS,
  LUDO_SAFE_RING_INDICES,
  pickBestLudoMove,
  rollLudoDie,
  type LudoColor,
  type LudoMoveOption,
  type LudoTokens,
} from '../../logic/ludoEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

const MODE_COLORS: Record<'2p' | '4p', LudoColor[]> = {
  '2p': ['r', 'y'],
  '4p': ['r', 'g', 'y', 'b'],
};

const PLAYER_LABELS: Record<LudoColor, string> = {
  r: 'شما (قرمز)',
  g: 'کیان (سبز)',
  y: 'سارا (زرد)',
  b: 'پویا (آبی)',
};

const COLOR_DOT_STYLES: Record<LudoColor, string> = {
  r: 'bg-rose-500 border-rose-200 shadow-[0_3px_10px_rgba(244,63,94,0.5)]',
  g: 'bg-emerald-500 border-emerald-200 shadow-[0_3px_10px_rgba(16,185,129,0.5)]',
  y: 'bg-amber-400 border-amber-100 shadow-[0_3px_10px_rgba(245,158,11,0.5)] text-slate-950',
  b: 'bg-sky-500 border-sky-200 shadow-[0_3px_10px_rgba(59,130,246,0.5)]',
};

const DIE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function buildCellLookup() {
  const ringMap = new Map<string, number>();
  LUDO_RING_COORDS.forEach(([r, c], idx) => {
    ringMap.set(`${r},${c}`, idx);
  });

  const homeMap = new Map<string, LudoColor>();
  (Object.keys(LUDO_HOME_STRETCH_COORDS) as LudoColor[]).forEach((color) => {
    LUDO_HOME_STRETCH_COORDS[color].forEach(([r, c]) => {
      homeMap.set(`${r},${c}`, color);
    });
  });

  return { ringMap, homeMap };
}

const { ringMap, homeMap } = buildCellLookup();

export const LudoGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [mode, setMode] = useState<'2p' | '4p'>('2p');
  const [tokens, setTokens] = useState<LudoTokens>(createInitialLudoTokens);
  const [turnIdx, setTurnIdx] = useState<number>(0);
  const [die, setDie] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [statusText, setStatusText] = useState('تاس بریزید! برای ورود مهره به زمین باید ۶ بیاورید.');
  const [winner, setWinner] = useState<LudoColor | null>(null);
  const [capturesCount, setCapturesCount] = useState(0);

  const activeColors = MODE_COLORS[mode];
  const currentColor = activeColors[turnIdx % activeColors.length];

  const legalMoves = useMemo<LudoMoveOption[]>(() => {
    if (winner || die === null) return [];
    return getLegalLudoMoves(tokens, currentColor, die);
  }, [tokens, currentColor, die, winner]);

  const legalTokenIndices = useMemo(
    () => new Set(legalMoves.map((m) => m.tokenIndex)),
    [legalMoves]
  );

  const resetMatch = (nextMode: '2p' | '4p' = mode) => {
    soundFx.click();
    setMode(nextMode);
    setTokens(createInitialLudoTokens());
    setTurnIdx(0);
    setDie(null);
    setRolling(false);
    setWinner(null);
    setCapturesCount(0);
    setStatusText('تاس بریزید! برای ورود مهره به زمین باید ۶ بیاورید.');
  };

  const advanceTurn = (keepTurn: boolean, nextStatus: string) => {
    setDie(null);
    setStatusText(nextStatus);
    if (!keepTurn) {
      setTurnIdx((prev) => (prev + 1) % activeColors.length);
    }
  };

  const executeMove = (move: LudoMoveOption, color: LudoColor, rolledValue: number) => {
    const res = applyLudoMove(tokens, color, move);
    setTokens(res.nextTokens);

    if (move.captured.length > 0) {
      soundFx.hitImpact();
      if (color === 'r') setCapturesCount((c) => c + move.captured.length);
    } else if (move.finishesHome) {
      soundFx.success();
    } else {
      soundFx.click();
    }

    if (res.colorWon) {
      setWinner(color);
      setDie(null);
      const isHumanWin = color === 'r';
      setStatusText(
        isHumanWin
          ? 'تبریک! تمام مهره‌های شما به خانه مرکزی رسیدند!'
          : `${PLAYER_LABELS[color]} برنده این دور شد!`
      );

      onComplete({
        won: isHumanWin,
        score: isHumanWin ? 950 + capturesCount * 80 : 240,
        coinsEarned: isHumanWin ? game.rewardCoins : 45,
        xpEarned: isHumanWin ? game.rewardXp : 30,
      });
      return;
    }

    const bonus = rolledValue === 6 || res.bonusTurn;
    const actor = PLAYER_LABELS[color];
    const msg =
      move.captured.length > 0
        ? `${actor} مهره حریف را زد و یک جایزه تاس گرفت!`
        : move.finishesHome
        ? `${actor} یک مهره را به خانه رساند و جایزه گرفت!`
        : move.entersBoard
        ? `${actor} مهره جدید وارد زمین کرد! دوباره تاس بریزید.`
        : rolledValue === 6
        ? `تاس ۶ برای ${actor}! یک جایزه دیگر دارید.`
        : `نوبت ${PLAYER_LABELS[activeColors[(turnIdx + 1) % activeColors.length]]}`;

    advanceTurn(bonus, msg);
  };

  const handleHumanRoll = () => {
    if (winner || rolling || currentColor !== 'r' || die !== null) return;
    soundFx.diceRoll();
    setRolling(true);
    setTimeout(() => {
      const rolled = rollLudoDie();
      setRolling(false);
      setDie(rolled);
      const moves = getLegalLudoMoves(tokens, 'r', rolled);
      if (moves.length === 0) {
        const nextPlayer = PLAYER_LABELS[activeColors[(turnIdx + 1) % activeColors.length]];
        setTimeout(() => {
          advanceTurn(false, `تاس ${rolled} آمد ولی حرکتی نبود. نوبت ${nextPlayer}`);
        }, 650);
      } else if (moves.length === 1) {
        setStatusText(`تاس ${rolled} آمد! روی مهره مشخص‌شده بزنید یا خودکار حرکت می‌کند...`);
      } else {
        setStatusText(`تاس ${rolled} آمد! یکی از مهره‌های روشن‌شده را انتخاب کنید.`);
      }
    }, 280);
  };

  // Bot turn automation
  useEffect(() => {
    if (winner || currentColor === 'r') return;

    if (die === null && !rolling) {
      const t = setTimeout(() => {
        soundFx.diceRoll();
        const rolled = rollLudoDie();
        setDie(rolled);
        const moves = getLegalLudoMoves(tokens, currentColor, rolled);
        if (moves.length === 0) {
          const nextPlayer = PLAYER_LABELS[activeColors[(turnIdx + 1) % activeColors.length]];
          setStatusText(`${PLAYER_LABELS[currentColor]} تاس ${rolled} آورد (بدون حرکت).`);
          setTimeout(() => {
            advanceTurn(false, `نوبت ${nextPlayer}`);
          }, 580);
        } else {
          setStatusText(`${PLAYER_LABELS[currentColor]} تاس ${rolled} آورد...`);
        }
      }, 650);
      return () => clearTimeout(t);
    }

    if (die !== null) {
      const t = setTimeout(() => {
        const best = pickBestLudoMove(tokens, currentColor, die);
        if (best) {
          executeMove(best, currentColor, die);
        } else {
          advanceTurn(false, `نوبت ${PLAYER_LABELS[activeColors[(turnIdx + 1) % activeColors.length]]}`);
        }
      }, 650);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentColor, die, winner, rolling]);

  // Group all active tokens by grid coordinate key so stacked tokens offset neatly
  const stackedTokens = useMemo(() => {
    const map = new Map<string, Array<{ color: LudoColor; tokenIndex: number; progress: number; pos: [number, number] }>>();
    for (const color of activeColors) {
      tokens[color].forEach((progress, tokenIndex) => {
        const pos = getLudoTokenGridPos(color, tokenIndex, progress);
        const key = `${pos[0]},${pos[1]}`;
        const list = map.get(key) || [];
        list.push({ color, tokenIndex, progress, pos });
        map.set(key, list);
      });
    }
    return map;
  }, [tokens, activeColors]);

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusText}
      onBack={onBack}
      onRestart={() => resetMatch(mode)}
    >
      <div className="grid lg:grid-cols-[1fr_320px] gap-4 items-start">
        {/* Left: Ludo 15x15 Board */}
        <div className="rounded-3xl bg-[#131029]/95 border border-white/10 p-3 sm:p-5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => resetMatch('2p')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  mode === '2p'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                دو نفره سریع
              </button>
              <button
                type="button"
                onClick={() => resetMatch('4p')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  mode === '4p'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                چهار نفره کلاسیک
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Users className="w-4 h-4 text-violet-400" />
              <span>خانه امن: ★</span>
            </div>
          </div>

          {/* 15x15 Board Container */}
          <div className="relative mx-auto w-full max-w-[520px] aspect-square rounded-2xl overflow-hidden border border-white/15 bg-[#121528] shadow-[0_18px_45px_rgba(0,0,0,0.55)] select-none">
            {/* Base 15x15 Track Cells */}
            <div
              dir="ltr"
              className="grid grid-cols-15 grid-rows-15 w-full h-full"
              style={{
                gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
              }}
            >
              {Array.from({ length: 15 * 15 }).map((_, idx) => {
                const r = Math.floor(idx / 15);
                const c = idx % 15;
                const key = `${r},${c}`;

                // Yard quadrants
                const isGreenYard = r < 6 && c < 6;
                const isYellowYard = r < 6 && c >= 9;
                const isRedYard = r >= 9 && c < 6;
                const isBlueYard = r >= 9 && c >= 9;
                const isCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;

                if (isGreenYard || isYellowYard || isRedYard || isBlueYard || isCenter) {
                  return <div key={key} className="w-full h-full" />;
                }

                const ringIdx = ringMap.get(key);
                const homeColor = homeMap.get(key);
                const isSafe = ringIdx !== undefined && LUDO_SAFE_RING_INDICES.has(ringIdx);

                let cellBg = 'bg-[#1c2038] text-slate-300';
                if (ringIdx === 0 || homeColor === 'r') {
                  cellBg = 'bg-rose-500/28 text-rose-200 ring-1 ring-inset ring-rose-400/20';
                } else if (ringIdx === 13 || homeColor === 'g') {
                  cellBg = 'bg-emerald-500/28 text-emerald-200 ring-1 ring-inset ring-emerald-400/20';
                } else if (ringIdx === 26 || homeColor === 'y') {
                  cellBg = 'bg-amber-400/25 text-amber-200 ring-1 ring-inset ring-amber-300/20';
                } else if (ringIdx === 39 || homeColor === 'b') {
                  cellBg = 'bg-sky-500/28 text-sky-200 ring-1 ring-inset ring-sky-400/20';
                } else if (isSafe) {
                  cellBg = 'bg-[#2a244c] text-violet-300';
                }

                return (
                  <div
                    key={key}
                    className={`border border-white/10 flex items-center justify-center ${cellBg}`}
                  >
                    {isSafe && <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current opacity-75" />}
                  </div>
                );
              })}
            </div>

            {/* 4 Corner Yards Overlay — calm muted jewel tones */}
            {/* Green (top-left) */}
            <div className="absolute top-0 left-0 w-[40%] h-[40%] bg-[#103028] border-b border-r border-white/15 p-3 sm:p-4">
              <div className="w-full h-full rounded-2xl bg-[#0a1f1a]/80 border border-emerald-400/30 grid grid-cols-2 grid-rows-2 place-items-center" />
            </div>
            {/* Yellow (top-right) */}
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-[#332712] border-b border-l border-white/15 p-3 sm:p-4">
              <div className="w-full h-full rounded-2xl bg-[#21190b]/80 border border-amber-300/30 grid grid-cols-2 grid-rows-2 place-items-center" />
            </div>
            {/* Red (bottom-left) */}
            <div className="absolute bottom-0 left-0 w-[40%] h-[40%] bg-[#351322] border-t border-r border-white/15 p-3 sm:p-4">
              <div className="w-full h-full rounded-2xl bg-[#220b15]/80 border border-rose-400/30 grid grid-cols-2 grid-rows-2 place-items-center" />
            </div>
            {/* Blue (bottom-right) */}
            <div className="absolute bottom-0 right-0 w-[40%] h-[40%] bg-[#12253e] border-t border-l border-white/15 p-3 sm:p-4">
              <div className="w-full h-full rounded-2xl bg-[#0b182a]/80 border border-sky-400/30 grid grid-cols-2 grid-rows-2 place-items-center" />
            </div>

            {/* Center 3x3 Crown Home */}
            <div className="absolute top-[40%] left-[40%] w-[20%] h-[20%] border border-white/15 overflow-hidden bg-[#121528]">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <polygon points="0,0 50,50 0,100" fill="#059669" fillOpacity="0.48" />
                <polygon points="0,0 100,0 50,50" fill="#d97706" fillOpacity="0.48" />
                <polygon points="100,0 100,100 50,50" fill="#2563eb" fillOpacity="0.48" />
                <polygon points="0,100 100,100 50,50" fill="#e11d48" fillOpacity="0.48" />
                <circle cx="50" cy="50" r="18" fill="#14172b" stroke="#fbbf24" strokeOpacity="0.7" strokeWidth="2" />
              </svg>
              <Crown className="w-4 h-4 text-amber-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>

            {/* Yard circular pad markers */}
            {activeColors.map((color) =>
              [0, 1, 2, 3].map((idx) => {
                const [r, c] = getLudoTokenGridPos(color, idx, -1);
                return (
                  <div
                    key={`pad-${color}-${idx}`}
                    style={{
                      top: `${((r + 0.5) / 15) * 100}%`,
                      left: `${((c + 0.5) / 15) * 100}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-[7.5%] h-[7.5%] rounded-full bg-white/10 border border-white/25 pointer-events-none"
                  />
                );
              })
            )}

            {/* Animated Playing Tokens */}
            {Array.from(stackedTokens.entries()).flatMap(([, group]) =>
              group.map((item, stackIdx) => {
                const isHumanLegal =
                  currentColor === 'r' &&
                  item.color === 'r' &&
                  die !== null &&
                  legalTokenIndices.has(item.tokenIndex);
                const matchingMove = isHumanLegal
                  ? legalMoves.find((m) => m.tokenIndex === item.tokenIndex)
                  : undefined;

                // Slight fan offset when multiple tokens share a cell
                const offsetX = group.length > 1 ? ((stackIdx % 2) - 0.5) * 1.6 : 0;
                const offsetY = group.length > 1 ? (Math.floor(stackIdx / 2) - 0.5) * 1.4 : 0;

                return (
                  <motion.button
                    key={`${item.color}-${item.tokenIndex}`}
                    type="button"
                    layout
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    disabled={!matchingMove}
                    onClick={() => {
                      if (matchingMove && die !== null) {
                        executeMove(matchingMove, 'r', die);
                      }
                    }}
                    aria-label={`مهره ${item.tokenIndex + 1} ${LUDO_COLOR_INFO[item.color].name}`}
                    style={{
                      top: `${((item.pos[0] + 0.5) / 15) * 100 + offsetY}%`,
                      left: `${((item.pos[1] + 0.5) / 15) * 100 + offsetX}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-[5.8%] h-[5.8%] rounded-full border-2 flex items-center justify-center text-[10px] font-black transition-transform ${
                      COLOR_DOT_STYLES[item.color]
                    } ${
                      isHumanLegal
                        ? 'z-30 scale-125 ring-4 ring-white animate-bounce cursor-pointer'
                        : 'z-10 cursor-default'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-white/80" />
                  </motion.button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Controls & Standings */}
        <div className="space-y-3">
          {/* Interactive Die Card */}
          <div className="rounded-3xl bg-[#161130]/95 border border-violet-500/30 p-4 shadow-xl text-center space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold">نوبت فعلی:</span>
              <span className="font-extrabold text-white">{PLAYER_LABELS[currentColor]}</span>
            </div>

            <div className="flex items-center justify-center py-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                animate={rolling ? { rotate: [0, 90, 180, 270, 360] } : { rotate: 0 }}
                transition={{ duration: 0.28 }}
                disabled={currentColor !== 'r' || die !== null || Boolean(winner)}
                onClick={handleHumanRoll}
                aria-label="ریختن تاس منچ"
                className={`w-20 h-20 rounded-2xl border-2 flex items-center justify-center shadow-xl transition-all ${
                  currentColor === 'r' && die === null && !winner
                    ? 'bg-gradient-to-br from-white to-slate-200 border-violet-300 text-slate-900 cursor-pointer hover:scale-105 ring-4 ring-violet-500/35'
                    : die !== null
                    ? 'bg-gradient-to-br from-slate-100 to-slate-200 border-violet-300/70 text-slate-900 cursor-default'
                    : 'bg-white/10 border-white/15 text-white/70 cursor-not-allowed'
                }`}
              >
                {die ? (
                  <div className="grid grid-cols-3 grid-rows-3 gap-1.5 w-12 h-12 p-1">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`rounded-full ${
                          DIE_PIPS[die].includes(idx)
                            ? die === 6
                              ? 'bg-rose-600'
                              : 'bg-slate-900'
                            : 'bg-transparent'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <Dices className="w-9 h-9 text-violet-600" />
                )}
              </motion.button>
            </div>

            <button
              type="button"
              disabled={currentColor !== 'r' || die !== null || rolling || Boolean(winner)}
              onClick={handleHumanRoll}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-65 text-sm font-extrabold text-white whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              {currentColor === 'r'
                ? die !== null
                  ? legalMoves.length > 0
                    ? `عدد تاس: ${die} (مهره را انتخاب کنید)`
                    : `تاس ${die} آمد (بدون حرکت)`
                  : 'ریختن تاس'
                : `در حال حرکت ${PLAYER_LABELS[currentColor]}...`}
            </button>
          </div>

          {/* Players Home Progress */}
          <div className="rounded-3xl bg-[#131029]/90 border border-white/10 p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>وضعیت مهره‌ها</span>
            </h3>
            {activeColors.map((color) => {
              const finished = tokens[color].filter((p) => p === 56).length;
              const onBoard = tokens[color].filter((p) => p >= 0 && p < 56).length;
              const isActive = currentColor === color && !winner;
              return (
                <div
                  key={color}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                    isActive
                      ? 'bg-violet-500/20 border-violet-400/50'
                      : 'bg-white/5 border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-3.5 h-3.5 rounded-full border ${COLOR_DOT_STYLES[color]}`} />
                    <span className="text-xs font-bold text-white truncate">
                      {PLAYER_LABELS[color]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums text-slate-300 shrink-0">
                    <span>زمین: {onBoard}</span>
                    <span>·</span>
                    <span className="text-amber-300">خانه: {finished}/4</span>
                  </div>
                </div>
              );
            })}
          </div>

          {winner && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-gradient-to-br from-violet-900/80 to-slate-900 border border-violet-400/40 p-4 text-center space-y-3"
            >
              <Trophy className="w-9 h-9 text-amber-300 mx-auto" />
              <div className="text-base font-extrabold text-white">
                {winner === 'r' ? 'شما قهرمان منچ شدید!' : `${PLAYER_LABELS[winner]} برنده شد!`}
              </div>
              <button
                type="button"
                onClick={() => resetMatch(mode)}
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>بازی دوباره</span>
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </GameArenaShell>
  );
};

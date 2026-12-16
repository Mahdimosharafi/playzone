import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Dices, Flame, RotateCcw, Trophy, Users } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyBackgammonMove,
  BACKGAMMON_MATCH_TARGET,
  computeBackgammonPipCount,
  createInitialBackgammonState,
  getLegalBackgammonMoves,
  pickBotBackgammonTurn,
  resolveBackgammonRound,
  rollBackgammonDice,
  type BackgammonMove,
  type BackgammonState,
} from '../../logic/backgammonEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';
import { ModernBackgammonBoard, ModernDieFace } from './ModernBackgammonBoard';

interface TurnSnapshot {
  board: BackgammonState;
  dice: number[];
}

export const BackgammonGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [vsMode, setVsMode] = useState<'bot' | 'local'>('bot');
  const [board, setBoard] = useState<BackgammonState>(() => createInitialBackgammonState());
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [dice, setDice] = useState<number[]>([]);
  const [rollSeq, setRollSeq] = useState(0);
  const [hitFlashPoint, setHitFlashPoint] = useState<number | null>(null);
  const [turnUndoStack, setTurnUndoStack] = useState<TurnSnapshot[]>([]);
  const [selectedFrom, setSelectedFrom] = useState<number | 'bar' | null>(null);
  const [statusText, setStatusText] = useState('دست ۱ از گیم ۵ تایی · تاس بریزید تا حرکت کنید!');
  const [whiteMatchScore, setWhiteMatchScore] = useState(0);
  const [blackMatchScore, setBlackMatchScore] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundBanner, setRoundBanner] = useState<string | null>(null);
  const [winner, setWinner] = useState<'w' | 'b' | null>(null);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
    };
  }, []);

  const pipCounts = useMemo(() => computeBackgammonPipCount(board), [board]);
  const isHumanTurn = (vsMode === 'local' || turn === 'w') && !roundBanner;

  const legalMoves = useMemo(
    () => (isHumanTurn && dice.length > 0 ? getLegalBackgammonMoves(board, turn, dice) : []),
    [board, turn, dice, isHumanTurn]
  );

  const triggerHitFx = (ptIdx: number) => {
    soundFx.hitImpact();
    setHitFlashPoint(ptIdx);
    setTimeout(() => setHitFlashPoint((prev) => (prev === ptIdx ? null : prev)), 950);
  };

  const startNextBoard = (starter: 'w' | 'b', nextRound: number) => {
    if (roundTimerRef.current) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
    setBoard(createInitialBackgammonState());
    setTurn(starter);
    setDice([]);
    setHitFlashPoint(null);
    setTurnUndoStack([]);
    setSelectedFrom(null);
    setRoundBanner(null);
    setRoundNumber(nextRound);
    setStatusText(
      starter === 'w'
        ? `دست ${nextRound} از گیم ۵ تایی · نوبت سفید است، تاس بریزید!`
        : vsMode === 'bot'
        ? `دست ${nextRound} از گیم ۵ تایی · نوبت آرمان است...`
        : `دست ${nextRound} از گیم ۵ تایی · نوبت سیاه است، تاس بریزید!`
    );
  };

  const handleRestart = (nextMode: 'bot' | 'local' = vsMode) => {
    soundFx.click();
    if (roundTimerRef.current) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
    setVsMode(nextMode);
    setBoard(createInitialBackgammonState());
    setTurn('w');
    setDice([]);
    setHitFlashPoint(null);
    setTurnUndoStack([]);
    setSelectedFrom(null);
    setWhiteMatchScore(0);
    setBlackMatchScore(0);
    setRoundNumber(1);
    setRoundBanner(null);
    setStatusText('دست ۱ از گیم ۵ تایی · تاس بریزید تا حرکت کنید!');
    setWinner(null);
  };

  const handleRoll = () => {
    if (!isHumanTurn || dice.length > 0 || winner || roundBanner) return;
    soundFx.diceRoll();
    const rolled = rollBackgammonDice();
    setRollSeq((s) => s + 1);
    const available = getLegalBackgammonMoves(board, turn, rolled);
    setTurnUndoStack([]);
    if (available.length === 0) {
      const nextTurn = turn === 'w' ? 'b' : 'w';
      setStatusText(`تاس ${rolled.join(' و ')} آمد ولی حرکتی نبود! تغییر نوبت.`);
      setDice([]);
      setTurn(nextTurn);
    } else {
      setDice(rolled);
      setStatusText(
        `${turn === 'w' ? 'سفید' : 'سیاه'}: تاس ${rolled.join(' و ')} · مهره‌ای را انتخاب کنید.`
      );
    }
  };

  const consumeDie = (dieValue: number, list: number[]) => {
    const idx = list.indexOf(dieValue);
    if (idx === -1) return list;
    return [...list.slice(0, idx), ...list.slice(idx + 1)];
  };

  const handleUndoTurnMove = () => {
    if (turnUndoStack.length === 0 || winner) return;
    soundFx.click();
    const last = turnUndoStack[turnUndoStack.length - 1];
    setBoard(last.board);
    setDice(last.dice);
    setTurnUndoStack((prev) => prev.slice(0, -1));
    setSelectedFrom(null);
  };

  const handlePointClick = (pointIndex: number) => {
    if (!isHumanTurn || dice.length === 0 || winner) return;

    if (selectedFrom !== null) {
      const targetMove = legalMoves.find(
        (m) => m.from === selectedFrom && m.to === pointIndex
      );
      if (targetMove) {
        executePlayerMove(targetMove);
        return;
      }
    }

    const canMoveFromHere = legalMoves.some((m) => m.from === pointIndex);
    if (canMoveFromHere) {
      soundFx.click();
      setSelectedFrom(pointIndex);
    } else {
      setSelectedFrom(null);
    }
  };

  const executePlayerMove = (move: BackgammonMove) => {
    const hitEnemy =
      typeof move.to === 'number' &&
      ((turn === 'w' && board.points[move.to] === -1) ||
        (turn === 'b' && board.points[move.to] === 1));

    if (hitEnemy && typeof move.to === 'number') {
      triggerHitFx(move.to);
    } else {
      soundFx.cardFlip();
    }

    setTurnUndoStack((prev) => [...prev, { board, dice }]);
    const nextBoard = applyBackgammonMove(board, turn, move);
    const nextDice = consumeDie(move.die, dice);
    setBoard(nextBoard);
    setSelectedFrom(null);

    const roundRes = resolveBackgammonRound(
      nextBoard,
      whiteMatchScore,
      blackMatchScore,
      BACKGAMMON_MATCH_TARGET
    );

    if (roundRes) {
      setDice([]);
      setTurnUndoStack([]);
      setWhiteMatchScore(roundRes.nextWhiteMatchScore);
      setBlackMatchScore(roundRes.nextBlackMatchScore);

      const winnerLabel =
        roundRes.winner === 'w' ? 'سفید' : vsMode === 'bot' ? 'آرمان' : 'سیاه';
      const pointLabel = roundRes.isMars ? 'مارس! (+۲ امتیاز)' : '+۱ امتیاز';

      if (roundRes.matchWinner) {
        const won = roundRes.matchWinner === 'w' || vsMode === 'local';
        setWinner(roundRes.matchWinner);
        setStatusText(
          `پایان گیم ۵ تایی! ${winnerLabel} با ${pointLabel} قهرمان شد (${roundRes.nextWhiteMatchScore} به ${roundRes.nextBlackMatchScore}).`
        );
        onComplete({
          won,
          score: Math.max(350, roundRes.nextWhiteMatchScore * 180 + pipCounts.black),
          coinsEarned: won ? game.rewardCoins + (roundRes.isMars ? 80 : 0) : 45,
          xpEarned: won ? game.rewardXp : 35,
        });
        return;
      }

      soundFx.success();
      const nextRd = roundNumber + 1;
      const bannerMsg = `دست ${roundNumber}: ${winnerLabel} برنده شد · ${pointLabel} (امتیاز ${roundRes.nextWhiteMatchScore} به ${roundRes.nextBlackMatchScore} از ۵)`;
      setRoundBanner(bannerMsg);
      setStatusText(bannerMsg);
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      roundTimerRef.current = setTimeout(() => {
        startNextBoard(roundRes.winner, nextRd);
      }, 2200);
      return;
    }

    if (nextDice.length === 0) {
      const nextTurn = turn === 'w' ? 'b' : 'w';
      setDice([]);
      setTurnUndoStack([]);
      setTurn(nextTurn);
      setStatusText(
        vsMode === 'bot'
          ? 'آرمان در حال تاس ریختن است...'
          : `نوبت بازیکن ${nextTurn === 'w' ? 'سفید' : 'سیاه'} است.`
      );
    } else {
      const remMoves = getLegalBackgammonMoves(nextBoard, turn, nextDice);
      if (remMoves.length === 0) {
        const nextTurn = turn === 'w' ? 'b' : 'w';
        setDice([]);
        setTurnUndoStack([]);
        setTurn(nextTurn);
        setStatusText('حرکت قانونی دیگری نماند. تغییر نوبت.');
      } else {
        setDice(nextDice);
        if (hitEnemy) setStatusText('ضربه عالی! مهره حریف به بار رفت.');
      }
    }
  };

  // Human-like Bot step-by-step animated turn
  useEffect(() => {
    if (vsMode !== 'bot' || turn !== 'b' || winner || roundBanner) return;

    let cancelled = false;
    const timeouts: ReturnType<typeof setTimeout>[] = [];

    const runBotTurn = () => {
      const rolled = rollBackgammonDice();
      soundFx.diceRoll();
      setRollSeq((s) => s + 1);
      setDice(rolled);
      const isDouble = rolled.length === 4;
      setStatusText(
        isDouble
          ? `آرمان جفت ${rolled[0]} آورد! در حال بررسی بهترین چیدمان...`
          : `آرمان تاس ${rolled.join(' و ')} ریخت...`
      );

      const plan = pickBotBackgammonTurn(board, rolled);
      if (plan.length === 0) {
        const t = setTimeout(() => {
          if (cancelled) return;
          setDice([]);
          setTurn('w');
          setStatusText(`تاس آرمان (${rolled.join(' و ')}) حرکت نداشت! نوبت شماست.`);
        }, 900);
        timeouts.push(t);
        return;
      }

      let curBoard = board;
      let curDice = [...rolled];
      let hitEnemy = false;

      plan.forEach((move, idx) => {
        const t = setTimeout(() => {
          if (cancelled) return;
          const isHitStep = move.to !== 'off' && curBoard.points[move.to] === 1;
          if (isHitStep && typeof move.to === 'number') {
            hitEnemy = true;
            triggerHitFx(move.to);
          } else {
            soundFx.cardFlip();
          }

          curBoard = applyBackgammonMove(curBoard, 'b', move);
          curDice = consumeDie(move.die, curDice);
          setBoard(curBoard);
          setDice(curDice);

          if (isHitStep) {
            setStatusText('آرمان: مهره‌ات رو زدم! مراقب باش.');
          }

          if (idx === plan.length - 1 || curBoard.offBlack >= 15) {
            const finishTimer = setTimeout(() => {
              if (cancelled) return;
              setDice([]);
              if (curBoard.offBlack >= 15) {
                const roundRes = resolveBackgammonRound(
                  curBoard,
                  whiteMatchScore,
                  blackMatchScore,
                  BACKGAMMON_MATCH_TARGET
                );
                if (roundRes) {
                  setWhiteMatchScore(roundRes.nextWhiteMatchScore);
                  setBlackMatchScore(roundRes.nextBlackMatchScore);
                  const ptText = roundRes.isMars ? 'مارس (+۲ امتیاز)' : '+۱ امتیاز';

                  if (roundRes.matchWinner) {
                    setWinner('b');
                    setStatusText(
                      `آرمان با ${ptText} به امتیاز ۵ رسید و برنده گیم شد (${roundRes.nextWhiteMatchScore} به ${roundRes.nextBlackMatchScore}).`
                    );
                    onComplete({
                      won: false,
                      score: Math.max(120, roundRes.nextWhiteMatchScore * 160),
                      coinsEarned: 40,
                      xpEarned: 35,
                    });
                  } else {
                    const nextRd = roundNumber + 1;
                    const msg = `دست ${roundNumber}: آرمان برد · ${ptText} (امتیاز ${roundRes.nextWhiteMatchScore} به ${roundRes.nextBlackMatchScore} از ۵)`;
                    setRoundBanner(msg);
                    setStatusText(msg);
                    const nextT = setTimeout(() => {
                      if (!cancelled) startNextBoard('b', nextRd);
                    }, 2200);
                    timeouts.push(nextT);
                  }
                }
              } else {
                setTurn('w');
                setStatusText(
                  hitEnemy
                    ? 'آرمان مهره شما را زد! نوبت شماست، تاس بریزید.'
                    : 'نوبت شماست! تاس بریزید.'
                );
              }
            }, 420);
            timeouts.push(finishTimer);
          }
        }, 620 + idx * 540);
        timeouts.push(t);
      });
    };

    const startTimer = setTimeout(runBotTurn, 600);
    timeouts.push(startTimer);

    return () => {
      cancelled = true;
      timeouts.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsMode, turn, winner, roundBanner]);

  const bearOffMove =
    selectedFrom !== null
      ? legalMoves.find((m) => m.from === selectedFrom && m.to === 'off')
      : undefined;

  return (
    <GameArenaShell
      game={game}
      statusBadge={`گیم تا ۵ · سفید ${whiteMatchScore} - ${blackMatchScore} ${vsMode === 'bot' ? 'آرمان' : 'سیاه'} · دست ${roundNumber}`}
      onBack={onBack}
      onRestart={() => handleRestart(vsMode)}
    >
      <div className="max-w-2xl mx-auto w-full space-y-3">
        {/* 5-Point Match Scoreboard & Mode Bar */}
        <div className="rounded-2xl bg-[#101324] border border-amber-400/25 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleRestart('bot')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  vsMode === 'bot' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>مقابل ربات (آرمان)</span>
              </button>
              <button
                type="button"
                onClick={() => handleRestart('local')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  vsMode === 'local' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>دونفره حضوری</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="text-amber-200">پیپ سفید: {pipCounts.white}</span>
              <span className="text-slate-600">/</span>
              <span className="text-cyan-300">پیپ سیاه: {pipCounts.black}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 items-center gap-2 pt-2 border-t border-white/10 text-center">
            <div className="flex items-center justify-start gap-2">
              <span className="text-xs font-extrabold text-amber-200">سفید</span>
              <div className="flex gap-1" aria-label={`امتیاز سفید ${whiteMatchScore} از ۵`}>
                {Array.from({ length: BACKGAMMON_MATCH_TARGET }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full border ${
                      idx < whiteMatchScore
                        ? 'bg-amber-400 border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                        : 'bg-white/5 border-white/20'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-black text-white tabular-nums">{whiteMatchScore}/5</span>
            </div>

            <div className="text-[11px] font-black text-amber-300 tabular-nums">
              گیم تا ۵ امتیاز · دست {roundNumber}
            </div>

            <div className="flex items-center justify-end gap-2">
              <span className="text-sm font-black text-white tabular-nums">{blackMatchScore}/5</span>
              <div className="flex gap-1" aria-label={`امتیاز سیاه ${blackMatchScore} از ۵`}>
                {Array.from({ length: BACKGAMMON_MATCH_TARGET }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full border ${
                      idx < blackMatchScore
                        ? 'bg-cyan-400 border-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                        : 'bg-white/5 border-white/20'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-extrabold text-cyan-300">
                {vsMode === 'bot' ? 'آرمان' : 'سیاه'}
              </span>
            </div>
          </div>
        </div>

        {(roundBanner || winner) && (
          <div
            className={`rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 border ${
              winner
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                : 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
            }`}
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{winner ? statusText : roundBanner}</span>
            </div>
            {winner ? (
              <button
                type="button"
                onClick={() => handleRestart(vsMode)}
                className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
              >
                مسابقه جدید ۵ تایی
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startNextBoard(turn, roundNumber + 1)}
                className="px-4 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
              >
                شروع دست بعدی
              </button>
            )}
          </div>
        )}

        {/* Modern HUD Controls & Animated Dice */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#101324] border border-cyan-400/25">
          <div className="flex items-center gap-2">
            {hitFlashPoint !== null && <Flame className="w-4 h-4 text-rose-400 animate-bounce" />}
            <span className="text-xs font-bold text-slate-100">{statusText}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dice.length > 0 && (
              <div dir="ltr" className="flex gap-1.5">
                {dice.map((d, i) => (
                  <ModernDieFace key={i} value={d} rollKey={rollSeq} delay={i * 0.06} />
                ))}
              </div>
            )}

            {turnUndoStack.length > 0 && isHumanTurn && !winner && (
              <button
                type="button"
                onClick={handleUndoTurnMove}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>برگشت</span>
              </button>
            )}

            {((turn === 'w' && board.barWhite > 0) || (turn === 'b' && board.barBlack > 0)) &&
              isHumanTurn &&
              dice.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedFrom('bar')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    selectedFrom === 'bar'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-600 text-white shadow-[0_0_14px_rgba(244,63,94,0.5)]'
                  }`}
                >
                  مهره سوخته ({turn === 'w' ? board.barWhite : board.barBlack})
                </button>
              )}

            {bearOffMove && (
              <button
                type="button"
                onClick={() => executePlayerMove(bearOffMove)}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.5)]"
              >
                خارج کردن مهره
              </button>
            )}

            <button
              type="button"
              disabled={!isHumanTurn || dice.length > 0 || !!winner}
              onClick={handleRoll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 text-slate-950 text-xs font-black cursor-pointer shadow-[0_0_16px_rgba(251,191,36,0.35)]"
            >
              <Dices className="w-4 h-4" />
              <span>تاس بریز</span>
            </button>
          </div>
        </div>

        <ModernBackgammonBoard
          board={board}
          selectedFrom={selectedFrom}
          legalMoves={legalMoves}
          hitFlashPoint={hitFlashPoint}
          onPointClick={handlePointClick}
          canBearOff={Boolean(bearOffMove)}
          onBearOffClick={() => bearOffMove && executePlayerMove(bearOffMove)}
        />
      </div>
    </GameArenaShell>
  );
};

import React, { useEffect, useState } from 'react';
import {
  Bot,
  Clock,
  Crown,
  Lightbulb,
  MessageCircle,
  Trophy,
  Undo2,
  User,
  Users,
} from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  applyChessMove,
  computeMaterialBalance,
  createInitialChessBoard,
  formatChessNotation,
  getAllLegalMoves,
  getLegalMovesForSquare,
  isKingInCheck,
  pickBestBotMove,
  pickHumanBotChessDecision,
  type ChessBoard,
  type ChessDifficulty,
  type ChessMove,
  type ChessPiece,
  type ChessPos,
  type PieceColor,
  type PieceType,
} from '../../logic/chessEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';
import { ChessPieceArt, ModernChessBoard } from './ModernChessBoard';

const INITIAL_CLOCK_SECONDS = 5 * 60;

const BOT_PERSONAS: Record<ChessDifficulty, { name: string; title: string }> = {
  easy: { name: 'نیلوفر', title: 'بازیکن کژوال' },
  medium: { name: 'آرمان', title: 'تاکتیک‌کار باشگاهی' },
  hard: { name: 'استاد کیان', title: 'استاد بزرگ شطرنج' },
};

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ChessGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [mode, setMode] = useState<'bot' | 'local2p'>('bot');
  const [difficulty, setDifficulty] = useState<ChessDifficulty>('medium');
  const [board, setBoard] = useState<ChessBoard>(() => createInitialChessBoard());
  const [history, setHistory] = useState<{ board: ChessBoard; notation: string }[]>([]);
  const [capturedByWhite, setCapturedByWhite] = useState<ChessPiece[]>([]);
  const [capturedByBlack, setCapturedByBlack] = useState<ChessPiece[]>([]);
  const [lastMove, setLastMove] = useState<{ from: ChessPos; to: ChessPos } | null>(null);
  const [hintMove, setHintMove] = useState<ChessMove | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<ChessMove | null>(null);
  const [botThinking, setBotThinking] = useState(false);
  const [botThought, setBotThought] = useState('آماده‌ام! اولین حرکتت رو بزن.');

  const [whiteClock, setWhiteClock] = useState(INITIAL_CLOCK_SECONDS);
  const [blackClock, setBlackClock] = useState(INITIAL_CLOCK_SECONDS);
  const [turn, setTurn] = useState<PieceColor>('w');
  const [selected, setSelected] = useState<ChessPos | null>(null);
  const [legalTargets, setLegalTargets] = useState<ChessMove[]>([]);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const inCheck = isKingInCheck(board, turn);
  const { whiteAdv } = computeMaterialBalance(board);
  const persona = BOT_PERSONAS[difficulty];

  const handleRestart = (nextMode: 'bot' | 'local2p' = mode) => {
    soundFx.click();
    setMode(nextMode);
    setBoard(createInitialChessBoard());
    setHistory([]);
    setCapturedByWhite([]);
    setCapturedByBlack([]);
    setLastMove(null);
    setHintMove(null);
    setPendingPromotion(null);
    setBotThinking(false);
    setBotThought('آماده‌ام! اولین حرکتت رو بزن.');
    setWhiteClock(INITIAL_CLOCK_SECONDS);
    setBlackClock(INITIAL_CLOCK_SECONDS);
    setTurn('w');
    setSelected(null);
    setLegalTargets([]);
    setResultMsg(null);
  };

  // Dual player 5:00 countdown clocks
  useEffect(() => {
    if (resultMsg) return;
    const timer = setInterval(() => {
      if (turn === 'w') {
        setWhiteClock((prev) => {
          if (prev <= 1) {
            setResultMsg('زمان سفید تمام شد! سیاه برنده شد.');
            onComplete({ won: false, score: 100, coinsEarned: 30, xpEarned: 20 });
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackClock((prev) => {
          if (prev <= 1) {
            setResultMsg('زمان سیاه تمام شد! سفید برنده شد!');
            onComplete({
              won: true,
              score: Math.max(600, 1600 - history.length * 10),
              coinsEarned: game.rewardCoins,
              xpEarned: game.rewardXp,
            });
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, resultMsg]);

  const commitMove = (move: ChessMove, mover: PieceColor) => {
    const notation = formatChessNotation(board, move);
    const nextBoard = applyChessMove(board, move);
    setHistory((prev) => [...prev, { board, notation }]);
    if (move.captured) {
      if (mover === 'w') setCapturedByWhite((p) => [...p, move.captured!]);
      else setCapturedByBlack((p) => [...p, move.captured!]);
    }
    setBoard(nextBoard);
    setLastMove({ from: move.from, to: move.to });
    setHintMove(null);
    setSelected(null);
    setLegalTargets([]);
    soundFx.cardFlip();

    const enemy: PieceColor = mover === 'w' ? 'b' : 'w';
    const enemyLegal = getAllLegalMoves(nextBoard, enemy);
    if (enemyLegal.length === 0) {
      const checkmate = isKingInCheck(nextBoard, enemy);
      const winText = checkmate
        ? mover === 'w'
          ? 'کیش و مات! سفید برنده شد!'
          : 'کیش و مات! سیاه برنده شد!'
        : 'پات! بازی مساوی شد.';
      setResultMsg(winText);
      if (checkmate && mover === 'w') {
        setBotThought('آفرین! بازی فوق‌العاده‌ای انجام دادی.');
        onComplete({
          won: true,
          score: Math.max(600, 1700 - history.length * 12),
          coinsEarned: game.rewardCoins,
          xpEarned: game.rewardXp,
        });
      } else if (checkmate) {
        setBotThought('کیش و مات! دفعه بعد انتقام بگیر.');
        onComplete({
          won: false,
          score: 120,
          coinsEarned: 35,
          xpEarned: 25,
        });
      }
    } else {
      setTurn(enemy);
    }
  };

  useEffect(() => {
    if (mode !== 'bot' || resultMsg || turn !== 'b') return;
    setBotThinking(true);
    const decision = pickHumanBotChessDecision(board, 'b', difficulty, history.length);
    if (!decision) {
      setBotThinking(false);
      return;
    }
    const timer = setTimeout(() => {
      setBotThinking(false);
      setBotThought(decision.thought);
      commitMove(decision.move, 'b');
    }, decision.thinkMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, board, resultMsg, mode, difficulty]);

  const handleSquareClick = (r: number, c: number) => {
    if (resultMsg || pendingPromotion) return;
    if (mode === 'bot' && turn !== 'w') return;

    const matchingMove = legalTargets.find((m) => m.to.r === r && m.to.c === c);
    if (matchingMove) {
      const piece = board[matchingMove.from.r][matchingMove.from.c];
      if (piece?.type === 'p' && (r === 0 || r === 7)) {
        setPendingPromotion(matchingMove);
        return;
      }
      commitMove(matchingMove, turn);
      return;
    }

    const piece = board[r][c];
    if (piece && piece.color === turn) {
      soundFx.click();
      setSelected({ r, c });
      setLegalTargets(getLegalMovesForSquare(board, r, c));
    } else {
      setSelected(null);
      setLegalTargets([]);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || resultMsg || botThinking) return;
    soundFx.click();
    const stepsBack = mode === 'bot' && turn === 'w' && history.length >= 2 ? 2 : 1;
    const targetIdx = history.length - stepsBack;
    setBoard(history[targetIdx].board);
    setHistory((h) => h.slice(0, targetIdx));
    setTurn(mode === 'bot' ? 'w' : turn === 'w' ? 'b' : 'w');
    setLastMove(null);
    setSelected(null);
    setLegalTargets([]);
  };

  const handleHint = () => {
    if (resultMsg || (mode === 'bot' && turn !== 'w')) return;
    soundFx.click();
    const best = pickBestBotMove(board, turn, 'medium');
    if (best) setHintMove(best);
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={
        resultMsg
          ? resultMsg
          : `${turn === 'w' ? 'نوبت سفید' : `نوبت ${mode === 'bot' ? persona.name : 'سیاه'}`}${
              inCheck ? ' · کیش!' : ''
            }`
      }
      onBack={onBack}
      onRestart={() => handleRestart(mode)}
    >
      <div className="max-w-xl mx-auto w-full flex flex-col gap-3">
        {/* Top Mode & Difficulty Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#101324] border border-amber-400/25">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleRestart('bot')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                mode === 'bot'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>مقابل ربات هوشمند</span>
            </button>
            <button
              type="button"
              onClick={() => handleRestart('local2p')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                mode === 'local2p'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>دونفره</span>
            </button>
          </div>

          {mode === 'bot' && (
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'easy', label: 'آسان' },
                  { id: 'medium', label: 'متوسط' },
                  { id: 'hard', label: 'استاد' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    difficulty === d.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Black / Opponent Arena Card */}
        <div
          className={`rounded-2xl px-3.5 py-2.5 border transition-colors flex items-center justify-between gap-2 ${
            turn === 'b' && !resultMsg
              ? 'bg-gradient-to-l from-[#1a1e38] to-[#111528] border-cyan-400/50 shadow-[0_0_18px_rgba(34,211,238,0.18)]'
              : 'bg-[#101324] border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 border border-cyan-400/40 flex items-center justify-center shrink-0">
              {mode === 'bot' ? (
                <Bot className="w-4 h-4 text-cyan-300" />
              ) : (
                <Crown className="w-4 h-4 text-cyan-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-black text-white truncate">
                  {mode === 'bot' ? persona.name : 'بازیکن سیاه'}
                </span>
                {mode === 'bot' && (
                  <span className="text-[10px] text-cyan-300/90">({persona.title})</span>
                )}
                {whiteAdv < 0 && (
                  <span
                    dir="ltr"
                    className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-black tabular-nums"
                  >
                    +{Math.abs(whiteAdv)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {mode === 'bot' && (
                  <span className="text-[11px] text-slate-300 truncate max-w-[320px] sm:max-w-[360px] flex items-center gap-1">
                    <MessageCircle className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="truncate">{botThinking ? 'در حال تحلیل...' : botThought}</span>
                  </span>
                )}
                {capturedByBlack.length > 0 && (
                  <div className="flex items-center -space-x-1" dir="ltr">
                    {capturedByBlack.slice(-7).map((p, idx) => (
                      <ChessPieceArt
                        key={idx}
                        color={p.color}
                        type={p.type}
                        className="w-4 h-4"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            dir="ltr"
            className={`px-3 py-1.5 rounded-xl border text-xs font-black tabular-nums flex items-center gap-1.5 shrink-0 ${
              turn === 'b' && !resultMsg
                ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                : 'bg-black/40 border-white/10 text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-cyan-300" />
            <span>{formatClock(blackClock)}</span>
          </div>
        </div>

        {/* Result Banner */}
        {resultMsg && (
          <div className="rounded-2xl bg-amber-500/20 border border-amber-400/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-100">
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{resultMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => handleRestart(mode)}
              className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
            >
              بازی جدید
            </button>
          </div>
        )}

        {/* Pawn Promotion Picker */}
        {pendingPromotion && (
          <div className="rounded-2xl bg-amber-500/20 border border-amber-400 p-3 flex items-center justify-between">
            <span className="text-xs font-bold text-white">ارتقای سرباز را انتخاب کنید:</span>
            <div className="flex gap-2">
              {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => {
                    const finalMove = { ...pendingPromotion, promotedTo: pt };
                    setPendingPromotion(null);
                    commitMove(finalMove, turn);
                  }}
                  className="w-10 h-10 rounded-xl bg-[#141933] border border-amber-300/60 hover:scale-105 transition-transform flex items-center justify-center cursor-pointer"
                >
                  <ChessPieceArt color={turn} type={pt} className="w-8 h-8" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Modern 8x8 Obsidian-Emerald Chess Board */}
        <ModernChessBoard
          board={board}
          turn={turn}
          inCheck={inCheck}
          selected={selected}
          legalTargets={legalTargets}
          lastMove={lastMove}
          hintMove={hintMove}
          onSquareClick={handleSquareClick}
        />

        {/* White / Human Player Card */}
        <div
          className={`rounded-2xl px-3.5 py-2.5 border transition-colors flex items-center justify-between gap-2 ${
            turn === 'w' && !resultMsg
              ? 'bg-gradient-to-l from-[#1c1a38] to-[#111528] border-amber-400/55 shadow-[0_0_18px_rgba(251,191,36,0.16)]'
              : 'bg-[#101324] border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-black text-white">
                  {mode === 'bot' ? 'شما (سفید)' : 'بازیکن سفید'}
                </span>
                {whiteAdv > 0 && (
                  <span
                    dir="ltr"
                    className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-black tabular-nums"
                  >
                    +{whiteAdv}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 mt-0.5 min-h-[16px]">
                {capturedByWhite.length > 0 ? (
                  <div className="flex items-center -space-x-1" dir="ltr">
                    {capturedByWhite.slice(-9).map((p, idx) => (
                      <ChessPieceArt
                        key={idx}
                        color={p.color}
                        type={p.type}
                        className="w-4 h-4"
                      />
                    ))}
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    {inCheck && turn === 'w' ? 'شاه سفید در کیش است!' : 'آماده حرکت'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            dir="ltr"
            className={`px-3 py-1.5 rounded-xl border text-xs font-black tabular-nums flex items-center gap-1.5 shrink-0 ${
              turn === 'w' && !resultMsg
                ? 'bg-amber-400/20 border-amber-300/60 text-amber-100'
                : 'bg-black/40 border-white/10 text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>{formatClock(whiteClock)}</span>
          </div>
        </div>

        {/* Bottom Actions & Move Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={history.length === 0 || !!resultMsg || botThinking}
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>برگشت</span>
            </button>
            <button
              type="button"
              onClick={handleHint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 hover:bg-cyan-500/30 text-xs font-bold text-cyan-200 cursor-pointer whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>پیشنهاد حرکت</span>
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-[230px]" dir="ltr">
            {history.slice(-5).map((h, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-slate-200 tabular-nums shrink-0"
              >
                {h.notation}
              </span>
            ))}
          </div>
        </div>
      </div>
    </GameArenaShell>
  );
};

import {
  applyChessMove,
  createInitialChessBoard,
  formatChessNotation,
  getAllLegalMoves,
  getLegalMovesForSquare,
  isKingInCheck,
  type ChessBoard,
  type ChessMove,
  type ChessPiece,
  type ChessPos,
  type PieceColor,
} from './chessEngine.ts';
import {
  applyBackgammonMove,
  BACKGAMMON_MATCH_TARGET,
  createInitialBackgammonState,
  getLegalBackgammonMoves,
  resolveBackgammonRound,
  rollBackgammonDice,
  type BackgammonMove,
  type BackgammonState,
} from './backgammonEngine.ts';
import {
  chooseBotHokmCard,
  dealHokmTwoStage,
  determineTrickWinner,
  getHokmBotReaction,
  getLegalHokmCards,
  resolveHokmHandScore,
  sortHokmHand,
  SUIT_LABELS,
  type PlayingCard,
  type Suit,
  type TrickPlay,
} from './hokmEngine.ts';

import {
  buildMafiaSeatRoles,
  evaluateMafiaWinner,
  type MafiaRole,
} from './mafiaEngine.ts';
import {
  applyLudoMove,
  createInitialLudoTokens,
  getLegalLudoMoves,
  LUDO_COLORS,
  pickBestLudoMove,
  rollLudoDie,
  type LudoColor,
  type LudoTokens,
} from './ludoEngine.ts';
import {
  applyPasoorPlay,
  createInitialPasoorMatch,
  dealNextPasoorHand,
  type PasoorMatchState,
} from './pasoorEngine.ts';
import {
  createInitialConnect4Board,
  dropConnect4Disc,
  type Connect4Board,
} from './connect4Engine.ts';
import {
  ESM_FAMIL_LETTERS,
  scoreEsmFamilRound,
  type EsmFamilCategoryId,
  type EsmFamilEntry,
  type EsmFamilExtraValidMap,
  type EsmFamilScoredRow,
} from './esmFamilEngine.ts';
import {
  chooseBotUnoMove,
  createInitialUnoMatch,
  drawUnoCard,
  playUnoCard,
  type UnoColor,
  type UnoMatchState,
} from './unoEngine.ts';
import {
  createEmptyShotGrid,
  fireBattleshipShot,
  generateRandomBattleshipFleet,
  isShipSunk,
  type BattleshipShotCell,
  type PlacedShip,
} from './battleshipEngine.ts';
import {
  applyOthelloMove,
  countOthelloDiscs,
  createInitialOthelloState,
  type OthelloMatchState,
} from './othelloEngine.ts';
import {
  applySnakesLaddersRoll,
  createInitialSnakesLaddersState,
  type SnakesLaddersState,
} from './snakesLaddersEngine.ts';
import {
  applyShelemBid,
  applyShelemKittyDiscard,
  applyShelemPlay,
  createInitialShelemState,
  pickShelemBotBid,
  pickShelemBotCard,
  pickShelemBotKittyDiscard,
  startNextShelemHand,
  type ShelemState,
  type ShelemSuit,
} from './shelemEngine.ts';
import {
  applyDominoDraw,
  applyDominoPass,
  applyDominoPlay,
  createInitialDominoState,
  pickDominoBotAction,
  startNextDominoRound,
  type DominoSide,
  type DominoState,
} from './dominoEngine.ts';
import {
  applyDotsBoxesMove,
  createInitialDotsBoxesState,
  type DotsBoxesState,
  type DotsLineOrientation,
} from './dotsBoxesEngine.ts';

export interface OnlineMafiaPlayer {
  name: string;
  role: MafiaRole | 'مخفی';
  isMafia: boolean;
  isBot: boolean;
  alive: boolean;
}

export type RoomMatchState =
  | {
      kind: 'chess';
      board: ChessBoard;
      turn: PieceColor;
      whitePlayer: string;
      blackPlayer: string;
      capturedByWhite: ChessPiece[];
      capturedByBlack: ChessPiece[];
      lastMove: { from: ChessPos; to: ChessPos } | null;
      history: string[];
      inCheck: boolean;
      winner: PieceColor | 'draw' | null;
      statusText: string;
    }
  | {
      kind: 'backgammon';
      board: BackgammonState;
      turn: 'w' | 'b';
      dice: number[];
      whitePlayer: string;
      blackPlayer: string;
      whiteMatchPts: number;
      blackMatchPts: number;
      targetPts: number;
      roundNumber: number;
      roundSummary?: string | null;
      lastHitPoint?: number | null;
      eventSeq?: number;
      winner: 'w' | 'b' | null;
      statusText: string;
    }
  | {
      kind: 'hokm';
      seatNames: string[];
      botSeats: boolean[];
      hakem: number;
      hands: PlayingCard[][];
      remainingEight: PlayingCard[][];
      trumpSuit: Suit | null;
      currentTrick: TrickPlay[];
      playedCards: PlayingCard[];
      lastResolvedTrick?: {
        plays: TrickPlay[];
        winnerSeat: number;
        seq: number;
      } | null;
      turn: number;
      ourTricks: number;
      theirTricks: number;
      ourSets: number;
      theirSets: number;
      statusText: string;
      winnerTeam: 'team0' | 'team1' | null;
    }
  | {
      kind: 'mafia';
      phase: 'day' | 'night' | 'ended';
      dayNumber: number;
      players: OnlineMafiaPlayer[];
      dayVotes: Record<string, string>;
      nightActions: {
        mafiaTarget?: string;
        doctorSave?: string;
        detectiveTarget?: string;
      };
      detectiveLog: Record<string, string>;
      nightReport: string;
      winner: 'city' | 'mafia' | null;
      statusText: string;
    }
  | {
      kind: 'ludo';
      seatNames: string[];
      botSeats: boolean[];
      colors: LudoColor[];
      tokens: LudoTokens;
      turn: number;
      die: number | null;
      winner: LudoColor | null;
      statusText: string;
    }
  | {
      kind: 'pasoor';
      players: [string, string];
      state: PasoorMatchState;
    }
  | {
      kind: 'connect4';
      players: [string, string];
      board: Connect4Board;
      turn: 1 | 2;
      winLine: Array<[number, number]>;
      winner: 1 | 2 | 'draw' | null;
      statusText: string;
    }
  | {
      kind: 'esm-famil';
      players: string[];
      round: number;
      totalRounds: number;
      letter: string;
      usedLetters: string[];
      submissions: Record<string, EsmFamilEntry>;
      extraValid?: Partial<Record<EsmFamilCategoryId, string[]>>;
      totals: Record<string, number>;
      lastRoundResult: {
        letter: string;
        submissions: Record<string, EsmFamilEntry>;
        perCategory: EsmFamilScoredRow[];
        playerTotals: Record<string, number>;
      } | null;
      finished: boolean;
      statusText: string;
    }
  | {
      kind: 'uno';
      state: UnoMatchState;
    }
  | {
      kind: 'battleship';
      players: [string, string];
      fleets: [PlacedShip[], PlacedShip[]];
      shots: [BattleshipShotCell[][], BattleshipShotCell[][]]; // shots[0] = shots fired BY player 0 onto player 1
      ready: [boolean, boolean];
      turn: 0 | 1;
      winner: 0 | 1 | null;
      statusText: string;
    }
  | {
      kind: 'othello';
      players: [string, string];
      state: OthelloMatchState;
      statusText: string;
    }
  | {
      kind: 'snakes-ladders';
      state: SnakesLaddersState;
      statusText: string;
    }
  | {
      kind: 'shelem';
      seatNames: string[];
      botSeats: boolean[];
      state: ShelemState;
      statusText: string;
    }
  | {
      kind: 'domino';
      state: DominoState;
      statusText: string;
    }
  | {
      kind: 'dots-boxes';
      players: [string, string];
      state: DotsBoxesState;
      statusText: string;
    }
  | {
      kind: 'duel';
      gameId: 'trivia' | 'word-guess' | 'guess-song';
      scores: Record<string, number>;
      progress: Record<string, number>;
      finishedPlayers: string[];
      payload: Record<string, unknown>;
      statusText: string;
    };

export function createInitialRoomMatch(
  gameId: string,
  players: string[],
  duelPayload?: Record<string, unknown>
): RoomMatchState {
  if (gameId === 'chess') {
    const white = players[0] || 'میزبان';
    const black = players[1] || 'حریف آنلاین';
    return {
      kind: 'chess',
      board: createInitialChessBoard(),
      turn: 'w',
      whitePlayer: white,
      blackPlayer: black,
      capturedByWhite: [],
      capturedByBlack: [],
      lastMove: null,
      history: [],
      inCheck: false,
      winner: null,
      statusText: `نوبت ${white} (سفید)`,
    };
  }

  if (gameId === 'backgammon') {
    const white = players[0] || 'میزبان';
    const black = players[1] || 'حریف آنلاین';
    return {
      kind: 'backgammon',
      board: createInitialBackgammonState(),
      turn: 'w',
      dice: [],
      whitePlayer: white,
      blackPlayer: black,
      whiteMatchPts: 0,
      blackMatchPts: 0,
      targetPts: BACKGAMMON_MATCH_TARGET,
      roundNumber: 1,
      roundSummary: null,
      lastHitPoint: null,
      eventSeq: 0,
      winner: null,
      statusText: `دست ۱ از گیم ۵ تایی · نوبت ${white} (سفید) برای تاس ریختن`,
    };
  }

  if (gameId === 'mafia') {
    const botFillers = ['آرمان (ربات)', 'سارا (ربات)', 'کیان (ربات)', 'پویا (ربات)', 'نیلوفر (ربات)'];
    const seatNames: string[] = [...players.slice(0, 8)];
    for (const bot of botFillers) {
      if (seatNames.length >= 6) break;
      if (!seatNames.includes(bot)) seatNames.push(bot);
    }
    const roles = buildMafiaSeatRoles(seatNames.length);
    const mafiaPlayers: OnlineMafiaPlayer[] = seatNames.map((name, idx) => ({
      name,
      role: roles[idx],
      isMafia: roles[idx].includes('مافیا'),
      isBot: name.includes('(ربات)'),
      alive: true,
    }));
    return {
      kind: 'mafia',
      phase: 'day',
      dayNumber: 1,
      players: mafiaPlayers,
      dayVotes: {},
      nightActions: {},
      detectiveLog: {},
      nightReport: 'روز اول آغاز شد! با میکروفون صحبت کنید و به مشکوک‌ترین نفر رأی خروج بدهید.',
      winner: null,
      statusText: 'فاز روز ۱ · بحث صوتی و رأی‌گیری',
    };
  }

  if (gameId === 'hokm') {
    const botLabels = ['ربات کیان', 'ربات سارا', 'ربات پویا', 'ربات نیلوفر'];
    const seatNames: string[] = [];
    const botSeats: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      if (players[i]) {
        seatNames.push(players[i]);
        botSeats.push(false);
      } else {
        seatNames.push(botLabels[i]);
        botSeats.push(true);
      }
    }
    const deal = dealHokmTwoStage();
    return {
      kind: 'hokm',
      seatNames,
      botSeats,
      hakem: 0,
      hands: deal.firstFive,
      remainingEight: deal.remainingEight,
      trumpSuit: null,
      currentTrick: [],
      playedCards: [],
      lastResolvedTrick: null,
      turn: 0,
      ourTricks: 0,
      theirTricks: 0,
      ourSets: 0,
      theirSets: 0,
      statusText: `${seatNames[0]} حاکم است؛ خال حکم را انتخاب کند.`,
      winnerTeam: null,
    };
  }

  if (gameId === 'ludo') {
    const botLabels = ['ربات قرمز', 'ربات سبز', 'ربات زرد', 'ربات آبی'];
    const seatNames: string[] = [];
    const botSeats: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      if (players[i]) {
        seatNames.push(players[i]);
        botSeats.push(false);
      } else {
        seatNames.push(botLabels[i]);
        botSeats.push(true);
      }
    }
    return {
      kind: 'ludo',
      seatNames,
      botSeats,
      colors: [...LUDO_COLORS],
      tokens: createInitialLudoTokens(),
      turn: 0,
      die: null,
      winner: null,
      statusText: `نوبت ${seatNames[0]} برای ریختن تاس منچ`,
    };
  }

  if (gameId === 'pasoor') {
    const p0 = players[0] || 'میزبان';
    const p1 = players[1] || 'حریف آنلاین';
    const pasoorState = createInitialPasoorMatch();
    return {
      kind: 'pasoor',
      players: [p0, p1],
      state: {
        ...pasoorState,
        statusText: `نوبت ${p0} است! کارتی بازی کنید.`,
      },
    };
  }

  if (gameId === 'connect4') {
    const p0 = players[0] || 'میزبان';
    const p1 = players[1] || 'حریف آنلاین';
    return {
      kind: 'connect4',
      players: [p0, p1],
      board: createInitialConnect4Board(),
      turn: 1,
      winLine: [],
      winner: null,
      statusText: `نوبت ${p0} (مهره زرد)`,
    };
  }

  if (gameId === 'esm-famil') {
    const letter = ESM_FAMIL_LETTERS[Math.floor(Math.random() * ESM_FAMIL_LETTERS.length)];
    const totals: Record<string, number> = {};
    for (const p of players) totals[p] = 0;
    return {
      kind: 'esm-famil',
      players: players.length > 0 ? [...players] : ['میزبان'],
      round: 1,
      totalRounds: 3,
      letter,
      usedLetters: [],
      submissions: {},
      extraValid: {},
      totals,
      lastRoundResult: null,
      finished: false,
      statusText: `دور ۱ از ۳ با حرف «${letter}» شروع شد! کلمات خود را بنویسید.`,
    };
  }

  if (gameId === 'uno') {
    const botLabels = ['ربات آرمان', 'ربات سارا', 'ربات کیان', 'ربات نیلوفر'];
    const seatNames: string[] = [];
    const botSeats: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      if (players[i]) {
        seatNames.push(players[i]);
        botSeats.push(false);
      } else {
        seatNames.push(botLabels[i]);
        botSeats.push(true);
      }
    }
    return {
      kind: 'uno',
      state: createInitialUnoMatch(seatNames, botSeats),
    };
  }

  if (gameId === 'battleship') {
    const p0 = players[0] || 'میزبان';
    const p1 = players[1] || 'حریف آنلاین';
    return {
      kind: 'battleship',
      players: [p0, p1],
      fleets: [generateRandomBattleshipFleet(), generateRandomBattleshipFleet()],
      shots: [createEmptyShotGrid(), createEmptyShotGrid()],
      ready: [false, false],
      turn: 0,
      winner: null,
      statusText: 'چیدمان ناوگان را بررسی کنید و دکمه آماده نبرد را بزنید.',
    };
  }

  if (gameId === 'othello') {
    const p0 = players[0] || 'میزبان';
    const p1 = players[1] || 'حریف آنلاین';
    return {
      kind: 'othello',
      players: [p0, p1],
      state: createInitialOthelloState(),
      statusText: `نوبت ${p0} (مهره سیاه)`,
    };
  }

  if (gameId === 'snakes-ladders') {
    const botLabels = ['ربات آرمان', 'ربات سارا', 'ربات کیان', 'ربات نیلوفر'];
    const configs: Array<{ name: string; isBot: boolean }> = [];
    for (let i = 0; i < 4; i++) {
      if (players[i]) {
        configs.push({ name: players[i], isBot: false });
      } else {
        configs.push({ name: botLabels[i], isBot: true });
      }
    }
    const slState = createInitialSnakesLaddersState(configs);
    return {
      kind: 'snakes-ladders',
      state: slState,
      statusText: `نوبت ${configs[0].name} برای ریختن تاس`,
    };
  }

  if (gameId === 'shelem') {
    const botNames = ['ربات آرش', 'ربات سارا', 'ربات کیان', 'ربات نیلوفر'];
    const seatNames: string[] = [];
    const botSeats: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      if (players[i]) {
        seatNames.push(players[i]);
        botSeats.push(false);
      } else {
        seatNames.push(botNames[i]);
        botSeats.push(true);
      }
    }
    const shState = createInitialShelemState(300);
    return {
      kind: 'shelem',
      seatNames,
      botSeats,
      state: shState,
      statusText: `مزایده شلم: نوبت ${seatNames[shState.turn]}`,
    };
  }

  if (gameId === 'domino') {
    const activeHumans = players.slice(0, 4);
    const configs: Array<{ name: string; isBot: boolean }> = activeHumans.map((p) => ({
      name: p,
      isBot: false,
    }));
    if (configs.length < 2) {
      configs.push({ name: 'ربات سارا', isBot: true });
    }
    const domState = createInitialDominoState(configs, 50);
    return {
      kind: 'domino',
      state: domState,
      statusText: domState.lastAction,
    };
  }

  if (gameId === 'dots-boxes') {
    const p0 = players[0] || 'میزبان';
    const p1 = players[1] || 'حریف آنلاین';
    return {
      kind: 'dots-boxes',
      players: [p0, p1],
      state: createInitialDotsBoxesState(5, 5),
      statusText: `نوبت ${p0} (سبز)`,
    };
  }

  const duelScores: Record<string, number> = {};
  const duelProgress: Record<string, number> = {};
  for (const p of players) {
    duelScores[p] = 0;
    duelProgress[p] = 0;
  }

  const kindId =
    gameId === 'word-guess' || gameId === 'guess-song' ? gameId : 'trivia';

  return {
    kind: 'duel',
    gameId: kindId,
    scores: duelScores,
    progress: duelProgress,
    finishedPlayers: [],
    payload: duelPayload || {},
    statusText: 'رقابت همزمان آغاز شد!',
  };
}

export function applyRoomGameAction(
  state: RoomMatchState,
  actorName: string,
  action: Record<string, unknown>
): { nextState: RoomMatchState; error?: string } {
  if (state.kind === 'chess') {
    if (state.winner) return { nextState: state, error: 'بازی شطرنج به پایان رسیده است.' };
    const expectedPlayer = state.turn === 'w' ? state.whitePlayer : state.blackPlayer;
    if (actorName !== expectedPlayer) {
      return { nextState: state, error: `الان نوبت ${expectedPlayer} است.` };
    }
    const from = action.from as ChessPos | undefined;
    const to = action.to as ChessPos | undefined;
    const promotedTo = action.promotedTo as ChessMove['promotedTo'];
    if (
      !from ||
      !to ||
      typeof from.r !== 'number' ||
      typeof from.c !== 'number' ||
      typeof to.r !== 'number' ||
      typeof to.c !== 'number'
    ) {
      return { nextState: state, error: 'مختصات حرکت نامعتبر است.' };
    }

    const legal = getLegalMovesForSquare(state.board, from.r, from.c);
    const matching = legal.find((m) => m.to.r === to.r && m.to.c === to.c);
    if (!matching) {
      return { nextState: state, error: 'این حرکت مجاز نیست.' };
    }

    const finalMove: ChessMove = {
      ...matching,
      promotedTo: matching.promotedTo ? promotedTo || matching.promotedTo : undefined,
    };
    const notation = formatChessNotation(state.board, finalMove);
    const nextBoard = applyChessMove(state.board, finalMove);
    const enemy: PieceColor = state.turn === 'w' ? 'b' : 'w';
    const enemyMoves = getAllLegalMoves(nextBoard, enemy);
    const check = isKingInCheck(nextBoard, enemy);

    let winner: PieceColor | 'draw' | null = null;
    let statusText = `نوبت ${enemy === 'w' ? state.whitePlayer : state.blackPlayer}${check ? ' · کیش!' : ''}`;
    if (enemyMoves.length === 0) {
      if (check) {
        winner = state.turn;
        statusText = `کیش و مات! ${actorName} برنده شد!`;
      } else {
        winner = 'draw';
        statusText = 'پات! بازی مساوی شد.';
      }
    }

    return {
      nextState: {
        ...state,
        board: nextBoard,
        turn: enemy,
        capturedByWhite:
          state.turn === 'w' && finalMove.captured
            ? [...state.capturedByWhite, finalMove.captured]
            : state.capturedByWhite,
        capturedByBlack:
          state.turn === 'b' && finalMove.captured
            ? [...state.capturedByBlack, finalMove.captured]
            : state.capturedByBlack,
        lastMove: { from: finalMove.from, to: finalMove.to },
        history: [...state.history, notation],
        inCheck: check,
        winner,
        statusText,
      },
    };
  }

  if (state.kind === 'backgammon') {
    if (state.winner) return { nextState: state, error: 'بازی تخته نرد تمام شده است.' };
    const expectedPlayer = state.turn === 'w' ? state.whitePlayer : state.blackPlayer;
    if (actorName !== expectedPlayer) {
      return { nextState: state, error: `الان نوبت ${expectedPlayer} است.` };
    }

    if (action.type === 'roll') {
      if (state.dice.length > 0) {
        return { nextState: state, error: 'تاس قبلاً ریخته شده است.' };
      }
      const rolled = rollBackgammonDice();
      const avail = getLegalBackgammonMoves(state.board, state.turn, rolled);
      if (avail.length === 0) {
        const nextTurn = state.turn === 'w' ? 'b' : 'w';
        const nextName = nextTurn === 'w' ? state.whitePlayer : state.blackPlayer;
        return {
          nextState: {
            ...state,
            turn: nextTurn,
            dice: [],
            roundSummary: null,
            statusText: `تاس ${rolled.join(' و ')} آمد ولی حرکتی نبود! نوبت ${nextName}`,
          },
        };
      }
      return {
        nextState: {
          ...state,
          dice: rolled,
          roundSummary: null,
          statusText: `${actorName} تاس ${rolled.join(' و ')} ریخت.`,
        },
      };
    }

    if (action.type === 'move') {
      if (state.dice.length === 0) {
        return { nextState: state, error: 'ابتدا باید تاس بریزید.' };
      }
      const from = action.from as number | 'bar';
      const to = action.to as number | 'off';
      const legal = getLegalBackgammonMoves(state.board, state.turn, state.dice);
      const move = legal.find((m) => m.from === from && m.to === to);
      if (!move) {
        return { nextState: state, error: 'این حرکت مجاز نیست.' };
      }

      const nextBoard = applyBackgammonMove(state.board, state.turn, move);
      const hitEnemy =
        typeof move.to === 'number' &&
        ((state.turn === 'w' && state.board.points[move.to] === -1) ||
          (state.turn === 'b' && state.board.points[move.to] === 1));
      const nextSeq = (state.eventSeq || 0) + 1;
      const dieIdx = state.dice.indexOf(move.die);
      const nextDice = [
        ...state.dice.slice(0, dieIdx),
        ...state.dice.slice(dieIdx + 1),
      ];

      const roundRes = resolveBackgammonRound(
        nextBoard,
        state.whiteMatchPts ?? 0,
        state.blackMatchPts ?? 0,
        state.targetPts ?? BACKGAMMON_MATCH_TARGET
      );

      if (roundRes) {
        const target = state.targetPts ?? BACKGAMMON_MATCH_TARGET;
        if (roundRes.matchWinner) {
          return {
            nextState: {
              ...state,
              board: nextBoard,
              dice: [],
              whiteMatchPts: roundRes.nextWhiteMatchScore,
              blackMatchPts: roundRes.nextBlackMatchScore,
              roundSummary: `${actorName} ${roundRes.isMars ? 'با مارس (+۲) ' : ''}به امتیاز ${target} رسید!`,
              lastHitPoint: hitEnemy && typeof move.to === 'number' ? move.to : null,
              eventSeq: nextSeq,
              winner: roundRes.matchWinner,
              statusText: `قهرمان گیم ${target} تایی: ${actorName} (${roundRes.nextWhiteMatchScore} به ${roundRes.nextBlackMatchScore})!`,
            },
          };
        }

        const nextRound = (state.roundNumber || 1) + 1;
        const summary = `دست ${state.roundNumber || 1}: ${actorName} ${
          roundRes.isMars ? 'مارس کرد (+۲ امتیاز)!' : 'برد (+۱ امتیاز)!'
        } · نتیجه ${roundRes.nextWhiteMatchScore} به ${roundRes.nextBlackMatchScore} از ${target}`;
        return {
          nextState: {
            ...state,
            board: createInitialBackgammonState(),
            turn: roundRes.winner,
            dice: [],
            whiteMatchPts: roundRes.nextWhiteMatchScore,
            blackMatchPts: roundRes.nextBlackMatchScore,
            roundNumber: nextRound,
            roundSummary: summary,
            lastHitPoint: null,
            eventSeq: nextSeq,
            winner: null,
            statusText: `${summary} · شروع دست ${nextRound}`,
          },
        };
      }

      const remLegal =
        nextDice.length > 0 ? getLegalBackgammonMoves(nextBoard, state.turn, nextDice) : [];
      if (nextDice.length === 0 || remLegal.length === 0) {
        const nextTurn = state.turn === 'w' ? 'b' : 'w';
        const nextName = nextTurn === 'w' ? state.whitePlayer : state.blackPlayer;
        return {
          nextState: {
            ...state,
            board: nextBoard,
            turn: nextTurn,
            dice: [],
            lastHitPoint: hitEnemy && typeof move.to === 'number' ? move.to : null,
            eventSeq: nextSeq,
            statusText: hitEnemy ? `ضربه دقیق! نوبت ${nextName} است.` : `نوبت ${nextName} است.`,
          },
        };
      }

      return {
        nextState: {
          ...state,
          board: nextBoard,
          dice: nextDice,
          lastHitPoint: hitEnemy && typeof move.to === 'number' ? move.to : null,
          eventSeq: nextSeq,
          statusText: hitEnemy
            ? `${actorName} مهره حریف را زد! تاس باقی‌مانده: ${nextDice.join(' و ')}`
            : `${actorName} حرکت کرد. تاس باقی‌مانده: ${nextDice.join(' و ')}`,
        },
      };
    }
  }

  if (state.kind === 'hokm') {
    if (state.winnerTeam) return { nextState: state, error: 'بازی حکم تمام شده است.' };
    const seatIdx = state.seatNames.indexOf(actorName);
    if (seatIdx === -1) return { nextState: state, error: 'شما در میز حکم نیستید.' };

    if (action.type === 'pickTrump') {
      if (state.trumpSuit !== null || seatIdx !== state.hakem) {
        return { nextState: state, error: 'در حال حاضر امکان انتخاب حکم نیست.' };
      }
      const suit = action.suit as Suit;
      if (!SUIT_LABELS[suit]) return { nextState: state, error: 'خال نامعتبر است.' };
      const fullHands = state.hands.map((five, i) =>
        sortHokmHand([...five, ...state.remainingEight[i]])
      );
      return {
        nextState: {
          ...state,
          trumpSuit: suit,
          hands: fullHands,
          turn: state.hakem,
          statusText: `حکم ${SUIT_LABELS[suit].name} ${SUIT_LABELS[suit].symbol} اعلام شد! نوبت ${state.seatNames[state.hakem]}`,
        },
      };
    }

    if (action.type === 'playCard') {
      if (!state.trumpSuit) return { nextState: state, error: 'ابتدا باید خال حکم انتخاب شود.' };
      if (seatIdx !== state.turn) {
        return { nextState: state, error: `نوبت ${state.seatNames[state.turn]} است.` };
      }
      const cardId = String(action.cardId || '');
      const hand = state.hands[seatIdx];
      const card = hand.find((c) => c.id === cardId);
      if (!card) return { nextState: state, error: 'کارت در دست شما نیست.' };

      const leadSuit = state.currentTrick.length > 0 ? state.currentTrick[0].card.suit : null;
      const legal = getLegalHokmCards(hand, leadSuit);
      if (!legal.some((c) => c.id === cardId)) {
        return { nextState: state, error: 'باید خال زمینه را رعایت کنید!' };
      }

      const nextHands = state.hands.map((h, i) =>
        i === seatIdx ? h.filter((c) => c.id !== cardId) : h
      );
      const nextTrick = [...state.currentTrick, { player: seatIdx, card }];
      const nextPlayed = [...state.playedCards, card];

      if (nextTrick.length < 4) {
        const nextTurn = (seatIdx + 1) % 4;
        return {
          nextState: {
            ...state,
            hands: nextHands,
            currentTrick: nextTrick,
            playedCards: nextPlayed,
            turn: nextTurn,
            statusText: `نوبت ${state.seatNames[nextTurn]}`,
          },
        };
      }

      // Resolve 4-card trick immediately & preserve lastResolvedTrick for sweep animation
      const trickWinner = determineTrickWinner(nextTrick, state.trumpSuit);
      const team0Won = trickWinner === 0 || trickWinner === 2;
      const nextOurTricks = state.ourTricks + (team0Won ? 1 : 0);
      const nextTheirTricks = state.theirTricks + (team0Won ? 0 : 1);
      const resolvedSnapshot = {
        plays: nextTrick,
        winnerSeat: trickWinner,
        seq: (state.lastResolvedTrick?.seq || 0) + 1,
      };

      const handRes = resolveHokmHandScore(
        nextOurTricks,
        nextTheirTricks,
        state.ourSets,
        state.theirSets,
        state.hakem,
        7
      );

      if (handRes) {
        const kotTag = handRes.isHakemKot
          ? 'با حاکم کُت (+۳ امتیاز)! '
          : handRes.isKot
          ? 'با کُت (+۲ امتیاز)! '
          : '';

        if (handRes.matchWinner) {
          return {
            nextState: {
              ...state,
              hands: nextHands,
              currentTrick: [],
              playedCards: nextPlayed,
              lastResolvedTrick: resolvedSnapshot,
              ourTricks: nextOurTricks,
              theirTricks: nextTheirTricks,
              ourSets: handRes.nextTeam0Sets,
              theirSets: handRes.nextTeam1Sets,
              winnerTeam: handRes.matchWinner,
              statusText:
                handRes.matchWinner === 'team0'
                  ? `تیم ${state.seatNames[0]} و ${state.seatNames[2]} ${kotTag}برنده نهایی حکم شدند!`
                  : `تیم ${state.seatNames[1]} و ${state.seatNames[3]} ${kotTag}برنده نهایی حکم شدند!`,
            },
          };
        }

        // Next hand of the match: Hakem stays if Hakem's team won; otherwise rotates clockwise
        const nextHakem = handRes.nextHakemSeat;
        const nextDeal = dealHokmTwoStage();
        return {
          nextState: {
            ...state,
            hakem: nextHakem,
            hands: nextDeal.firstFive,
            remainingEight: nextDeal.remainingEight,
            trumpSuit: null,
            currentTrick: [],
            playedCards: [],
            lastResolvedTrick: resolvedSnapshot,
            turn: nextHakem,
            ourTricks: 0,
            theirTricks: 0,
            ourSets: handRes.nextTeam0Sets,
            theirSets: handRes.nextTeam1Sets,
            statusText: `دست تمام شد! ${kotTag}حاکم بعدی: ${state.seatNames[nextHakem]}`,
          },
        };
      }

      return {
        nextState: {
          ...state,
          hands: nextHands,
          currentTrick: [],
          playedCards: nextPlayed,
          lastResolvedTrick: resolvedSnapshot,
          turn: trickWinner,
          ourTricks: nextOurTricks,
          theirTricks: nextTheirTricks,
          statusText: `${state.seatNames[trickWinner]} دست را جمع کرد! نوبت اوست.`,
        },
      };
    }
  }

  if (state.kind === 'mafia') {
    if (state.winner) return { nextState: state, error: 'بازی مافیا به پایان رسیده است.' };
    const actor = state.players.find((p) => p.name === actorName);
    if (!actor || !actor.alive) {
      return { nextState: state, error: 'فقط بازیکنان زنده می‌توانند عملیات انجام دهند.' };
    }

    if (action.type === 'vote' && state.phase === 'day') {
      const targetName = String(action.targetName || '');
      const target = state.players.find((p) => p.name === targetName && p.alive);
      if (!target || target.name === actorName) {
        return { nextState: state, error: 'هدف رأی معتبر نیست.' };
      }

      const nextVotes = { ...state.dayVotes, [actorName]: targetName };
      const livingHumans = state.players.filter((p) => p.alive && !p.isBot);
      const allHumansVoted = livingHumans.every((p) => Boolean(nextVotes[p.name]));

      if (!allHumansVoted && !action.finalizeNow) {
        return {
          nextState: {
            ...state,
            dayVotes: nextVotes,
            statusText: `${actorName} به ${targetName} رأی داد (${Object.keys(nextVotes).length}/${livingHumans.length}).`,
          },
        };
      }

      // Add bot votes before tally
      const tally: Record<string, number> = {};
      for (const voted of Object.values(nextVotes)) {
        tally[voted] = (tally[voted] || 0) + 1;
      }
      for (const bot of state.players.filter((p) => p.alive && p.isBot)) {
        const candidates = state.players.filter((p) => p.alive && p.name !== bot.name);
        const pool = bot.isMafia ? candidates.filter((c) => !c.isMafia) : candidates;
        const pick = (pool.length > 0 ? pool : candidates)[0];
        if (pick) tally[pick.name] = (tally[pick.name] || 0) + 1;
      }

      const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
      const tie = sorted.length > 1 && sorted[0][1] === sorted[1][1];
      const eliminatedName = !tie && sorted[0] ? sorted[0][0] : null;
      const nextPlayers = eliminatedName
        ? state.players.map((p) => (p.name === eliminatedName ? { ...p, alive: false } : p))
        : state.players;

      const winCheck = evaluateMafiaWinner(nextPlayers);
      if (winCheck) {
        return {
          nextState: {
            ...state,
            players: nextPlayers,
            dayVotes: {},
            phase: 'ended',
            winner: winCheck,
            nightReport:
              winCheck === 'city'
                ? 'شهر پیروز شد! تمام اعضای مافیا از بازی خارج شدند.'
                : 'مافیا کنترل شهر را به دست گرفت!',
            statusText: winCheck === 'city' ? 'پیروزی شهروندان!' : 'پیروزی تیم مافیا!',
          },
        };
      }

      return {
        nextState: {
          ...state,
          players: nextPlayers,
          dayVotes: {},
          nightActions: {},
          phase: 'night',
          nightReport: eliminatedName
            ? `با رأی جمع، ${eliminatedName} از شهر خارج شد. شب آغاز شد!`
            : 'آرا مساوی شد و کسی حذف نشد. شهر به خواب می‌رود...',
          statusText: `فاز شب ${state.dayNumber} · مافیا، دکتر و کارآگاه بیدار می‌شوند`,
        },
      };
    }

    if (action.type === 'nightAction' && state.phase === 'night') {
      const targetName = String(action.targetName || '');
      const target = state.players.find((p) => p.name === targetName && p.alive);
      if (!target) return { nextState: state, error: 'بازیکن انتخاب‌شده معتبر نیست.' };

      const nextActions = { ...state.nightActions };
      const nextDetLog = { ...state.detectiveLog };
      if (actor.isMafia) nextActions.mafiaTarget = targetName;
      if (actor.role === 'دکتر') nextActions.doctorSave = targetName;
      if (actor.role === 'کارآگاه') {
        nextActions.detectiveTarget = targetName;
        nextDetLog[actor.name] = `استعلام ${targetName}: ${target.isMafia ? 'مافیاست!' : 'شهروند است.'}`;
      }

      // Auto-resolve once all needed living human night roles have acted OR explicit finalize
      const needHumanMafia = state.players.some((p) => p.alive && !p.isBot && p.isMafia);
      const needHumanDoctor = state.players.some((p) => p.alive && !p.isBot && p.role === 'دکتر');
      const readyToDawn =
        (!needHumanMafia || Boolean(nextActions.mafiaTarget)) &&
        (!needHumanDoctor || Boolean(nextActions.doctorSave));

      if (!readyToDawn && !action.resolveNow) {
        return {
          nextState: {
            ...state,
            nightActions: nextActions,
            detectiveLog: nextDetLog,
            statusText: 'در انتظار بقیه نقش‌های شب...',
          },
        };
      }

      // Fill missing bot actions if any role is a bot
      let mafiaShot = nextActions.mafiaTarget;
      if (!mafiaShot) {
        const nonMafia = state.players.filter((p) => p.alive && !p.isMafia);
        mafiaShot = nonMafia[0]?.name;
      }
      let docSave = nextActions.doctorSave;
      if (!docSave && state.players.some((p) => p.alive && p.role === 'دکتر')) {
        const aliveList = state.players.filter((p) => p.alive);
        docSave = aliveList[Math.floor(Math.random() * aliveList.length)]?.name;
      }

      const saved = Boolean(mafiaShot && mafiaShot === docSave);
      const nextPlayers =
        mafiaShot && !saved
          ? state.players.map((p) => (p.name === mafiaShot ? { ...p, alive: false } : p))
          : state.players;

      const winCheck = evaluateMafiaWinner(nextPlayers);
      const dawnReport =
        !mafiaShot || saved
          ? 'صبح بخیر شهر! دیشب دکتر به‌موقع نجات داد و کسی کشته نشد.'
          : `دیشب ${mafiaShot} هدف حمله مافیا قرار گرفت و از بازی حذف شد!`;

      if (winCheck) {
        return {
          nextState: {
            ...state,
            players: nextPlayers,
            nightActions: {},
            detectiveLog: nextDetLog,
            phase: 'ended',
            winner: winCheck,
            nightReport: dawnReport,
            statusText: winCheck === 'city' ? 'پیروزی شهروندان!' : 'پیروزی تیم مافیا!',
          },
        };
      }

      return {
        nextState: {
          ...state,
          players: nextPlayers,
          phase: 'day',
          dayNumber: state.dayNumber + 1,
          nightActions: {},
          detectiveLog: nextDetLog,
          nightReport: dawnReport,
          statusText: `روز ${state.dayNumber + 1} · صحبت با ویس و رأی‌گیری`,
        },
      };
    }

    if (action.type === 'resolveNightNow' && state.phase === 'night') {
      const nonMafia = state.players.filter((p) => p.alive && !p.isMafia);
      const mafiaShot = state.nightActions.mafiaTarget || nonMafia[0]?.name;
      const docSave = state.nightActions.doctorSave;
      const saved = Boolean(mafiaShot && mafiaShot === docSave);
      const nextPlayers =
        mafiaShot && !saved
          ? state.players.map((p) => (p.name === mafiaShot ? { ...p, alive: false } : p))
          : state.players;
      const winCheck = evaluateMafiaWinner(nextPlayers);
      const dawnReport =
        !mafiaShot || saved
          ? 'دکتر به‌موقع نجات داد و تلفاتی نداشتیم!'
          : `دیشب ${mafiaShot} از بازی خارج شد!`;
      return {
        nextState: {
          ...state,
          players: nextPlayers,
          phase: winCheck ? 'ended' : 'day',
          dayNumber: winCheck ? state.dayNumber : state.dayNumber + 1,
          nightActions: {},
          winner: winCheck,
          nightReport: dawnReport,
          statusText: winCheck
            ? winCheck === 'city'
              ? 'پیروزی شهروندان!'
              : 'پیروزی مافیا!'
            : `روز ${state.dayNumber + 1} · بحث صوتی`,
        },
      };
    }
  }

  if (state.kind === 'ludo') {
    if (state.winner) return { nextState: state, error: 'بازی منچ به پایان رسیده است.' };
    const expectedPlayer = state.seatNames[state.turn];
    if (actorName !== expectedPlayer) {
      return { nextState: state, error: `الان نوبت ${expectedPlayer} است.` };
    }
    const activeColor = state.colors[state.turn];

    if (action.type === 'roll') {
      if (state.die !== null) {
        return { nextState: state, error: 'تاس قبلاً ریخته شده است.' };
      }
      const rolled = rollLudoDie();
      const legal = getLegalLudoMoves(state.tokens, activeColor, rolled);
      if (legal.length === 0) {
        const nextTurn = (state.turn + 1) % state.seatNames.length;
        return {
          nextState: {
            ...state,
            die: null,
            turn: nextTurn,
            statusText: `${actorName} تاس ${rolled} آورد (بدون حرکت). نوبت ${state.seatNames[nextTurn]}`,
          },
        };
      }
      return {
        nextState: {
          ...state,
          die: rolled,
          statusText: `${actorName} تاس ${rolled} آورد؛ مهره‌ای را حرکت دهد.`,
        },
      };
    }

    if (action.type === 'move') {
      if (state.die === null) return { nextState: state, error: 'ابتدا تاس بریزید.' };
      const tokenIndex = Number(action.tokenIndex);
      const legal = getLegalLudoMoves(state.tokens, activeColor, state.die);
      const chosen = legal.find((m) => m.tokenIndex === tokenIndex);
      if (!chosen) return { nextState: state, error: 'این حرکت مجاز نیست.' };

      const applied = applyLudoMove(state.tokens, activeColor, chosen);
      if (applied.colorWon) {
        return {
          nextState: {
            ...state,
            tokens: applied.nextTokens,
            die: null,
            winner: activeColor,
            statusText: `${actorName} برنده نهایی منچ شد!`,
          },
        };
      }

      const bonus = state.die === 6 || applied.bonusTurn;
      const nextTurn = bonus ? state.turn : (state.turn + 1) % state.seatNames.length;
      return {
        nextState: {
          ...state,
          tokens: applied.nextTokens,
          die: null,
          turn: nextTurn,
          statusText: bonus
            ? `${actorName} جایزه تاس گرفت! دوباره تاس بریزد.`
            : `نوبت ${state.seatNames[nextTurn]}`,
        },
      };
    }
  }

  if (state.kind === 'pasoor') {
    if (state.state.finished) return { nextState: state, error: 'مسابقه پاسور تمام شده است.' };
    const playerIdx: 0 | 1 | -1 =
      actorName === state.players[0] ? 0 : actorName === state.players[1] ? 1 : -1;
    if (playerIdx === -1) return { nextState: state, error: 'شما بازیکن این میز نیستید.' };

    if (action.type === 'nextHand') {
      if (!state.state.handFinished || state.state.finished) {
        return { nextState: state, error: 'هنوز این دست به پایان نرسیده است.' };
      }
      const next = dealNextPasoorHand(state.state);
      const starterName = state.players[next.turn];
      return {
        nextState: {
          ...state,
          state: {
            ...next,
            statusText: `دست ${next.handNumber} (تا ${next.targetScore}) · نوبت ${starterName}`,
          },
        },
      };
    }

    if (action.type === 'playCard') {
      const cardId = String(action.cardId || '');
      const subsetIds = Array.isArray(action.subsetIds)
        ? action.subsetIds.map((s) => String(s))
        : undefined;
      const res = applyPasoorPlay(state.state, playerIdx, cardId, subsetIds);
      if (res.error) return { nextState: state, error: res.error };

      const nextName = state.players[res.nextState.turn];
      let statusText = res.scoredSoor
        ? `سور برای ${actorName}! (+۵ امتیاز) · نوبت ${nextName}`
        : `نوبت ${nextName}`;

      if (res.nextState.finished && res.nextState.matchWinner !== null) {
        const wIdx = res.nextState.matchWinner;
        statusText = `${state.players[wIdx]} با امتیاز ${res.nextState.matchScores[wIdx]} به ۶۳ رسید و قهرمان شد!`;
      } else if (res.nextState.handFinished) {
        const bd = res.nextState.lastHandBreakdown;
        statusText = `پایان دست ${res.nextState.handNumber}: ${state.players[0]} ${res.nextState.matchScores[0]} (+${bd?.totals[0] ?? 0}) — ${state.players[1]} ${res.nextState.matchScores[1]} (+${bd?.totals[1] ?? 0})`;
      }

      return {
        nextState: {
          ...state,
          state: {
            ...res.nextState,
            statusText,
          },
        },
      };
    }
  }

  if (state.kind === 'connect4') {
    if (state.winner) return { nextState: state, error: 'بازی دوز تمام شده است.' };
    const expectedPlayer = state.turn === 1 ? state.players[0] : state.players[1];
    if (actorName !== expectedPlayer) {
      return { nextState: state, error: `الان نوبت ${expectedPlayer} است.` };
    }
    if (action.type === 'drop') {
      const col = Number(action.col);
      const res = dropConnect4Disc(state.board, col, state.turn);
      if (!res) return { nextState: state, error: 'ستون انتخاب‌شده پر یا نامعتبر است.' };

      if (res.win) {
        return {
          nextState: {
            ...state,
            board: res.nextBoard,
            winLine: res.win.line,
            winner: res.win.winner,
            statusText: `${actorName} چهار مهره را ردیف کرد و برنده شد!`,
          },
        };
      }
      if (res.isDraw) {
        return {
          nextState: {
            ...state,
            board: res.nextBoard,
            winner: 'draw',
            statusText: 'تساوی! تمام خانه‌ها پر شدند.',
          },
        };
      }

      const nextTurn: 1 | 2 = state.turn === 1 ? 2 : 1;
      const nextName = nextTurn === 1 ? state.players[0] : state.players[1];
      return {
        nextState: {
          ...state,
          board: res.nextBoard,
          turn: nextTurn,
          statusText: `نوبت ${nextName} (${nextTurn === 1 ? 'زرد' : 'قرمز'})`,
        },
      };
    }
  }

  if (state.kind === 'esm-famil') {
    if (state.finished) return { nextState: state, error: 'مسابقه اسم و فامیل تمام شده است.' };

    if (action.type === 'submit' && !state.lastRoundResult) {
      const rawEntry = (action.entry || {}) as Partial<EsmFamilEntry>;
      const cleanEntry: EsmFamilEntry = {
        name: String(rawEntry.name || '').slice(0, 32),
        family: String(rawEntry.family || '').slice(0, 32),
        city: String(rawEntry.city || '').slice(0, 32),
        fruit: String(rawEntry.fruit || '').slice(0, 32),
        animal: String(rawEntry.animal || '').slice(0, 32),
        object: String(rawEntry.object || '').slice(0, 32),
      };
      const nextSubmissions = { ...state.submissions, [actorName]: cleanEntry };
      const incomingExtra = (action.extraValid || {}) as Partial<Record<EsmFamilCategoryId, string[]>>;
      const mergedExtra: Partial<Record<EsmFamilCategoryId, string[]>> = { ...(state.extraValid || {}) };
      for (const [catKey, words] of Object.entries(incomingExtra) as Array<[EsmFamilCategoryId, string[] | undefined]>) {
        if (!Array.isArray(words) || words.length === 0) continue;
        const prevList = mergedExtra[catKey] || [];
        mergedExtra[catKey] = Array.from(new Set([...prevList, ...words]));
      }

      const allSubmitted = state.players.every((p) => Boolean(nextSubmissions[p]));

      if (!allSubmitted && !action.forceEnd) {
        const doneCount = Object.keys(nextSubmissions).length;
        return {
          nextState: {
            ...state,
            submissions: nextSubmissions,
            extraValid: mergedExtra,
            statusText: `${actorName} ثبت کرد! (${doneCount}/${state.players.length})`,
          },
        };
      }

      // Fill missing players with empty submission if force-ended on timer
      const finalSubmissions: Record<string, EsmFamilEntry> = { ...nextSubmissions };
      for (const p of state.players) {
        if (!finalSubmissions[p]) {
          finalSubmissions[p] = { name: '', family: '', city: '', fruit: '', animal: '', object: '' };
        }
      }

      const scored = scoreEsmFamilRound(
        state.letter,
        finalSubmissions,
        mergedExtra as EsmFamilExtraValidMap
      );
      const nextTotals: Record<string, number> = { ...state.totals };
      for (const p of state.players) {
        nextTotals[p] = (nextTotals[p] || 0) + (scored.playerTotals[p] || 0);
      }

      const isLast = state.round >= state.totalRounds;
      return {
        nextState: {
          ...state,
          submissions: finalSubmissions,
          extraValid: mergedExtra,
          totals: nextTotals,
          lastRoundResult: {
            letter: state.letter,
            submissions: finalSubmissions,
            perCategory: scored.perCategory,
            playerTotals: scored.playerTotals,
          },
          finished: isLast,
          statusText: isLast
            ? 'پایان اسم و فامیل! جدول امتیاز کل آماده است.'
            : `دور ${state.round} تمام شد! آماده دور بعدی باشید.`,
        },
      };
    }

    if (action.type === 'nextRound' && state.lastRoundResult && state.round < state.totalRounds) {
      const nextUsed = [...state.usedLetters, state.letter];
      const pool = ESM_FAMIL_LETTERS.filter((l) => !nextUsed.includes(l));
      const nextLetter =
        (pool.length > 0 ? pool : ESM_FAMIL_LETTERS)[
          Math.floor(Math.random() * (pool.length || ESM_FAMIL_LETTERS.length))
        ];
      return {
        nextState: {
          ...state,
          round: state.round + 1,
          letter: nextLetter,
          usedLetters: nextUsed,
          submissions: {},
          extraValid: {},
          lastRoundResult: null,
          statusText: `دور ${state.round + 1} از ${state.totalRounds} با حرف «${nextLetter}» شروع شد!`,
        },
      };
    }
  }

  if (state.kind === 'uno') {
    const seatIdx = state.state.seatNames.indexOf(actorName);
    if (seatIdx === -1) return { nextState: state, error: 'شما در میز این بازی نیستید.' };

    if (action.type === 'play') {
      const cardId = typeof action.cardId === 'string' ? action.cardId : '';
      const chosenColor =
        action.chosenColor === 'red' ||
        action.chosenColor === 'blue' ||
        action.chosenColor === 'green' ||
        action.chosenColor === 'yellow'
          ? (action.chosenColor as UnoColor)
          : undefined;
      const res = playUnoCard(state.state, seatIdx, cardId, chosenColor);
      if (res.error) return { nextState: state, error: res.error };
      return { nextState: { kind: 'uno', state: res.nextState } };
    }

    if (action.type === 'draw') {
      const res = drawUnoCard(state.state, seatIdx);
      if (res.error) return { nextState: state, error: res.error };
      return { nextState: { kind: 'uno', state: res.nextState } };
    }

    if (action.type === 'callUno') {
      const nextCalled = [...state.state.unoCalled];
      nextCalled[seatIdx] = true;
      return {
        nextState: {
          kind: 'uno',
          state: {
            ...state.state,
            unoCalled: nextCalled,
            lastActionText: `🔊 ${actorName} فریاد زد: اونو! (یک کارت مانده)`,
          },
        },
      };
    }
  }

  if (state.kind === 'battleship') {
    if (state.winner !== null) return { nextState: state, error: 'نبرد به پایان رسیده است.' };
    const pIdx = actorName === state.players[0] ? 0 : actorName === state.players[1] ? 1 : -1;
    if (pIdx === -1) return { nextState: state, error: 'شما بازیکن این میز نیستید.' };

    if (action.type === 'randomizeFleet') {
      if (state.ready[pIdx]) return { nextState: state, error: 'ناوگان شما قفل شده است.' };
      const nextFleets: [PlacedShip[], PlacedShip[]] = [state.fleets[0], state.fleets[1]];
      nextFleets[pIdx] = generateRandomBattleshipFleet();
      return {
        nextState: {
          ...state,
          fleets: nextFleets,
          statusText: `${actorName} آرایش جدید ناوگان را چید.`,
        },
      };
    }

    if (action.type === 'ready') {
      const nextReady: [boolean, boolean] = [...state.ready] as [boolean, boolean];
      nextReady[pIdx] = true;
      const bothReady = nextReady[0] && nextReady[1];
      return {
        nextState: {
          ...state,
          ready: nextReady,
          statusText: bothReady
            ? `نبرد آغاز شد! نوبت شلیک ${state.players[state.turn]}`
            : `${actorName} آماده است؛ منتظر آماده شدن حریف...`,
        },
      };
    }

    if (action.type === 'fire') {
      if (!state.ready[0] || !state.ready[1]) {
        return { nextState: state, error: 'هر دو بازیکن باید ابتدا دکمه آماده نبرد را بزنند.' };
      }
      if (pIdx !== state.turn) {
        return { nextState: state, error: `الان نوبت شلیک ${state.players[state.turn]} است.` };
      }
      const row = typeof action.row === 'number' ? action.row : -1;
      const col = typeof action.col === 'number' ? action.col : -1;
      const enemyIdx = pIdx === 0 ? 1 : 0;
      const shotRes = fireBattleshipShot(state.fleets[enemyIdx], state.shots[pIdx], row, col);
      if (shotRes.outcome === 'already') {
        return { nextState: state, error: 'به این مختصات قبلاً شلیک شده است.' };
      }
      const nextShots: [BattleshipShotCell[][], BattleshipShotCell[][]] = [state.shots[0], state.shots[1]];
      nextShots[pIdx] = shotRes.nextShots;

      if (shotRes.allSunk) {
        return {
          nextState: {
            ...state,
            shots: nextShots,
            winner: pIdx,
            statusText: `⚓ ${actorName} تمام ناوگان حریف را غرق کرد و پیروز نبرد شد!`,
          },
        };
      }

      const nextTurn: 0 | 1 = shotRes.outcome === 'miss' ? enemyIdx : pIdx;
      const outcomeLabel =
        shotRes.outcome === 'sunk'
          ? `💥 ${actorName} کشتی «${shotRes.sunkShip?.name}» را غرق کرد و دوباره شلیک می‌کند!`
          : shotRes.outcome === 'hit'
          ? `🎯 اصابت مستقیم توسط ${actorName}! جایزه یک شلیک دیگر.`
          : `🌊 تیر ${actorName} به آب خورد؛ نوبت ${state.players[nextTurn]}.`;

      return {
        nextState: {
          ...state,
          shots: nextShots,
          turn: nextTurn,
          statusText: outcomeLabel,
        },
      };
    }
  }

  if (state.kind === 'othello') {
    if (state.state.winner !== null) {
      return { nextState: state, error: 'بازی اتلو به پایان رسیده است.' };
    }
    const expectedPlayer = state.state.turn === 'B' ? state.players[0] : state.players[1];
    if (actorName !== expectedPlayer) {
      return { nextState: state, error: `الان نوبت ${expectedPlayer} است.` };
    }
    if (action.type === 'move') {
      const row = typeof action.row === 'number' ? action.row : -1;
      const col = typeof action.col === 'number' ? action.col : -1;
      const res = applyOthelloMove(state.state, row, col);
      if (res.error) return { nextState: state, error: res.error };

      const counts = countOthelloDiscs(res.nextState.board);
      const nextPlayer =
        res.nextState.turn === 'B' ? state.players[0] : state.players[1];
      let statusText = `نوبت ${nextPlayer} (${res.nextState.turn === 'B' ? 'سیاه' : 'سفید'})`;
      if (res.nextState.winner === 'draw') {
        statusText = `تساوی ${counts.black} به ${counts.white}!`;
      } else if (res.nextState.winner) {
        const winName =
          res.nextState.winner === 'B' ? state.players[0] : state.players[1];
        statusText = `🏆 ${winName} با نتیجه ${counts.black} به ${counts.white} برنده شد!`;
      } else if (res.nextState.passNotice) {
        statusText = `${res.nextState.passNotice} · نوبت ${nextPlayer}`;
      }

      return {
        nextState: {
          ...state,
          state: res.nextState,
          statusText,
        },
      };
    }
  }

  if (state.kind === 'snakes-ladders') {
    if (state.state.winnerSeat !== null) {
      return { nextState: state, error: 'بازی مار و پله به پایان رسیده است.' };
    }
    const activeSeat = state.state.seats[state.state.turn];
    if (!activeSeat || actorName !== activeSeat.name) {
      return { nextState: state, error: `الان نوبت ${activeSeat?.name || 'بازیکن دیگر'} است.` };
    }
    if (action.type === 'roll') {
      const forced = typeof action.forcedDie === 'number' ? action.forcedDie : undefined;
      const nextSl = applySnakesLaddersRoll(state.state, forced);
      return {
        nextState: {
          ...state,
          state: nextSl,
          statusText: nextSl.lastEvent?.text || state.statusText,
        },
      };
    }
  }

  if (state.kind === 'shelem') {
    const seatIdx = state.seatNames.indexOf(actorName);
    if (seatIdx === -1) {
      return { nextState: state, error: 'شما در این میز شلم عضو نیستید.' };
    }
    if (action.type === 'nextHand') {
      if (state.state.phase !== 'hand-end') {
        return { nextState: state, error: 'هنوز دست فعلی تمام نشده است.' };
      }
      const nextSh = startNextShelemHand(state.state);
      return {
        nextState: {
          ...state,
          state: nextSh,
          statusText: `مزایده دست ${nextSh.handNumber}: نوبت ${state.seatNames[nextSh.turn]}`,
        },
      };
    }
    if (state.state.turn !== seatIdx) {
      return { nextState: state, error: `الان نوبت ${state.seatNames[state.state.turn]} است.` };
    }
    if (action.type === 'bid') {
      const amount = typeof action.amount === 'number' ? action.amount : 0;
      const nextSh = applyShelemBid(state.state, seatIdx, { type: 'bid', amount }, state.seatNames);
      if (nextSh === state.state) {
        return { nextState: state, error: 'مبلغ کل معتبر نیست.' };
      }
      return {
        nextState: {
          ...state,
          state: nextSh,
          statusText: nextSh.lastMessage,
        },
      };
    }
    if (action.type === 'passBid') {
      const nextSh = applyShelemBid(state.state, seatIdx, { type: 'pass' }, state.seatNames);
      return {
        nextState: {
          ...state,
          state: nextSh,
          statusText: nextSh.lastMessage,
        },
      };
    }
    if (action.type === 'kittyDiscard') {
      const discardIds = Array.isArray(action.discardIds)
        ? action.discardIds.filter((v): v is string => typeof v === 'string')
        : [];
      const trump = action.trumpSuit as ShelemSuit;
      const nextSh = applyShelemKittyDiscard(
        state.state,
        seatIdx,
        discardIds,
        trump,
        state.seatNames
      );
      if (nextSh === state.state) {
        return { nextState: state, error: 'تعداد کارت زمین یا حکم معتبر نیست.' };
      }
      return {
        nextState: {
          ...state,
          state: nextSh,
          statusText: nextSh.lastMessage,
        },
      };
    }
    if (action.type === 'playCard') {
      const cardId = typeof action.cardId === 'string' ? action.cardId : '';
      const nextSh = applyShelemPlay(state.state, seatIdx, cardId, state.seatNames);
      if (nextSh === state.state) {
        return { nextState: state, error: 'این کارت الان مجاز نیست.' };
      }
      return {
        nextState: {
          ...state,
          state: nextSh,
          statusText: nextSh.lastMessage,
        },
      };
    }
  }

  if (state.kind === 'domino') {
    if (action.type === 'nextRound') {
      if (state.state.phase !== 'round-end') {
        return { nextState: state, error: 'دور فعلی هنوز تمام نشده است.' };
      }
      const nextDom = startNextDominoRound(state.state);
      return {
        nextState: {
          ...state,
          state: nextDom,
          statusText: nextDom.lastAction,
        },
      };
    }
    if (state.state.phase !== 'playing') {
      return { nextState: state, error: 'دور دومینو به پایان رسیده است.' };
    }
    const activeSeat = state.state.seats[state.state.turn];
    if (!activeSeat || actorName !== activeSeat.name) {
      return { nextState: state, error: `الان نوبت ${activeSeat?.name || 'بازیکن دیگر'} است.` };
    }
    if (action.type === 'play') {
      const tileId = typeof action.tileId === 'string' ? action.tileId : '';
      const side: DominoSide = action.side === 'left' ? 'left' : 'right';
      const nextDom = applyDominoPlay(state.state, state.state.turn, tileId, side);
      if (nextDom === state.state) {
        return { nextState: state, error: 'این مهره قابل بازی نیست.' };
      }
      return {
        nextState: {
          ...state,
          state: nextDom,
          statusText: nextDom.lastAction,
        },
      };
    }
    if (action.type === 'draw') {
      const nextDom = applyDominoDraw(state.state, state.state.turn);
      if (nextDom === state.state) {
        return { nextState: state, error: 'امکان برداشت از بانک نیست.' };
      }
      return {
        nextState: {
          ...state,
          state: nextDom,
          statusText: nextDom.lastAction,
        },
      };
    }
    if (action.type === 'pass') {
      const nextDom = applyDominoPass(state.state, state.state.turn);
      if (nextDom === state.state) {
        return { nextState: state, error: 'هنوز امکان پاس دادن نیست.' };
      }
      return {
        nextState: {
          ...state,
          state: nextDom,
          statusText: nextDom.lastAction,
        },
      };
    }
  }

  if (state.kind === 'dots-boxes') {
    if (state.state.winner !== null) {
      return { nextState: state, error: 'بازی نقطه‌خط به پایان رسیده است.' };
    }
    const expectedPlayer = state.players[state.state.turn];
    if (actorName !== expectedPlayer) {
      return { nextState: state, error: `الان نوبت ${expectedPlayer} است.` };
    }
    if (action.type === 'line') {
      const orientation: DotsLineOrientation = action.orientation === 'v' ? 'v' : 'h';
      const r = typeof action.r === 'number' ? action.r : -1;
      const c = typeof action.c === 'number' ? action.c : -1;
      const res = applyDotsBoxesMove(state.state, { orientation, r, c });
      if (!res.valid) {
        return { nextState: state, error: 'این خط معتبر نیست یا قبلاً کشیده شده است.' };
      }
      const nextDb = res.state;
      let statusText = `نوبت ${state.players[nextDb.turn]} (${nextDb.turn === 0 ? 'سبز' : 'قرمز'})`;
      if (nextDb.winner === 'draw') {
        statusText = 'تساوی کامل!';
      } else if (nextDb.winner !== null) {
        statusText = `🏆 ${state.players[nextDb.winner]} با ${nextDb.scores[nextDb.winner]} خانه برنده شد!`;
      } else if (res.bonusTurn) {
        statusText = `✨ ${actorName} خانه بست و نوبت جایزه گرفت!`;
      }
      return {
        nextState: {
          ...state,
          state: nextDb,
          statusText,
        },
      };
    }
  }

  if (state.kind === 'duel') {
    if (action.type === 'progress') {
      const score = typeof action.score === 'number' ? Math.max(0, Math.round(action.score)) : 0;
      const step = typeof action.step === 'number' ? Math.max(0, Math.round(action.step)) : 0;
      const done = Boolean(action.finished);
      const nextFinished =
        done && !state.finishedPlayers.includes(actorName)
          ? [...state.finishedPlayers, actorName]
          : state.finishedPlayers;
      return {
        nextState: {
          ...state,
          scores: { ...state.scores, [actorName]: score },
          progress: { ...state.progress, [actorName]: step },
          finishedPlayers: nextFinished,
          statusText: done ? `${actorName} مسابقه را تمام کرد!` : `${actorName} امتیاز ${score} ثبت کرد.`,
        },
      };
    }
  }

  return { nextState: state, error: 'عملیات پشتیبانی نمی‌شود.' };
}

export function sanitizeRoomMatchForPlayer(
  state: RoomMatchState | null,
  viewerName: string
): RoomMatchState | null {
  if (!state) return state;

  if (state.kind === 'pasoor' && !state.state.finished) {
    const viewerIdx = state.players.indexOf(viewerName);
    return {
      ...state,
      state: {
        ...state.state,
        deck: [],
        hands: [
          viewerIdx === 0
            ? state.state.hands[0]
            : state.state.hands[0].map((_, idx) => ({ id: `hidden-0-${idx}`, suit: 'spades' as const, rank: 2, label: '?' })),
          viewerIdx === 1
            ? state.state.hands[1]
            : state.state.hands[1].map((_, idx) => ({ id: `hidden-1-${idx}`, suit: 'spades' as const, rank: 2, label: '?' })),
        ],
      },
    };
  }

  if (state.kind === 'uno' && state.state.winnerSeat === null) {
    const viewerSeat = state.state.seatNames.indexOf(viewerName);
    return {
      kind: 'uno',
      state: {
        ...state.state,
        deck: [],
        hands: state.state.hands.map((hand, idx) =>
          idx === viewerSeat
            ? hand
            : hand.map((_, cIdx) => ({ id: `hidden-${idx}-${cIdx}`, color: 'wild' as const, value: '0' as const }))
        ),
      },
    };
  }

  if (state.kind === 'shelem' && state.state.phase !== 'match-end') {
    const viewerSeat = state.seatNames.indexOf(viewerName);
    return {
      ...state,
      state: {
        ...state.state,
        kitty: [],
        discardedKitty: [],
        hands: state.state.hands.map((hand, idx) =>
          idx === viewerSeat
            ? hand
            : hand.map((_, cIdx) => ({ id: `hidden-${idx}-${cIdx}`, suit: 'spades' as const, rank: 2 }))
        ),
      },
    };
  }

  if (state.kind === 'domino' && state.state.phase === 'playing') {
    const viewerSeat = state.state.seats.findIndex((s) => s.name === viewerName);
    return {
      ...state,
      state: {
        ...state.state,
        boneyard: state.state.boneyard.map((_, idx) => ({ id: `hidden-b-${idx}`, a: 0, b: 0 })),
        seats: state.state.seats.map((seat, idx) =>
          idx === viewerSeat
            ? seat
            : {
                ...seat,
                hand: seat.hand.map((_, tIdx) => ({ id: `hidden-${idx}-${tIdx}`, a: 0, b: 0 })),
              }
        ),
      },
    };
  }

  if (state.kind === 'battleship' && state.winner === null) {
    const viewerIdx = viewerName === state.players[0] ? 0 : viewerName === state.players[1] ? 1 : -1;
    const enemyIdx = viewerIdx === 0 ? 1 : viewerIdx === 1 ? 0 : -1;
    if (viewerIdx !== -1 && enemyIdx !== -1) {
      const maskedFleets: [PlacedShip[], PlacedShip[]] = [[], []];
      maskedFleets[viewerIdx] = state.fleets[viewerIdx];
      // Reveal only enemy ships that are already completely sunk
      maskedFleets[enemyIdx] = state.fleets[enemyIdx].filter((ship) =>
        isShipSunk(ship, state.shots[viewerIdx])
      );
      return {
        ...state,
        fleets: maskedFleets,
      };
    }
  }

  if (state.kind !== 'mafia') return state;
  if (state.phase === 'ended' || state.winner) return state;

  const viewer = state.players.find((p) => p.name === viewerName);
  const viewerIsMafia = Boolean(viewer?.isMafia);

  return {
    ...state,
    detectiveLog: viewer?.role === 'کارآگاه' && state.detectiveLog[viewerName]
      ? { [viewerName]: state.detectiveLog[viewerName] }
      : {},
    nightActions: {},
    players: state.players.map((p) => {
      const reveal =
        p.name === viewerName ||
        !p.alive ||
        (viewerIsMafia && p.isMafia);
      if (reveal) return p;
      return {
        ...p,
        role: 'شهروند' as const,
        isMafia: false,
      };
    }),
  };
}

export function stepHokmBotIfNeeded(state: RoomMatchState): {
  nextState: RoomMatchState;
  changed: boolean;
  reaction?: string;
} {
  if (state.kind !== 'hokm' || state.winnerTeam) return { nextState: state, changed: false };
  const turnSeat = state.turn;
  if (!state.botSeats[turnSeat]) return { nextState: state, changed: false };

  if (state.trumpSuit === null) {
    // Bot Hakem picks strongest suit from 5 cards
    const scores: Record<Suit, number> = { spades: 0, hearts: 0, clubs: 0, diamonds: 0 };
    for (const c of state.hands[turnSeat]) {
      scores[c.suit] += c.rank + 4;
    }
    const chosen = (Object.keys(scores) as Suit[]).sort((a, b) => scores[b] - scores[a])[0];
    const res = applyRoomGameAction(state, state.seatNames[turnSeat], {
      type: 'pickTrump',
      suit: chosen,
    });
    return {
      nextState: res.nextState,
      changed: true,
      reaction: `${state.seatNames[turnSeat]}: حکم ${SUIT_LABELS[chosen].name}!`,
    };
  }

  const botHand = state.hands[turnSeat];
  if (!botHand || botHand.length === 0) return { nextState: state, changed: false };
  const card = chooseBotHokmCard(botHand, state.currentTrick, state.trumpSuit, {
    playedCards: state.playedCards,
  });
  const banter = getHokmBotReaction(turnSeat, card, state.currentTrick, state.trumpSuit);
  const res = applyRoomGameAction(state, state.seatNames[turnSeat], {
    type: 'playCard',
    cardId: card.id,
  });
  return {
    nextState: res.nextState,
    changed: true,
    reaction: banter ? `${state.seatNames[turnSeat]}: ${banter}` : undefined,
  };
}

export function stepLudoBotIfNeeded(state: RoomMatchState): {
  nextState: RoomMatchState;
  changed: boolean;
} {
  if (state.kind !== 'ludo' || state.winner) return { nextState: state, changed: false };
  const seatIdx = state.turn;
  if (!state.botSeats[seatIdx]) return { nextState: state, changed: false };
  const actor = state.seatNames[seatIdx];
  const color = state.colors[seatIdx];

  if (state.die === null) {
    const rolled = applyRoomGameAction(state, actor, { type: 'roll' });
    return { nextState: rolled.nextState, changed: true };
  }

  const best = pickBestLudoMove(state.tokens, color, state.die);
  if (!best) return { nextState: state, changed: false };
  const moved = applyRoomGameAction(state, actor, { type: 'move', tokenIndex: best.tokenIndex });
  return { nextState: moved.nextState, changed: true };
}

export function stepUnoBotIfNeeded(state: RoomMatchState): {
  nextState: RoomMatchState;
  changed: boolean;
} {
  if (state.kind !== 'uno' || state.state.winnerSeat !== null) {
    return { nextState: state, changed: false };
  }
  const seatIdx = state.state.turn;
  if (!state.state.botSeats[seatIdx]) return { nextState: state, changed: false };
  const actor = state.state.seatNames[seatIdx];
  const decision = chooseBotUnoMove(state.state, seatIdx);
  if (decision.action === 'draw') {
    const res = applyRoomGameAction(state, actor, { type: 'draw' });
    return { nextState: res.nextState, changed: true };
  }
  const res = applyRoomGameAction(state, actor, {
    type: 'play',
    cardId: decision.cardId,
    chosenColor: decision.chosenColor,
  });
  return { nextState: res.nextState, changed: true };
}

export function stepSnakesLaddersBotIfNeeded(state: RoomMatchState): {
  nextState: RoomMatchState;
  changed: boolean;
} {
  if (state.kind !== 'snakes-ladders' || state.state.winnerSeat !== null) {
    return { nextState: state, changed: false };
  }
  const activeSeat = state.state.seats[state.state.turn];
  if (!activeSeat?.isBot) return { nextState: state, changed: false };
  const res = applyRoomGameAction(state, activeSeat.name, { type: 'roll' });
  return { nextState: res.nextState, changed: true };
}

export function stepShelemBotIfNeeded(state: RoomMatchState): {
  nextState: RoomMatchState;
  changed: boolean;
} {
  if (
    state.kind !== 'shelem' ||
    state.state.phase === 'hand-end' ||
    state.state.phase === 'match-end'
  ) {
    return { nextState: state, changed: false };
  }
  const seatIdx = state.state.turn;
  if (!state.botSeats[seatIdx]) return { nextState: state, changed: false };
  const actor = state.seatNames[seatIdx];

  if (state.state.phase === 'bidding') {
    const decision = pickShelemBotBid(state.state, seatIdx);
    const res = applyRoomGameAction(
      state,
      actor,
      decision.type === 'bid' ? { type: 'bid', amount: decision.amount } : { type: 'passBid' }
    );
    return { nextState: res.nextState, changed: true };
  }
  if (state.state.phase === 'kitty') {
    const { discardIds, trumpSuit } = pickShelemBotKittyDiscard(state.state.hands[seatIdx]);
    const res = applyRoomGameAction(state, actor, {
      type: 'kittyDiscard',
      discardIds,
      trumpSuit,
    });
    return { nextState: res.nextState, changed: true };
  }
  if (state.state.phase === 'playing') {
    const card = pickShelemBotCard(state.state, seatIdx);
    if (!card) return { nextState: state, changed: false };
    const res = applyRoomGameAction(state, actor, {
      type: 'playCard',
      cardId: card.id,
    });
    return { nextState: res.nextState, changed: true };
  }
  return { nextState: state, changed: false };
}

export function stepDominoBotIfNeeded(state: RoomMatchState): {
  nextState: RoomMatchState;
  changed: boolean;
} {
  if (state.kind !== 'domino' || state.state.phase !== 'playing') {
    return { nextState: state, changed: false };
  }
  const seatIdx = state.state.turn;
  const activeSeat = state.state.seats[seatIdx];
  if (!activeSeat?.isBot) return { nextState: state, changed: false };
  const action = pickDominoBotAction(state.state, seatIdx);
  const res = applyRoomGameAction(state, activeSeat.name, action);
  return { nextState: res.nextState, changed: true };
}

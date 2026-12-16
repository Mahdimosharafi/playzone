export type ShelemSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface ShelemCard {
  id: string;
  suit: ShelemSuit;
  rank: number; // 2..14 (14 = Ace)
}

export interface ShelemTrickPlay {
  seat: number;
  card: ShelemCard;
}

export type ShelemPhase = 'bidding' | 'kitty' | 'playing' | 'hand-end' | 'match-end';

export interface ShelemState {
  dealer: number;
  handNumber: number;
  phase: ShelemPhase;
  hands: ShelemCard[][];
  kitty: ShelemCard[];
  discardedKitty: ShelemCard[];
  turn: number;
  passed: boolean[];
  highestBid: number;
  highestBidder: number | null;
  trumpSuit: ShelemSuit | null;
  trick: ShelemTrickPlay[];
  trickLeader: number;
  handScores: [number, number];
  tricksWon: [number, number];
  matchScores: [number, number];
  targetScore: number;
  winnerTeam: 0 | 1 | null;
  lastTrick: { plays: ShelemTrickPlay[]; winner: number; points: number } | null;
  lastMessage: string;
  history: string[];
}

export const SHELEM_SUITS: readonly ShelemSuit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export const SHELEM_SUIT_META: Record<
  ShelemSuit,
  { symbol: string; faName: string; isRed: boolean }
> = {
  spades: { symbol: '♠', faName: 'پیک', isRed: false },
  hearts: { symbol: '♥', faName: 'دل', isRed: true },
  diamonds: { symbol: '♦', faName: 'خشت', isRed: true },
  clubs: { symbol: '♣', faName: 'گشنیز', isRed: false },
};

export function shelemRankLabel(rank: number): string {
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

export function shelemCardPoints(card: ShelemCard): number {
  if (card.rank === 5) return 5;
  if (card.rank === 10 || card.rank === 14) return 10;
  return 0;
}

export function createShelemDeck(): ShelemCard[] {
  const deck: ShelemCard[] = [];
  for (const suit of SHELEM_SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function sortShelemHand(cards: ShelemCard[]): ShelemCard[] {
  const suitOrder: Record<ShelemSuit, number> = {
    spades: 0,
    hearts: 1,
    clubs: 2,
    diamonds: 3,
  };
  return [...cards].sort((a, b) => {
    if (a.suit !== b.suit) return suitOrder[a.suit] - suitOrder[b.suit];
    return b.rank - a.rank;
  });
}

function dealHandCards(): { hands: ShelemCard[][]; kitty: ShelemCard[] } {
  const deck = createShelemDeck();
  return {
    hands: [
      sortShelemHand(deck.slice(0, 12)),
      sortShelemHand(deck.slice(12, 24)),
      sortShelemHand(deck.slice(24, 36)),
      sortShelemHand(deck.slice(36, 48)),
    ],
    kitty: deck.slice(48, 52),
  };
}

export function createInitialShelemState(targetScore = 300): ShelemState {
  const { hands, kitty } = dealHandCards();
  const dealer = 3;
  const firstTurn = (dealer + 1) % 4;
  const startMsg = 'دست ۱ شلم آغاز شد! مزایده از ۱۰۰ تا ۱۶۰ امتیاز را اعلام کنید.';
  return {
    dealer,
    handNumber: 1,
    phase: 'bidding',
    hands,
    kitty,
    discardedKitty: [],
    turn: firstTurn,
    passed: [false, false, false, false],
    highestBid: 95,
    highestBidder: null,
    trumpSuit: null,
    trick: [],
    trickLeader: firstTurn,
    handScores: [0, 0],
    tricksWon: [0, 0],
    matchScores: [0, 0],
    targetScore,
    winnerTeam: null,
    lastTrick: null,
    lastMessage: startMsg,
    history: [startMsg],
  };
}

export function startNextShelemHand(state: ShelemState): ShelemState {
  if (state.phase === 'match-end') return state;
  const { hands, kitty } = dealHandCards();
  const nextDealer = (state.dealer + 1) % 4;
  const firstTurn = (nextDealer + 1) % 4;
  const nextHand = state.handNumber + 1;
  const msg = `دست ${nextHand.toLocaleString('fa-IR')} آغاز شد! نوبت مزایده است.`;
  return {
    ...state,
    dealer: nextDealer,
    handNumber: nextHand,
    phase: 'bidding',
    hands,
    kitty,
    discardedKitty: [],
    turn: firstTurn,
    passed: [false, false, false, false],
    highestBid: 95,
    highestBidder: null,
    trumpSuit: null,
    trick: [],
    trickLeader: firstTurn,
    handScores: [0, 0],
    tricksWon: [0, 0],
    lastTrick: null,
    lastMessage: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

function nextActiveBidder(current: number, passed: boolean[]): number {
  for (let i = 1; i <= 4; i++) {
    const idx = (current + i) % 4;
    if (!passed[idx]) return idx;
  }
  return current;
}

function enterKittyPhase(
  state: ShelemState,
  bidder: number,
  bidAmount: number,
  passed: boolean[],
  message: string
): ShelemState {
  const nextHands = state.hands.map((hand, idx) =>
    idx === bidder ? sortShelemHand([...hand, ...state.kitty]) : hand
  );
  return {
    ...state,
    phase: 'kitty',
    hands: nextHands,
    kitty: [],
    passed,
    highestBid: bidAmount,
    highestBidder: bidder,
    turn: bidder,
    trickLeader: bidder,
    lastMessage: message,
    history: [message, ...state.history].slice(0, 12),
  };
}

export function applyShelemBid(
  state: ShelemState,
  seat: number,
  action: { type: 'pass' } | { type: 'bid'; amount: number },
  seatNames?: string[]
): ShelemState {
  if (state.phase !== 'bidding' || state.turn !== seat || state.passed[seat]) {
    return state;
  }
  const name = seatNames?.[seat] || (seat === 0 ? 'شما' : `بازیکن ${seat + 1}`);

  if (action.type === 'pass') {
    const nextPassed = state.passed.map((p, idx) => (idx === seat ? true : p));
    const remaining = [0, 1, 2, 3].filter((s) => !nextPassed[s]);

    if (state.highestBidder === null && remaining.length === 1) {
      const winnerSeat = remaining[0];
      const winnerName =
        seatNames?.[winnerSeat] || (winnerSeat === 0 ? 'شما' : `بازیکن ${winnerSeat + 1}`);
      const msg = `${name} پاس داد؛ ${winnerName} با حداقل کل ۱۰۰ برنده مزایده شد!`;
      return enterKittyPhase(state, winnerSeat, 100, nextPassed, msg);
    }

    if (state.highestBidder !== null && remaining.length <= 1) {
      const winnerSeat = state.highestBidder;
      const winnerName =
        seatNames?.[winnerSeat] || (winnerSeat === 0 ? 'شما' : `بازیکن ${winnerSeat + 1}`);
      const msg = `${name} پاس داد؛ ${winnerName} با کل ${state.highestBid} حکم‌گذار شد!`;
      return enterKittyPhase(state, winnerSeat, state.highestBid, nextPassed, msg);
    }

    const nextTurn = nextActiveBidder(seat, nextPassed);
    const msg = `${name} در مزایده پاس داد.`;
    return {
      ...state,
      passed: nextPassed,
      turn: nextTurn,
      lastMessage: msg,
      history: [msg, ...state.history].slice(0, 12),
    };
  }

  const minAllowed = Math.max(100, state.highestBid + 5);
  const amount = Math.floor(action.amount);
  if (amount < minAllowed || amount > 160 || amount % 5 !== 0) {
    return state;
  }

  const remaining = [0, 1, 2, 3].filter((s) => !state.passed[s]);
  if (amount === 160 || remaining.length <= 1) {
    const msg = `${name} سقف کل ${amount} را بست و حاکم دست شد!`;
    return enterKittyPhase(state, seat, amount, state.passed, msg);
  }

  const nextTurn = nextActiveBidder(seat, state.passed);
  const msg = `${name} کل ${amount} خواند.`;
  return {
    ...state,
    highestBid: amount,
    highestBidder: seat,
    turn: nextTurn,
    lastMessage: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

export function applyShelemKittyDiscard(
  state: ShelemState,
  seat: number,
  discardIds: string[],
  trumpSuit: ShelemSuit,
  seatNames?: string[]
): ShelemState {
  if (state.phase !== 'kitty' || state.turn !== seat || state.highestBidder !== seat) {
    return state;
  }
  const uniqueIds = Array.from(new Set(discardIds));
  if (uniqueIds.length !== 4) return state;

  const hand = state.hands[seat] || [];
  if (hand.length !== 16) return state;

  const discarded: ShelemCard[] = [];
  const kept: ShelemCard[] = [];
  for (const card of hand) {
    if (uniqueIds.includes(card.id)) {
      discarded.push(card);
    } else {
      kept.push(card);
    }
  }
  if (discarded.length !== 4 || kept.length !== 12) return state;

  const name = seatNames?.[seat] || (seat === 0 ? 'شما' : `بازیکن ${seat + 1}`);
  const suitMeta = SHELEM_SUIT_META[trumpSuit];
  const msg = `${name} ۴ کارت زمین را چید و حکم را ${suitMeta.faName} (${suitMeta.symbol}) اعلام کرد!`;

  return {
    ...state,
    phase: 'playing',
    hands: state.hands.map((h, idx) => (idx === seat ? sortShelemHand(kept) : h)),
    discardedKitty: discarded,
    trumpSuit,
    turn: seat,
    trickLeader: seat,
    trick: [],
    lastMessage: msg,
    history: [msg, ...state.history].slice(0, 12),
  };
}

export function getPlayableShelemCards(
  hand: ShelemCard[],
  leadSuit: ShelemSuit | null
): ShelemCard[] {
  if (!leadSuit) return hand;
  const matching = hand.filter((c) => c.suit === leadSuit);
  return matching.length > 0 ? matching : hand;
}

export function resolveShelemTrickWinner(
  trick: ShelemTrickPlay[],
  trumpSuit: ShelemSuit | null
): number {
  if (trick.length === 0) return 0;
  const leadSuit = trick[0].card.suit;
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) {
    const play = trick[i];
    const bestIsTrump = trumpSuit !== null && best.card.suit === trumpSuit;
    const curIsTrump = trumpSuit !== null && play.card.suit === trumpSuit;

    if (curIsTrump && !bestIsTrump) {
      best = play;
    } else if (curIsTrump === bestIsTrump) {
      if (play.card.suit === best.card.suit && play.card.rank > best.card.rank) {
        best = play;
      } else if (!bestIsTrump && play.card.suit === leadSuit && best.card.suit !== leadSuit) {
        best = play;
      }
    }
  }
  return best.seat;
}

export function applyShelemPlay(
  state: ShelemState,
  seat: number,
  cardId: string,
  seatNames?: string[]
): ShelemState {
  if (state.phase !== 'playing' || state.turn !== seat) return state;
  const hand = state.hands[seat] || [];
  const leadSuit = state.trick.length > 0 ? state.trick[0].card.suit : null;
  const legal = getPlayableShelemCards(hand, leadSuit);
  const chosen = legal.find((c) => c.id === cardId);
  if (!chosen) return state;

  const nextHands = state.hands.map((h, idx) =>
    idx === seat ? h.filter((c) => c.id !== cardId) : h
  );
  const nextTrick = [...state.trick, { seat, card: chosen }];

  if (nextTrick.length < 4) {
    return {
      ...state,
      hands: nextHands,
      trick: nextTrick,
      turn: (seat + 1) % 4,
    };
  }

  const winnerSeat = resolveShelemTrickWinner(nextTrick, state.trumpSuit);
  const winTeam = (winnerSeat % 2) as 0 | 1;
  const cardPts = nextTrick.reduce((sum, p) => sum + shelemCardPoints(p.card), 0);
  const trickPts = 5 + cardPts;

  const nextHandScores: [number, number] = [...state.handScores] as [number, number];
  nextHandScores[winTeam] += trickPts;

  const nextTricksWon: [number, number] = [...state.tricksWon] as [number, number];
  nextTricksWon[winTeam] += 1;

  const winnerName =
    seatNames?.[winnerSeat] || (winnerSeat === 0 ? 'شما' : `بازیکن ${winnerSeat + 1}`);
  const lastTrick = { plays: nextTrick, winner: winnerSeat, points: trickPts };

  const handFinished = nextHands.every((h) => h.length === 0);
  if (!handFinished) {
    const msg = `${winnerName} دست را برد (+${trickPts} امتیاز).`;
    return {
      ...state,
      hands: nextHands,
      trick: [],
      turn: winnerSeat,
      trickLeader: winnerSeat,
      handScores: nextHandScores,
      tricksWon: nextTricksWon,
      lastTrick,
      lastMessage: msg,
      history: [msg, ...state.history].slice(0, 12),
    };
  }

  // Hand completed: add discarded kitty points to bidding team
  const bidTeam = ((state.highestBidder ?? 0) % 2) as 0 | 1;
  const defTeam = (1 - bidTeam) as 0 | 1;
  const kittyPts = state.discardedKitty.reduce((sum, c) => sum + shelemCardPoints(c), 0);
  nextHandScores[bidTeam] += kittyPts;

  const nextMatchScores: [number, number] = [...state.matchScores] as [number, number];
  const bidSucceeded = nextHandScores[bidTeam] >= state.highestBid;
  const isFullShalam = nextTricksWon[bidTeam] === 12;

  if (bidSucceeded) {
    const bonus = isFullShalam ? 160 : 0;
    nextMatchScores[bidTeam] += nextHandScores[bidTeam] + bonus;
  } else {
    nextMatchScores[bidTeam] -= state.highestBid;
  }
  nextMatchScores[defTeam] += nextHandScores[defTeam];

  const reachedTarget =
    nextMatchScores[0] >= state.targetScore || nextMatchScores[1] >= state.targetScore;
  const winnerTeam: 0 | 1 | null =
    reachedTarget && nextMatchScores[0] !== nextMatchScores[1]
      ? nextMatchScores[0] > nextMatchScores[1]
        ? 0
        : 1
      : null;

  const teamLabel = bidTeam === 0 ? 'تیم شما' : 'تیم رقیب';
  const summary = isFullShalam
    ? `🔥 شلم کامل! ${teamLabel} هر ۱۲ دست را برد و پاداش ویژه گرفت!`
    : bidSucceeded
    ? `${teamLabel} کل ${state.highestBid} را با ${nextHandScores[bidTeam]} امتیاز پُر کرد!`
    : `${teamLabel} با ${nextHandScores[bidTeam]} امتیاز زیر کل ${state.highestBid} ماند!`;

  return {
    ...state,
    phase: winnerTeam !== null ? 'match-end' : 'hand-end',
    hands: nextHands,
    trick: [],
    turn: winnerSeat,
    trickLeader: winnerSeat,
    handScores: nextHandScores,
    tricksWon: nextTricksWon,
    matchScores: nextMatchScores,
    winnerTeam,
    lastTrick,
    lastMessage: summary,
    history: [summary, ...state.history].slice(0, 12),
  };
}

export function evaluateShelemHandStrength(hand: ShelemCard[]): {
  bestSuit: ShelemSuit;
  maxBid: number;
} {
  let bestSuit: ShelemSuit = 'spades';
  let bestSuitScore = -1;

  for (const suit of SHELEM_SUITS) {
    const suitCards = hand.filter((c) => c.suit === suit);
    const highBonus = suitCards.reduce(
      (sum, c) => sum + (c.rank >= 12 ? c.rank - 9 : 1),
      0
    );
    const score = suitCards.length * 4 + highBonus;
    if (score > bestSuitScore) {
      bestSuitScore = score;
      bestSuit = suit;
    }
  }

  const aces = hand.filter((c) => c.rank === 14).length;
  const kings = hand.filter((c) => c.rank === 13).length;
  const tens = hand.filter((c) => c.rank === 10).length;
  const longestCount = hand.filter((c) => c.suit === bestSuit).length;

  const estimated = 95 + aces * 8 + kings * 5 + tens * 3 + Math.max(0, longestCount - 3) * 6;
  const rounded = Math.min(145, Math.max(95, Math.floor(estimated / 5) * 5));
  return { bestSuit, maxBid: rounded };
}

export function pickShelemBotBid(
  state: ShelemState,
  seat: number
): { type: 'pass' } | { type: 'bid'; amount: number } {
  const hand = state.hands[seat] || [];
  const { maxBid } = evaluateShelemHandStrength(hand);
  const nextBid = Math.max(100, state.highestBid + 5);
  const partnerSeat = (seat + 2) % 4;
  if (state.highestBidder === partnerSeat && state.highestBid >= 115) {
    return { type: 'pass' };
  }
  if (nextBid <= maxBid && nextBid <= 160) {
    return { type: 'bid', amount: nextBid };
  }
  return { type: 'pass' };
}

export function pickShelemBotKittyDiscard(
  hand: ShelemCard[]
): { discardIds: string[]; trumpSuit: ShelemSuit } {
  const { bestSuit } = evaluateShelemHandStrength(hand);
  const rankedDiscardCandidates = [...hand].sort((a, b) => {
    const aTrump = a.suit === bestSuit ? 1 : 0;
    const bTrump = b.suit === bestSuit ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    const aPts = shelemCardPoints(a);
    const bPts = shelemCardPoints(b);
    if (aPts !== bPts) return aPts - bPts;
    return a.rank - b.rank;
  });
  return {
    discardIds: rankedDiscardCandidates.slice(0, 4).map((c) => c.id),
    trumpSuit: bestSuit,
  };
}

export function pickShelemBotCard(state: ShelemState, seat: number): ShelemCard | null {
  const hand = state.hands[seat] || [];
  if (hand.length === 0) return null;
  const leadSuit = state.trick.length > 0 ? state.trick[0].card.suit : null;
  const legal = getPlayableShelemCards(hand, leadSuit);
  if (legal.length === 1) return legal[0];

  if (state.trick.length === 0) {
    const nonTrumpAces = legal.filter((c) => c.suit !== state.trumpSuit && c.rank === 14);
    if (nonTrumpAces.length > 0) return nonTrumpAces[0];
    const sorted = [...legal].sort((a, b) => a.rank - b.rank);
    return sorted[Math.floor(sorted.length / 2)];
  }

  const curWinner = resolveShelemTrickWinner(state.trick, state.trumpSuit);
  const partnerWinning = curWinner % 2 === seat % 2;

  if (partnerWinning) {
    // Feed point cards safely if already winning on last play, otherwise shed lowest useless card
    if (state.trick.length === 3) {
      const pointCard = [...legal].sort((a, b) => shelemCardPoints(b) - shelemCardPoints(a))[0];
      if (shelemCardPoints(pointCard) > 0) return pointCard;
    }
    return [...legal].sort((a, b) => shelemCardPoints(a) - shelemCardPoints(b) || a.rank - b.rank)[0];
  }

  // Try to beat current trick with minimal winning card
  const winningOptions = legal.filter((card) => {
    const sim = [...state.trick, { seat, card }];
    return resolveShelemTrickWinner(sim, state.trumpSuit) === seat;
  });

  if (winningOptions.length > 0) {
    return [...winningOptions].sort((a, b) => a.rank - b.rank)[0];
  }

  // Cannot win: shed lowest point, lowest rank card
  return [...legal].sort((a, b) => shelemCardPoints(a) - shelemCardPoints(b) || a.rank - b.rank)[0];
}

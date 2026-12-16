import { createShuffledDeck, SUIT_LABELS, type PlayingCard } from './hokmEngine.ts';

export { SUIT_LABELS, type PlayingCard };

export const PASOOR_MATCH_TARGET = 63;

export interface PasoorScoreBreakdown {
  clubsCount: [number, number];
  clubsBonus: [number, number];
  tenDiamonds: [number, number];
  twoClubs: [number, number];
  aces: [number, number];
  jacks: [number, number];
  soorPoints: [number, number];
  totals: [number, number];
  winner: 0 | 1 | 'draw';
}

export interface PasoorMatchState {
  deck: PlayingCard[];
  floor: PlayingCard[];
  hands: [PlayingCard[], PlayingCard[]];
  captured: [PlayingCard[], PlayingCard[]];
  soors: [number, number];
  turn: 0 | 1;
  roundNumber: number; // 1..6 (6 deals of 4 cards each per hand)
  handNumber: number; // 1, 2, 3... across the 63-point match
  matchScores: [number, number];
  targetScore: number;
  lastCapturer: 0 | 1 | null;
  lastHandBreakdown: PasoorScoreBreakdown | null;
  handFinished: boolean;
  matchWinner: 0 | 1 | null;
  statusText: string;
  finished: boolean;
}

function dealPasoorOpening(rng: () => number = Math.random): {
  floor: PlayingCard[];
  p0: PlayingCard[];
  p1: PlayingCard[];
  remainingDeck: PlayingCard[];
} {
  // Initial 4 floor cards in Pasoor cannot contain Jacks (11)
  let deck = createShuffledDeck(rng);
  let floor = deck.slice(0, 4);
  let guard = 0;
  while (floor.some((c) => c.rank === 11) && guard < 20) {
    deck = createShuffledDeck(rng);
    floor = deck.slice(0, 4);
    guard += 1;
  }

  return {
    floor,
    p0: deck.slice(4, 8),
    p1: deck.slice(8, 12),
    remainingDeck: deck.slice(12),
  };
}

export function createInitialPasoorMatch(
  rng: () => number = Math.random,
  targetScore: number = PASOOR_MATCH_TARGET
): PasoorMatchState {
  const { floor, p0, p1, remainingDeck } = dealPasoorOpening(rng);

  return {
    deck: remainingDeck,
    floor,
    hands: [p0, p1],
    captured: [[], []],
    soors: [0, 0],
    turn: 0,
    roundNumber: 1,
    handNumber: 1,
    matchScores: [0, 0],
    targetScore,
    lastCapturer: null,
    lastHandBreakdown: null,
    handFinished: false,
    matchWinner: null,
    statusText: `دست ۱ از مسابقه ${targetScore} امتیازی · نوبت شماست!`,
    finished: false,
  };
}

export function dealNextPasoorHand(
  state: PasoorMatchState,
  rng: () => number = Math.random
): PasoorMatchState {
  if (state.finished) return state;
  const { floor, p0, p1, remainingDeck } = dealPasoorOpening(rng);
  const nextHandNumber = (state.handNumber || 1) + 1;
  const starter: 0 | 1 = nextHandNumber % 2 === 1 ? 0 : 1;

  return {
    deck: remainingDeck,
    floor,
    hands: [p0, p1],
    captured: [[], []],
    soors: [0, 0],
    turn: starter,
    roundNumber: 1,
    handNumber: nextHandNumber,
    matchScores: [...state.matchScores] as [number, number],
    targetScore: state.targetScore || PASOOR_MATCH_TARGET,
    lastCapturer: null,
    lastHandBreakdown: null,
    handFinished: false,
    matchWinner: null,
    statusText: `دست ${nextHandNumber} شروع شد (امتیاز کل: ${state.matchScores[0]} به ${state.matchScores[1]} از ${state.targetScore || PASOOR_MATCH_TARGET})`,
    finished: false,
  };
}

function cardStrategicValue(card: PlayingCard): number {
  if (card.suit === 'diamonds' && card.rank === 10) return 30;
  if (card.suit === 'clubs' && card.rank === 2) return 20;
  if (card.rank === 14) return 12; // Ace
  if (card.rank === 11) return 12; // Jack
  return card.suit === 'clubs' ? 5 : 1;
}

function pasoorNumberValue(card: PlayingCard): number {
  return card.rank === 14 ? 1 : card.rank;
}

export function getPasoorCaptureOptions(
  playedCard: PlayingCard,
  floor: PlayingCard[]
): PlayingCard[][] {
  if (playedCard.rank === 11) {
    // Jack captures all non-Queen, non-King cards (Ace=14, 2..10, Jack=11)
    const sweepable = floor.filter((c) => c.rank !== 12 && c.rank !== 13);
    return sweepable.length > 0 ? [sweepable] : [];
  }
  if (playedCard.rank === 12 || playedCard.rank === 13) {
    const matches = floor.filter((c) => c.rank === playedCard.rank);
    return matches.map((m) => [m]);
  }

  const playedVal = pasoorNumberValue(playedCard);
  const needed = 11 - playedVal;
  if (needed <= 0) return [];

  const numberCardsOnFloor = floor
    .filter((c) => c.rank <= 10 || c.rank === 14)
    .map((c) => ({ card: c, val: pasoorNumberValue(c) }));

  const results: PlayingCard[][] = [];
  function dfs(idx: number, acc: number, chosen: PlayingCard[]) {
    if (acc === needed && chosen.length > 0) {
      results.push([...chosen]);
      return;
    }
    if (acc > needed || idx >= numberCardsOnFloor.length) return;
    dfs(idx + 1, acc + numberCardsOnFloor[idx].val, [...chosen, numberCardsOnFloor[idx].card]);
    dfs(idx + 1, acc, chosen);
  }
  dfs(0, 0, []);
  return results;
}

export function pickBestCaptureSubset(subsets: PlayingCard[][]): PlayingCard[] {
  if (subsets.length === 0) return [];
  return [...subsets].sort((a, b) => {
    const valA = a.reduce((s, c) => s + cardStrategicValue(c), 0) + a.length;
    const valB = b.reduce((s, c) => s + cardStrategicValue(c), 0) + b.length;
    return valB - valA;
  })[0];
}

export function applyPasoorPlay(
  state: PasoorMatchState,
  player: 0 | 1,
  cardId: string,
  chosenSubsetIds?: string[]
): { nextState: PasoorMatchState; capturedCount: number; scoredSoor: boolean; error?: string } {
  if (state.finished || state.handFinished) {
    return { nextState: state, capturedCount: 0, scoredSoor: false, error: 'این دست تمام شده است.' };
  }
  if (state.turn !== player) {
    return { nextState: state, capturedCount: 0, scoredSoor: false, error: 'نوبت شما نیست.' };
  }

  const hand = state.hands[player];
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    return { nextState: state, capturedCount: 0, scoredSoor: false, error: 'کارت در دست شما نیست.' };
  }

  const nextHands: [PlayingCard[], PlayingCard[]] = [
    player === 0 ? hand.filter((c) => c.id !== cardId) : [...state.hands[0]],
    player === 1 ? hand.filter((c) => c.id !== cardId) : [...state.hands[1]],
  ];

  const options = getPasoorCaptureOptions(card, state.floor);
  let capturedFromFloor: PlayingCard[] = [];
  if (options.length > 0) {
    if (chosenSubsetIds && chosenSubsetIds.length > 0) {
      const targetSet = new Set(chosenSubsetIds);
      const matched = options.find(
        (opt) => opt.length === targetSet.size && opt.every((c) => targetSet.has(c.id))
      );
      capturedFromFloor = matched || pickBestCaptureSubset(options);
    } else {
      capturedFromFloor = pickBestCaptureSubset(options);
    }
  }

  const capturedSet = new Set(capturedFromFloor.map((c) => c.id));
  let nextFloor =
    capturedFromFloor.length > 0
      ? state.floor.filter((c) => !capturedSet.has(c.id))
      : [...state.floor, card];

  const nextCaptured: [PlayingCard[], PlayingCard[]] = [
    player === 0 && capturedFromFloor.length > 0
      ? [...state.captured[0], card, ...capturedFromFloor]
      : [...state.captured[0]],
    player === 1 && capturedFromFloor.length > 0
      ? [...state.captured[1], card, ...capturedFromFloor]
      : [...state.captured[1]],
  ];

  const isVeryLastCardOfHand =
    state.deck.length === 0 && nextHands[0].length === 0 && nextHands[1].length === 0;

  // Traditional rule: Soor when floor is cleared (except by Jack or on the very last trick)
  const scoredSoor =
    capturedFromFloor.length > 0 &&
    nextFloor.length === 0 &&
    !isVeryLastCardOfHand &&
    card.rank !== 11;

  const nextSoors: [number, number] = [
    state.soors[0] + (player === 0 && scoredSoor ? 1 : 0),
    state.soors[1] + (player === 1 && scoredSoor ? 1 : 0),
  ];

  const nextLastCapturer: 0 | 1 | null =
    capturedFromFloor.length > 0 ? player : state.lastCapturer;

  let nextDeck = [...state.deck];
  let nextRound = state.roundNumber;
  let handFinished = false;
  let finished = false;
  let nextMatchScores: [number, number] = [...(state.matchScores || [0, 0])] as [number, number];
  let lastHandBreakdown: PasoorScoreBreakdown | null = null;
  let matchWinner: 0 | 1 | null = null;
  const targetScore = state.targetScore || PASOOR_MATCH_TARGET;

  // Deal 4 more cards to each player if both hands are empty
  if (nextHands[0].length === 0 && nextHands[1].length === 0) {
    if (nextDeck.length >= 8) {
      nextHands[0] = nextDeck.slice(0, 4);
      nextHands[1] = nextDeck.slice(4, 8);
      nextDeck = nextDeck.slice(8);
      nextRound += 1;
    } else {
      handFinished = true;
      // Remaining floor cards go to the last capturer
      if (nextFloor.length > 0 && nextLastCapturer !== null) {
        nextCaptured[nextLastCapturer] = [...nextCaptured[nextLastCapturer], ...nextFloor];
        nextFloor = [];
      }

      const preScoreState: PasoorMatchState = {
        ...state,
        deck: nextDeck,
        floor: nextFloor,
        hands: nextHands,
        captured: nextCaptured,
        soors: nextSoors,
        roundNumber: nextRound,
        lastCapturer: nextLastCapturer,
      };
      lastHandBreakdown = scorePasoorMatch(preScoreState);
      nextMatchScores = [
        nextMatchScores[0] + lastHandBreakdown.totals[0],
        nextMatchScores[1] + lastHandBreakdown.totals[1],
      ];

      if (
        (nextMatchScores[0] >= targetScore || nextMatchScores[1] >= targetScore) &&
        nextMatchScores[0] !== nextMatchScores[1]
      ) {
        finished = true;
        matchWinner = nextMatchScores[0] > nextMatchScores[1] ? 0 : 1;
      }
    }
  }

  const nextTurn: 0 | 1 = player === 0 ? 1 : 0;
  const actorLabel = player === 0 ? 'شما' : 'آرمان';
  const statusText = finished
    ? `پایان مسابقه ${targetScore} امتیازی چهاربرگ! نتیجه کل: ${nextMatchScores[0]} به ${nextMatchScores[1]}`
    : handFinished
    ? `دست ${state.handNumber || 1} تمام شد! امتیاز کل: ${nextMatchScores[0]} به ${nextMatchScores[1]} از ${targetScore}`
    : scoredSoor
    ? `سور فوق‌العاده از ${actorLabel}! (+۵ امتیاز)`
    : capturedFromFloor.length > 0
    ? `${actorLabel} ${capturedFromFloor.length + 1} کارت را جمع کرد.`
    : `${actorLabel} کارت را روی زمین گذاشت.`;

  return {
    nextState: {
      deck: nextDeck,
      floor: nextFloor,
      hands: nextHands,
      captured: nextCaptured,
      soors: nextSoors,
      turn: nextTurn,
      roundNumber: nextRound,
      handNumber: state.handNumber || 1,
      matchScores: nextMatchScores,
      targetScore,
      lastCapturer: nextLastCapturer,
      lastHandBreakdown,
      handFinished,
      matchWinner,
      statusText,
      finished,
    },
    capturedCount: capturedFromFloor.length,
    scoredSoor,
  };
}

export function scorePasoorMatch(state: PasoorMatchState): PasoorScoreBreakdown {
  const countClubs = (cards: PlayingCard[]) =>
    cards.filter((c) => c.suit === 'clubs').length;
  const clubsCount: [number, number] = [
    countClubs(state.captured[0]),
    countClubs(state.captured[1]),
  ];
  const clubsBonus: [number, number] = [
    clubsCount[0] >= 7 && clubsCount[0] > clubsCount[1] ? 7 : 0,
    clubsCount[1] >= 7 && clubsCount[1] > clubsCount[0] ? 7 : 0,
  ];
  const tenDiamonds: [number, number] = [
    state.captured[0].some((c) => c.suit === 'diamonds' && c.rank === 10) ? 3 : 0,
    state.captured[1].some((c) => c.suit === 'diamonds' && c.rank === 10) ? 3 : 0,
  ];
  const twoClubs: [number, number] = [
    state.captured[0].some((c) => c.suit === 'clubs' && c.rank === 2) ? 2 : 0,
    state.captured[1].some((c) => c.suit === 'clubs' && c.rank === 2) ? 2 : 0,
  ];
  const aces: [number, number] = [
    state.captured[0].filter((c) => c.rank === 14).length,
    state.captured[1].filter((c) => c.rank === 14).length,
  ];
  const jacks: [number, number] = [
    state.captured[0].filter((c) => c.rank === 11).length,
    state.captured[1].filter((c) => c.rank === 11).length,
  ];
  const soorPoints: [number, number] = [state.soors[0] * 5, state.soors[1] * 5];

  const totals: [number, number] = [
    clubsBonus[0] + tenDiamonds[0] + twoClubs[0] + aces[0] + jacks[0] + soorPoints[0],
    clubsBonus[1] + tenDiamonds[1] + twoClubs[1] + aces[1] + jacks[1] + soorPoints[1],
  ];

  const winner: 0 | 1 | 'draw' =
    totals[0] > totals[1] ? 0 : totals[1] > totals[0] ? 1 : 'draw';

  return {
    clubsCount,
    clubsBonus,
    tenDiamonds,
    twoClubs,
    aces,
    jacks,
    soorPoints,
    totals,
    winner,
  };
}

export function chooseBotPasoorCard(hand: PlayingCard[], floor: PlayingCard[]): PlayingCard {
  let bestCard = hand[0];
  let bestScore = -Infinity;

  for (const card of hand) {
    const options = getPasoorCaptureOptions(card, floor);
    if (options.length > 0) {
      const bestPick = pickBestCaptureSubset(options);
      const gain =
        cardStrategicValue(card) +
        bestPick.reduce((s, c) => s + cardStrategicValue(c), 0) +
        (bestPick.length === floor.length && card.rank !== 11 ? 45 : 0);
      if (gain > bestScore) {
        bestScore = gain;
        bestCard = card;
      }
    } else {
      let penalty = cardStrategicValue(card);
      if (card.rank <= 10 && floor.length === 0) penalty += 12;
      const score = -penalty;
      if (score > bestScore) {
        bestScore = score;
        bestCard = card;
      }
    }
  }

  return bestCard;
}

export type UnoColor = 'red' | 'blue' | 'green' | 'yellow';
export type UnoWildColor = UnoColor | 'wild';
export type UnoValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoWildColor;
  value: UnoValue;
}

export interface UnoEventInfo {
  seq: number;
  actorSeat: number;
  victimSeat?: number;
  type: 'start' | 'play' | 'draw' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4' | 'uno' | 'win';
  label: string;
  color: UnoColor;
}

export interface UnoMatchState {
  seatNames: string[];
  botSeats: boolean[];
  hands: UnoCard[][];
  deck: UnoCard[];
  discardPile: UnoCard[];
  activeColor: UnoColor;
  turn: number;
  direction: 1 | -1;
  unoCalled: boolean[];
  winnerSeat: number | null;
  lastActionText: string;
  lastEvent?: UnoEventInfo;
}

export const UNO_COLORS: UnoColor[] = ['red', 'blue', 'green', 'yellow'];

export const UNO_COLOR_META: Record<
  UnoColor,
  { name: string; bg: string; border: string; ring: string; hex: string }
> = {
  red: {
    name: 'قرمز',
    bg: 'bg-rose-600',
    border: 'border-rose-300',
    ring: 'ring-rose-400',
    hex: '#e11d48',
  },
  blue: {
    name: 'آبی',
    bg: 'bg-sky-600',
    border: 'border-sky-300',
    ring: 'ring-sky-400',
    hex: '#0284c7',
  },
  green: {
    name: 'سبز',
    bg: 'bg-emerald-600',
    border: 'border-emerald-300',
    ring: 'ring-emerald-400',
    hex: '#059669',
  },
  yellow: {
    name: 'زرد',
    bg: 'bg-amber-500',
    border: 'border-amber-200',
    ring: 'ring-amber-300',
    hex: '#d97706',
  },
};

export function getUnoCardLabel(value: UnoValue): string {
  switch (value) {
    case 'skip':
      return 'رد نوبت';
    case 'reverse':
      return 'برعکس';
    case 'draw2':
      return '+۲';
    case 'wild':
      return 'تغییر رنگ';
    case 'wild4':
      return '+۴';
    default:
      return value;
  }
}

export function getUnoCardShort(value: UnoValue): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'wild':
      return '★';
    case 'wild4':
      return '+4';
    default:
      return value;
  }
}

export function createUnoDeck(rng: () => number = Math.random): UnoCard[] {
  const cards: UnoCard[] = [];
  let uid = 0;

  for (const color of UNO_COLORS) {
    cards.push({ id: `uno-${uid++}`, color, value: '0' });
    const numbers: UnoValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (const v of numbers) {
      cards.push({ id: `uno-${uid++}`, color, value: v });
      cards.push({ id: `uno-${uid++}`, color, value: v });
    }
    const actions: UnoValue[] = ['skip', 'reverse', 'draw2'];
    for (const v of actions) {
      cards.push({ id: `uno-${uid++}`, color, value: v });
      cards.push({ id: `uno-${uid++}`, color, value: v });
    }
  }

  for (let i = 0; i < 4; i++) {
    cards.push({ id: `uno-${uid++}`, color: 'wild', value: 'wild' });
    cards.push({ id: `uno-${uid++}`, color: 'wild', value: 'wild4' });
  }

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export function isUnoCardPlayable(
  card: UnoCard,
  topCard: UnoCard,
  activeColor: UnoColor
): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

function drawFromPool(
  deck: UnoCard[],
  discardPile: UnoCard[],
  count: number,
  rng: () => number = Math.random
): { drawn: UnoCard[]; nextDeck: UnoCard[]; nextDiscard: UnoCard[] } {
  const curDeck = [...deck];
  let curDiscard = [...discardPile];
  const drawn: UnoCard[] = [];

  for (let i = 0; i < count; i++) {
    if (curDeck.length === 0) {
      if (curDiscard.length <= 1) break;
      const top = curDiscard[curDiscard.length - 1];
      const recycled = curDiscard.slice(0, -1);
      for (let k = recycled.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [recycled[k], recycled[j]] = [recycled[j], recycled[k]];
      }
      curDeck.push(...recycled);
      curDiscard = [top];
    }
    const popped = curDeck.pop();
    if (popped) drawn.push(popped);
  }

  return { drawn, nextDeck: curDeck, nextDiscard: curDiscard };
}

export function createInitialUnoMatch(
  seatNames: string[],
  botSeats: boolean[],
  rng: () => number = Math.random
): UnoMatchState {
  const deck = createUnoDeck(rng);
  const n = Math.max(2, Math.min(4, seatNames.length));
  const hands: UnoCard[][] = Array.from({ length: n }, () => []);

  for (let c = 0; c < 7; c++) {
    for (let s = 0; s < n; s++) {
      const card = deck.pop();
      if (card) hands[s].push(card);
    }
  }

  // Pick a clean non-wild starter card for the discard pile
  let starterIdx = deck.findIndex((c) => c.color !== 'wild' && !['draw2', 'skip', 'reverse'].includes(c.value));
  if (starterIdx === -1) starterIdx = deck.length - 1;
  const [starter] = deck.splice(starterIdx, 1);
  const activeColor: UnoColor = starter.color === 'wild' ? UNO_COLORS[0] : starter.color;

  return {
    seatNames: seatNames.slice(0, n),
    botSeats: botSeats.slice(0, n),
    hands,
    deck,
    discardPile: [starter],
    activeColor,
    turn: 0,
    direction: 1,
    unoCalled: Array.from({ length: n }, () => false),
    winnerSeat: null,
    lastActionText: `بازی شروع شد! رنگ فعال: ${UNO_COLOR_META[activeColor].name} · نوبت ${seatNames[0]}`,
    lastEvent: {
      seq: 1,
      actorSeat: 0,
      type: 'start',
      label: `شروع با رنگ ${UNO_COLOR_META[activeColor].name}`,
      color: activeColor,
    },
  };
}

function advanceSeat(turn: number, direction: 1 | -1, total: number, steps = 1): number {
  return ((turn + direction * steps) % total + total) % total;
}

export function playUnoCard(
  state: UnoMatchState,
  seatIdx: number,
  cardId: string,
  chosenColor?: UnoColor,
  rng: () => number = Math.random
): { nextState: UnoMatchState; error?: string } {
  if (state.winnerSeat !== null) {
    return { nextState: state, error: 'بازی به پایان رسیده است.' };
  }
  if (seatIdx !== state.turn) {
    return { nextState: state, error: `الان نوبت ${state.seatNames[state.turn]} است.` };
  }

  const hand = state.hands[seatIdx];
  const cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) {
    return { nextState: state, error: 'کارت در دست شما نیست.' };
  }

  const card = hand[cardIdx];
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!isUnoCardPlayable(card, topCard, state.activeColor)) {
    return { nextState: state, error: 'این کارت با رنگ یا عدد رو شده هماهنگ نیست.' };
  }

  const nextHands = state.hands.map((h, idx) =>
    idx === seatIdx ? h.filter((c) => c.id !== cardId) : [...h]
  );
  const nextDiscard = [...state.discardPile, card];
  let nextDeck = [...state.deck];
  let finalDiscard = nextDiscard;
  let nextDirection = state.direction;
  const totalSeats = state.seatNames.length;
  const nextColor: UnoColor =
    card.color === 'wild' ? chosenColor || pickDominantUnoColor(nextHands[seatIdx]) : card.color;

  const nextUnoCalled = [...state.unoCalled];
  if (nextHands[seatIdx].length > 1) {
    nextUnoCalled[seatIdx] = false;
  } else if (nextHands[seatIdx].length === 1 && state.botSeats[seatIdx]) {
    nextUnoCalled[seatIdx] = true;
  }

  const nextSeq = (state.lastEvent?.seq || 0) + 1;

  // Victory check
  if (nextHands[seatIdx].length === 0) {
    return {
      nextState: {
        ...state,
        hands: nextHands,
        deck: nextDeck,
        discardPile: finalDiscard,
        activeColor: nextColor,
        unoCalled: nextUnoCalled,
        winnerSeat: seatIdx,
        lastActionText: `🎉 ${state.seatNames[seatIdx]} آخرین کارتش را بازی کرد و برنده شد!`,
        lastEvent: {
          seq: nextSeq,
          actorSeat: seatIdx,
          type: 'win',
          label: `${state.seatNames[seatIdx]} برنده شد!`,
          color: nextColor,
        },
      },
    };
  }

  let stepCount = 1;
  let effectMsg = `${state.seatNames[seatIdx]} کارت ${UNO_COLOR_META[nextColor].name} (${getUnoCardLabel(card.value)}) گذاشت.`;
  let eventType: UnoEventInfo['type'] = 'play';
  let eventLabel = `${UNO_COLOR_META[nextColor].name} ${getUnoCardLabel(card.value)}`;
  let victimSeatIdx: number | undefined;

  if (card.value === 'reverse') {
    eventType = 'reverse';
    eventLabel = 'برعکس ⇄ تغییر جهت!';
    if (totalSeats === 2) {
      stepCount = 2; // In 2-player UNO, Reverse acts like Skip
      effectMsg = `${state.seatNames[seatIdx]} برعکس زد و دوباره نوبت خودش است!`;
    } else {
      nextDirection = (state.direction * -1) as 1 | -1;
      effectMsg = `${state.seatNames[seatIdx]} جهت بازی را تغییر داد!`;
    }
  } else if (card.value === 'skip') {
    const skippedSeat = advanceSeat(seatIdx, nextDirection, totalSeats, 1);
    victimSeatIdx = skippedSeat;
    stepCount = 2;
    eventType = 'skip';
    eventLabel = `رد نوبت ⊘ (${state.seatNames[skippedSeat]} سوخت)`;
    effectMsg = `${state.seatNames[seatIdx]} نوبت ${state.seatNames[skippedSeat]} را سوزاند!`;
  } else if (card.value === 'draw2' || card.value === 'wild4') {
    const drawCount = card.value === 'wild4' ? 4 : 2;
    const victimSeat = advanceSeat(seatIdx, nextDirection, totalSeats, 1);
    victimSeatIdx = victimSeat;
    const drawRes = drawFromPool(nextDeck, finalDiscard, drawCount, rng);
    nextDeck = drawRes.nextDeck;
    finalDiscard = drawRes.nextDiscard;
    nextHands[victimSeat].push(...drawRes.drawn);
    nextUnoCalled[victimSeat] = false;
    stepCount = 2;
    eventType = card.value === 'wild4' ? 'wild4' : 'draw2';
    eventLabel =
      card.value === 'wild4'
        ? `+۴ و رنگ ${UNO_COLOR_META[nextColor].name} (${state.seatNames[victimSeat]} ۴ کارت کشید)`
        : `+۲ کارت (${state.seatNames[victimSeat]} جریمه شد)`;
    effectMsg =
      card.value === 'wild4'
        ? `${state.seatNames[seatIdx]} +۴ انداخت و رنگ را ${UNO_COLOR_META[nextColor].name} کرد! (${state.seatNames[victimSeat]} ۴ کارت کشید)`
        : `${state.seatNames[seatIdx]} +۲ گذاشت و ${state.seatNames[victimSeat]} ۲ کارت کشید!`;
  } else if (card.value === 'wild') {
    eventType = 'wild';
    eventLabel = `تغییر رنگ به ${UNO_COLOR_META[nextColor].name}`;
    effectMsg = `${state.seatNames[seatIdx]} رنگ را به ${UNO_COLOR_META[nextColor].name} تغییر داد.`;
  }

  const nextTurn = advanceSeat(seatIdx, nextDirection, totalSeats, stepCount);

  return {
    nextState: {
      ...state,
      hands: nextHands,
      deck: nextDeck,
      discardPile: finalDiscard,
      activeColor: nextColor,
      direction: nextDirection,
      turn: nextTurn,
      unoCalled: nextUnoCalled,
      lastActionText: effectMsg,
      lastEvent: {
        seq: nextSeq,
        actorSeat: seatIdx,
        victimSeat: victimSeatIdx,
        type: eventType,
        label: eventLabel,
        color: nextColor,
      },
    },
  };
}

export function drawUnoCard(
  state: UnoMatchState,
  seatIdx: number,
  rng: () => number = Math.random
): { nextState: UnoMatchState; drawnCard: UnoCard | null; autoPlayed: boolean; error?: string } {
  if (state.winnerSeat !== null) {
    return { nextState: state, drawnCard: null, autoPlayed: false, error: 'بازی تمام شده است.' };
  }
  if (seatIdx !== state.turn) {
    return {
      nextState: state,
      drawnCard: null,
      autoPlayed: false,
      error: `الان نوبت ${state.seatNames[state.turn]} است.`,
    };
  }

  const drawRes = drawFromPool(state.deck, state.discardPile, 1, rng);
  if (drawRes.drawn.length === 0) {
    const nextTurn = advanceSeat(seatIdx, state.direction, state.seatNames.length, 1);
    return {
      nextState: {
        ...state,
        turn: nextTurn,
        lastActionText: `کارت‌های دسته تمام شد؛ نوبت به ${state.seatNames[nextTurn]} رسید.`,
      },
      drawnCard: null,
      autoPlayed: false,
    };
  }

  const drawnCard = drawRes.drawn[0];
  const nextHands = state.hands.map((h, idx) =>
    idx === seatIdx ? [...h, drawnCard] : [...h]
  );
  const nextUnoCalled = [...state.unoCalled];
  nextUnoCalled[seatIdx] = false;

  const intermediateState: UnoMatchState = {
    ...state,
    hands: nextHands,
    deck: drawRes.nextDeck,
    discardPile: drawRes.nextDiscard,
    unoCalled: nextUnoCalled,
  };

  const topCard = intermediateState.discardPile[intermediateState.discardPile.length - 1];
  if (isUnoCardPlayable(drawnCard, topCard, intermediateState.activeColor)) {
    const chosenColor =
      drawnCard.color === 'wild' ? pickDominantUnoColor(nextHands[seatIdx]) : undefined;
    const played = playUnoCard(intermediateState, seatIdx, drawnCard.id, chosenColor, rng);
    return {
      nextState: {
        ...played.nextState,
        lastActionText: `${state.seatNames[seatIdx]} کارت کشید و همان را بازی کرد! (${played.nextState.lastActionText})`,
      },
      drawnCard,
      autoPlayed: true,
    };
  }

  const nextTurn = advanceSeat(seatIdx, state.direction, state.seatNames.length, 1);
  return {
    nextState: {
      ...intermediateState,
      turn: nextTurn,
      lastActionText: `${state.seatNames[seatIdx]} یک کارت کشید و نوبت به ${state.seatNames[nextTurn]} رسید.`,
      lastEvent: {
        seq: (state.lastEvent?.seq || 0) + 1,
        actorSeat: seatIdx,
        type: 'draw',
        label: `${state.seatNames[seatIdx]} ۱ کارت کشید`,
        color: state.activeColor,
      },
    },
    drawnCard,
    autoPlayed: false,
  };
}

export function pickDominantUnoColor(hand: UnoCard[]): UnoColor {
  const counts: Record<UnoColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) {
    if (c.color !== 'wild') counts[c.color] += 1;
  }
  return (UNO_COLORS.slice().sort((a, b) => counts[b] - counts[a]))[0];
}

export function chooseBotUnoMove(
  state: UnoMatchState,
  seatIdx: number
): { action: 'play'; cardId: string; chosenColor?: UnoColor } | { action: 'draw' } {
  const hand = state.hands[seatIdx] || [];
  const topCard = state.discardPile[state.discardPile.length - 1];
  const playable = hand.filter((c) => isUnoCardPlayable(c, topCard, state.activeColor));
  if (playable.length === 0) return { action: 'draw' };

  const nextSeat = advanceSeat(seatIdx, state.direction, state.seatNames.length, 1);
  const nextCount = (state.hands[nextSeat] || []).length;
  const colorCounts: Record<UnoColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) {
    if (c.color !== 'wild') colorCounts[c.color] += 1;
  }

  const scored = playable.map((card) => {
    let score = 0;
    if (card.color !== 'wild') {
      // Save wild cards when normal cards work; prefer colors we hold more of
      score += 40 + colorCounts[card.color] * 5;
      if (card.value === 'draw2' || card.value === 'skip') {
        score += nextCount <= 2 ? 45 : 15;
      } else if (card.value === 'reverse') {
        score += 12;
      } else {
        score += Number(card.value) || 0;
      }
    } else if (card.value === 'wild') {
      score += 18;
    } else if (card.value === 'wild4') {
      score += nextCount <= 2 ? 60 : 8;
    }
    return { card, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0].card;
  return {
    action: 'play',
    cardId: best.id,
    chosenColor: best.color === 'wild' ? pickDominantUnoColor(hand.filter((c) => c.id !== best.id)) : undefined,
  };
}

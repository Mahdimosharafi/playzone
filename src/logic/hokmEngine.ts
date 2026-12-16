export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';

export interface PlayingCard {
  id: string;
  suit: Suit;
  rank: number; // 2..14 (14 = Ace)
  label: string;
}

export interface TrickPlay {
  player: number; // 0 = Human, 1 = Bot Right, 2 = Partner Top, 3 = Bot Left
  card: PlayingCard;
}

export interface HokmMemory {
  playedCards: PlayingCard[];
  voidSuits?: Partial<Record<number, Suit[]>>;
}

export const SUIT_LABELS: Record<Suit, { name: string; symbol: string; color: string }> = {
  spades: { name: 'پیک', symbol: '♠', color: 'text-slate-900' },
  hearts: { name: 'دل', symbol: '♥', color: 'text-rose-600' },
  clubs: { name: 'گشنیز', symbol: '♣', color: 'text-slate-900' },
  diamonds: { name: 'خشت', symbol: '♦', color: 'text-rose-600' },
};

const RANK_LABELS: Record<number, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

export function createShuffledDeck(rng: () => number = Math.random): PlayingCard[] {
  const suits: Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];
  const deck: PlayingCard[] = [];
  for (const suit of suits) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        label: RANK_LABELS[rank],
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function sortHokmHand(hand: PlayingCard[]): PlayingCard[] {
  const suitOrder: Record<Suit, number> = { spades: 0, hearts: 1, clubs: 2, diamonds: 3 };
  return [...hand].sort((a, b) => suitOrder[a.suit] - suitOrder[b.suit] || b.rank - a.rank);
}

export function dealHokmHands(rng: () => number = Math.random): PlayingCard[][] {
  const deck = createShuffledDeck(rng);
  const hands: PlayingCard[][] = [[], [], [], []];
  for (let i = 0; i < 52; i++) {
    hands[i % 4].push(deck[i]);
  }
  return hands.map(sortHokmHand);
}

export function dealHokmTwoStage(rng: () => number = Math.random): {
  firstFive: PlayingCard[][];
  remainingEight: PlayingCard[][];
} {
  const deck = createShuffledDeck(rng);
  const firstFive: PlayingCard[][] = [[], [], [], []];
  const remainingEight: PlayingCard[][] = [[], [], [], []];
  for (let p = 0; p < 4; p++) {
    firstFive[p] = sortHokmHand(deck.slice(p * 5, p * 5 + 5));
  }
  for (let p = 0; p < 4; p++) {
    remainingEight[p] = deck.slice(20 + p * 8, 20 + p * 8 + 8);
  }
  return { firstFive, remainingEight };
}

export function getLegalHokmCards(hand: PlayingCard[], leadSuit: Suit | null): PlayingCard[] {
  if (!leadSuit) return hand;
  const matching = hand.filter((c) => c.suit === leadSuit);
  return matching.length > 0 ? matching : hand;
}

export function determineTrickWinner(plays: TrickPlay[], trumpSuit: Suit): number {
  if (plays.length === 0) return 0;
  const leadSuit = plays[0].card.suit;
  let winner = plays[0];

  for (let i = 1; i < plays.length; i++) {
    const current = plays[i];
    const wIsTrump = winner.card.suit === trumpSuit;
    const cIsTrump = current.card.suit === trumpSuit;

    if (cIsTrump && !wIsTrump) {
      winner = current;
    } else if (cIsTrump && wIsTrump) {
      if (current.card.rank > winner.card.rank) winner = current;
    } else if (!cIsTrump && !wIsTrump) {
      if (current.card.suit === leadSuit && current.card.rank > winner.card.rank) {
        winner = current;
      }
    }
  }

  return winner.player;
}

function isMasterCardInSuit(
  card: PlayingCard,
  myHand: PlayingCard[],
  playedCards: PlayingCard[]
): boolean {
  const playedIds = new Set(playedCards.map((c) => c.id));
  const myIds = new Set(myHand.map((c) => c.id));
  for (let r = 14; r > card.rank; r--) {
    const id = `${card.suit}-${r}`;
    if (!playedIds.has(id) && !myIds.has(id)) {
      return false;
    }
  }
  return true;
}

export function chooseBotHokmCard(
  hand: PlayingCard[],
  currentTrick: TrickPlay[],
  trumpSuit: Suit,
  memory?: HokmMemory
): PlayingCard {
  const leadSuit = currentTrick.length > 0 ? currentTrick[0].card.suit : null;
  const legal = getLegalHokmCards(hand, leadSuit);
  const played = memory?.playedCards || [];

  if (currentTrick.length === 0) {
    // 1. If bot holds strong trumps (4+ or master trump), draw opponent trumps
    const trumps = legal.filter((c) => c.suit === trumpSuit).sort((a, b) => b.rank - a.rank);
    const totalTrumpsPlayed = played.filter((c) => c.suit === trumpSuit).length;
    if (trumps.length >= 4 && totalTrumpsPlayed + trumps.length < 11) {
      return trumps[0];
    }

    // 2. Lead a guaranteed master card in a side suit (counting played cards!)
    const nonTrumpMasters = legal
      .filter((c) => c.suit !== trumpSuit && isMasterCardInSuit(c, hand, played))
      .sort((a, b) => b.rank - a.rank);
    if (nonTrumpMasters.length > 0) return nonTrumpMasters[0];

    // 3. Lead a singleton or short non-trump suit so bot can cut later!
    const nonTrumps = legal.filter((c) => c.suit !== trumpSuit);
    if (nonTrumps.length > 0) {
      const suitCounts = new Map<Suit, number>();
      for (const c of nonTrumps) {
        suitCounts.set(c.suit, (suitCounts.get(c.suit) || 0) + 1);
      }
      const sortedForLead = [...nonTrumps].sort((a, b) => {
        const ca = suitCounts.get(a.suit) || 9;
        const cb = suitCounts.get(b.suit) || 9;
        return ca - cb || a.rank - b.rank;
      });
      return sortedForLead[0];
    }

    return [...legal].sort((a, b) => b.rank - a.rank)[0];
  }

  const currentWinnerPlayer = determineTrickWinner(currentTrick, trumpSuit);
  const myIndex = (currentTrick[currentTrick.length - 1].player + 1) % 4;
  const partnerWinning = currentWinnerPlayer % 2 === myIndex % 2;
  const winningPlay = currentTrick.find((p) => p.player === currentWinnerPlayer)!;

  if (partnerWinning) {
    // Partner is winning: if 3rd seat and partner's card is weak (<= 11 and not trump), secure with master if needed
    const lastToAct = currentTrick.length === 3;
    if (
      !lastToAct &&
      winningPlay.card.suit === leadSuit &&
      winningPlay.card.rank < 12 &&
      !isMasterCardInSuit(winningPlay.card, hand, played)
    ) {
      const highLead = legal
        .filter((c) => c.suit === leadSuit && isMasterCardInSuit(c, hand, played))
        .sort((a, b) => a.rank - b.rank);
      if (highLead.length > 0) return highLead[0];
    }

    // Otherwise dump lowest non-trump card so we keep strong trumps & winners
    const nonTrumps = legal.filter((c) => c.suit !== trumpSuit);
    const pool = nonTrumps.length > 0 ? nonTrumps : legal;
    return [...pool].sort((a, b) => a.rank - b.rank)[0];
  }

  // Opponent is currently winning -> win as cheaply as possible
  const winningCards = legal.filter((card) => {
    const sim = [...currentTrick, { player: myIndex, card }];
    return determineTrickWinner(sim, trumpSuit) === myIndex;
  });

  if (winningCards.length > 0) {
    // Prefer winning without burning trump if a lead-suit winner exists
    const sameSuitWins = winningCards.filter((c) => c.suit === leadSuit);
    if (sameSuitWins.length > 0) {
      return sameSuitWins.sort((a, b) => a.rank - b.rank)[0];
    }
    // Cutting with trump: use lowest winning trump
    return winningCards.sort((a, b) => a.rank - b.rank)[0];
  }

  // Cannot win this trick: dump lowest card from longest weak non-trump suit
  const nonTrumps = legal.filter((c) => c.suit !== trumpSuit);
  const pool = nonTrumps.length > 0 ? nonTrumps : legal;
  return [...pool].sort((a, b) => a.rank - b.rank)[0];
}

export function getHokmBotReaction(
  seat: number,
  card: PlayingCard,
  trickBefore: TrickPlay[],
  trumpSuit: Suit
): string | null {
  const leadSuit = trickBefore.length > 0 ? trickBefore[0].card.suit : null;
  if (trickBefore.length === 0 && card.suit === trumpSuit) {
    return seat === 2 ? 'دارم حکم می‌کشم یار!' : 'حکم میاد رو میز!';
  }
  if (leadSuit && card.suit !== leadSuit && card.suit === trumpSuit) {
    return seat === 2 ? 'بریدم که نبرن!' : 'برش!';
  }
  if (card.rank === 14) {
    return seat === 2 ? 'تک رو گذاشتم!' : 'تک اومد!';
  }
  return null;
}

export function getNextHakemSeat(
  currentHakemSeat: number,
  winnerTeam: 'team0' | 'team1'
): number {
  const hakemTeam: 'team0' | 'team1' = currentHakemSeat % 2 === 0 ? 'team0' : 'team1';
  return winnerTeam === hakemTeam ? currentHakemSeat : (currentHakemSeat + 1) % 4;
}

export interface HokmHandScoreResult {
  winnerTeam: 'team0' | 'team1';
  pointsAwarded: 1 | 2 | 3;
  isKot: boolean;
  isHakemKot: boolean;
  nextTeam0Sets: number;
  nextTeam1Sets: number;
  nextHakemSeat: number;
  matchWinner: 'team0' | 'team1' | null;
}

export function resolveHokmHandScore(
  team0Tricks: number,
  team1Tricks: number,
  team0Sets: number,
  team1Sets: number,
  hakemSeat: number,
  targetSets: number = 7
): HokmHandScoreResult | null {
  if (team0Tricks < 7 && team1Tricks < 7) {
    return null;
  }

  const winnerTeam: 'team0' | 'team1' = team0Tricks >= 7 ? 'team0' : 'team1';
  const loserTricks = winnerTeam === 'team0' ? team1Tricks : team0Tricks;
  const isKot = loserTricks === 0;
  const hakemTeam: 'team0' | 'team1' = hakemSeat === 0 || hakemSeat === 2 ? 'team0' : 'team1';
  const isHakemKot = isKot && winnerTeam !== hakemTeam;
  const pointsAwarded: 1 | 2 | 3 = isHakemKot ? 3 : isKot ? 2 : 1;

  const nextTeam0Sets = team0Sets + (winnerTeam === 'team0' ? pointsAwarded : 0);
  const nextTeam1Sets = team1Sets + (winnerTeam === 'team1' ? pointsAwarded : 0);
  const nextHakemSeat = getNextHakemSeat(hakemSeat, winnerTeam);

  const matchWinner: 'team0' | 'team1' | null =
    nextTeam0Sets >= targetSets
      ? 'team0'
      : nextTeam1Sets >= targetSets
      ? 'team1'
      : null;

  return {
    winnerTeam,
    pointsAwarded,
    isKot,
    isHakemKot,
    nextTeam0Sets,
    nextTeam1Sets,
    nextHakemSeat,
    matchWinner,
  };
}


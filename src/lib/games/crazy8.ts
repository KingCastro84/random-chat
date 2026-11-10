import { other, pickOne, type GameEngine, type GameResult, type Rng, type Seat } from "./types";

/**
 * Crazy Eights for two. Match the top card's suit or rank; 8s are wild (you
 * name the suit). Can't play? Draw. First to empty their hand wins.
 * Hands are secret: view() only shows YOUR cards and the opponent's count.
 */
export type Suit = "S" | "H" | "D" | "C";
export const SUITS: Suit[] = ["S", "H", "D", "C"];
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const SUIT_GLYPH: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };

export type Card = string; // e.g. "8H", "10S", "AD"
export const rankOf = (c: Card) => c.slice(0, -1);
export const suitOf = (c: Card) => c.slice(-1) as Suit;

export type C8 = {
  hands: [Card[], Card[]];
  stock: Card[];
  discard: Card[];
  suit: Suit;
  turn: Seat;
  won: Seat | null;
  blocked: boolean;
  passes: number;
};
export type C8Action =
  | { type: "play"; card: Card; suit?: Suit }
  | { type: "draw" }
  | { type: "pass" };

function shuffle<T>(a: T[], rng: Rng): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export const isPlayable = (c: Card, s: Pick<C8, "discard" | "suit">) => {
  const top = s.discard[s.discard.length - 1];
  return rankOf(c) === "8" || suitOf(c) === s.suit || rankOf(c) === rankOf(top);
};

const playableCards = (s: C8, seat: Seat) => s.hands[seat].filter((c) => isPlayable(c, s));
const canDraw = (s: C8) => s.stock.length > 0 || s.discard.length > 1;

function result(s: C8): GameResult | null {
  if (s.won !== null) return { winner: s.won, reason: "emptied their hand" };
  if (s.blocked) {
    const [a, b] = [s.hands[0].length, s.hands[1].length];
    if (a === b) return { winner: null, reason: "blocked — level" };
    return { winner: a < b ? 0 : 1, reason: "blocked — fewer cards" };
  }
  return null;
}

export const crazy8: GameEngine<C8, C8Action> = {
  init(rng) {
    const deck = shuffle(RANKS.flatMap((r) => SUITS.map((su) => `${r}${su}`)), rng);
    const hands: [Card[], Card[]] = [deck.splice(0, 7), deck.splice(0, 7)];
    // the starter can't be an 8: tuck any 8s at the bottom
    const eights: Card[] = [];
    while (rankOf(deck[0]) === "8") eights.push(deck.shift()!);
    const starter = deck.shift()!;
    return { hands, stock: [...deck, ...eights], discard: [starter], suit: suitOf(starter), turn: 0, won: null, blocked: false, passes: 0 };
  },

  turn: (s) => (result(s) ? null : s.turn),

  apply(s, seat, a, rng) {
    if (result(s)) return { error: "the game is over" };
    if (seat !== s.turn) return { error: "not your turn" };
    const n: C8 = {
      ...s,
      hands: [s.hands[0].slice(), s.hands[1].slice()],
      stock: s.stock.slice(),
      discard: s.discard.slice(),
    };

    if (a?.type === "play") {
      if (!n.hands[seat].includes(a.card)) return { error: "you don't hold that card" };
      if (!isPlayable(a.card, s)) return { error: "that card doesn't match" };
      let suit = suitOf(a.card);
      if (rankOf(a.card) === "8") {
        if (!a.suit || !SUITS.includes(a.suit)) return { error: "name a suit for your 8" };
        suit = a.suit;
      }
      n.hands[seat].splice(n.hands[seat].indexOf(a.card), 1);
      n.discard.push(a.card);
      n.suit = suit;
      n.passes = 0;
      if (n.hands[seat].length === 0) { n.won = seat; return { state: n }; }
      n.turn = other(seat);
      return { state: n };
    }

    if (a?.type === "draw") {
      if (playableCards(s, seat).length > 0) return { error: "you have a card you can play" };
      if (n.stock.length === 0 && n.discard.length > 1) {
        const top = n.discard.pop()!;
        n.stock = shuffle(n.discard, rng);
        n.discard = [top];
      }
      if (n.stock.length === 0) return { error: "nothing left to draw — pass" };
      n.hands[seat].push(n.stock.shift()!);
      return { state: n };
    }

    if (a?.type === "pass") {
      if (playableCards(s, seat).length > 0) return { error: "you have a card you can play" };
      if (canDraw(s)) return { error: "draw a card first" };
      n.passes = s.passes + 1;
      if (n.passes >= 2) n.blocked = true;
      n.turn = other(seat);
      return { state: n };
    }
    return { error: "unknown action" };
  },

  result,

  view(s, seat) {
    return {
      hand: s.hands[seat],
      oppCount: s.hands[other(seat)].length,
      stockCount: s.stock.length,
      top: s.discard[s.discard.length - 1],
      suit: s.suit,
      turn: s.turn,
      won: s.won,
      blocked: s.blocked,
      canDraw: canDraw(s),
    };
  },

  bot(s, seat, rng) {
    if (result(s) || s.turn !== seat) return null;
    const ok = playableCards(s, seat);
    if (ok.length > 0) {
      const plain = ok.filter((c) => rankOf(c) !== "8");
      if (plain.length > 0) return { type: "play", card: pickOne(plain, rng) };
      const hand = s.hands[seat].filter((c) => rankOf(c) !== "8");
      const count: Record<string, number> = { S: 0, H: 0, D: 0, C: 0 };
      hand.forEach((c) => count[suitOf(c)]++);
      const best = (Object.keys(count) as Suit[]).sort((a, b) => count[b] - count[a])[0];
      return { type: "play", card: ok[0], suit: best };
    }
    return canDraw(s) ? { type: "draw" } : { type: "pass" };
  },
};

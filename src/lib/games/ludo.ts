import { other, pickOne, type GameEngine, type GameResult, type Seat } from "./types";

/**
 * Two-player Ludo, four tokens each.
 *  position 0        = in the yard
 *  positions 1..51   = on the outer track (51 squares from your start)
 *  positions 52..56  = your private home column
 *  position 57       = home (finished)
 * Leave the yard with a 6. Roll again on a 6 or a capture (three 6s in a row
 * forfeits the move). Land exactly on 57 to finish. Capture by landing on a
 * single opposing token on a non-safe square.
 */
export type Ludo = {
  pos: [number[], number[]];
  turn: Seat;
  dice: number | null;
  sixes: number;
  won: Seat | null;
  note: string | null;
};
export type LudoAction = { type: "roll" } | { type: "move"; token: number };

export const HOME = 57;
export const START_IDX = [1, 27];
export const SAFE = new Set([1, 9, 14, 22, 27, 35, 40, 48]);

/** the 52 outer squares, clockwise, as [col,row] on a 15×15 grid */
export const PATH: [number, number][] = (() => {
  const p: [number, number][] = [[0, 6]];
  for (let c = 1; c <= 5; c++) p.push([c, 6]);
  for (let r = 5; r >= 0; r--) p.push([6, r]);
  p.push([7, 0]);
  for (let r = 0; r <= 5; r++) p.push([8, r]);
  for (let c = 9; c <= 14; c++) p.push([c, 6]);
  p.push([14, 7]);
  for (let c = 14; c >= 9; c--) p.push([c, 8]);
  for (let r = 9; r <= 14; r++) p.push([8, r]);
  p.push([7, 14]);
  for (let r = 14; r >= 9; r--) p.push([6, r]);
  for (let c = 5; c >= 0; c--) p.push([c, 8]);
  p.push([0, 7]);
  return p;
})();

export const absIdx = (seat: Seat, p: number) => (START_IDX[seat] + p - 1) % 52;

const YARD: [number, number][][] = [
  [[2, 2], [4, 2], [2, 4], [4, 4]],
  [[11, 11], [13, 11], [11, 13], [13, 13]],
];

/** centre of a token in grid units (cells are 1×1) */
export function ludoCoord(seat: Seat, p: number, token: number): { x: number; y: number } {
  if (p === 0) return { x: YARD[seat][token][0] + 0.5, y: YARD[seat][token][1] + 0.5 };
  if (p <= 51) {
    const [c, r] = PATH[absIdx(seat, p)];
    return { x: c + 0.5, y: r + 0.5 };
  }
  if (p < HOME) {
    const step = p - 52; // 0..4
    return { x: (seat === 0 ? 1 + step : 13 - step) + 0.5, y: 7.5 };
  }
  return { x: seat === 0 ? 6.5 : 8.5, y: 7.5 };
}

/** tokens that can move with the current dice */
export function movable(s: Ludo, seat: Seat = s.turn): number[] {
  if (s.dice === null) return [];
  const out: number[] = [];
  s.pos[seat].forEach((p, i) => {
    if (p === 0) { if (s.dice === 6) out.push(i); }
    else if (p < HOME && p + s.dice! <= HOME) out.push(i);
  });
  return out;
}

const clone = (s: Ludo): Ludo => ({ ...s, pos: [s.pos[0].slice(), s.pos[1].slice()] });

function result(s: Ludo): GameResult | null {
  return s.won === null ? null : { winner: s.won, reason: "all four tokens home" };
}

export const ludo: GameEngine<Ludo, LudoAction> = {
  init: () => ({ pos: [[0, 0, 0, 0], [0, 0, 0, 0]], turn: 0, dice: null, sixes: 0, won: null, note: null }),
  turn: (s) => (s.won !== null ? null : s.turn),

  apply(s, seat, a, rng) {
    if (s.won !== null) return { error: "the game is over" };
    if (seat !== s.turn) return { error: "not your turn" };
    const n = clone(s);
    n.note = null;

    if (a?.type === "roll") {
      if (s.dice !== null) return { error: "move a token first" };
      const d = 1 + Math.floor(rng() * 6);
      n.sixes = d === 6 ? s.sixes + 1 : 0;
      if (d === 6 && n.sixes >= 3) {
        n.note = `rolled a third 6 — turn lost`;
        n.turn = other(seat); n.sixes = 0; n.dice = null;
        return { state: n };
      }
      n.dice = d;
      if (movable(n).length === 0) {
        n.note = `rolled ${d} — no move`;
        n.turn = other(seat); n.dice = null; n.sixes = 0;
      }
      return { state: n };
    }

    if (a?.type === "move") {
      if (s.dice === null) return { error: "roll first" };
      const t = Number(a.token);
      if (!movable(s).includes(t)) return { error: "that token can't move" };
      const d = s.dice;
      const from = n.pos[seat][t];
      const to = from === 0 ? 1 : from + d;
      n.pos[seat][t] = to;

      let captured = false;
      if (to >= 1 && to <= 51) {
        const here = absIdx(seat, to);
        if (!SAFE.has(here)) {
          const opp = other(seat);
          n.pos[opp].forEach((q, i) => {
            if (q >= 1 && q <= 51 && absIdx(opp, q) === here) { n.pos[opp][i] = 0; captured = true; }
          });
        }
      }
      if (n.pos[seat].every((p) => p === HOME)) { n.won = seat; n.dice = null; return { state: n }; }

      const again = d === 6 || captured;
      n.dice = null;
      if (again) {
        n.note = captured ? "captured! roll again" : "a six — roll again";
        if (!(d === 6)) n.sixes = 0;
      } else {
        n.turn = other(seat); n.sixes = 0;
      }
      return { state: n };
    }
    return { error: "unknown action" };
  },

  result,
  view: (s) => s,

  bot(s, seat, rng) {
    if (s.won !== null || s.turn !== seat) return null;
    if (s.dice === null) return { type: "roll" };
    const opts = movable(s, seat);
    if (opts.length === 0) return null;
    const opp = other(seat);
    const scored = opts.map((t) => {
      const from = s.pos[seat][t];
      const to = from === 0 ? 1 : from + s.dice!;
      let score = to + rng();
      if (to === HOME) score += 100;
      if (from === 0) score += 30;
      if (to <= 51 && !SAFE.has(absIdx(seat, to))) {
        const hit = s.pos[opp].some((q) => q >= 1 && q <= 51 && absIdx(opp, q) === absIdx(seat, to));
        if (hit) score += 60;
      }
      if (to <= 51 && SAFE.has(absIdx(seat, to))) score += 8;
      return { t, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return { type: "move", token: scored[0].t };
  },
};

export { pickOne };

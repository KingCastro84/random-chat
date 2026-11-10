import { other, pickOne, type GameEngine, type GameResult, type Seat } from "./types";

/* Board: 64 squares, index 0 = a8 … 63 = h1. White (seat 0) = UPPERCASE. */
export type Chess = {
  board: string[];
  turn: Seat;
  castling: string; // subset of "KQkq"
  ep: number; // en-passant target square, or -1
  half: number; // half-move clock (50-move rule)
  full: number;
  last: { from: number; to: number } | null;
};
export type ChessMove = { from: number; to: number; promo?: "q" | "r" | "b" | "n" };

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const BD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const RD = [[-1, 0], [1, 0], [0, -1], [0, 1]];

const colorOf = (p: string): Seat | -1 => (p === "" ? -1 : p === p.toUpperCase() ? 0 : 1);

export const sqName = (sq: number) => "abcdefgh"[sq & 7] + (8 - (sq >> 3));
const sqFromName = (n: string) => (8 - Number(n[1])) * 8 + (n.charCodeAt(0) - 97);

export function fromFen(fen: string): Chess {
  const [placement, side, cast, ep, half, full] = fen.split(" ");
  const board: string[] = [];
  for (const ch of placement) {
    if (ch === "/") continue;
    if (/\d/.test(ch)) for (let i = 0; i < Number(ch); i++) board.push("");
    else board.push(ch);
  }
  return {
    board,
    turn: side === "w" ? 0 : 1,
    castling: !cast || cast === "-" ? "" : cast,
    ep: !ep || ep === "-" ? -1 : sqFromName(ep),
    half: Number(half ?? 0),
    full: Number(full ?? 1),
    last: null,
  };
}

/** is `sq` attacked by any piece of colour `by`? */
export function attacked(board: string[], sq: number, by: Seat): boolean {
  const r = sq >> 3;
  const f = sq & 7;
  const inb = (rr: number, ff: number) => rr >= 0 && rr < 8 && ff >= 0 && ff < 8;

  const pr = by === 0 ? r + 1 : r - 1;
  const pawn = by === 0 ? "P" : "p";
  for (const df of [-1, 1]) if (inb(pr, f + df) && board[pr * 8 + f + df] === pawn) return true;

  const knight = by === 0 ? "N" : "n";
  for (const [dr, df] of KN) if (inb(r + dr, f + df) && board[(r + dr) * 8 + f + df] === knight) return true;

  const king = by === 0 ? "K" : "k";
  for (const [dr, df] of KG) if (inb(r + dr, f + df) && board[(r + dr) * 8 + f + df] === king) return true;

  const bishop = by === 0 ? "B" : "b";
  const rook = by === 0 ? "R" : "r";
  const queen = by === 0 ? "Q" : "q";
  for (const [dr, df] of BD) {
    let rr = r + dr, ff = f + df;
    while (inb(rr, ff)) {
      const p = board[rr * 8 + ff];
      if (p) { if (p === bishop || p === queen) return true; break; }
      rr += dr; ff += df;
    }
  }
  for (const [dr, df] of RD) {
    let rr = r + dr, ff = f + df;
    while (inb(rr, ff)) {
      const p = board[rr * 8 + ff];
      if (p) { if (p === rook || p === queen) return true; break; }
      rr += dr; ff += df;
    }
  }
  return false;
}

function pseudoMoves(s: Chess): ChessMove[] {
  const out: ChessMove[] = [];
  const me = s.turn;
  const opp = other(me);
  const inb = (rr: number, ff: number) => rr >= 0 && rr < 8 && ff >= 0 && ff < 8;
  const ksq = s.board.indexOf(me === 0 ? "K" : "k");
  const inCheck = ksq >= 0 && attacked(s.board, ksq, opp);

  for (let sq = 0; sq < 64; sq++) {
    const p = s.board[sq];
    if (!p || colorOf(p) !== me) continue;
    const t = p.toLowerCase();
    const r = sq >> 3;
    const f = sq & 7;

    if (t === "p") {
      const dir = me === 0 ? -1 : 1;
      const startRank = me === 0 ? 6 : 1;
      const promoRank = me === 0 ? 0 : 7;
      const r1 = r + dir;
      const push = (to: number) => {
        if (to >> 3 === promoRank) for (const pr of ["q", "r", "b", "n"] as const) out.push({ from: sq, to, promo: pr });
        else out.push({ from: sq, to });
      };
      if (inb(r1, f)) {
        const one = r1 * 8 + f;
        if (!s.board[one]) {
          push(one);
          const two = (r + 2 * dir) * 8 + f;
          if (r === startRank && !s.board[two]) out.push({ from: sq, to: two });
        }
        for (const df of [-1, 1]) {
          if (!inb(r1, f + df)) continue;
          const to = r1 * 8 + f + df;
          const tp = s.board[to];
          if ((tp && colorOf(tp) === opp) || to === s.ep) push(to);
        }
      }
    } else if (t === "n" || t === "k") {
      for (const [dr, df] of t === "n" ? KN : KG) {
        if (!inb(r + dr, f + df)) continue;
        const to = (r + dr) * 8 + f + df;
        if (colorOf(s.board[to]) !== me) out.push({ from: sq, to });
      }
      if (t === "k" && !inCheck) {
        const home = me === 0 ? 60 : 4;
        if (sq === home) {
          const rookCh = me === 0 ? "R" : "r";
          const ks = me === 0 ? "K" : "k";
          const qs = me === 0 ? "Q" : "q";
          if (
            s.castling.includes(ks) &&
            !s.board[home + 1] && !s.board[home + 2] &&
            s.board[home + 3] === rookCh &&
            !attacked(s.board, home + 1, opp) && !attacked(s.board, home + 2, opp)
          ) out.push({ from: sq, to: home + 2 });
          if (
            s.castling.includes(qs) &&
            !s.board[home - 1] && !s.board[home - 2] && !s.board[home - 3] &&
            s.board[home - 4] === rookCh &&
            !attacked(s.board, home - 1, opp) && !attacked(s.board, home - 2, opp)
          ) out.push({ from: sq, to: home - 2 });
        }
      }
    } else {
      const dirs = t === "b" ? BD : t === "r" ? RD : [...BD, ...RD];
      for (const [dr, df] of dirs) {
        let rr = r + dr, ff = f + df;
        while (inb(rr, ff)) {
          const to = rr * 8 + ff;
          const tp = s.board[to];
          if (!tp) out.push({ from: sq, to });
          else { if (colorOf(tp) !== me) out.push({ from: sq, to }); break; }
          rr += dr; ff += df;
        }
      }
    }
  }
  return out;
}

export function makeMove(s: Chess, m: ChessMove): Chess {
  const board = s.board.slice();
  const piece = board[m.from];
  const me = s.turn;
  const isPawn = piece.toLowerCase() === "p";
  let castling = s.castling;
  let ep = -1;
  let half = s.half + 1;
  if (isPawn || board[m.to]) half = 0;

  if (isPawn && m.to === s.ep && !board[m.to]) board[m.to + (me === 0 ? 8 : -8)] = ""; // en passant
  if (isPawn && Math.abs(m.to - m.from) === 16) ep = (m.from + m.to) / 2;

  board[m.to] = m.promo ? (me === 0 ? m.promo.toUpperCase() : m.promo) : piece;
  board[m.from] = "";

  if (piece.toLowerCase() === "k" && Math.abs(m.to - m.from) === 2) {
    if (m.to > m.from) { board[m.from + 1] = board[m.from + 3]; board[m.from + 3] = ""; }
    else { board[m.from - 1] = board[m.from - 4]; board[m.from - 4] = ""; }
  }

  const strip = (chars: string) => { for (const c of chars) castling = castling.replace(c, ""); };
  if (piece === "K") strip("KQ");
  if (piece === "k") strip("kq");
  for (const sq of [m.from, m.to]) {
    if (sq === 0) strip("q");
    if (sq === 7) strip("k");
    if (sq === 56) strip("Q");
    if (sq === 63) strip("K");
  }

  return {
    board, turn: other(me), castling, ep, half,
    full: s.full + (me === 1 ? 1 : 0),
    last: { from: m.from, to: m.to },
  };
}

export function legalMoves(s: Chess): ChessMove[] {
  const me = s.turn;
  const king = me === 0 ? "K" : "k";
  return pseudoMoves(s).filter((m) => {
    const ns = makeMove(s, m);
    const ksq = ns.board.indexOf(king);
    return ksq >= 0 && !attacked(ns.board, ksq, other(me));
  });
}

export function inCheck(s: Chess): boolean {
  const ksq = s.board.indexOf(s.turn === 0 ? "K" : "k");
  return ksq >= 0 && attacked(s.board, ksq, other(s.turn));
}

function insufficient(s: Chess): boolean {
  const rest = s.board.filter((p) => p && p.toLowerCase() !== "k").map((p) => p.toLowerCase());
  if (rest.length === 0) return true;
  return rest.length === 1 && (rest[0] === "b" || rest[0] === "n");
}

export function chessResult(s: Chess): GameResult | null {
  if (legalMoves(s).length === 0) {
    return inCheck(s)
      ? { winner: other(s.turn), reason: "checkmate" }
      : { winner: null, reason: "stalemate" };
  }
  if (insufficient(s)) return { winner: null, reason: "insufficient material" };
  if (s.half >= 100) return { winner: null, reason: "50-move rule" };
  return null;
}

export function perft(s: Chess, depth: number): number {
  if (depth === 0) return 1;
  const moves = legalMoves(s);
  if (depth === 1) return moves.length;
  let n = 0;
  for (const m of moves) n += perft(makeMove(s, m), depth - 1);
  return n;
}

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const chess: GameEngine<Chess, ChessMove> = {
  init: () => fromFen(START_FEN),
  turn: (s) => (chessResult(s) ? null : s.turn),
  apply(s, seat, a) {
    if (chessResult(s)) return { error: "the game is over" };
    if (seat !== s.turn) return { error: "not your turn" };
    const from = Number(a?.from);
    const to = Number(a?.to);
    const legal = legalMoves(s).filter((m) => m.from === from && m.to === to);
    if (legal.length === 0) return { error: "that move isn't legal" };
    const mv = legal.length > 1 ? legal.find((m) => m.promo === (a.promo ?? "q")) : legal[0];
    if (!mv) return { error: "pick a piece to promote to" };
    return { state: makeMove(s, mv) };
  },
  result: chessResult,
  view: (s) => s,
  bot(s, _seat, rng) {
    const moves = legalMoves(s);
    if (moves.length === 0) return null;
    let best: ChessMove[] = [];
    let bestScore = -Infinity;
    for (const m of moves) {
      const cap = s.board[m.to] ? VAL[s.board[m.to].toLowerCase()] : m.to === s.ep && s.board[m.from].toLowerCase() === "p" ? 1 : 0;
      let score = cap * 10 + (m.promo === "q" ? 80 : 0) + rng();
      const ns = makeMove(s, m);
      if (inCheck(ns)) {
        score += 4;
        if (legalMoves(ns).length === 0) score += 1000; // checkmate
      }
      // don't walk a valuable piece into an attacked square for free
      if (attacked(ns.board, m.to, other(s.turn)) && VAL[s.board[m.from].toLowerCase()] > cap) {
        score -= VAL[s.board[m.from].toLowerCase()] * 6;
      }
      if (score > bestScore + 1e-9) { bestScore = score; best = [m]; }
      else if (Math.abs(score - bestScore) <= 1e-9) best.push(m);
    }
    return pickOne(best, rng);
  },
};

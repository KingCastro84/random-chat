import { other, pickOne, type GameEngine, type GameResult, type Seat } from "./types";

export type TTT = { board: (Seat | null)[]; turn: Seat };
export type TTTAction = { cell: number };

export const TTT_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export function tttWinLine(b: (Seat | null)[]): number[] | null {
  for (const l of TTT_LINES) {
    const [a, c, d] = l;
    if (b[a] !== null && b[a] === b[c] && b[a] === b[d]) return l;
  }
  return null;
}

function result(s: TTT): GameResult | null {
  const line = tttWinLine(s.board);
  if (line) return { winner: s.board[line[0]] as Seat, reason: "three in a row" };
  if (s.board.every((c) => c !== null)) return { winner: null, reason: "board full" };
  return null;
}

export const tictactoe: GameEngine<TTT, TTTAction> = {
  init: () => ({ board: Array(9).fill(null), turn: 0 }),
  turn: (s) => (result(s) ? null : s.turn),
  apply(s, seat, a) {
    if (result(s)) return { error: "the game is over" };
    if (seat !== s.turn) return { error: "not your turn" };
    const c = Number(a?.cell);
    if (!Number.isInteger(c) || c < 0 || c > 8) return { error: "pick a square" };
    if (s.board[c] !== null) return { error: "that square is taken" };
    const board = s.board.slice();
    board[c] = seat;
    return { state: { board, turn: other(seat) } };
  },
  result,
  view: (s) => s,
  bot(s, seat, rng) {
    const empty = s.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    if (empty.length === 0) return null;
    const wins = (who: Seat) =>
      empty.find((i) => {
        const b = s.board.slice();
        b[i] = who;
        return tttWinLine(b) !== null;
      });
    const w = wins(seat);
    if (w !== undefined) return { cell: w };
    const blk = wins(other(seat));
    if (blk !== undefined) return { cell: blk };
    if (empty.includes(4)) return { cell: 4 };
    const corners = empty.filter((i) => [0, 2, 6, 8].includes(i));
    return { cell: pickOne(corners.length ? corners : empty, rng) };
  },
};

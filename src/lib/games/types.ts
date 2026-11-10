export type GameType = "tictactoe" | "chess" | "ludo" | "tag" | "crazy8";
export type Seat = 0 | 1;
export type Rng = () => number;
export type GameResult = { winner: Seat | null; reason: string };
export type ApplyOutcome<S> = { state: S } | { error: string };

/**
 * A game is a pure state machine. The server owns the state and the dice;
 * clients only ever send an "action" and get back a (possibly redacted) view.
 */
export interface GameEngine<S = any, A = any> {
  init(rng: Rng): S;
  /** whose action is next; null once the game is over */
  turn(s: S): Seat | null;
  apply(s: S, seat: Seat, action: A, rng: Rng): ApplyOutcome<S>;
  result(s: S): GameResult | null;
  /** what this seat is allowed to see (hides the other player's cards, etc.) */
  view(s: S, seat: Seat): any;
  /** an action for a resident bot, or null if it has none */
  bot(s: S, seat: Seat, rng: Rng): A | null;
}

export const GAME_INFO: Record<GameType, { label: string; blurb: string; icon: string }> = {
  tictactoe: { label: "tic-tac-toe", blurb: "three in a row. quick.", icon: "✕○" },
  chess: { label: "chess", blurb: "the full game, every rule", icon: "♞" },
  ludo: { label: "ludo", blurb: "roll, race, send them home", icon: "⚄" },
  tag: { label: "tag", blurb: "chase on a grid. first to 3 tags", icon: "↯" },
  crazy8: { label: "crazy eights", blurb: "match the suit or rank. 8s are wild", icon: "♠" },
};

export const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

export function pickOne<T>(arr: T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length)];
}

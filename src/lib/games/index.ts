import type { GameEngine, GameType } from "./types";
import { tictactoe } from "./tictactoe";
import { chess } from "./chess";
import { ludo } from "./ludo";
import { tag } from "./tag";
import { crazy8 } from "./crazy8";

export const ENGINES: Record<GameType, GameEngine> = { tictactoe, chess, ludo, tag, crazy8 };
export const isGameType = (v: unknown): v is GameType =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(ENGINES, v);
export { GAME_INFO } from "./types";
export type { GameType, Seat, GameResult } from "./types";

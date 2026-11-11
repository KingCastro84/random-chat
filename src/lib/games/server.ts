import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { games } from "@/db/schema";
import { ENGINES, isGameType } from "./index";
import type { GameType, Seat } from "./types";
import type { GameView } from "@/types";

type GameRow = typeof games.$inferSelect;

/** server-side randomness for dice and shuffles — clients never see it coming */
const rng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

const LIVE = ["invited", "active", "finished"];

export async function currentGame(matchId: number): Promise<GameRow | null> {
  const [g] = await db
    .select()
    .from(games)
    .where(eq(games.matchId, matchId))
    .orderBy(desc(games.id))
    .limit(1);
  return g && LIVE.includes(g.status) ? g : null;
}

export function toView(g: GameRow, uid: number): GameView {
  const mySeat: Seat = uid === g.p0 ? 0 : 1;
  const engine = ENGINES[g.type as GameType];
  const state = JSON.parse(g.state);
  return {
    id: g.id,
    type: g.type as GameType,
    status: g.status as GameView["status"],
    mySeat,
    iInvited: uid === g.p0,
    turnSeat: g.status === "active" ? engine.turn(state) : null,
    state: engine.view(state, mySeat),
    result:
      g.status === "finished"
        ? {
            winnerSeat: g.winnerId === null ? null : g.winnerId === g.p0 ? 0 : 1,
            reason: g.result ?? "",
          }
        : null,
  };
}

export async function loadGameView(matchId: number, uid: number): Promise<GameView | null> {
  const g = await currentGame(matchId);
  return g ? toView(g, uid) : null;
}

type Outcome = { ok: true; game: GameView | null } | { ok: false; error: string; status: number };
const fail = (error: string, status = 400): Outcome => ({ ok: false, error, status });

async function persist(g: GameRow, state: unknown): Promise<GameRow> {
  const engine = ENGINES[g.type as GameType];
  const res = engine.result(state);
  const patch = {
    state: JSON.stringify(state),
    updatedAt: new Date(),
    ...(res
      ? {
          status: "finished",
          winnerId: res.winner === null ? null : res.winner === 0 ? g.p0 : g.p1,
          result: res.reason,
        }
      : {}),
  };
  await db.update(games).set(patch).where(eq(games.id, g.id));
  return { ...g, ...patch } as GameRow;
}

/** let a resident play its turns (a dice game can chain several) */
async function runBot(g: GameRow, botId: number): Promise<GameRow> {
  const engine = ENGINES[g.type as GameType];
  const botSeat: Seat = g.p0 === botId ? 0 : 1;
  let state = JSON.parse(g.state);
  let cur = g;
  for (let i = 0; i < 300 && cur.status === "active"; i++) {
    if (engine.turn(state) !== botSeat) break;
    const action = engine.bot(state, botSeat, rng);
    if (action === null) break;
    const out = engine.apply(state, botSeat, action, rng);
    if ("error" in out) break;
    state = out.state;
    cur = await persist(cur, state);
  }
  return cur;
}

export async function gameAction(
  matchId: number,
  uid: number,
  partnerId: number,
  partnerIsBot: boolean,
  body: any,
): Promise<Outcome> {
  const action = body?.action;
  let g = await currentGame(matchId);

  if (action === "invite") {
    if (!isGameType(body.type)) return fail("pick a game");
    if (g && (g.status === "invited" || g.status === "active")) return fail("a game is already on the table", 409);
    if (g) await db.update(games).set({ status: "closed" }).where(eq(games.id, g.id));
    const engine = ENGINES[body.type];
    const [row] = await db
      .insert(games)
      .values({
        matchId,
        type: body.type,
        status: partnerIsBot ? "active" : "invited",
        p0: uid,
        p1: partnerId,
        state: JSON.stringify(engine.init(rng)),
      })
      .returning();
    const after = partnerIsBot ? await runBot(row, partnerId) : row;
    return { ok: true, game: toView(after, uid) };
  }

  if (!g) return fail("there's no game", 404);
  if (g.p0 !== uid && g.p1 !== uid) return fail("not your game", 403);
  const seat: Seat = uid === g.p0 ? 0 : 1;

  switch (action) {
    case "accept": {
      if (g.status !== "invited" || uid !== g.p1) return fail("nothing to accept");
      await db.update(games).set({ status: "active", updatedAt: new Date() }).where(eq(games.id, g.id));
      g = { ...g, status: "active" };
      break;
    }
    case "decline":
    case "cancel": {
      if (g.status !== "invited") return fail("nothing to decline");
      if (action === "decline" && uid !== g.p1) return fail("only the invited player can decline");
      if (action === "cancel" && uid !== g.p0) return fail("only the inviter can cancel");
      await db.update(games).set({ status: "declined", updatedAt: new Date() }).where(eq(games.id, g.id));
      return { ok: true, game: null };
    }
    case "close": {
      if (g.status !== "finished") return fail("the game isn't over");
      await db.update(games).set({ status: "closed" }).where(eq(games.id, g.id));
      return { ok: true, game: null };
    }
    case "resign": {
      if (g.status !== "active") return fail("the game isn't running");
      const patch = {
        status: "finished",
        winnerId: seat === 0 ? g.p1 : g.p0,
        result: "resigned",
        updatedAt: new Date(),
      };
      await db.update(games).set(patch).where(eq(games.id, g.id));
      g = { ...g, ...patch } as GameRow;
      break;
    }
    case "move": {
      if (g.status !== "active") return fail("the game isn't running");
      const engine = ENGINES[g.type as GameType];
      const out = engine.apply(JSON.parse(g.state), seat, body.move, rng);
      if ("error" in out) return fail(out.error);
      g = await persist(g, out.state);
      if (partnerIsBot) g = await runBot(g, partnerId);
      break;
    }
    default:
      return fail("unknown action");
  }
  return { ok: true, game: toView(g, uid) };
}

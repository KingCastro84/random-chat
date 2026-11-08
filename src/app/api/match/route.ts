import { NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, matches, matchQueue, messages } from "@/db/schema";
import { botOpeners, randomBot } from "@/lib/bots";
import { bucketKm, distanceKm, isPref, parseCoords, type MatchPref } from "@/lib/geo";
import { pickHuman, type Waiting } from "@/lib/matching";

export const dynamic = "force-dynamic";

/** how long someone waits for a fitting human before a resident picks up */
const BOT_AFTER_MS: Record<MatchPref, number> = {
  anyone: 12_000,
  near: 20_000, // stricter wishes get a little longer to find a real person
  far: 20_000,
};

/** a waiting person counts as "still here" if their browser polled this recently */
const FRESH_MS = 8_000;

type MatchRow = {
  id: number;
  userA: number;
  userB: number;
  status: string;
  createdAt: Date;
  endedAt: Date | null;
};

type QueueRow = {
  userId: number;
  since: Date;
  pref?: string | null;
  lat?: number | null;
  lng?: number | null;
  seenAt?: Date | null;
};

function toWaiting(r: QueueRow): Waiting {
  const c = parseCoords(r.lat, r.lng);
  return {
    userId: r.userId,
    since: new Date(r.since),
    pref: isPref(r.pref) ? r.pref : "anyone",
    lat: c?.lat ?? null,
    lng: c?.lng ?? null,
  };
}

async function findActive(uid: number): Promise<MatchRow | undefined> {
  const [row] = await db
    .select()
    .from(matches)
    .where(sql`("userA" = ${uid} OR "userB" = ${uid}) AND status = 'active'`)
    .limit(1);
  return row;
}

async function matchPayload(m: MatchRow, me: number, fallback = false) {
  const partnerId = m.userA === me ? m.userB : m.userA;
  const [[partner], [meRow]] = await Promise.all([
    db.select().from(users).where(eq(users.id, partnerId)).limit(1),
    db.select().from(users).where(eq(users.id, me)).limit(1),
  ]);

  // Only a coarse, bucketed distance ever leaves the server — never coordinates.
  // Residents (bots) have no location, so no distance is claimed for them.
  const km = partner.isBot
    ? null
    : distanceKm(parseCoords(meRow?.lat, meRow?.lng), parseCoords(partner.lat, partner.lng));

  return {
    id: m.id,
    createdAt: m.createdAt,
    fallback,
    partner: {
      id: partner.id,
      handle: partner.handle,
      displayName: partner.displayName,
      bio: partner.bio,
      color: partner.color,
      isBot: partner.isBot,
      distanceKm: km === null ? null : bucketKm(km),
    },
  };
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Look for another waiting human whose wishes AND distance fit ours.
 * Returns the new match, or null if nobody suitable is waiting.
 */
async function tryHumanMatch(uid: number): Promise<MatchRow | null> {
  const [mine] = await db
    .select()
    .from(matchQueue)
    .where(eq(matchQueue.userId, uid))
    .limit(1);
  if (!mine) return null;

  const everyone: QueueRow[] = await db
    .select()
    .from(matchQueue)
    .orderBy(asc(matchQueue.since));

  const cutoff = Date.now() - FRESH_MS;
  const pool = everyone
    .filter((r) => r.userId !== uid)
    .filter((r) => new Date(r.seenAt ?? r.since).getTime() >= cutoff)
    .map(toWaiting);

  const best = pickHuman(toWaiting(mine), pool);
  if (!best) return null;

  // make sure neither of us was grabbed by someone else a moment ago
  const [[stillMine], [stillTheirs]] = await Promise.all([
    db.select().from(matchQueue).where(eq(matchQueue.userId, uid)).limit(1),
    db.select().from(matchQueue).where(eq(matchQueue.userId, best.other.userId)).limit(1),
  ]);
  if (!stillMine || !stillTheirs) return null;

  await db.delete(matchQueue).where(eq(matchQueue.userId, best.other.userId));
  await db.delete(matchQueue).where(eq(matchQueue.userId, uid));
  const [m] = await db
    .insert(matches)
    .values({ userA: best.other.userId, userB: uid })
    .returning();
  return m;
}

export async function POST(req: Request) {
  const payload = await req.json().catch(() => ({}));
  const uid = Number(payload.userId);
  if (!Number.isInteger(uid)) {
    return NextResponse.json({ error: "who's matching?" }, { status: 400 });
  }
  const pref: MatchPref = isPref(payload.pref) ? payload.pref : "anyone";

  const [u] = await db.select().from(users).where(eq(users.id, uid)).limit(1);
  if (!u) return NextResponse.json({ error: "unknown user" }, { status: 401 });

  // already in a live match?
  const active = await findActive(uid);
  if (active) {
    return NextResponse.json({ status: "matched", match: await matchPayload(active, uid) });
  }

  // distance preferences only make sense if we know where they are
  const here = parseCoords(u.lat, u.lng);
  if (pref !== "anyone" && !here) {
    return NextResponse.json(
      { error: "turn on your location first to match by distance." },
      { status: 400 },
    );
  }

  // join (or refresh) the queue
  const fields = { pref, lat: here?.lat ?? null, lng: here?.lng ?? null, seenAt: new Date() };
  const [queued] = await db
    .select({ userId: matchQueue.userId })
    .from(matchQueue)
    .where(eq(matchQueue.userId, uid))
    .limit(1);
  if (queued) {
    await db.update(matchQueue).set(fields).where(eq(matchQueue.userId, uid));
  } else {
    await db.insert(matchQueue).values({ userId: uid, ...fields });
  }

  const m = await tryHumanMatch(uid);
  if (m) {
    return NextResponse.json({ status: "matched", match: await matchPayload(m, uid) });
  }
  return NextResponse.json({ status: "waiting" });
}

export async function GET(req: Request) {
  const uid = Number(new URL(req.url).searchParams.get("userId"));
  if (!Number.isInteger(uid)) {
    return NextResponse.json({ status: "idle" });
  }

  const active = await findActive(uid);
  if (active) {
    return NextResponse.json({ status: "matched", match: await matchPayload(active, uid) });
  }

  const [q] = await db
    .select()
    .from(matchQueue)
    .where(eq(matchQueue.userId, uid))
    .limit(1);
  if (!q) return NextResponse.json({ status: "idle" });

  // heartbeat: "I'm still here, still looking"
  await db.update(matchQueue).set({ seenAt: new Date() }).where(eq(matchQueue.userId, uid));

  // someone suitable may have joined since we last looked
  const human = await tryHumanMatch(uid);
  if (human) {
    return NextResponse.json({ status: "matched", match: await matchPayload(human, uid) });
  }

  // waited long enough with no fitting human — hand them a resident
  const pref: MatchPref = isPref(q.pref) ? q.pref : "anyone";
  if (Date.now() - new Date(q.since).getTime() > BOT_AFTER_MS[pref]) {
    const bots = await db.select().from(users).where(eq(users.isBot, true));
    if (bots.length > 0) {
      const bot = randomBot(bots);
      const [m] = await db
        .insert(matches)
        .values({ userA: uid, userB: bot.id })
        .returning();
      await db.delete(matchQueue).where(eq(matchQueue.userId, uid));

      const opener = pick(botOpeners(bot.handle));
      await db.insert(messages).values({
        matchId: m.id,
        senderId: bot.id,
        body: opener[0],
        createdAt: new Date(Date.now() + 2600),
      });
      if (opener[1]) {
        await db.insert(messages).values({
          matchId: m.id,
          senderId: bot.id,
          body: opener[1],
          createdAt: new Date(Date.now() + 9500),
        });
      }

      // if they asked for close/far and we couldn't deliver, the room says so
      return NextResponse.json({
        status: "matched",
        match: await matchPayload(m, uid, pref !== "anyone"),
      });
    }
  }

  return NextResponse.json({ status: "waiting" });
}

/** leave the queue ("let go") */
export async function DELETE(req: Request) {
  const uid = Number(new URL(req.url).searchParams.get("userId"));
  if (Number.isInteger(uid)) {
    await db.delete(matchQueue).where(eq(matchQueue.userId, uid));
  }
  return NextResponse.json({ ok: true });
}

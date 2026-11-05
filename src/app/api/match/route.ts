import { NextResponse } from "next/server";
import { and, asc, eq, lte, ne, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import { users, matches, matchQueue, messages } from "@/db/schema";
import { botOpeners, randomBot } from "@/lib/bots";

export const dynamic = "force-dynamic";

type MatchRow = {
  id: number;
  userA: number;
  userB: number;
  status: string;
  createdAt: Date;
  endedAt: Date | null;
};

async function matchPayload(m: MatchRow, me: number) {
  const partnerId = m.userA === me ? m.userB : m.userA;
  const [partner] = await db
    .select()
    .from(users)
    .where(eq(users.id, partnerId))
    .limit(1);
  return {
    id: m.id,
    createdAt: m.createdAt,
    partner: {
      id: partner.id,
      handle: partner.handle,
      displayName: partner.displayName,
      bio: partner.bio,
      color: partner.color,
      isBot: partner.isBot,
    },
  };
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function POST(req: Request) {
  const payload = await req.json().catch(() => ({}));
  const uid = Number(payload.userId);
  if (!Number.isInteger(uid)) {
    return NextResponse.json({ error: "who's matching?" }, { status: 400 });
  }
  const [u] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, uid))
    .limit(1);
  if (!u) return NextResponse.json({ error: "unknown user" }, { status: 401 });

  // already in a live match?
  const [active] = await db
    .select()
    .from(matches)
    .where(sql`("userA" = ${uid} OR "userB" = ${uid}) AND status = 'active'`)
    .limit(1);
  if (active) {
    return NextResponse.json({ status: "matched", match: await matchPayload(active, uid) });
  }

  // already queued?
  const [mine] = await db
    .select({ userId: matchQueue.userId })
    .from(matchQueue)
    .where(eq(matchQueue.userId, uid))
    .limit(1);
  if (mine) return NextResponse.json({ status: "waiting" });

  // claim the oldest human who has waited long enough
  const [candidate] = await db
    .select({ userId: matchQueue.userId })
    .from(matchQueue)
    .where(
      and(
        ne(matchQueue.userId, uid),
        lte(matchQueue.since, new Date(Date.now() - 15000)),
      ),
    )
    .orderBy(asc(matchQueue.since))
    .limit(1);

  if (candidate) {
    const [m] = await db
      .insert(matches)
      .values({ userA: candidate.userId, userB: uid })
      .returning();
    await db
      .delete(matchQueue)
      .where(inArray(matchQueue.userId, [candidate.userId, uid]));
    return NextResponse.json({ status: "matched", match: await matchPayload(m, uid) });
  }

  await db.insert(matchQueue).values({ userId: uid });
  return NextResponse.json({ status: "waiting" });
}

export async function GET(req: Request) {
  const uid = Number(new URL(req.url).searchParams.get("userId"));
  if (!Number.isInteger(uid)) {
    return NextResponse.json({ status: "idle" });
  }

  const [active] = await db
    .select()
    .from(matches)
    .where(sql`("userA" = ${uid} OR "userB" = ${uid}) AND status = 'active'`)
    .limit(1);
  if (active) {
    return NextResponse.json({ status: "matched", match: await matchPayload(active, uid) });
  }

  const [q] = await db
    .select()
    .from(matchQueue)
    .where(eq(matchQueue.userId, uid))
    .limit(1);
  if (!q) return NextResponse.json({ status: "idle" });

  // waited long enough with no human — hand them a resident
  if (Date.now() - new Date(q.since).getTime() > 12000) {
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

      return NextResponse.json({ status: "matched", match: await matchPayload(m, uid) });
    }
  }

  return NextResponse.json({ status: "waiting" });
}

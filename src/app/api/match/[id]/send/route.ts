import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { matches, messages, users } from "@/db/schema";
import { botReply } from "@/lib/bots";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const mid = Number(id);
  const payload = await req.json().catch(() => ({}));
  const me = Number(payload.userId);
  const body = String(payload.body || "").trim();

  if (!Number.isInteger(mid) || !Number.isInteger(me) || body.length < 1 || body.length > 600) {
    return NextResponse.json({ error: "bad message" }, { status: 400 });
  }

  const [m] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, mid), eq(matches.status, "active")))
    .limit(1);
  if (!m || (m.userA !== me && m.userB !== me)) {
    return NextResponse.json({ error: "no such match" }, { status: 404 });
  }

  const [row] = await db
    .insert(messages)
    .values({ matchId: mid, senderId: me, body })
    .returning();

  // if the partner is a resident, schedule a reply (slight future = "typing")
  const partnerId = m.userA === me ? m.userB : m.userA;
  const [partner] = await db
    .select()
    .from(users)
    .where(eq(users.id, partnerId))
    .limit(1);

  if (partner?.isBot) {
    const [pending] = await db
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.matchId, mid), gt(messages.createdAt, new Date())))
      .limit(1);
    if (!pending) {
      const line = botReply(partner.handle, body);
      await db.insert(messages).values({
        matchId: mid,
        senderId: partner.id,
        body: line[0],
        createdAt: new Date(Date.now() + 2400 + Math.random() * 2800),
      });
      if (line[1] && Math.random() < 0.4) {
        await db.insert(messages).values({
          matchId: mid,
          senderId: partner.id,
          body: line[1],
          createdAt: new Date(Date.now() + 9000 + Math.random() * 2000),
        });
      }
    }
  }

  return NextResponse.json({ message: row });
}

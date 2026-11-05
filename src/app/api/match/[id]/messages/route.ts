import { NextResponse } from "next/server";
import { and, asc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { matches, messages } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const mid = Number(id);
  const me = Number(new URL(req.url).searchParams.get("me"));
  if (!Number.isInteger(mid) || !Number.isInteger(me)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const [m] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, mid), eq(matches.status, "active")))
    .limit(1);
  if (!m || (m.userA !== me && m.userB !== me)) {
    return NextResponse.json({ error: "no such match" }, { status: 404 });
  }

  const rows = await db
    .select({
      id: messages.id,
      senderId: messages.senderId,
      body: messages.body,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(and(eq(messages.matchId, mid), lte(messages.createdAt, new Date())))
    .orderBy(asc(messages.createdAt), asc(messages.id));

  return NextResponse.json({ messages: rows });
}

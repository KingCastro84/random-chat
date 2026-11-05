import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { matches, matchQueue } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const mid = Number(id);
  if (!Number.isInteger(mid)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const [m] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, mid), eq(matches.status, "active")))
    .limit(1);
  if (!m) return NextResponse.json({ ok: true });

  await db
    .update(matches)
    .set({ status: "ended", endedAt: new Date() })
    .where(eq(matches.id, mid));

  // clear any stale queue rows for the parties
  await db
    .delete(matchQueue)
    .where(and(eq(matchQueue.userId, m.userA)));
  await db.delete(matchQueue).where(eq(matchQueue.userId, m.userB));

  return NextResponse.json({ ok: true });
}

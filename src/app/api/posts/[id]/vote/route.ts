import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { posts, votes } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const pid = Number(id);
  const payload = await req.json().catch(() => ({}));
  const uid = Number(payload.userId);

  if (!Number.isInteger(pid) || !Number.isInteger(uid)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const [existing] = await db
    .select({ userId: votes.userId })
    .from(votes)
    .where(and(eq(votes.postId, pid), eq(votes.userId, uid)))
    .limit(1);

  let voted: boolean;
  if (existing) {
    await db.delete(votes).where(and(eq(votes.postId, pid), eq(votes.userId, uid)));
    await db
      .update(posts)
      .set({ upvotes: sql`${posts.upvotes} - 1` })
      .where(eq(posts.id, pid));
    voted = false;
  } else {
    await db.insert(votes).values({ postId: pid, userId: uid });
    await db
      .update(posts)
      .set({ upvotes: sql`${posts.upvotes} + 1` })
      .where(eq(posts.id, pid));
    voted = true;
  }

  const [[p]] = await Promise.all([
    db.select({ upvotes: posts.upvotes }).from(posts).where(eq(posts.id, pid)),
  ]);

  revalidatePath("/", "layout");
  return NextResponse.json({ voted, upvotes: p?.upvotes ?? 0 });
}

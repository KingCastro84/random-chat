import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { comments, users, posts } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const pid = Number(id);
  const payload = await req.json().catch(() => ({}));
  const uid = Number(payload.userId);
  const body = String(payload.body || "").trim();

  if (!Number.isInteger(pid) || !Number.isInteger(uid) || body.length < 2 || body.length > 400) {
    return NextResponse.json({ error: "bad comment" }, { status: 400 });
  }

  const [[u], [p]] = await Promise.all([
    db.select({ id: users.id }).from(users).where(eq(users.id, uid)).limit(1),
    db.select({ id: posts.id }).from(posts).where(eq(posts.id, pid)).limit(1),
  ]);
  if (!u || !p) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const [row] = await db
    .insert(comments)
    .values({ postId: pid, userId: uid, body })
    .returning();

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, id: row.id });
}

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts, users } from "@/db/schema";
import { isTagKey } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let payload: { userId?: number; title?: string; body?: string; tag?: string };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const uid = Number(payload.userId);
  const title = String(payload.title || "").trim();
  const body = String(payload.body || "").trim();
  const tag = isTagKey(payload.tag || "") ? payload.tag : "story";

  if (!Number.isInteger(uid)) {
    return NextResponse.json({ error: "who is posting?" }, { status: 400 });
  }
  const [u] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, uid))
    .limit(1);
  if (!u) {
    return NextResponse.json({ error: "unknown user" }, { status: 401 });
  }
  if (title.length < 3 || title.length > 90) {
    return NextResponse.json(
      { error: "title needs 3–90 characters" },
      { status: 400 },
    );
  }

  const [row] = await db
    .insert(posts)
    .values({ userId: uid, title, body: body.slice(0, 900), tag })
    .returning();

  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, id: row.id });
}

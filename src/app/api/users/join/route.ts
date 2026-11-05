import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AVATAR_COLORS } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let payload: { handle?: string; displayName?: string; color?: string };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const h = String(payload.handle || "").toLowerCase().trim();
  if (!/^[a-z0-9_]{2,15}$/.test(h)) {
    return NextResponse.json(
      { error: "handles are 2–15 chars: a-z, 0-9, underscore" },
      { status: 400 },
    );
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.handle, h))
    .limit(1);
  if (existing.length > 0) {
    return NextResponse.json(
      { error: "that handle is already on the wire" },
      { status: 409 },
    );
  }

  const displayName = String(payload.displayName || "").trim().slice(0, 40) || null;
  const color = AVATAR_COLORS.includes(payload.color || "")
    ? (payload.color as string)
    : AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  const [row] = await db
    .insert(users)
    .values({ handle: h, displayName, color, isBot: false })
    .returning();

  const store = await cookies();
  store.set("rnd_handle", h, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return NextResponse.json({ user: row });
}

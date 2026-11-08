import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/session";
import { parseCoords } from "@/lib/geo";

export const dynamic = "force-dynamic";

/**
 * Save (or clear) the signed-in person's approximate location.
 * The user is taken from the session cookie, never from the request body.
 * Coordinates are rounded to ~1 km before they are stored.
 */
export async function POST(req: Request) {
  const me = await getSessionUser();
  if (!me) {
    return NextResponse.json({ error: "join first" }, { status: 401 });
  }

  const payload = await req.json().catch(() => ({}));

  if (payload.clear === true) {
    await db
      .update(users)
      .set({ lat: null, lng: null, locationUpdatedAt: null })
      .where(eq(users.id, me.id));
    return NextResponse.json({ ok: true, hasLocation: false });
  }

  const c = parseCoords(payload.lat, payload.lng);
  if (!c) {
    return NextResponse.json({ error: "that doesn't look like a location" }, { status: 400 });
  }

  await db
    .update(users)
    .set({ lat: c.lat, lng: c.lng, locationUpdatedAt: new Date() })
    .where(eq(users.id, me.id));

  return NextResponse.json({ ok: true, hasLocation: true });
}

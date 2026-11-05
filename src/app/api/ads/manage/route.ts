import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ads } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const p = await req.json().catch(() => ({}));
  const id = Number(p.id);
  const action = p.action;
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }

  if (action === "toggle") {
    const [row] = await db
      .select({ enabled: ads.enabled })
      .from(ads)
      .where(eq(ads.id, id))
      .limit(1);
    if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
    await db.update(ads).set({ enabled: !row.enabled }).where(eq(ads.id, id));
  } else if (action === "delete") {
    await db.delete(ads).where(eq(ads.id, id));
  } else {
    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

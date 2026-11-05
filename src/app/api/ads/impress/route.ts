import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { ads } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const payload = await req.json().catch(() => ({}));
  const id = Number(payload.id);
  if (!Number.isInteger(id)) return NextResponse.json({ ok: true });
  await db
    .update(ads)
    .set({ impressions: sql`${ads.impressions} + 1` })
    .where(eq(ads.id, id));
  return NextResponse.json({ ok: true });
}

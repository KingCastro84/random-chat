import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { ads } from "@/db/schema";
import { AD_THEMES } from "@/lib/ads";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db.select().from(ads).orderBy(desc(ads.createdAt));
  return NextResponse.json({ ads: rows });
}

export async function POST(req: Request) {
  const p = await req.json().catch(() => ({}));
  const name = String(p.name || "").trim();
  const tagline = String(p.tagline || "").trim();
  const cta = String(p.cta || "Learn more").trim().slice(0, 24);
  const link = String(p.link || "").trim() || "https://example.com";
  const theme = AD_THEMES[p.theme] ? p.theme : "ember";
  let cpm = Math.round(Number(p.cpm) * 100); // input is dollars, store cents
  if (!Number.isFinite(cpm) || cpm < 0) cpm = 250;
  if (cpm > 200000) cpm = 200000;

  if (name.length < 2 || name.length > 40) {
    return NextResponse.json({ error: "brand name needs 2–40 chars" }, { status: 400 });
  }
  if (tagline.length < 3 || tagline.length > 140) {
    return NextResponse.json({ error: "tagline needs 3–140 chars" }, { status: 400 });
  }
  if (!/^https?:\/\//i.test(link)) {
    return NextResponse.json({ error: "link must start with http(s)://" }, { status: 400 });
  }

  const [row] = await db
    .insert(ads)
    .values({ name, tagline, cta, link, theme, cpm })
    .returning();

  return NextResponse.json({ ok: true, ad: row });
}

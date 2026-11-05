import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ads } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await db
    .select()
    .from(ads)
    .where(eq(ads.enabled, true));

  if (rows.length === 0) return NextResponse.json({ ad: null });

  // weighted rotation: fresher (less-viewed) ads surface more often
  const total = rows.reduce((s, r) => s + (1 + r.impressions), 0);
  let roll = Math.random() * total;
  let ad = rows[rows.length - 1];
  for (const r of rows) {
    roll -= 1 + r.impressions;
    if (roll <= 0) {
      ad = r;
      break;
    }
  }

  return NextResponse.json({
    ad: {
      id: ad.id,
      name: ad.name,
      tagline: ad.tagline,
      cta: ad.cta,
      link: ad.link,
      theme: ad.theme,
    },
  });
}

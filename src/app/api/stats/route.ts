import { NextResponse } from "next/server";
import { eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { ads, posts, matches, messages, users } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);

  const [agg, postsToday, pTotal, mTotal, msgTotal, uTotal, adsTotal] = await Promise.all([
    db
      .select({
        impressions: sql<number>`coalesce(sum(${ads.impressions}), 0)`,
        clicks: sql<number>`coalesce(sum(${ads.clicks}), 0)`,
        revenue: sql<number>`coalesce(sum(${ads.cpm} * ${ads.impressions} / 100000.0), 0)`,
      })
      .from(ads),
    db.select({ n: sql<number>`count(*)` }).from(posts).where(gte(posts.createdAt, dayStart)),
    db.select({ n: sql<number>`count(*)` }).from(posts),
    db.select({ n: sql<number>`count(*)` }).from(matches),
    db.select({ n: sql<number>`count(*)` }).from(messages),
    db.select({ n: sql<number>`count(*)` }).from(users).where(eq(users.isBot, false)),
    db.select({ n: sql<number>`count(*)` }).from(ads),
  ]);

  return NextResponse.json({
    impressions: Number(agg[0].impressions),
    clicks: Number(agg[0].clicks),
    revenue: Number(agg[0].revenue),
    ads: adsTotal[0]?.n ?? 0,
    postsToday: postsToday[0].n,
    posts: pTotal[0].n,
    matches: mTotal[0].n,
    messages: msgTotal[0].n,
    users: uTotal[0].n,
    adsenseConnected: Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT),
  });
}

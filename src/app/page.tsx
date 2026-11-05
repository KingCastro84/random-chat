import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq, and, gte, sql, inArray } from "drizzle-orm";
import { db } from "@/db";
import { posts, users, comments, votes, matches, messages } from "@/db/schema";
import { getSessionUser } from "@/lib/session";
import { Scramble } from "@/components/Scramble";
import { Ticker } from "@/components/Ticker";
import { Composer } from "@/components/Composer";
import { AdSlot } from "@/components/AdSlot";
import { FeedList } from "@/components/FeedList";
import { Dice } from "@/components/Dice";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const me = await getSessionUser();
  if (!me) redirect("/join");

  const [rows] = await Promise.all([
    db
      .select({
        id: posts.id,
        title: posts.title,
        body: posts.body,
        tag: posts.tag,
        upvotes: posts.upvotes,
        createdAt: posts.createdAt,
        handle: users.handle,
        color: users.color,
        displayName: users.displayName,
      })
      .from(posts)
      .innerJoin(users, eq(posts.userId, users.id))
      .orderBy(desc(posts.createdAt), desc(posts.id))
      .limit(40),
  ]);

  const feed = await Promise.all(
    rows.map(async (p) => {
      const [cs, v] = await Promise.all([
        db
          .select({
            id: comments.id,
            body: comments.body,
            createdAt: comments.createdAt,
            handle: users.handle,
            color: users.color,
          })
          .from(comments)
          .innerJoin(users, eq(comments.userId, users.id))
          .where(eq(comments.postId, p.id))
          .orderBy(comments.createdAt),
        db
          .select({ userId: votes.userId })
          .from(votes)
          .where(and(eq(votes.postId, p.id), eq(votes.userId, me.id)))
          .limit(1),
      ]);
      return { ...p, myVoted: v.length > 0, comments: cs };
    }),
  );

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);

  const [[postsToday], [totalMatches], [totalMessages], [listeners], residents] =
    await Promise.all([
      db
        .select({ n: sql<number>`count(*)` })
        .from(posts)
        .where(gte(posts.createdAt, dayStart)),
      db.select({ n: sql<number>`count(*)` }).from(matches),
      db.select({ n: sql<number>`count(*)` }).from(messages),
      db
        .select({ n: sql<number>`count(*)` })
        .from(users)
        .where(eq(users.isBot, false)),
      db
        .select({ handle: users.handle, color: users.color, bio: users.bio })
        .from(users)
        .where(eq(users.isBot, true)),
    ]);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div>
      {/* masthead */}
      <section className="mx-auto max-w-6xl px-5 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-2 font-ui text-[11px] font-bold uppercase tracking-[0.24em] text-ink-soft">
              <Dice size={16} spin={false} className="text-signal" />
              the wire · {today}
            </p>
            <h1 className="mt-3 font-display text-5xl font-extrabold leading-[0.92] tracking-tight md:text-[72px]">
              say your day
              <br />
              to a{" "}
              <Scramble
                text="stranger."
                className="text-signal"
                delay={300}
                duration={1000}
              />
            </h1>
          </div>

          <div className="w-full max-w-[260px] border-2 border-ink bg-cream p-4 shadow-hard">
            <div className="flex items-center justify-between">
              <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-ink-soft">
                on the wire
              </p>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute h-full w-full animate-ping-dot rounded-full bg-verd" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-verd" />
              </span>
            </div>
            <dl className="mt-3 space-y-2">
              {[
                ["days posted today", postsToday.n],
                ["strangers matched", totalMatches.n],
                ["words exchanged", totalMessages.n],
              ].map(([label, n]) => (
                <div key={label as string} className="flex items-baseline justify-between">
                  <dt className="font-ui text-[11px] text-ink-faint">{label}</dt>
                  <dd className="font-display text-xl font-extrabold tabular-nums">
                    {(n as number).toLocaleString()}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 border-t-2 border-dotted border-ink/20 pt-2 font-ui text-[9px] uppercase tracking-[0.16em] text-ink-faint">
              no profiles · no memory · no algorithm
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8">
        <Ticker />
      </div>

      {/* masthead leaderboard ad */}
      <div className="mx-auto max-w-6xl px-5 pt-6">
        <AdSlot variant="leaderboard" />
      </div>

      {/* feed + rail */}
      <div className="mx-auto grid max-w-6xl gap-8 px-5 pt-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          <Composer userId={me.id} />
          <FeedList posts={feed} userId={me.id} />
        </div>

        <aside className="hidden space-y-5 lg:block">
          <div className="sticky top-24 space-y-5">
            <div className="border-2 border-ink bg-cream p-4 shadow-hard-sm">
              <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-ink-soft">
                residents on duty
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-faint">
                always awake. always random. guaranteed to answer.
              </p>
              <ul className="mt-3 space-y-2">
                {residents.map((r) => (
                  <li key={r.handle} className="flex items-center gap-2.5">
                    <span
                      className="grid h-7 w-7 place-items-center border-2 border-ink font-display text-xs font-extrabold text-cream"
                      style={{ backgroundColor: r.color }}
                    >
                      {r.handle[0].toUpperCase()}
                    </span>
                    <span className="font-ui text-xs font-bold">@{r.handle}</span>
                    <span className="relative ml-auto flex h-2 w-2">
                      <span className="absolute h-full w-full animate-ping-dot rounded-full bg-signal" />
                      <span className="relative h-2 w-2 rounded-full bg-signal" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <AdSlot variant="box" />

            <div className="border-2 border-dashed border-ink/40 bg-paper p-4">
              <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-ink-soft">
                how the shuffle works
              </p>
              <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-soft">
                {[
                  "press one button on the shuffle page",
                  "you get exactly one human, chosen by nothing you can control",
                  "talk until you don't. then it's gone",
                ].map((t, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="font-display text-base font-extrabold text-signal">
                      {i + 1}
                    </span>
                    {t}
                  </li>
                ))}
              </ol>
              <Link
                href="/match"
                className="mt-4 block border-2 border-ink bg-signal py-2.5 text-center font-ui text-xs font-bold uppercase tracking-[0.14em] text-cream shadow-hard-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                talk to a stranger now →
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

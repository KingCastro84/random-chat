import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { JoinForm } from "@/components/JoinForm";
import { Scramble } from "@/components/Scramble";

export const dynamic = "force-dynamic";

export default async function JoinPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-12">
      <p className="font-ui text-[11px] font-bold uppercase tracking-[0.24em] text-ink-soft">
        entry · {today}
      </p>
      <h1 className="mt-3 max-w-3xl font-display text-5xl font-extrabold leading-[0.95] md:text-7xl">
        claim a
        <br />
        <Scramble text="frequency." className="text-signal" delay={250} duration={1100} />
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
        No password. No profile. A handle is all you need — strangers on the
        other end only ever see that and what you say.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-[1.1fr_0.9fr]">
        <JoinForm />

        <aside className="space-y-4">
          <div className="border-2 border-ink bg-cream p-5 shadow-hard">
            <p className="font-ui text-[11px] font-bold uppercase tracking-[0.2em] text-ink-soft">
              house rules
            </p>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft">
              {[
                ["01", "Say the real thing. Strangers have heard it all — they stay."],
                ["02", "One match at a time. It lasts until you end it."],
                ["03", "No follow-up, no memory. What's said here dissolves."],
                ["04", "The ads you see are how the place pays its rent. Look at them, it's free."],
              ].map(([n, t]) => (
                <li key={n} className="flex gap-3">
                  <span className="font-display text-lg font-extrabold text-signal">{n}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-2 border-dashed border-ink/40 bg-paper p-5">
            <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-ink-faint">
              what you become
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center border-2 border-ink bg-signal font-display text-lg font-extrabold text-cream">
                ?
              </span>
              <p className="font-display text-lg font-bold">@your-handle</p>
            </div>
            <p className="mt-2 text-xs text-ink-faint">
              pick your color below — that's your whole identity.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

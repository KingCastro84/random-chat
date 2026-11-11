"use client";

import { useState } from "react";
import Link from "next/link";
import { LIMITS, fmtDuration, type Plan } from "@/lib/plans";
import { cls } from "@/lib/util";

type Row = { label: string; free: string; pro: string };

/** Built from LIMITS, so the table can never disagree with what the server enforces. */
export function planRows(): Row[] {
  const f = LIMITS.free;
  const p = LIMITS.pro;
  const pins = (n: number | null) => (n === null ? "Unlimited" : `Up to ${n}`);
  const days = (n: number | null) => (n === null ? "Full history" : `Last ${n} days`);
  return [
    { label: "Pinned chats", free: pins(f.maxPins), pro: pins(p.maxPins) },
    { label: "Photo uploads", free: `Up to ${f.imageMB} MB`, pro: `Up to ${p.imageMB} MB` },
    { label: "Voice notes", free: `Up to ${fmtDuration(f.voiceSec)}`, pro: `Up to ${fmtDuration(p.voiceSec)}` },
    {
      label: "Self-destruct timers",
      free: f.selfDestruct ? "Included" : "—",
      pro: p.selfDestruct ? "10 sec to 30 days" : "—",
    },
    { label: "Search your saved chats", free: days(f.searchDays), pro: days(p.searchDays) },
  ];
}

const FOR_EVERYONE = [
  "Play tic-tac-toe, chess, ludo, tag and crazy eights with strangers",
  "Keep a chat in your inbox when you both agree to",
  "Favorite chats with a star",
  "Helpful business suggestions when you write about a problem",
];

export function UpgradePanel({
  signedIn,
  plan,
  proUntil,
}: {
  signedIn: boolean;
  plan: Plan;
  proUntil: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const pro = plan === "pro";
  const rows = planRows();

  async function call(action: "upgrade" | "cancel") {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessage({ text: action === "upgrade" ? "You're Pro now." : "Back on the free plan.", ok: true });
        // reload so the menu badge and every limit refresh
        setTimeout(() => window.location.reload(), 700);
      } else {
        setMessage({ text: d.error ?? "That didn't work. Try again.", ok: false });
      }
    } catch {
      setMessage({ text: "Connection lost. Try again.", ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-10">
      <p className="font-ui text-[11px] font-bold uppercase tracking-[0.24em] text-ink-soft">premium</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold leading-[0.95] md:text-6xl">
        go <span className="text-signal">pro.</span>
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        Keep more, send more, search everything, and let sensitive messages vanish on a timer.
      </p>

      {/* comparison */}
      <div className="mt-8 border-2 border-ink bg-cream shadow-hard">
        <div className="grid grid-cols-[1.3fr_1fr_1fr] border-b-2 border-ink bg-paper font-ui text-[11px] font-bold uppercase tracking-[0.14em]">
          <div className="p-3">feature</div>
          <div className="border-l-2 border-ink p-3">free</div>
          <div className="border-l-2 border-ink bg-signal p-3 text-cream">pro</div>
        </div>
        {rows.map((r, i) => (
          <div
            key={r.label}
            className={cls("grid grid-cols-[1.3fr_1fr_1fr] text-sm", i < rows.length - 1 && "border-b border-ink/20")}
          >
            <div className="p-3 font-bold">{r.label}</div>
            <div className="border-l-2 border-ink/20 p-3 text-ink-soft">{r.free}</div>
            <div className="border-l-2 border-ink/20 bg-signal/5 p-3 font-bold">{r.pro}</div>
          </div>
        ))}
      </div>

      {/* status + action */}
      <div className="mt-6 border-2 border-ink bg-paper p-5">
        {!signedIn ? (
          <>
            <p className="text-sm">Pick a handle first, then you can upgrade.</p>
            <Link
              href="/join"
              className="mt-3 inline-block border-2 border-ink bg-signal px-5 py-2 font-ui text-xs font-bold uppercase tracking-[0.14em] text-cream shadow-hard-sm"
            >
              join in 10 seconds
            </Link>
          </>
        ) : pro ? (
          <>
            <p className="font-display text-xl font-extrabold">
              You&apos;re on <span className="text-signal">Pro</span>.
            </p>
            {proUntil && (
              <p className="mt-1 text-sm text-ink-soft">
                Active until {new Date(proUntil).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}.
              </p>
            )}
            <button
              onClick={() => call("cancel")}
              disabled={busy}
              className="mt-3 border-2 border-ink px-4 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.14em] hover:bg-ink hover:text-cream disabled:opacity-40"
            >
              {busy ? "…" : "cancel pro"}
            </button>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-extrabold">You&apos;re on the free plan.</p>
            <button
              onClick={() => call("upgrade")}
              disabled={busy}
              className="mt-3 border-2 border-ink bg-signal px-6 py-3 font-ui text-xs font-bold uppercase tracking-[0.18em] text-cream shadow-hard transition-all duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:opacity-40"
            >
              {busy ? "…" : "get pro"}
            </button>
          </>
        )}
        {message && (
          <p
            role="status"
            className={cls(
              "mt-3 border-2 px-3 py-2 font-ui text-xs font-bold",
              message.ok ? "border-verd bg-verd/10 text-verd" : "border-signal bg-signal/10 text-signal",
            )}
          >
            {message.text}
          </p>
        )}
      </div>

      <div className="mt-8">
        <p className="font-ui text-[11px] font-bold uppercase tracking-[0.2em] text-ink-soft">free for everyone</p>
        <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
          {FOR_EVERYONE.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="text-verd">✓</span>
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dice } from "./Dice";
import { cls } from "@/lib/util";
import { sound } from "@/lib/sound";
import { isPro } from "@/lib/plans";
import type { UserRow } from "@/types";

const LINKS: Array<{ href: string; label: string; accent?: boolean }> = [
  { href: "/", label: "the feed" },
  { href: "/match", label: "the shuffle" },
  { href: "/upgrade", label: "go pro", accent: true },
];

export function Nav({ user }: { user: UserRow | null }) {
  const pathname = usePathname();
  const pro = isPro(user);
  // once you're Pro the link becomes "pro" (manage / see your plan)
  const links = LINKS.map((l) => (l.href === "/upgrade" && pro ? { ...l, label: "pro" } : l));
  const [muted, setMuted] = useState(false);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    setMuted(sound.isMuted());
  }, []);

  function toggleAudio() {
    const isNowMuted = !sound.toggleMute();
    setMuted(isNowMuted);
    if (!isNowMuted) {
      sound.diceRoll();
    }
  }

  function handleLogoClick() {
    sound.diceRoll();
    setSpinning(true);
    setTimeout(() => setSpinning(false), 600);
  }

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5">
        <Link
          href="/"
          onClick={handleLogoClick}
          className="group flex items-center gap-2.5"
        >
          <span className={cls("text-ink transition-transform duration-300", spinning && "rotate-180 scale-110")}>
            <Dice size={28} />
          </span>
          <span className="font-display text-[26px] font-extrabold leading-none tracking-tight">
            random<span className="text-signal animate-pulse">✳</span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1.5 md:flex">
          {links.map((l) => {
            const active =
              l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => sound.click()}
                className={cls(
                  "rounded-full px-3.5 py-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-150",
                  active
                    ? "border-2 border-ink bg-ink text-cream shadow-hard-sm"
                    : l.accent
                      ? "text-signal hover:bg-signal/10"
                      : "text-ink-soft hover:bg-ink/10 hover:text-ink",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {/* Audio toggle button */}
          <button
            type="button"
            onClick={toggleAudio}
            title={muted ? "Unmute UI audio effects" : "Mute UI audio effects"}
            className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink/40 bg-cream text-xs text-ink transition-all hover:border-ink hover:scale-105"
          >
            {muted ? "🔇" : "🔊"}
          </button>

          {user ? (
            <>
              <Link
                href="/match"
                onClick={() => sound.click()}
                className="hidden items-center gap-2 rounded-full border-2 border-ink bg-cream px-3 py-1.5 shadow-hard-sm transition-transform hover:-translate-y-0.5 sm:flex"
                title="jump into the shuffle"
              >
                <span
                  className="grid h-5 w-5 place-items-center rounded-full font-ui text-[10px] font-bold text-cream"
                  style={{ backgroundColor: user.color }}
                >
                  {user.displayName?.[0]?.toUpperCase() ||
                    user.handle[0].toUpperCase()}
                </span>
                <span className="font-ui text-xs font-medium">
                  @{user.handle}
                </span>
                {pro && (
                  <span className="rounded-sm bg-signal px-1 py-px font-ui text-[9px] font-bold tracking-wider text-cream">
                    PRO
                  </span>
                )}
              </Link>
              <button
                onClick={async () => {
                  sound.click();
                  await fetch("/api/logout", { method: "POST" });
                  window.location.href = "/join";
                }}
                className="font-ui text-[11px] uppercase tracking-[0.14em] text-ink-faint underline-offset-4 transition-colors hover:text-signal hover:underline"
              >
                drop off
              </button>
            </>
          ) : (
            <Link
              href="/join"
              onClick={() => sound.click()}
              className="rounded-full border-2 border-ink bg-signal px-4 py-1.5 font-ui text-xs font-bold uppercase tracking-[0.14em] text-cream shadow-hard-sm transition-transform hover:-translate-y-0.5"
            >
              pick a handle
            </Link>
          )}
        </div>
      </div>

      {/* mobile links */}
      <nav className="flex items-center gap-1.5 overflow-x-auto border-t border-ink/15 px-3 py-1.5 md:hidden">
        {links.map((l) => {
          const active =
            l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => sound.click()}
              className={cls(
                "whitespace-nowrap rounded-full px-3 py-1 font-ui text-[10px] uppercase tracking-[0.14em]",
                active ? "bg-ink font-bold text-cream" : l.accent ? "font-bold text-signal" : "text-ink-soft",
              )}
            >
              {l.label}
            </Link>
          );
        })}
        {user && (
          <span className="ml-auto whitespace-nowrap font-ui text-[10px] text-ink-faint">
            @{user.handle}
            {pro && <b className="ml-1 text-signal">PRO</b>}
          </span>
        )}
      </nav>
    </header>
  );
}

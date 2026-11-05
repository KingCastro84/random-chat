"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { AdRow } from "@/types";
import { themeOf } from "@/lib/ads";
import { cls } from "@/lib/util";
import { sound } from "@/lib/sound";

export type AdSlotVariant = "leaderboard" | "box" | "feed" | "interstitial";

const SIZES: Record<AdSlotVariant, { frame: string; inner: string; cta: string }> = {
  leaderboard: {
    frame: "min-h-[96px]",
    inner: "flex items-center gap-4 px-5",
    cta: "text-xs",
  },
  box: {
    frame: "aspect-[6/5] w-full",
    inner: "flex flex-col justify-between p-4",
    cta: "text-xs",
  },
  feed: {
    frame: "min-h-[150px]",
    inner: "flex flex-col justify-between p-5",
    cta: "text-sm",
  },
  interstitial: {
    frame: "min-h-[120px]",
    inner: "flex items-center gap-5 px-5",
    cta: "text-sm",
  },
};

function ensureAdSenseScript(client: string) {
  if (typeof document === "undefined" || !client) return;
  const exists = document.querySelector<HTMLScriptElement>(
    'script[src*="pagead2.googlesyndication.com"]',
  );
  if (!exists) {
    const s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    document.head.appendChild(s);
  }
}

function AdSenseUnit({
  client,
  slot,
  variant,
  className,
}: {
  client: string;
  slot: string;
  variant: AdSlotVariant;
  className?: string;
}) {
  const ref = useRef<HTMLModElement>(null);
  const [adBlocked, setAdBlocked] = useState(false);

  useEffect(() => {
    if (client && client.startsWith("ca-pub-")) {
      ensureAdSenseScript(client);
      try {
        (window as any).adsbygoogle = (window as any).adsbygoogle || [];
        (window as any).adsbygoogle.push({});
      } catch {
        setAdBlocked(true);
      }
    }
  }, [client]);

  return (
    <div className={cls("border-2 border-ink bg-cream shadow-hard-sm", className)}>
      <div className="flex items-center justify-between border-b border-ink/15 bg-paper/80 px-3 py-1">
        <span className="flex items-center gap-1.5 font-ui text-[9px] font-bold uppercase tracking-[0.2em] text-ink-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-signal" />
          Google AdSense Network
        </span>
        <span className="font-ui text-[9px] uppercase tracking-[0.14em] text-ink-faint">
          Slot: {slot || "Auto-Responsive"} · Publisher: {client.slice(0, 10)}…
        </span>
      </div>
      <div className="grid min-h-[100px] place-items-center p-4">
        {adBlocked || client === "ca-pub-demo-mode" ? (
          <div className="text-center">
            <span className="rounded bg-signal/10 px-2 py-0.5 font-ui text-[10px] font-bold uppercase tracking-wider text-signal">
              Google AdSense Preview Unit
            </span>
            <p className="mt-2 font-display text-base font-bold text-ink">
              Targeted Responsive Ad Placement ({variant})
            </p>
            <p className="mt-0.5 text-xs text-ink-faint">
              AdSense renders live here once approved by Google. High-CPM contextual ads matched to stranger conversations.
            </p>
          </div>
        ) : (
          <ins
            ref={ref}
            className="adsbygoogle block w-full text-center"
            style={{ display: "block" }}
            data-ad-client={client}
            data-ad-slot={slot || undefined}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        )}
      </div>
    </div>
  );
}

function HouseAd({
  ad,
  variant,
  onImpressed,
  onCta,
}: {
  ad: AdRow;
  variant: AdSlotVariant;
  onImpressed: (id: number) => void;
  onCta: (id: number) => void;
}) {
  const theme = themeOf(ad.theme);
  const s = SIZES[variant];
  const initials = ad.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  const tall = variant === "box" || variant === "feed";

  return (
    <motion.a
      href={ad.link}
      target="_blank"
      rel="noopener noreferrer sponsored"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ x: -2, y: -2 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => {
        sound.click();
        onCta(ad.id);
      }}
      className={cls(
        "relative block overflow-hidden border-2 border-ink shadow-hard transition-shadow hover:shadow-hard-lg",
        s.frame,
        theme.bg,
      )}
      data-imp={ad.id}
    >
      {/* dot texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "10px 10px",
        }}
      />
      <span className="absolute right-2 top-2 rotate-3 border border-current/60 px-1.5 py-0.5 font-ui text-[8px] font-bold uppercase tracking-[0.22em] opacity-70">
        sponsored ad
      </span>

      <div className={cls("relative flex h-full w-full", s.inner, tall ? "flex-col" : "")}>
        <div className={cls("flex items-center gap-4", !tall && "w-full")}>
          <span
            className={cls(
              "grid shrink-0 place-items-center border-2 border-current font-display font-extrabold shadow-hard-sm",
              tall ? "h-14 w-14 text-2xl" : "h-12 w-12 text-xl",
            )}
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className={cls("font-display font-extrabold leading-none", tall ? "text-2xl" : "text-xl")}>
              {ad.name}
            </p>
            <p className={cls("mt-1 leading-snug opacity-80", tall ? "text-sm" : "text-xs line-clamp-1")}>
              {ad.tagline}
            </p>
          </div>
        </div>

        <div
          className={cls(
            "flex items-center justify-between border-t border-current/25 pt-2",
            tall ? "mt-3 w-full" : "ml-auto shrink-0 border-t-0 pt-0",
          )}
        >
          <span className="font-ui text-[9px] uppercase tracking-[0.16em] opacity-70">
            sponsor
          </span>
          <span
            className={cls(
              "inline-flex items-center gap-1.5 border-2 border-current px-3 py-1 font-ui font-bold uppercase tracking-[0.14em] transition-transform hover:-translate-y-0.5",
              s.cta,
            )}
          >
            {ad.cta || "learn more"} →
          </span>
        </div>
      </div>
    </motion.a>
  );
}

export function AdSlot({
  variant,
  className,
}: {
  variant: AdSlotVariant;
  className?: string;
}) {
  const [ad, setAd] = useState<AdRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeClient, setActiveClient] = useState<string | null>(
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT || null,
  );
  const [activeSlot, setActiveSlot] = useState<string>(
    process.env.NEXT_PUBLIC_ADSENSE_SLOT || "1234567890",
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("rnd_adsense_override");
      if (stored) {
        setActiveClient(stored);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/ads/pick");
        const d = await res.json();
        if (!cancelled && d.ad) {
          setAd(d.ad);
          fetch("/api/ads/impress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: d.ad.id }),
          }).catch(() => {});
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [variant]);

  const trackClick = (id: number) => {
    fetch("/api/ads/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  };

  if (activeClient) {
    return (
      <AdSenseUnit
        client={activeClient}
        slot={activeSlot}
        variant={variant}
        className={cls(variant === "box" && "max-w-[340px]", className)}
      />
    );
  }

  return (
    <div className={cls("relative", className)}>
      {loading && (
        <div className="border-2 border-ink bg-cream">
          <div
            className="h-full min-h-[90px] w-full animate-shimmer"
            style={{
              backgroundImage:
                "linear-gradient(100deg, rgba(26,21,15,0.05) 30%, rgba(26,21,15,0.12) 50%, rgba(26,21,15,0.05) 70%)",
              backgroundSize: "200% 100%",
            }}
          />
        </div>
      )}

      {!loading && !ad && (
        <div className="grid place-items-center border-2 border-dashed border-ink/30 bg-paper/60 px-4 py-6 text-center">
          <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-ink-faint">
            monetized slot — this space is open for ads &amp; sponsors
          </p>
          <Link
            href="/monetize"
            className="mt-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-signal underline-offset-4 hover:underline"
          >
            open money table &amp; list an ad →
          </Link>
        </div>
      )}

      {!loading && ad && (
        <HouseAd
          ad={ad}
          variant={variant}
          onImpressed={() => {}}
          onCta={trackClick}
        />
      )}
    </div>
  );
}

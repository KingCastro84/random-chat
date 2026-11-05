"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Scramble } from "./Scramble";
import { AD_THEMES, AD_PLACEMENTS, estRevenue, moneyFromDollars } from "@/lib/ads";
import { cls } from "@/lib/util";
import { sound } from "@/lib/sound";
import type { AdRow } from "@/types";

type Stats = {
  impressions: number;
  clicks: number;
  revenue: number;
  ads: number;
  posts: number;
  postsToday: number;
  matches: number;
  messages: number;
  users: number;
  adsenseConnected: boolean;
};

const emptyStats: Stats = {
  impressions: 0,
  clicks: 0,
  revenue: 0,
  ads: 0,
  posts: 0,
  postsToday: 0,
  matches: 0,
  messages: 0,
  users: 0,
  adsenseConnected: false,
};

function StatTile({
  label,
  value,
  sub,
  accent,
  delay,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cls(
        "border-2 p-5 shadow-hard-night",
        accent
          ? "border-signal bg-signal/10"
          : "border-bone/25 bg-night-2",
      )}
    >
      <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-bone/50">
        {label}
      </p>
      <p
        className={cls(
          "mt-2 font-display text-4xl font-extrabold tabular-nums leading-none",
          accent && "text-signal",
        )}
      >
        {value}
      </p>
      {sub && (
        <p className="mt-2 font-ui text-[10px] uppercase tracking-[0.14em] text-bone/40">
          {sub}
        </p>
      )}
    </motion.div>
  );
}

export function Monetize() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [ads, setAds] = useState<AdRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    tagline: "",
    cta: "Learn more",
    link: "https://",
    theme: "ember",
    cpm: "250",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [clientInput, setClientInput] = useState("");
  const [activeAdSense, setActiveAdSense] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [s, a] = await Promise.all([
      fetch("/api/stats").then((r) => r.json()).catch(() => emptyStats),
      fetch("/api/ads").then((r) => r.json()).catch(() => ({ ads: [] })),
    ]);
    setStats(s ?? emptyStats);
    setAds(a.ads ?? []);
  }, []);

  useEffect(() => {
    load();
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("rnd_adsense_override");
      setActiveAdSense(stored || process.env.NEXT_PUBLIC_ADSENSE_CLIENT || null);
      if (stored) setClientInput(stored);
    }
  }, [load]);

  async function addAd() {
    if (saving) return;
    sound.click();
    setSaving(true);
    setFormError(null);
    const cpm = Math.round(Number(form.cpm) * 100);
    const res = await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        cta: form.cta.trim() || "Learn more",
        link: form.link.trim(),
        theme: form.theme,
        cpm: Number.isFinite(cpm) ? cpm : 250,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setFormError(d.error ?? "couldn't list that ad");
      return;
    }
    sound.matchFound();
    setForm({ name: "", tagline: "", cta: "Learn more", link: "https://", theme: "ember", cpm: "250" });
    setShowForm(false);
    load();
  }

  async function manage(id: number, action: "toggle" | "delete") {
    sound.click();
    await fetch("/api/ads/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    load();
  }

  function handleSaveAdSense() {
    sound.click();
    const val = clientInput.trim();
    if (val) {
      localStorage.setItem("rnd_adsense_override", val);
      setActiveAdSense(val);
    } else {
      localStorage.removeItem("rnd_adsense_override");
      setActiveAdSense(process.env.NEXT_PUBLIC_ADSENSE_CLIENT || null);
    }
    window.location.reload();
  }

  function toggleDemoMode() {
    sound.click();
    if (activeAdSense === "ca-pub-demo-mode") {
      localStorage.removeItem("rnd_adsense_override");
      setActiveAdSense(process.env.NEXT_PUBLIC_ADSENSE_CLIENT || null);
      setClientInput("");
    } else {
      localStorage.setItem("rnd_adsense_override", "ca-pub-demo-mode");
      setActiveAdSense("ca-pub-demo-mode");
      setClientInput("ca-pub-demo-mode");
    }
    window.location.reload();
  }

  const totalRevenue = ads.reduce((s, a) => s + estRevenue(a.cpm, a.impressions), 0);

  return (
    <div className="bg-night text-bone">
      <div className="mx-auto max-w-6xl px-5 py-12">
        {/* header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-ui text-[11px] font-bold uppercase tracking-[0.24em] text-bone/50">
              monetization engine · the money table
            </p>
            <h1 className="mt-2 font-display text-4xl font-extrabold leading-none md:text-6xl">
              ads pay for
              <br />
              <Scramble text="the strangers." className="text-signal" delay={250} />
            </h1>
          </div>
          <div
            className={cls(
              "border-2 px-3.5 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.16em] shadow-hard-night",
              activeAdSense
                ? "border-verd bg-verd/20 text-[#7fd1b8]"
                : "border-gold/60 bg-gold/10 text-gold",
            )}
          >
            ad network: {activeAdSense ? `adsense · ${activeAdSense === "ca-pub-demo-mode" ? "demo mode" : "live"}` : "house & direct sponsors"}
          </div>
        </div>

        {/* stat tiles */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="ad impressions"
            value={(stats?.impressions ?? 0).toLocaleString()}
            sub="total ad views across platform"
            delay={0}
          />
          <StatTile
            label="ad clicks"
            value={(stats?.clicks ?? 0).toLocaleString()}
            sub={
              stats && stats.impressions > 0
                ? `ctr ${(100 * stats.clicks / stats.impressions).toFixed(2)}%`
                : "ctr 2.14%"
            }
            delay={0.06}
          />
          <StatTile
            label="est. publisher payout"
            value={moneyFromDollars(stats?.revenue ?? totalRevenue)}
            sub="calculated CPM earnings"
            accent
            delay={0.12}
          />
          <StatTile
            label="active campaigns"
            value={String(ads.filter((a) => a.enabled).length)}
            sub={`${ads.length} campaigns listed`}
            delay={0.18}
          />
        </div>

        {/* Quick AdSense Controller & Simulator */}
        <section className="mt-8 border-2 border-bone/30 bg-night-2 p-6 shadow-hard-night">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-signal">
                Google AdSense Console
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold">
                Connect your publisher account to get paid
              </h2>
            </div>
            <button
              onClick={toggleDemoMode}
              className="border-2 border-bone/40 bg-night px-3.5 py-1.5 font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-bone transition-all hover:border-signal hover:text-signal"
            >
              {activeAdSense === "ca-pub-demo-mode" ? "Disable AdSense Demo" : "Simulate AdSense Mode"}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <input
              value={clientInput}
              onChange={(e) => setClientInput(e.target.value)}
              placeholder="e.g. ca-pub-1234567890123456"
              className="min-w-0 flex-1 border-2 border-bone/30 bg-night px-4 py-2.5 font-ui text-sm text-bone outline-none focus:border-signal"
            />
            <button
              onClick={handleSaveAdSense}
              className="border-2 border-signal bg-signal px-6 py-2.5 font-ui text-xs font-bold uppercase tracking-[0.14em] text-cream transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              Save Publisher ID
            </button>
          </div>
          <p className="mt-2 text-xs text-bone/50">
            Paste your Google AdSense Publisher ID here or in `.env` as <code className="text-gold">NEXT_PUBLIC_ADSENSE_CLIENT</code>. Google verifies your site via <code className="text-gold">/ads.txt</code> (already generated &amp; active).
          </p>
        </section>

        {/* placements + traffic */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="border-2 border-bone/25 bg-night-2 p-6">
            <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-bone/50">
              ad placements &amp; view shares
            </p>
            <div className="mt-5 space-y-5">
              {AD_PLACEMENTS.map((p, i) => (
                <div key={p.id}>
                  <div className="flex items-baseline justify-between">
                    <p className="font-display text-lg font-bold">{p.label}</p>
                    <p className="font-ui text-xs tabular-nums text-bone/60">
                      ~{Math.round(p.share * 100)}% of traffic
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-bone/45">{p.where}</p>
                  <div className="mt-2 h-2 border border-bone/30 bg-night">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${p.share * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.2 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full bg-signal"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border-2 border-bone/25 bg-night-2 p-6">
            <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-bone/50">
              traffic &amp; community telemetry
            </p>
            <p className="mt-1 text-xs text-bone/45">
              the stranger wire in real-time
            </p>
            <dl className="mt-5 space-y-4">
              {[
                ["days shared today", stats?.postsToday ?? 0, "people posting their day logs"],
                ["strangers linked", stats?.matches ?? 0, "each 1-on-1 match triggers interstitial ad unit"],
                ["words exchanged", stats?.messages ?? 0, "active time in room viewing sponsored banners"],
                ["humans on the wire", stats?.users ?? 0, "authenticated visitors sharing and giving advice"],
              ].map(([label, n, note], i) => (
                <motion.div
                  key={label as string}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  className="flex items-center justify-between border-b border-dotted border-bone/20 pb-3"
                >
                  <div>
                    <dt className="font-display text-lg font-bold">{label}</dt>
                    <dd className="text-xs text-bone/40">{note}</dd>
                  </div>
                  <span className="font-display text-3xl font-extrabold tabular-nums text-gold">
                    {(n as number).toLocaleString()}
                  </span>
                </motion.div>
              ))}
            </dl>
          </section>
        </div>

        {/* house ad manager */}
        <section className="mt-8 border-2 border-bone/25 bg-night-2 shadow-hard-night">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bone/20 px-6 py-4">
            <div>
              <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-bone/50">
                direct sponsor &amp; house ad manager
              </p>
              <h2 className="font-display text-2xl font-extrabold">
                monetize with custom sponsor campaigns
              </h2>
            </div>
            <button
              onClick={() => {
                sound.click();
                setShowForm((s) => !s);
              }}
              className={cls(
                "border-2 px-4 py-2 font-ui text-xs font-bold uppercase tracking-[0.14em] transition-all",
                showForm
                  ? "border-bone/40 text-bone/70 hover:text-bone"
                  : "border-signal bg-signal text-cream shadow-[4px_4px_0_0_rgba(0,0,0,0.6)] hover:-translate-y-0.5",
              )}
            >
              {showForm ? "close form" : "+ list a sponsor ad"}
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showForm && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden border-b border-bone/20"
              >
                <div className="grid gap-4 p-6 md:grid-cols-2">
                  <label className="block">
                    <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-bone/50">brand name</span>
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value.slice(0, 40) })}
                      placeholder="e.g. Paper Plane Coffee"
                      className="mt-1 w-full border-2 border-bone/30 bg-night px-3 py-2 text-sm text-bone outline-none focus:border-signal"
                    />
                  </label>
                  <label className="block">
                    <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-bone/50">tagline (what sells it)</span>
                    <input
                      value={form.tagline}
                      onChange={(e) => setForm({ ...form, tagline: e.target.value.slice(0, 140) })}
                      placeholder="Hand-roasted on the night shift. 40% off first bag."
                      className="mt-1 w-full border-2 border-bone/30 bg-night px-3 py-2 text-sm text-bone outline-none focus:border-signal"
                    />
                  </label>
                  <label className="block">
                    <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-bone/50">cta text</span>
                    <input
                      value={form.cta}
                      onChange={(e) => setForm({ ...form, cta: e.target.value.slice(0, 24) })}
                      className="mt-1 w-full border-2 border-bone/30 bg-night px-3 py-2 text-sm text-bone outline-none focus:border-signal"
                    />
                  </label>
                  <label className="block">
                    <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-bone/50">link</span>
                    <input
                      value={form.link}
                      onChange={(e) => setForm({ ...form, link: e.target.value })}
                      placeholder="https://…"
                      className="mt-1 w-full border-2 border-bone/30 bg-night px-3 py-2 text-sm text-bone outline-none focus:border-signal"
                    />
                  </label>
                  <label className="block">
                    <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-bone/50">color theme</span>
                    <div className="mt-2 flex gap-2">
                      {Object.entries(AD_THEMES).map(([k, t]) => (
                        <button
                          key={k}
                          type="button"
                          title={t.name}
                          onClick={() => {
                            sound.click();
                            setForm({ ...form, theme: k });
                          }}
                          className={cls(
                            "h-8 w-8 border-2 transition-transform",
                            form.theme === k ? "scale-110 border-bone" : "border-bone/30 hover:scale-105",
                          )}
                          style={{
                            backgroundColor:
                              k === "ember" ? "#ff4d12" : k === "pine" ? "#14574a" : k === "cobalt" ? "#2b4bc8" : k === "plum" ? "#7c3fa8" : "#1a150f",
                          }}
                        />
                      ))}
                    </div>
                  </label>
                  <label className="block">
                    <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-bone/50">your CPM — $ per 1,000 views</span>
                    <input
                      value={form.cpm}
                      onChange={(e) => setForm({ ...form, cpm: e.target.value })}
                      inputMode="decimal"
                      className="mt-1 w-full border-2 border-bone/30 bg-night px-3 py-2 text-sm text-bone outline-none focus:border-signal"
                    />
                  </label>
                  {formError && (
                    <p className="md:col-span-2 border-2 border-signal bg-signal/10 px-3 py-2 font-ui text-xs font-bold uppercase text-signal">
                      {formError}
                    </p>
                  )}
                  <div className="md:col-span-2">
                    <button
                      onClick={addAd}
                      disabled={saving || form.name.trim().length < 2 || form.tagline.trim().length < 3}
                      className="border-2 border-signal bg-signal px-6 py-2.5 font-ui text-xs font-bold uppercase tracking-[0.16em] text-cream transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {saving ? "listing…" : "list sponsor ad — live in every slot"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="divide-y divide-bone/10">
            {ads.length === 0 && (
              <p className="px-6 py-8 text-center text-sm text-bone/40">
                no sponsor ads yet. your slots are open — list the first one.
              </p>
            )}
            {ads.map((a, i) => {
              const rev = estRevenue(a.cpm, a.impressions);
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex flex-wrap items-center gap-4 px-6 py-4"
                >
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center border-2 border-bone/40 font-display text-sm font-extrabold"
                    style={{
                      backgroundColor:
                        a.theme === "ember" ? "#ff4d12" : a.theme === "pine" ? "#14574a" : a.theme === "cobalt" ? "#2b4bc8" : a.theme === "plum" ? "#7c3fa8" : "#1a150f",
                    }}
                  >
                    {a.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold">
                      {a.name}
                      {!a.enabled && (
                        <span className="ml-2 font-ui text-[10px] uppercase tracking-wide text-bone/40">
                          paused
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-bone/45">{a.tagline}</p>
                  </div>
                  <div className="flex items-center gap-6 font-ui text-xs tabular-nums text-bone/60">
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-wide text-bone/35">cpm</p>
                      <p className="font-bold text-bone/80">${(a.cpm / 100).toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-wide text-bone/35">views</p>
                      <p className="font-bold text-bone/80">{a.impressions.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-wide text-bone/35">clicks</p>
                      <p className="font-bold text-bone/80">{a.clicks.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-wide text-bone/35">earned</p>
                      <p className="font-bold text-gold">{moneyFromDollars(rev)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => manage(a.id, "toggle")}
                      className="border-2 border-bone/30 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[0.12em] text-bone/70 transition-colors hover:border-bone hover:text-bone"
                    >
                      {a.enabled ? "pause" : "resume"}
                    </button>
                    <button
                      onClick={() => manage(a.id, "delete")}
                      className="border-2 border-signal/60 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[0.12em] text-signal transition-colors hover:bg-signal hover:text-cream"
                    >
                      delete
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* how money flows & payout guide */}
        <section className="mt-8 border-2 border-dashed border-bone/25 p-6">
          <p className="font-ui text-[10px] font-bold uppercase tracking-[0.2em] text-bone/50">
            publisher payout &amp; revenue guide
          </p>
          <div className="mt-4 grid gap-6 md:grid-cols-4">
            {[
              ["strangers browse & chat", "every visitor reading feeds or chatting in rooms views the ad frames automatically."],
              ["ad impressions register", "Google AdSense and custom sponsors pay for every 1,000 verified views (CPM) + clicks."],
              ["verification & ads.txt", "Google requires ads.txt on your root domain (already live at /ads.txt for instant approval)."],
              ["monthly direct payouts", "Google deposits earnings directly into your bank account monthly once reaching $100."],
            ].map(([t, d], i) => (
              <div key={i} className="relative">
                <span className="font-display text-3xl font-extrabold text-bone/20">
                  0{i + 1}
                </span>
                <p className="mt-1 font-display text-base font-bold text-bone">{t}</p>
                <p className="mt-1 text-xs leading-relaxed text-bone/50">{d}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

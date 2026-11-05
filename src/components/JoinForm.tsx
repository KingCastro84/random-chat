"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AVATAR_COLORS, cls } from "@/lib/util";
import { sound } from "@/lib/sound";

const RANDOM_ADJECTIVES = ["quiet", "bold", "wandering", "curious", "honest", "night", "wild", "gentle", "serendipitous"];
const RANDOM_NOUNS = ["stranger", "listener", "walker", "owl", "echo", "baker", "hiker", "traveler", "voyager"];

export function JoinForm() {
  const router = useRouter();
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const clean = handle.toLowerCase().replace(/\s+/g, "_");
  const valid = /^[a-z0-9_]{2,15}$/.test(clean);

  function generateRandomIdentity() {
    sound.diceRoll();
    const adj = RANDOM_ADJECTIVES[Math.floor(Math.random() * RANDOM_ADJECTIVES.length)];
    const noun = RANDOM_NOUNS[Math.floor(Math.random() * RANDOM_NOUNS.length)];
    const num = Math.floor(Math.random() * 90 + 10);
    const chosenHandle = `${adj}_${noun}_${num}`.slice(0, 15);
    const chosenColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    setHandle(chosenHandle);
    setDisplayName(adj.charAt(0).toUpperCase() + adj.slice(1));
    setColor(chosenColor);
    setError(null);
  }

  async function submit() {
    if (!valid || joining) return;
    sound.click();
    setJoining(true);
    setError(null);
    try {
      const res = await fetch("/api/users/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: clean,
          displayName: displayName.trim() || undefined,
          color,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "something went off the wire");
        return;
      }
      sound.matchFound();
      router.push("/");
      router.refresh();
    } catch {
      setError("the line is down. try again.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="border-2 border-ink bg-cream p-6 shadow-hard"
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="font-ui text-[11px] font-bold uppercase tracking-[0.2em] text-ink-soft">
          create anonymous handle
        </p>
        <button
          type="button"
          onClick={generateRandomIdentity}
          className="flex items-center gap-1.5 border border-ink/40 bg-paper px-2.5 py-1 font-ui text-[10px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream"
        >
          🎲 randomize
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center gap-4"
      >
        <span
          className="grid h-14 w-14 shrink-0 place-items-center border-2 border-ink font-display text-2xl font-extrabold text-cream shadow-hard-sm transition-colors duration-300"
          style={{ backgroundColor: color }}
        >
          {clean ? clean[0].toUpperCase() : "?"}
        </span>
        <div className="min-w-0 flex-1">
          <label className="font-ui text-[10px] uppercase tracking-[0.2em] text-ink-faint">
            your handle
          </label>
          <div className="flex items-baseline gap-1 border-b-2 border-ink/30 pb-1 focus-within:border-signal">
            <span className="font-display text-xl font-bold text-ink-faint">@</span>
            <input
              value={handle}
              onChange={(e) => {
                setHandle(e.target.value);
                setError(null);
              }}
              placeholder="e.g. night_walker_42"
              maxLength={15}
              autoFocus
              className="w-full bg-transparent font-display text-xl font-bold outline-none placeholder:text-ink-faint/50"
            />
          </div>
          {!valid && handle.length > 0 && (
            <p className="mt-1 font-ui text-[10px] uppercase tracking-wide text-signal">
              2–15 chars · a-z 0-9 _
            </p>
          )}
        </div>
      </motion.div>

      <div className="mt-5">
        <label className="font-ui text-[10px] uppercase tracking-[0.2em] text-ink-faint">
          first name strangers might hear <span className="normal-case">(optional)</span>
        </label>
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value.slice(0, 30))}
          placeholder="Sam"
          className="mt-1 w-full border-b-2 border-dashed border-ink/30 bg-transparent pb-1 text-sm outline-none placeholder:text-ink-faint/60 focus:border-ink"
        />
      </div>

      <div className="mt-5">
        <p className="font-ui text-[10px] uppercase tracking-[0.2em] text-ink-faint">
          your signature color
        </p>
        <div className="mt-2 flex gap-2">
          {AVATAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                sound.click();
                setColor(c);
              }}
              aria-label={`color ${c}`}
              className={cls(
                "h-8 w-8 border-2 transition-all duration-150",
                color === c
                  ? "scale-110 border-ink shadow-hard-sm"
                  : "border-ink/30 hover:scale-105 hover:border-ink",
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 border-2 border-signal bg-signal/10 px-3 py-2 font-ui text-xs font-bold uppercase tracking-wide text-signal"
        >
          {error}
        </motion.p>
      )}

      <button
        type="submit"
        disabled={!valid || joining}
        className={cls(
          "mt-6 w-full border-2 border-ink py-3 font-ui text-sm font-bold uppercase tracking-[0.16em] transition-all duration-150",
          valid && !joining
            ? "bg-signal text-cream shadow-hard hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0"
            : "cursor-not-allowed bg-ink/10 text-ink-faint",
        )}
      >
        {joining ? "tuning in…" : "step onto the wire →"}
      </button>
    </form>
  );
}

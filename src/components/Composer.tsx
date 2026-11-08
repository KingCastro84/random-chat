"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { TAGS, cls, type TagKey } from "@/lib/util";
import { sound } from "@/lib/sound";
import { AutoTextarea } from "@/components/AutoTextarea";

const PROMPTS = [
  { text: "Sent my letter of resignation today.", tag: "advice" as TagKey },
  { text: "Something strange happened at 7am today.", tag: "story" as TagKey },
  { text: "I have a dilemma no friend can know about.", tag: "advice" as TagKey },
  { text: "Finally broke a 4-year bad habit today.", tag: "win" as TagKey },
  { text: "Nobody noticed, but today was really hard.", tag: "vent" as TagKey },
];

export function Composer({ userId }: { userId: number }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState<TagKey>("story");
  const [posting, setPosting] = useState(false);
  const [justPosted, setJustPosted] = useState(false);

  const canPost = title.trim().length >= 3 && !posting;

  async function submit() {
    if (!canPost) return;
    sound.click();
    setPosting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, title: title.trim(), body: body.trim(), tag }),
      });
      if (res.ok) {
        sound.matchFound();
        setTitle("");
        setBody("");
        setTag("story");
        router.refresh();
        setJustPosted(true);
        setTimeout(() => setJustPosted(false), 2200);
      }
    } finally {
      setPosting(false);
    }
  }

  function pickPrompt(p: { text: string; tag: TagKey }) {
    sound.click();
    setTitle(p.text);
    setTag(p.tag);
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative border-2 border-ink bg-cream p-5 shadow-hard"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="font-ui text-[11px] font-bold uppercase tracking-[0.2em] text-ink-soft">
            share your day on the wire
          </p>
          <p className="mt-0.5 text-xs text-ink-faint">
            unfiltered stories & advice requests from real humans
          </p>
        </div>
        <AnimatePresence>
          {justPosted && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: -3 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="border-2 border-verd bg-verd-soft px-2.5 py-1 font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-verd"
            >
              broadcasted to strangers ✓
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value.slice(0, 90))}
        placeholder="One line for what today was…"
        className="w-full border-b-2 border-dashed border-ink/30 bg-transparent pb-2 font-display text-2xl font-bold leading-snug outline-none placeholder:text-ink-faint focus:border-signal"
      />

      <AutoTextarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="…and the rest, if you want it. Strangers have heard it all. Ask for advice, share what happened, or vent. Write as much as you like."
        rows={3}
        maxHeight={480}
        className="mt-3 w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-ink-faint"
      />

      {/* quick sparks */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pt-1">
        <span className="font-ui text-[9px] uppercase tracking-[0.16em] text-ink-faint">
          need a spark:
        </span>
        {PROMPTS.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => pickPrompt(p)}
            className="border border-ink/20 bg-paper px-2 py-0.5 font-ui text-[10px] text-ink-soft transition-colors hover:border-ink hover:text-ink"
          >
            &quot;{p.text}&quot;
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-dotted border-ink/25 pt-3">
        <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-ink-faint">
          stamp it:
        </span>
        {(Object.keys(TAGS) as TagKey[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              sound.click();
              setTag(k);
            }}
            title={TAGS[k].blurb}
            className={cls(
              "-rotate-2 border-2 px-2.5 py-1 font-ui text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-150",
              tag === k
                ? "translate-y-0 border-ink bg-signal text-cream shadow-hard-sm"
                : "border-ink/40 bg-transparent text-ink-soft hover:rotate-0 hover:border-ink hover:text-ink",
            )}
          >
            {TAGS[k].label}
          </button>
        ))}
        <span className="ml-auto hidden font-ui text-[10px] text-ink-faint sm:block">
          {body.trim() ? body.trim().split(/\s+/).length : 0} words
        </span>
        <button
          onClick={submit}
          disabled={!canPost}
          className={cls(
            "ml-auto border-2 border-ink px-5 py-2 font-ui text-xs font-bold uppercase tracking-[0.14em] transition-all duration-150 sm:ml-0",
            canPost
              ? "bg-ink text-cream shadow-hard-signal hover:-translate-x-0.5 hover:-translate-y-0.5"
              : "cursor-not-allowed bg-ink/10 text-ink-faint",
          )}
        >
          {posting ? "sending…" : "send it"}
        </button>
      </div>
    </motion.section>
  );
}

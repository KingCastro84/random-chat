"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import type { FeedPost } from "@/types";
import { TAGS, cls, hashTilt } from "@/lib/util";
import { TimeAgo } from "@/components/TimeAgo";
import { sound } from "@/lib/sound";
import { AutoTextarea } from "@/components/AutoTextarea";

const TAG_STYLES: Record<string, string> = {
  story: "border-ink/50 text-ink-soft bg-paper/60",
  advice: "border-signal text-signal bg-signal/10",
  vent: "border-[#7c3fa8] text-[#7c3fa8] bg-[#7c3fa8]/10",
  win: "border-verd text-verd bg-verd/10",
};

export function PostCard({
  post,
  userId,
  index,
}: {
  post: FeedPost;
  userId: number;
  index: number;
}) {
  const router = useRouter();
  const [upvotes, setUpvotes] = useState(post.upvotes);
  const [voted, setVoted] = useState(post.myVoted);
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const tilt = hashTilt(post.id);

  async function vote() {
    sound.upvote();
    const nextVoted = !voted;
    setVoted(nextVoted);
    setUpvotes((n) => n + (nextVoted ? 1 : -1));
    const res = await fetch(`/api/posts/${post.id}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) {
      setVoted(!nextVoted);
      setUpvotes((n) => n + (nextVoted ? -1 : 1));
    }
  }

  async function addComment() {
    if (comment.trim().length < 2 || sending) return;
    sound.click();
    setSending(true);
    const res = await fetch(`/api/posts/${post.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, body: comment.trim() }),
    });
    setSending(false);
    if (res.ok) {
      sound.matchFound();
      setComment("");
      router.refresh();
    }
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: Math.min(index * 0.07, 0.6),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ rotate: 0, y: -3 }}
      style={{ rotate: tilt }}
      className="group relative border-2 border-ink bg-cream p-5 shadow-hard transition-shadow hover:shadow-hard-lg"
    >
      <header className="flex items-center gap-3">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center border-2 border-ink font-display text-base font-extrabold text-cream shadow-hard-sm"
          style={{ backgroundColor: post.color }}
        >
          {post.displayName?.[0]?.toUpperCase() || post.handle[0].toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-ui text-xs font-bold text-ink">
            @{post.handle}
            {post.displayName && (
              <span className="ml-1.5 font-normal text-ink-faint">
                ({post.displayName})
              </span>
            )}
          </p>
          <p className="font-ui text-[10px] uppercase tracking-[0.14em] text-ink-faint">
            <TimeAgo date={post.createdAt} />
          </p>
        </div>
        <span
          className={cls(
            "ml-auto -rotate-2 border-2 px-2.5 py-0.5 font-ui text-[10px] font-bold uppercase tracking-[0.16em] shadow-hard-sm",
            TAG_STYLES[post.tag] ?? TAG_STYLES.story,
          )}
        >
          {TAGS[post.tag as keyof typeof TAGS]?.label ?? post.tag}
        </span>
      </header>

      <h3 className="mt-3 font-display text-[22px] font-bold leading-tight text-ink">
        {post.title}
      </h3>
      {post.body && (
        <p className="mt-2.5 max-w-2xl whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-soft">
          {post.body}
        </p>
      )}

      {post.tag === "advice" && (
        <div className="mt-3 flex items-center gap-2 border-l-2 border-signal bg-signal/5 px-3 py-1.5 font-ui text-xs text-signal">
          <span className="font-bold">Advice requested:</span>
          <span className="text-ink-soft">Leave your perspective below—strangers appreciate honest takes.</span>
        </div>
      )}

      <footer className="mt-4 flex items-center gap-2 border-t-2 border-dotted border-ink/20 pt-3">
        <motion.button
          onClick={vote}
          whileTap={{ scale: 0.9, rotate: -8 }}
          className={cls(
            "flex items-center gap-1.5 border-2 px-3 py-1 font-ui text-xs font-bold transition-all",
            voted
              ? "border-ink bg-signal text-cream shadow-hard-sm"
              : "border-ink/40 text-ink-soft hover:border-ink hover:text-ink hover:bg-ink/5",
          )}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <path d="M6 1l5 8H1z" />
          </svg>
          {upvotes}
        </motion.button>

        <button
          onClick={() => {
            sound.click();
            setOpen((o) => !o);
          }}
          className={cls(
            "flex items-center gap-1.5 border-2 px-3 py-1 font-ui text-xs font-bold transition-all",
            open
              ? "border-ink bg-ink text-cream shadow-hard-sm"
              : "border-ink/40 text-ink-soft hover:border-ink hover:text-ink hover:bg-ink/5",
          )}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M1 1h10v7H6L2 11V8H1z" />
          </svg>
          {post.comments.length} {post.comments.length === 1 ? "stranger reply" : "stranger replies"}
        </button>

        <span className="ml-auto hidden font-ui text-[10px] uppercase tracking-[0.16em] text-ink-faint sm:block">
          {post.comments.length === 0 ? "be the first to reply" : "join the thread"}
        </span>
      </footer>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-3 border-l-2 border-ink/20 pl-4 pt-1">
              {post.comments.length === 0 && (
                <div className="bg-paper p-3 font-ui text-xs text-ink-faint">
                  no words yet. jump in and give honest feedback or advice.
                </div>
              )}
              {post.comments.map((c) => (
                <div key={c.id} className="flex gap-2.5 rounded bg-paper/50 p-2.5 transition-colors hover:bg-paper">
                  <span
                    className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center border-2 border-ink font-display text-[11px] font-bold text-cream"
                    style={{ backgroundColor: c.color }}
                  >
                    {(c.body && c.handle ? c.handle[0] : "s").toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="font-ui text-[11px] font-bold text-ink">
                      @{c.handle}
                      <span className="ml-2 font-normal text-ink-faint">
                        <TimeAgo date={c.createdAt} />
                      </span>
                    </p>
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">
                      {c.body}
                    </p>
                  </div>
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <AutoTextarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter sends, Shift+Enter adds a new line
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      addComment();
                    }
                  }}
                  placeholder="give constructive advice or share your perspective… (shift+enter for a new line)"
                  className="min-w-0 flex-1 resize-none border-2 border-ink/30 bg-paper px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-ink"
                />
                <button
                  onClick={addComment}
                  disabled={sending || comment.trim().length < 2}
                  className="border-2 border-ink bg-ink px-4 py-2 font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-cream transition-all hover:bg-signal hover:border-signal disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {sending ? "posting…" : "reply"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

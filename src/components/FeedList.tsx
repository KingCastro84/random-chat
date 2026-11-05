"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { FeedPost } from "@/types";
import { TAGS, cls, type TagKey } from "@/lib/util";
import { sound } from "@/lib/sound";
import { PostCard } from "./PostCard";
import { AdSlot } from "./AdSlot";

type SortMode = "freshest" | "supported" | "advice_first";

export function FeedList({
  posts,
  userId,
}: {
  posts: FeedPost[];
  userId: number;
}) {
  const [filter, setFilter] = useState<"all" | TagKey>("all");
  const [sort, setSort] = useState<SortMode>("freshest");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: posts.length };
    for (const p of posts) c[p.tag] = (c[p.tag] ?? 0) + 1;
    return c;
  }, [posts]);

  const visible = useMemo(() => {
    let list = filter === "all" ? [...posts] : posts.filter((p) => p.tag === filter);

    if (sort === "supported") {
      list.sort((a, b) => b.upvotes - a.upvotes);
    } else if (sort === "advice_first") {
      list.sort((a, b) => {
        if (a.tag === "advice" && b.tag !== "advice") return -1;
        if (b.tag === "advice" && a.tag !== "advice") return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return list;
  }, [posts, filter, sort]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-ink/20 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-ui text-[10px] uppercase tracking-[0.18em] text-ink-faint">
            filter:
          </span>
          {(["all", ...Object.keys(TAGS)] as Array<"all" | TagKey>).map((k) => (
            <button
              key={k}
              onClick={() => {
                sound.click();
                setFilter(k);
              }}
              className={cls(
                "border-2 px-2.5 py-1 font-ui text-[11px] font-bold uppercase tracking-[0.12em] transition-all duration-150",
                filter === k
                  ? "border-ink bg-ink text-cream shadow-hard-sm"
                  : "border-ink/35 text-ink-soft hover:border-ink hover:text-ink",
              )}
            >
              {k} {k !== "all" && <span className="opacity-60">{counts[k] ?? 0}</span>}
            </button>
          ))}
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-1.5 font-ui text-xs">
          <span className="text-[10px] uppercase tracking-[0.16em] text-ink-faint">
            sort:
          </span>
          {[
            { id: "freshest", label: "freshest" },
            { id: "supported", label: "top supported" },
            { id: "advice_first", label: "advice wanted" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => {
                sound.click();
                setSort(s.id as SortMode);
              }}
              className={cls(
                "rounded px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] transition-colors",
                sort === s.id
                  ? "bg-signal text-cream font-bold"
                  : "text-ink-soft hover:text-ink hover:bg-ink/5"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {visible.length === 0 && (
          <div className="border-2 border-dashed border-ink/40 bg-cream p-10 text-center shadow-hard-sm">
            <p className="font-display text-xl font-bold">quiet on this frequency</p>
            <p className="mt-1 text-sm text-ink-soft">
              be the first stranger to speak up or ask for advice.
            </p>
          </div>
        )}
        {visible.map((p, i) => (
          <div key={p.id} className="space-y-5">
            <PostCard post={p} userId={userId} index={i} />
            {i % 4 === 3 && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: Math.min((i + 1) * 0.07, 0.6) }}
              >
                <AdSlot variant="feed" />
              </motion.div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

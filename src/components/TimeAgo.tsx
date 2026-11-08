"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { formatExactTime, timeAgo } from "@/lib/util";

/* One shared timer for every <TimeAgo> on the page, so a long feed doesn't
   create hundreds of intervals. It also refreshes when the tab wakes up. */
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!timer) {
    timer = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
      document.removeEventListener("visibilitychange", tick);
    }
  };
}

const noopSubscribe = () => () => {};

/**
 * Live relative time ("2 minutes ago") that keeps itself up to date.
 * Hover for the exact local date and time.
 */
export function TimeAgo({
  date,
  className,
}: {
  date: Date | string | number;
  className?: string;
}) {
  const [, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((n) => n + 1)), []);

  // false while server-rendering/hydrating, true afterwards. The exact time
  // is only added once mounted so the server never guesses the viewer's timezone.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;

  return (
    <time
      dateTime={d.toISOString()}
      title={mounted ? formatExactTime(d) : undefined}
      className={className}
      suppressHydrationWarning
    >
      {timeAgo(d)}
    </time>
  );
}

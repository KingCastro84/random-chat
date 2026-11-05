"use client";

import { useEffect, useState } from "react";

const CHARS = "▓▒░<>/\\*#%&@!?+=";

/** Decode-scramble a piece of text once on mount. */
export function Scramble({
  text,
  className,
  delay = 0,
  duration = 900,
}: {
  text: string;
  className?: string;
  delay?: number;
  duration?: number;
}) {
  const [out, setOut] = useState(text);

  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      if (t < 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const locked = Math.floor(t * text.length);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === " ") {
          s += " ";
          continue;
        }
        s +=
          i < locked
            ? ch
            : CHARS[Math.floor(Math.random() * CHARS.length)];
      }
      setOut(t >= 1 ? text : s);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, delay, duration]);

  return (
    <span className={className} aria-label={text}>
      {out}
    </span>
  );
}

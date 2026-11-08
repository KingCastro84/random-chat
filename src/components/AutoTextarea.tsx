"use client";

import { useEffect, useRef, type TextareaHTMLAttributes } from "react";

/**
 * A textarea that grows with its content (up to maxHeight, then scrolls).
 * There is intentionally NO character or word limit.
 */
export function AutoTextarea({
  maxHeight = 180,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { maxHeight?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [props.value, maxHeight]);

  return <textarea ref={ref} rows={1} {...props} />;
}

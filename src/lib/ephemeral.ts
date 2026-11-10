/** Self-destruct timers (Pro). */

export const TTL_PRESETS = [
  { label: "10 seconds", secs: 10 },
  { label: "1 minute", secs: 60 },
  { label: "1 hour", secs: 3600 },
  { label: "24 hours", secs: 86_400 },
  { label: "7 days", secs: 604_800 },
] as const;

export const TTL_MIN_SEC = 5;
export const TTL_MAX_SEC = 30 * 86_400;

export function parseTtl(
  v: unknown,
): { ok: true; secs: number | null } | { ok: false; error: string } {
  if (v === undefined || v === null || v === "" || v === 0) return { ok: true, secs: null };
  const n = Number(v);
  if (!Number.isFinite(n) || n < TTL_MIN_SEC || n > TTL_MAX_SEC) {
    return { ok: false, error: "the timer must be between 5 seconds and 30 days" };
  }
  return { ok: true, secs: Math.round(n) };
}

export function isExpired(
  m: { expiresAt?: Date | string | null },
  now: number = Date.now(),
): boolean {
  return !!m.expiresAt && new Date(m.expiresAt).getTime() <= now;
}

/** "8s", "12m", "3h", "2d" */
export function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.ceil(m / 60);
  if (h < 48) return `${h}h`;
  return `${Math.ceil(h / 24)}d`;
}

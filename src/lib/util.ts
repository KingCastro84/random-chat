function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
}

/**
 * Relative time in plain words: "just now", "2 minutes ago", "3 hours ago",
 * "2 days ago", "3 weeks ago", "2 months ago", "1 year ago".
 * Timestamps slightly in the future (clock skew, scheduled replies) read "just now".
 */
export function timeAgo(
  input: Date | string | number,
  nowMs: number = Date.now(),
): string {
  const t = new Date(input).getTime();
  if (Number.isNaN(t)) return "";
  const secs = Math.floor((nowMs - t) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return plural(mins, "minute");
  const hours = Math.floor(mins / 60);
  if (hours < 24) return plural(hours, "hour");
  const days = Math.floor(hours / 24);
  if (days < 7) return plural(days, "day");
  if (days < 30) return plural(Math.floor(days / 7), "week");
  if (days < 365) return plural(Math.max(1, Math.floor(days / 30.44)), "month");
  return plural(Math.floor(days / 365), "year");
}

/** Exact local date + time, shown on hover: "Sun, Nov 8, 2026, 2:32 PM" */
export function formatExactTime(input: Date | string | number): string {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function cls(
  ...parts: Array<string | false | null | undefined>
): string {
  return parts.filter(Boolean).join(" ");
}

/** Deterministic tiny tilt (degrees) per id — the "scattered postcards" feel */
export function hashTilt(id: number): number {
  const r = (((id * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  return Number((r * 0.55).toFixed(2));
}

export const AVATAR_COLORS = [
  "#FF4D12",
  "#14574A",
  "#E8A33D",
  "#3157D0",
  "#8A4FBF",
  "#C43A6B",
];

export const TAGS = {
  story: { label: "story", blurb: "it just happened" },
  advice: { label: "advice", blurb: "point me somewhere" },
  vent: { label: "vent", blurb: "holding it in" },
  win: { label: "win", blurb: "small victory" },
} as const;

export type TagKey = keyof typeof TAGS;

export function isTagKey(v: string): v is TagKey {
  return v in TAGS;
}

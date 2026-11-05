export function timeAgo(input: Date | string | number): string {
  const d = typeof input === "object" ? input : new Date(input);
  const s = Math.max(1, Math.floor((Date.now() - d.getTime()) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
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

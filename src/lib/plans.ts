/**
 * Free vs Pro. Every limit lives here — change a number and the whole app
 * (server checks AND client hints) follows.  `null` means "unlimited".
 */
export type Plan = "free" | "pro";

export type PlanLimits = {
  maxPins: number | null;
  imageMB: number;
  voiceSec: number;
  searchDays: number | null;
  selfDestruct: boolean;
};

export const LIMITS: Record<Plan, PlanLimits> = {
  free: { maxPins: 3, imageMB: 5, voiceSec: 120, searchDays: 30, selfDestruct: false },
  pro: { maxPins: null, imageMB: 25, voiceSec: 900, searchDays: null, selfDestruct: true },
};

type PlanFields =
  | { plan?: string | null; proUntil?: Date | string | null }
  | null
  | undefined;

/** A user is Pro if plan="pro" and the subscription hasn't lapsed. */
export function planOf(u: PlanFields, now: number = Date.now()): Plan {
  if (!u || u.plan !== "pro") return "free";
  if (u.proUntil === null || u.proUntil === undefined) return "pro";
  return new Date(u.proUntil).getTime() > now ? "pro" : "free";
}

export const isPro = (u: PlanFields, now?: number) => planOf(u, now) === "pro";
export const limitsOf = (u: PlanFields, now?: number) => LIMITS[planOf(u, now)];

/** Oldest timestamp (ms) a plan may search back to; null = whole history. */
export function searchCutoff(plan: Plan, now: number = Date.now()): number | null {
  const days = LIMITS[plan].searchDays;
  return days === null ? null : now - days * 86_400_000;
}

export function fmtDuration(sec: number): string {
  return sec % 60 === 0 && sec >= 60 ? `${sec / 60} min` : `${sec} sec`;
}

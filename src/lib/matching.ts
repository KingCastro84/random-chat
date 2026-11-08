import { acceptsDistance, distanceKm, type MatchPref } from "./geo";

export type Waiting = {
  userId: number;
  since: Date;
  pref: MatchPref;
  lat: number | null;
  lng: number | null;
};

/**
 * Choose the best waiting human for `me`.
 *
 * A pairing only happens if BOTH people's preferences are satisfied by the
 * distance between them (someone who wants "close by" is never paired with
 * a stranger 5,000 km away just because they were first in line).
 * Anyone whose location is unknown only pairs with people who chose "anyone".
 *
 * Among compatible people:
 *   close by  -> nearest first
 *   far away  -> farthest first
 *   anyone    -> longest-waiting first
 */
export function pickHuman(
  me: Waiting,
  pool: Waiting[],
): { other: Waiting; km: number | null } | null {
  const fits: Array<{ other: Waiting; km: number | null }> = [];
  for (const other of pool) {
    if (other.userId === me.userId) continue;
    const km = distanceKm(me, other);
    if (acceptsDistance(me.pref, km) && acceptsDistance(other.pref, km)) {
      fits.push({ other, km });
    }
  }
  if (fits.length === 0) return null;

  fits.sort((a, b) => {
    if (me.pref === "near" && a.km !== b.km) {
      return (a.km ?? Infinity) - (b.km ?? Infinity);
    }
    if (me.pref === "far" && a.km !== b.km) {
      return (b.km ?? -1) - (a.km ?? -1);
    }
    return a.other.since.getTime() - b.other.since.getTime();
  });
  return fits[0];
}

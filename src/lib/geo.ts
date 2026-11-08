/**
 * Location helpers: distance maths, match preferences, and privacy rounding.
 *
 * Privacy model:
 *  - stored coordinates are rounded to 2 decimals (~1 km)
 *  - other users NEVER receive coordinates, only a bucketed distance
 *    ("within 5 km", "about 45 km", "about 3,400 km")
 *  - resident bots have no location at all
 */

export type MatchPref = "near" | "far" | "anyone";

/** "close by" means within this many km */
export const NEAR_MAX_KM = 100;
/** "far away" means at least this many km apart */
export const FAR_MIN_KM = 1500;

export const PREFS: Record<MatchPref, { label: string; blurb: string }> = {
  near: { label: "close by", blurb: `within ${NEAR_MAX_KM} km` },
  anyone: { label: "anyone", blurb: "wherever they are" },
  far: { label: "far away", blurb: `${FAR_MIN_KM.toLocaleString("en-US")}+ km apart` },
};

export function isPref(v: unknown): v is MatchPref {
  return v === "near" || v === "far" || v === "anyone";
}

export type Coords = { lat: number; lng: number };
type MaybeCoords =
  | { lat: number | null | undefined; lng: number | null | undefined }
  | null
  | undefined;

/** Validate + round (~1 km) raw coordinates. Returns null if missing/invalid. */
export function parseCoords(lat: unknown, lng: unknown): Coords | null {
  if (lat === null || lat === undefined || lat === "") return null;
  if (lng === null || lng === undefined || lng === "") return null;
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (Math.abs(la) > 90 || Math.abs(ln) > 180) return null;
  return {
    lat: Math.round(la * 100) / 100,
    lng: Math.round(ln * 100) / 100,
  };
}

/** Great-circle distance in km (haversine). Null if either side has no location. */
export function distanceKm(a: MaybeCoords, b: MaybeCoords): number | null {
  if (!a || !b) return null;
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Does a distance satisfy a preference? Unknown distance only satisfies "anyone". */
export function acceptsDistance(pref: MatchPref, km: number | null): boolean {
  if (pref === "anyone") return true;
  if (km === null) return false;
  return pref === "near" ? km <= NEAR_MAX_KM : km >= FAR_MIN_KM;
}

/**
 * Coarsen a distance before it leaves the server, so repeated lookups can't
 * be used to pinpoint someone. A value of 5 means "5 km or less".
 */
export function bucketKm(km: number): number {
  if (km <= 5) return 5;
  if (km < 100) return Math.round(km / 5) * 5;
  if (km < 1000) return Math.round(km / 50) * 50;
  return Math.round(km / 100) * 100;
}

/** Human wording for an (already bucketed) distance. */
export function formatDistance(km: number | null | undefined): string {
  if (km === null || km === undefined) return "location not shared";
  if (km <= 5) return "within 5 km";
  return `about ${km.toLocaleString("en-US")} km away`;
}

/** Fallback for people who block GPS: a few big cities (city-centre coordinates). */
export const CITIES: Array<{ name: string; lat: number; lng: number }> = [
  { name: "Nairobi", lat: -1.29, lng: 36.82 },
  { name: "Mombasa", lat: -4.04, lng: 39.67 },
  { name: "Kampala", lat: 0.35, lng: 32.58 },
  { name: "Dar es Salaam", lat: -6.79, lng: 39.21 },
  { name: "Addis Ababa", lat: 9.03, lng: 38.74 },
  { name: "Lagos", lat: 6.52, lng: 3.38 },
  { name: "Accra", lat: 5.6, lng: -0.19 },
  { name: "Cairo", lat: 30.04, lng: 31.24 },
  { name: "Casablanca", lat: 33.57, lng: -7.59 },
  { name: "Johannesburg", lat: -26.2, lng: 28.05 },
  { name: "Cape Town", lat: -33.92, lng: 18.42 },
  { name: "London", lat: 51.51, lng: -0.13 },
  { name: "Paris", lat: 48.86, lng: 2.35 },
  { name: "Berlin", lat: 52.52, lng: 13.4 },
  { name: "Madrid", lat: 40.42, lng: -3.7 },
  { name: "Rome", lat: 41.9, lng: 12.5 },
  { name: "Istanbul", lat: 41.01, lng: 28.98 },
  { name: "Moscow", lat: 55.76, lng: 37.62 },
  { name: "Dubai", lat: 25.2, lng: 55.27 },
  { name: "Mumbai", lat: 19.08, lng: 72.88 },
  { name: "Delhi", lat: 28.61, lng: 77.21 },
  { name: "Karachi", lat: 24.86, lng: 67.01 },
  { name: "Dhaka", lat: 23.81, lng: 90.41 },
  { name: "Bangkok", lat: 13.76, lng: 100.5 },
  { name: "Jakarta", lat: -6.21, lng: 106.85 },
  { name: "Singapore", lat: 1.35, lng: 103.82 },
  { name: "Manila", lat: 14.6, lng: 120.98 },
  { name: "Hong Kong", lat: 22.32, lng: 114.17 },
  { name: "Shanghai", lat: 31.23, lng: 121.47 },
  { name: "Beijing", lat: 39.9, lng: 116.41 },
  { name: "Seoul", lat: 37.57, lng: 126.98 },
  { name: "Tokyo", lat: 35.68, lng: 139.69 },
  { name: "Sydney", lat: -33.87, lng: 151.21 },
  { name: "Auckland", lat: -36.85, lng: 174.76 },
  { name: "New York", lat: 40.71, lng: -74.01 },
  { name: "Toronto", lat: 43.65, lng: -79.38 },
  { name: "Chicago", lat: 41.88, lng: -87.63 },
  { name: "Los Angeles", lat: 34.05, lng: -118.24 },
  { name: "Mexico City", lat: 19.43, lng: -99.13 },
  { name: "Bogotá", lat: 4.71, lng: -74.07 },
  { name: "Lima", lat: -12.05, lng: -77.04 },
  { name: "São Paulo", lat: -23.55, lng: -46.63 },
  { name: "Buenos Aires", lat: -34.6, lng: -58.38 },
];

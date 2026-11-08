-- Adds location + distance-preference matching.
-- Safe to run more than once. Only needed if you use PostgreSQL (DATABASE_URL set);
-- the built-in local store picks the new fields up automatically.
-- Alternative: `npx drizzle-kit push` reads src/db/schema.ts and does the same.

ALTER TABLE users       ADD COLUMN IF NOT EXISTS "lat"               double precision;
ALTER TABLE users       ADD COLUMN IF NOT EXISTS "lng"               double precision;
ALTER TABLE users       ADD COLUMN IF NOT EXISTS "locationUpdatedAt" timestamptz;

ALTER TABLE match_queue ADD COLUMN IF NOT EXISTS "pref"   text NOT NULL DEFAULT 'anyone';
ALTER TABLE match_queue ADD COLUMN IF NOT EXISTS "lat"    double precision;
ALTER TABLE match_queue ADD COLUMN IF NOT EXISTS "lng"    double precision;
ALTER TABLE match_queue ADD COLUMN IF NOT EXISTS "seenAt" timestamptz NOT NULL DEFAULT now();

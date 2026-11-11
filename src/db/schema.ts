import {
  pgTable,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  uniqueIndex,
  unique,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  handle: text().notNull(),
  displayName: text(),
  bio: text(),
  color: text().notNull().default("#FF4D12"),
  isBot: boolean().notNull().default(false),
  // approximate location (rounded to ~1 km). Never sent to other users.
  lat: doublePrecision(),
  lng: doublePrecision(),
  locationUpdatedAt: timestamp({ withTimezone: true }),
  // free | pro. Pro is active while proUntil is in the future (null = no expiry).
  plan: text().notNull().default("free"),
  proUntil: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const posts = pgTable(
  "posts",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),
    userId: integer().notNull().references(() => users.id),
    title: text().notNull(),
    body: text().notNull().default(""),
    tag: text().notNull().default("story"),
    upvotes: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("posts_created_at_idx").on(t.createdAt)],
);

export const votes = pgTable(
  "votes",
  {
    postId: integer().notNull().references(() => posts.id),
    userId: integer().notNull().references(() => users.id),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("votes_post_user_uq").on(t.postId, t.userId)],
);

export const comments = pgTable(
  "comments",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),
    postId: integer().notNull().references(() => posts.id),
    userId: integer().notNull().references(() => users.id),
    body: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("comments_post_idx").on(t.postId)],
);

export const matchQueue = pgTable(
  "match_queue",
  {
    userId: integer().primaryKey().references(() => users.id),
    since: timestamp({ withTimezone: true }).notNull().defaultNow(),
    // who they want to meet: near | far | anyone
    pref: text().notNull().default("anyone"),
    // snapshot of their location when the search started
    lat: doublePrecision(),
    lng: doublePrecision(),
    // refreshed on every poll, so people who closed the tab drop out of matching
    seenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("queue_since_idx").on(t.since)],
);

export const matches = pgTable(
  "matches",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),
    userA: integer().notNull().references(() => users.id),
    userB: integer().notNull().references(() => users.id),
    // active = live in the shuffle room · saved = both people kept it (lives in the inbox) · ended = dissolved
    status: text().notNull().default("active"),
    // each person's consent to keep the chat; it is only saved when BOTH are true
    keepA: boolean().notNull().default(false),
    keepB: boolean().notNull().default(false),
    // per-person inbox state: pin time (null = not pinned) and favourite flag
    pinnedAtA: timestamp({ withTimezone: true }),
    pinnedAtB: timestamp({ withTimezone: true }),
    favA: boolean().notNull().default(false),
    favB: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index("matches_user_idx").on(t.userA, t.userB)],
);

export const messages = pgTable(
  "messages",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),
    matchId: integer().notNull().references(() => matches.id),
    senderId: integer().notNull().references(() => users.id),
    body: text().notNull(),
    // text | image | voice. For image/voice, body holds an optional caption.
    kind: text().notNull().default("text"),
    fileId: text(),
    mime: text(),
    size: integer(),
    durationSec: integer(),
    // self-destruct (Pro): the message and its file are deleted after this moment
    expiresAt: timestamp({ withTimezone: true }),
    // createdAt may be slightly in the future for scheduled stranger replies
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_match_idx").on(t.matchId, t.createdAt)],
);

export const ads = pgTable("ads", {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  name: text().notNull(),
  tagline: text().notNull(),
  cta: text().notNull().default("Learn more"),
  link: text().notNull().default("https://example.com"),
  theme: text().notNull().default("ember"), // ember | pine | cobalt | plum | slate
  cpm: integer().notNull().default(250), // in cents, e.g. 250 = $2.50 CPM
  impressions: integer().notNull().default(0),
  clicks: integer().notNull().default(0),
  enabled: boolean().notNull().default(true),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// One game at a time per chat. p0 = whoever invited; state is the engine's JSON.
export const games = pgTable(
  "games",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),
    matchId: integer().notNull().references(() => matches.id),
    type: text().notNull(), // tictactoe | chess | ludo | tag | crazy8
    status: text().notNull().default("invited"), // invited | active | finished | declined | closed
    p0: integer().notNull().references(() => users.id),
    p1: integer().notNull().references(() => users.id),
    state: text().notNull().default("{}"),
    winnerId: integer(),
    result: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("games_match_idx").on(t.matchId)],
);

// Businesses that appear as suggestions when someone writes about a problem they solve.
export const businesses = pgTable(
  "businesses",
  {
    id: integer().primaryKey().generatedByDefaultAsIdentity(),
    ownerId: integer().notNull().references(() => users.id),
    name: text().notNull(),
    tagline: text().notNull(),
    category: text().notNull(),
    keywords: text().notNull().default(""), // comma separated
    link: text().notNull(),
    cta: text().notNull().default("Visit"),
    scope: text().notNull().default("online"), // online | local
    city: text(),
    lat: doublePrecision(),
    lng: doublePrecision(),
    radiusKm: integer(),
    enabled: boolean().notNull().default(true),
    impressions: integer().notNull().default(0),
    clicks: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("businesses_owner_idx").on(t.ownerId)],
);

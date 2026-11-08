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
    status: text().notNull().default("active"), // active | ended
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

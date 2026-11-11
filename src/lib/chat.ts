import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { games, matches, messages } from "@/db/schema";
import { removeFile } from "@/lib/files";
import { isExpired } from "@/lib/ephemeral";
import type { ChatMessage } from "@/types";

type MessageRow = typeof messages.$inferSelect;
export type MatchRowFull = typeof matches.$inferSelect;

/** which side of the match is this user? */
export function sideOf(m: { userA: number; userB: number }, uid: number): "A" | "B" | null {
  return m.userA === uid ? "A" : m.userB === uid ? "B" : null;
}

export const partnerOf = (m: { userA: number; userB: number }, uid: number) =>
  m.userA === uid ? m.userB : m.userA;

/** Delete messages whose self-destruct time has passed — and their files. */
export async function purgeExpired(matchId: number): Promise<void> {
  const now = Date.now();
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.matchId, matchId), lte(messages.expiresAt, new Date(now))));
  // re-check in JS: never trust a store to compare null/undefined dates for us
  for (const r of rows.filter((r) => isExpired(r, now))) {
    await db.delete(messages).where(eq(messages.id, r.id));
    await removeFile(r.fileId);
  }
}

/**
 * The chat dissolves for both people: every message's text, photo and voice
 * note is erased, and the game is deleted. Empty rows are kept on purpose so the
 * home page's "messages exchanged" counter doesn't shrink each time a chat ends;
 * they hold no text, no file and no link to a conversation.
 */
export async function dissolveMatch(matchId: number): Promise<void> {
  const rows = await db.select().from(messages).where(eq(messages.matchId, matchId));
  for (const r of rows) await removeFile(r.fileId);
  await db
    .update(messages)
    .set({ body: "", kind: "text", fileId: null, mime: null, size: null, durationSec: null })
    .where(eq(messages.matchId, matchId));
  await db.delete(games).where(eq(games.matchId, matchId));
  await db
    .update(matches)
    .set({ status: "ended", endedAt: new Date() })
    .where(eq(matches.id, matchId));
}

export function toClientMessage(m: MessageRow): ChatMessage {
  return {
    id: m.id,
    senderId: m.senderId,
    body: m.body,
    createdAt: m.createdAt,
    kind: (m.kind as ChatMessage["kind"]) ?? "text",
    fileUrl: m.fileId ? `/api/files/${m.fileId}` : null,
    mime: m.mime ?? null,
    durationSec: m.durationSec ?? null,
    expiresAt: m.expiresAt ?? null,
  };
}

/** human preview for inbox rows */
export function previewOf(m: MessageRow): string {
  if (m.kind === "image") return m.body ? `photo · ${m.body}` : "photo";
  if (m.kind === "voice") return "voice note";
  return m.body;
}

/** The match, only if `uid` is in it and it's in one of the allowed states. */
export async function getMatchFor(
  matchId: number,
  uid: number,
  statuses: string[] = ["active", "saved"],
): Promise<MatchRowFull | null> {
  const [m] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
  if (!m || (m.userA !== uid && m.userB !== uid) || !statuses.includes(m.status)) return null;
  return m;
}

/** every saved chat this person is in */
export async function listMyThreads(uid: number): Promise<MatchRowFull[]> {
  const [a, b] = await Promise.all([
    db.select().from(matches).where(eq(matches.userA, uid)),
    db.select().from(matches).where(eq(matches.userB, uid)),
  ]);
  return [...a, ...b].filter((m) => m.status === "saved");
}

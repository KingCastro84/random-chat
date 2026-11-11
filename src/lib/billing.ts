import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

/**
 * Entitlement helpers. Real payments are NOT wired up yet: when you connect a
 * processor (Stripe, Flutterwave, M-Pesa/Daraja …), call grantPro() from its
 * "payment succeeded" webhook and revokePro() when a subscription ends.
 */
export async function grantPro(userId: number, days = 30): Promise<Date> {
  const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const now = Date.now();
  const current = u?.plan === "pro" && u.proUntil ? new Date(u.proUntil).getTime() : 0;
  const until = new Date(Math.max(now, current) + days * 86_400_000);
  await db.update(users).set({ plan: "pro", proUntil: until }).where(eq(users.id, userId));
  return until;
}

export async function revokePro(userId: number): Promise<void> {
  await db.update(users).set({ plan: "free", proUntil: null }).where(eq(users.id, userId));
}

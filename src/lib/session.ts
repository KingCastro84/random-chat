import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function getSessionHandle(): Promise<string | null> {
  const store = await cookies();
  return store.get("rnd_handle")?.value ?? null;
}

export async function getSessionUser() {
  const handle = await getSessionHandle();
  if (!handle) return null;
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.handle, handle))
    .limit(1);
  return rows[0] ?? null;
}

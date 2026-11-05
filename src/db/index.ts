import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { localDb } from "./localAdapter";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

let dbInstance: any;

if (databaseUrl) {
  try {
    const globalForDb = globalThis as typeof globalThis & {
      __arenaNextJsPostgresqlPool?: Pool;
    };

    const pool =
      globalForDb.__arenaNextJsPostgresqlPool ??
      new Pool({
        connectionString: databaseUrl,
      });

    if (process.env.NODE_ENV !== "production") {
      globalForDb.__arenaNextJsPostgresqlPool = pool;
    }

    dbInstance = drizzle(pool, { schema });
  } catch (e) {
    console.warn("PostgreSQL connection failed, using local embedded store:", e);
    dbInstance = localDb;
  }
} else {
  dbInstance = localDb;
}

export const db: NodePgDatabase<typeof schema> = dbInstance as unknown as NodePgDatabase<typeof schema>;

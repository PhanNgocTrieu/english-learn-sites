import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "../lib/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

export function createDatabase(url: string): { db: Database; pool: Pool } {
  const pool = new Pool({ connectionString: url });
  return { db: drizzle(pool, { schema }), pool };
}

// Giữ một pool duy nhất khi Next.js nạp lại module lúc phát triển.
const globalStore = globalThis as { appDatabase?: Database };

export function getDb(): Database {
  globalStore.appDatabase ??= createDatabase(getEnv().DATABASE_URL).db;
  return globalStore.appDatabase;
}

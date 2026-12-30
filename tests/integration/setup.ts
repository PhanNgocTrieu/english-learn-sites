import { sql } from "drizzle-orm";
import { afterAll, beforeEach } from "vitest";
import { createDatabase } from "@/db/client";
import { testDatabaseUrl } from "../database";

const { db, pool } = createDatabase(testDatabaseUrl("TEST_DATABASE_URL"));

export { db };

beforeEach(async () => {
  const { rows } = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`,
  );
  const tables = rows.map((row) => sql.identifier(row.tablename));
  await db.execute(sql`truncate ${sql.join(tables, sql`, `)} cascade`);
});

afterAll(() => pool.end());

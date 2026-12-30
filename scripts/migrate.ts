import "./env";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabase } from "../src/db/client";
import { getEnv } from "../src/lib/env";

const { db, pool } = createDatabase(getEnv().DATABASE_URL);
try {
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Đã cập nhật cấu trúc database.");
} finally {
  await pool.end();
}

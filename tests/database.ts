import "../scripts/env";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { createDatabase } from "../src/db/client";

type TestDatabaseVariable = "TEST_DATABASE_URL" | "E2E_DATABASE_URL";

/** Đọc URL database test. Tên phải kết thúc bằng _test hoặc _e2e để không bao giờ xóa nhầm dữ liệu thật. */
export function testDatabaseUrl(variable: TestDatabaseVariable): string {
  const url = process.env[variable];
  if (!url) throw new Error(`Thiếu ${variable}. Xem .env.example.`);
  if (!/_(test|e2e)$/.test(new URL(url).pathname)) {
    throw new Error(`${variable} phải trỏ tới database có tên kết thúc bằng _test hoặc _e2e.`);
  }
  return url;
}

/** Tạo lại database test từ đầu và chạy mọi migration. */
export async function recreateDatabase(url: string): Promise<void> {
  const admin = new URL(url);
  const name = admin.pathname.slice(1);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.href });
  await client.connect();
  try {
    await client.query(`drop database if exists ${client.escapeIdentifier(name)} with (force)`);
    await client.query(`create database ${client.escapeIdentifier(name)}`);
  } finally {
    await client.end();
  }
  const { db, pool } = createDatabase(url);
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}

import "./env";
import { createDatabase } from "../src/db/client";
import { getEnv } from "../src/lib/env";
import { readExamConfigs, syncExam } from "../src/modules/exams/config";

const { db, pool } = createDatabase(getEnv().DATABASE_URL);
try {
  for (const config of await readExamConfigs("config/exams")) {
    const { keptParts } = await syncExam(db, config);
    console.log(`Đã nạp ${config.name}.`);
    if (keptParts.length > 0) console.warn(`  Vẫn giữ part không còn trong cấu hình: ${keptParts.join(", ")}.`);
  }
} finally {
  await pool.end();
}

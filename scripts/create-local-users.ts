import "./env";
import { createDatabase } from "../src/db/client";
import { assertSafeIdentity } from "../src/lib/current-user";
import { getEnv } from "../src/lib/env";
import { createLocalUsers } from "../src/lib/local-users";

assertSafeIdentity();
const { db, pool } = createDatabase(getEnv().DATABASE_URL);
try {
  await createLocalUsers(db);
  console.log("Đã có tài khoản cục bộ: Người học, Quản trị viên.");
} finally {
  await pool.end();
}

import { createDatabase } from "../../src/db/client";
import { createLocalUsers } from "../../src/lib/local-users";
import { readExamConfigs, syncExam } from "../../src/modules/exams/config";
import { recreateDatabase, testDatabaseUrl } from "../database";

const url = testDatabaseUrl("E2E_DATABASE_URL");
await recreateDatabase(url);
const { db, pool } = createDatabase(url);
for (const config of await readExamConfigs("config/exams")) await syncExam(db, config);
await createLocalUsers(db);
await pool.end();

import { eq } from "drizzle-orm";
import { createDatabase } from "../../src/db/client";
import { examBlueprints, itemVersions, user } from "../../src/db/schema";
import { createLocalUsers, LOCAL_ADMIN_ID } from "../../src/lib/local-users";
import { importContent } from "../../src/modules/content/import";
import { approveVersion, publishVersion } from "../../src/modules/content/publishing";
import { readExamConfigs, syncExam } from "../../src/modules/exams/config";
import { createForm, publishForm } from "../../src/modules/exams/forms";
import { clozeItem, importFile, readingItem, sentenceItem } from "../content-factory";
import { recreateDatabase, testDatabaseUrl } from "../database";

// Nội dung giả, đáp án luôn là A. Đủ cho một đề rút gọn: 15 câu Part 5, 8 câu Part 6, 27 câu Part 7.
const items = [
  ...Array.from({ length: 15 }, (_, n) => sentenceItem(100 + n, { externalId: `e2e-p5-${n}` })),
  clozeItem(101, 4, { externalId: "e2e-p6-1" }),
  clozeItem(102, 4, { externalId: "e2e-p6-2" }),
  ...[5, 5, 5].map((count, n) => readingItem(110 + n, count, 2, { externalId: `e2e-p7-multi-${n}` })),
  ...[3, 3, 3, 3].map((count, n) => readingItem(120 + n, count, 1, { externalId: `e2e-p7-single-${n}` })),
];

const url = testDatabaseUrl("E2E_DATABASE_URL");
await recreateDatabase(url);
const { db, pool } = createDatabase(url);
for (const config of await readExamConfigs("config/exams")) await syncExam(db, config);
await createLocalUsers(db);
const result = await importContent(db, importFile(items));
if (result.failed > 0) throw new Error(JSON.stringify(result.issues));
const [admin] = await db.select().from(user).where(eq(user.id, LOCAL_ADMIN_ID));
for (const { id } of await db.select().from(itemVersions).where(eq(itemVersions.status, "draft"))) {
  await approveVersion(db, id, admin!);
  await publishVersion(db, id, admin!);
}
const [short] = await db.select().from(examBlueprints).where(eq(examBlueprints.durationSeconds, 2250));
await publishForm(db, admin!, await createForm(db, admin!, short!.id));
await pool.end();

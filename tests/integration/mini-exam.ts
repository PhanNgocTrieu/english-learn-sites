import { and, eq } from "drizzle-orm";
import { examBlueprints, itemVersions, type User } from "@/db/schema";
import { importContent } from "@/modules/content/import";
import { approveVersion, publishVersion } from "@/modules/content/publishing";
import { parseExamConfig, syncExam } from "@/modules/exams/config";
import { createForm, publishForm } from "@/modules/exams/forms";
import { importFile, readingItem, sentenceItem } from "../content-factory";
import { db } from "./setup";

export const MINI_SECONDS = 600;

/** Kỳ thi nhỏ để kiểm thử: 2 câu đơn và 1 bài đọc 2 câu, 10 phút. */
const config = parseExamConfig({
  id: "mini",
  name: "Mini",
  score: { min: 0, max: 10, step: 1 },
  disclaimer: "Kiểm thử",
  enabled: true,
  parts: [
    { code: "5", name: "Phần câu đơn", format: "sentence", choiceCount: 4 },
    { code: "7", name: "Phần đọc", format: "reading", choiceCount: 4 },
  ],
  blueprints: [
    {
      code: "mini",
      name: "Đề mini",
      durationSeconds: MINI_SECONDS,
      parts: [
        { part: "5", questionCount: 2 },
        { part: "7", questionCount: 2 },
      ],
    },
  ],
});

export async function publishMiniItems(admin: User, items: unknown[]) {
  const result = await importContent(db, importFile(items, { exam: "mini" }));
  if (result.failed > 0) throw new Error(JSON.stringify(result.issues));
  for (const { id } of await db.select().from(itemVersions).where(eq(itemVersions.status, "draft"))) {
    await approveVersion(db, id, admin);
    await publishVersion(db, id, admin);
  }
}

export async function miniBlueprintId(): Promise<string> {
  const [blueprint] = await db
    .select()
    .from(examBlueprints)
    .where(and(eq(examBlueprints.examId, "mini"), eq(examBlueprints.code, "mini")));
  return blueprint!.id;
}

export async function setUpMiniExam() {
  await syncExam(db, config);
}

/** Một đề mini đã xuất bản. Đáp án đúng của mọi câu là A. */
export async function publishMiniForm(admin: User): Promise<string> {
  await setUpMiniExam();
  await publishMiniItems(admin, [
    sentenceItem(1, { externalId: "mini-1" }),
    sentenceItem(2, { externalId: "mini-2" }),
    readingItem(3, 2, 1, { externalId: "mini-3" }),
  ]);
  const formId = await createForm(db, admin, await miniBlueprintId());
  await publishForm(db, admin, formId);
  return formId;
}

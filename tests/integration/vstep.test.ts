import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { examBlueprints, itemVersions } from "@/db/schema";
import { saveMockAnswer, startMock, submitMock } from "@/modules/attempts/mock";
import { confirmAnswer, listPracticeParts, startPractice } from "@/modules/attempts/practice";
import { getAttempt } from "@/modules/attempts/view";
import { importContent } from "@/modules/content/import";
import { approveVersion, publishVersion } from "@/modules/content/publishing";
import { readExamConfigs, syncExam } from "@/modules/exams/config";
import { createForm, listBlueprints, listFormsForLearner, publishForm } from "@/modules/exams/forms";
import { getActiveExam, getPartStats } from "@/modules/progress/stats";
import { sentenceItem } from "../content-factory";
import { partId, publishItems, setUpToeic } from "./content-helpers";
import { db } from "./setup";

const T0 = new Date("2027-01-01T00:00:00Z");

test("VSTEP tắt theo mặc định, người học và trang quản trị không thấy", async () => {
  const { learner } = await setUpToeic();
  expect((await listPracticeParts(db, learner)).map(({ code }) => code)).toEqual(["5", "6", "7"]);
  expect((await listBlueprints(db)).every(({ examName }) => examName === "TOEIC Reading")).toBe(true);
});

test("bật VSTEP bằng cấu hình: làm được đề 4 bài, 40 câu, 60 phút mà số liệu TOEIC không đổi", async () => {
  const { admin, learner } = await setUpToeic();
  await publishItems(admin, [sentenceItem(1)]);
  const practice = await startPractice(db, learner, { partId: await partId("5"), count: 5, replaceExisting: false }, T0);
  await confirmAnswer(db, learner, practice.attemptId, 1, "A", T0);
  const before = await getPartStats(db, learner, "toeic-reading");

  const config = (await readExamConfigs("config/exams")).find(({ id }) => id === "vstep-reading")!;
  await syncExam(db, { ...config, enabled: true });
  const result = await importContent(db, await readFile("tests/fixtures/vstep-reading.json", "utf8"));
  expect(result).toMatchObject({ imported: 4, failed: 0 });
  for (const { id } of await db.select().from(itemVersions).where(eq(itemVersions.status, "draft"))) {
    await approveVersion(db, id, admin);
    await publishVersion(db, id, admin);
  }
  const [blueprint] = await db.select().from(examBlueprints).where(eq(examBlueprints.examId, "vstep-reading"));
  const formId = await createForm(db, admin, blueprint!.id);
  await publishForm(db, admin, formId);
  expect(await listFormsForLearner(db)).toMatchObject([{ id: formId, questionCount: 40, durationSeconds: 3600, ready: true }]);

  const { attemptId, questionCount } = await startMock(db, learner, formId, T0);
  expect(questionCount).toBe(40);
  const attempt = await getAttempt(db, learner, attemptId, T0);
  expect(attempt.items).toHaveLength(4);
  expect(attempt.deadlineAt!.getTime() - attempt.startedAt.getTime()).toBe(60 * 60 * 1000);
  await saveMockAnswer(db, learner, attemptId, 1, { selectedKey: "A", ageMs: 0 }, T0);
  await saveMockAnswer(db, learner, attemptId, 2, { selectedKey: "B", ageMs: 0 }, T0);
  expect(await submitMock(db, learner, attemptId, T0)).toMatchObject({ correct: 1, total: 40, parts: [{ name: "Đọc hiểu" }] });

  expect(await getPartStats(db, learner, "vstep-reading")).toMatchObject([{ answered: 2, correct: 1 }]);
  expect(await getPartStats(db, learner, "toeic-reading")).toEqual(before);
  expect((await getActiveExam(db)).id).toBe("toeic-reading");
});

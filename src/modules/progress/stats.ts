import { and, asc, count, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { DbExecutor } from "../../db/client";
import {
  attemptQuestions,
  attempts,
  contentItems,
  examBlueprints,
  examParts,
  exams,
  itemVersions,
  questionVersions,
  testForms,
  type User,
} from "../../db/schema";

const correctCount = sql<number>`count(*) filter (where ${attemptQuestions.isCorrect})`.mapWith(Number);

/** Kỳ thi đang mở cho người học. MVP chỉ mở một kỳ thi. */
export async function getActiveExam(db: DbExecutor) {
  const [exam] = await db.select().from(exams).where(eq(exams.enabled, true)).orderBy(asc(exams.id)).limit(1);
  if (!exam) throw new Error("Chưa có kỳ thi nào được bật. Hãy chạy `pnpm exams:sync`.");
  return exam;
}

/**
 * Số câu đã trả lời và số câu đúng của từng part, gồm luyện tập và thi thử đã nộp.
 * Không gồm câu bỏ trống, câu chưa có kết quả và các lần ôn tập.
 */
export async function getPartStats(db: DbExecutor, learner: User, examId: string) {
  const parts = await db.select().from(examParts).where(eq(examParts.examId, examId)).orderBy(asc(examParts.position));
  const answers = await db
    .select({ partId: contentItems.partId, answered: count(), correct: correctCount })
    .from(attemptQuestions)
    .innerJoin(attempts, eq(attempts.id, attemptQuestions.attemptId))
    .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
    .innerJoin(itemVersions, eq(itemVersions.id, questionVersions.itemVersionId))
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .where(
      and(eq(attempts.userId, learner.id), isNotNull(attemptQuestions.selectedKey), isNotNull(attemptQuestions.isCorrect)),
    )
    .groupBy(contentItems.partId);
  const published = await db
    .select({ partId: contentItems.partId, total: count() })
    .from(questionVersions)
    .innerJoin(itemVersions, and(eq(itemVersions.id, questionVersions.itemVersionId), eq(itemVersions.status, "published")))
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .groupBy(contentItems.partId);

  return parts.map(({ id, name }) => {
    const { answered = 0, correct = 0 } = answers.find(({ partId }) => partId === id) ?? {};
    const questionCount = published.find(({ partId }) => partId === id)?.total ?? 0;
    return { partId: id, name, answered, correct, questionCount };
  });
}

export type PartStats = Awaited<ReturnType<typeof getPartStats>>[number];

/** Các bài thi thử đã nộp, mới nhất trước. */
export async function listFinishedMocks(db: DbExecutor, learner: User) {
  return db
    .select({
      id: attempts.id,
      title: testForms.title,
      examName: exams.name,
      submittedAt: attempts.submittedAt,
      correct: correctCount,
      total: count(),
    })
    .from(attempts)
    .innerJoin(attemptQuestions, eq(attemptQuestions.attemptId, attempts.id))
    .innerJoin(testForms, eq(testForms.id, attempts.formId))
    .innerJoin(examBlueprints, eq(examBlueprints.id, testForms.blueprintId))
    .innerJoin(exams, eq(exams.id, examBlueprints.examId))
    .where(and(eq(attempts.userId, learner.id), eq(attempts.mode, "mock"), eq(attempts.status, "submitted")))
    .groupBy(attempts.id, testForms.id, exams.id)
    .orderBy(desc(attempts.submittedAt))
    .limit(20);
}

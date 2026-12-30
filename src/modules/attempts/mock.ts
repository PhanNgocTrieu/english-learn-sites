import { and, eq, inArray, lte } from "drizzle-orm";
import type { Database, DbExecutor } from "../../db/client";
import {
  attemptQuestions,
  attempts,
  examBlueprints,
  exams,
  questionVersions,
  testForms,
  type User,
} from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { getReadyVersions } from "../exams/forms";
import { addWrongAnswers } from "../review/cards";
import { gradeAnswer } from "./grading";
import { addQuestions, lockUser } from "./practice";
import { summarizeAttempt, type AttemptResult } from "./summary";
import { getAttempt } from "./view";

type Attempt = typeof attempts.$inferSelect;

/** Chấm và chốt bài. Người gọi phải đang giữ khóa của lượt làm. */
async function finalize(tx: DbExecutor, attempt: Attempt, now: Date): Promise<void> {
  const rows = await tx
    .select({
      position: attemptQuestions.position,
      questionId: questionVersions.questionId,
      selectedKey: attemptQuestions.selectedKey,
      correctKey: questionVersions.correctKey,
    })
    .from(attemptQuestions)
    .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
    .where(eq(attemptQuestions.attemptId, attempt.id));
  const correct = rows.filter((row) => gradeAnswer(row, row.selectedKey)).map(({ position }) => position);
  // Câu bỏ trống không vào danh sách ôn.
  const wrong = rows.filter(({ position, selectedKey }) => selectedKey !== null && !correct.includes(position));

  await tx.update(attemptQuestions).set({ isCorrect: false }).where(eq(attemptQuestions.attemptId, attempt.id));
  if (correct.length > 0) {
    await tx
      .update(attemptQuestions)
      .set({ isCorrect: true })
      .where(and(eq(attemptQuestions.attemptId, attempt.id), inArray(attemptQuestions.position, correct)));
  }
  const submittedAt = now < attempt.deadlineAt! ? now : attempt.deadlineAt!;
  await tx.update(attempts).set({ status: "submitted", submittedAt }).where(eq(attempts.id, attempt.id));
  await addWrongAnswers(tx, attempt.userId, wrong.map(({ questionId }) => questionId), submittedAt);
}

async function lockAttempt(tx: DbExecutor, learner: User, attemptId: string): Promise<Attempt> {
  const [attempt] = await tx
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, learner.id), eq(attempts.mode, "mock")))
    .for("update");
  if (!attempt) throw new ApiError("not_found");
  return attempt;
}

/**
 * Chốt các bài đã hết giờ của người học. Được gọi ở mỗi lần truy cập nên không cần tiến trình nền:
 * giờ nộp luôn là lúc hết giờ, dù chốt muộn bao lâu.
 */
export async function settleExpired(db: Database, userId: string, now = new Date()): Promise<void> {
  const expired = and(
    eq(attempts.userId, userId),
    eq(attempts.mode, "mock"),
    eq(attempts.status, "in_progress"),
    lte(attempts.deadlineAt, now),
  );
  if ((await db.$count(attempts, expired)) === 0) return;
  await db.transaction(async (tx) => {
    for (const attempt of await tx.select().from(attempts).where(expired).for("update")) await finalize(tx, attempt, now);
  });
}

export async function startMock(
  db: Database,
  learner: User,
  formId: string,
  now = new Date(),
): Promise<{ attemptId: string; questionCount: number }> {
  await settleExpired(db, learner.id, now);
  return db.transaction(async (tx) => {
    await lockUser(tx, learner.id);
    const [current] = await tx
      .select({ id: attempts.id })
      .from(attempts)
      .where(and(eq(attempts.userId, learner.id), eq(attempts.mode, "mock"), eq(attempts.status, "in_progress")));
    if (current) throw new ApiError("attempt_in_progress", undefined, { attemptId: current.id });

    const [form] = await tx
      .select({ durationSeconds: examBlueprints.durationSeconds })
      .from(testForms)
      .innerJoin(examBlueprints, eq(examBlueprints.id, testForms.blueprintId))
      .innerJoin(exams, and(eq(exams.id, examBlueprints.examId), eq(exams.enabled, true)))
      .where(and(eq(testForms.id, formId), eq(testForms.status, "published")));
    if (!form) throw new ApiError("not_found");
    const versionIds = await getReadyVersions(tx, formId);
    if (!versionIds) throw new ApiError("not_enough_content", "Đề này đang được cập nhật. Hãy chọn đề khác.");

    const [attempt] = await tx
      .insert(attempts)
      .values({
        userId: learner.id,
        mode: "mock",
        formId,
        startedAt: now,
        deadlineAt: new Date(now.getTime() + form.durationSeconds * 1000),
      })
      .returning({ id: attempts.id });
    return { attemptId: attempt!.id, questionCount: await addQuestions(tx, attempt!.id, versionIds) };
  });
}

export type MockChange = { selectedKey?: string | null; marked?: boolean; ageMs: number };
export type SavedAnswer = { saved: true; selectedKey: string | null; marked: boolean };

/** Lưu lựa chọn hoặc đánh dấu. Trả về giá trị đang được giữ, có thể mới hơn giá trị vừa gửi. */
export async function saveMockAnswer(
  db: Database,
  learner: User,
  attemptId: string,
  position: number,
  change: MockChange,
  now = new Date(),
): Promise<SavedAnswer> {
  // Chốt bài quá hạn trong transaction riêng, để lỗi bên dưới không hủy việc chốt.
  await settleExpired(db, learner.id, now);
  return db.transaction(async (tx) => {
    const attempt = await lockAttempt(tx, learner, attemptId);
    if (attempt.status !== "in_progress") {
      throw new ApiError(now >= attempt.deadlineAt! ? "deadline_passed" : "already_submitted");
    }
    const where = and(eq(attemptQuestions.attemptId, attemptId), eq(attemptQuestions.position, position));
    const [row] = await tx
      .select({ answer: attemptQuestions, choices: questionVersions.choices })
      .from(attemptQuestions)
      .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
      .where(where);
    if (!row) throw new ApiError("not_found");

    const { selectedKey, marked } = change;
    if (selectedKey != null && !row.choices.some(({ key }) => key === selectedKey)) throw new ApiError("invalid_input");

    const next = { selectedKey: row.answer.selectedKey, selectedAt: row.answer.selectedAt, marked: marked ?? row.answer.marked };
    if (selectedKey !== undefined) {
      // Thời điểm chọn thật sự, không phụ thuộc đồng hồ của thiết bị.
      const chosenAt = new Date(Math.max(attempt.startedAt.getTime(), now.getTime() - change.ageMs));
      if (!row.answer.selectedAt || chosenAt >= row.answer.selectedAt) {
        next.selectedKey = selectedKey;
        next.selectedAt = chosenAt;
      }
    }
    await tx.update(attemptQuestions).set(next).where(where);
    return { saved: true, selectedKey: next.selectedKey, marked: next.marked };
  });
}

export async function submitMock(
  db: Database,
  learner: User,
  attemptId: string,
  now = new Date(),
): Promise<AttemptResult> {
  return db.transaction(async (tx) => {
    const attempt = await lockAttempt(tx, learner, attemptId);
    if (attempt.status === "in_progress") await finalize(tx, attempt, now);
    return summarizeAttempt(await getAttempt(tx, learner, attemptId, now));
  });
}

export async function findCurrentMock(db: DbExecutor, userId: string): Promise<string | null> {
  const [current] = await db
    .select({ id: attempts.id })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), eq(attempts.mode, "mock"), eq(attempts.status, "in_progress")));
  return current?.id ?? null;
}

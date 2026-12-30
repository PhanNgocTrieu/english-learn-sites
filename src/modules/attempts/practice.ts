import { and, asc, count, eq, inArray, isNull, max } from "drizzle-orm";
import type { Database, DbExecutor } from "../../db/client";
import {
  attemptQuestions,
  attempts,
  contentItems,
  examParts,
  exams,
  itemVersions,
  questions,
  questionVersions,
  user,
  type GlossaryEntry,
  type User,
} from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { addWrongAnswers } from "../review/cards";
import { gradeAnswer } from "./grading";
import { answeredQuestions } from "./history";
import { selectItems } from "./selection";

export const PRACTICE_COUNTS = [5, 10, 20] as const;

export type AnswerResult = { isCorrect: boolean; correctKey: string; explanationVi: string };
/** Kèm từ gợi ý để lưu, khi mọi câu của mục đã có kết quả. */
export type ConfirmedAnswer = AnswerResult & { glossary: GlossaryEntry[] };

/** Khóa dòng người dùng để hai yêu cầu bắt đầu cùng lúc chạy lần lượt. */
export async function lockUser(tx: DbExecutor, userId: string) {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
}

/** Tạo các câu của lượt làm theo thứ tự phiên bản nội dung đã cho. */
export async function addQuestions(tx: DbExecutor, attemptId: string, versionIds: string[]): Promise<number> {
  const rows = await tx
    .select({ id: questionVersions.id, versionId: questionVersions.itemVersionId })
    .from(questionVersions)
    .innerJoin(questions, eq(questions.id, questionVersions.questionId))
    .where(inArray(questionVersions.itemVersionId, versionIds))
    .orderBy(asc(questions.position));
  const ordered = versionIds.flatMap((versionId) => rows.filter((row) => row.versionId === versionId));
  await tx
    .insert(attemptQuestions)
    .values(ordered.map(({ id }, index) => ({ attemptId, position: index + 1, questionVersionId: id })));
  return ordered.length;
}

export async function startPractice(
  db: Database,
  learner: User,
  options: { partId: string; count: number; replaceExisting: boolean },
  now = new Date(),
): Promise<{ attemptId: string; questionCount: number }> {
  return db.transaction(async (tx) => {
    await lockUser(tx, learner.id);
    const [current] = await tx
      .select({ id: attempts.id })
      .from(attempts)
      .where(
        and(
          eq(attempts.userId, learner.id),
          eq(attempts.partId, options.partId),
          eq(attempts.mode, "practice"),
          eq(attempts.status, "in_progress"),
        ),
      );
    if (current && !options.replaceExisting) {
      throw new ApiError("attempt_in_progress", undefined, { attemptId: current.id });
    }

    const answered = answeredQuestions(tx, learner.id);
    const candidates = await tx
      .select({
        id: itemVersions.id,
        questionCount: count(questionVersions.id),
        answeredCount: count(answered.questionId),
        lastAnsweredAt: max(answered.lastAnsweredAt).mapWith(attemptQuestions.selectedAt),
      })
      .from(itemVersions)
      .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
      .innerJoin(examParts, eq(examParts.id, contentItems.partId))
      .innerJoin(exams, and(eq(exams.id, examParts.examId), eq(exams.enabled, true)))
      .innerJoin(questionVersions, eq(questionVersions.itemVersionId, itemVersions.id))
      .leftJoin(answered, eq(answered.questionId, questionVersions.questionId))
      .where(and(eq(contentItems.partId, options.partId), eq(itemVersions.status, "published")))
      .groupBy(itemVersions.id, contentItems.createdAt, contentItems.id)
      .orderBy(asc(contentItems.createdAt), asc(contentItems.id));
    const selected = selectItems(candidates, options.count);
    if (selected.length === 0) throw new ApiError("not_enough_content");

    if (current) await tx.update(attempts).set({ status: "abandoned" }).where(eq(attempts.id, current.id));
    const [attempt] = await tx
      .insert(attempts)
      .values({ userId: learner.id, mode: "practice", partId: options.partId, startedAt: now })
      .returning({ id: attempts.id });
    const questionCount = await addQuestions(tx, attempt!.id, selected.map(({ id }) => id));
    return { attemptId: attempt!.id, questionCount };
  });
}

/** Xác nhận một câu luyện tập. Lần xác nhận đầu tiên là kết quả cuối cùng. */
export async function confirmAnswer(
  db: Database,
  learner: User,
  attemptId: string,
  position: number,
  selectedKey: string,
  now = new Date(),
): Promise<ConfirmedAnswer> {
  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .select()
      .from(attempts)
      .where(and(eq(attempts.id, attemptId), eq(attempts.userId, learner.id), eq(attempts.mode, "practice")))
      .for("update");
    if (!attempt) throw new ApiError("not_found");
    const [row] = await tx
      .select({ answer: attemptQuestions, question: questionVersions, glossary: itemVersions.glossary })
      .from(attemptQuestions)
      .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
      .innerJoin(itemVersions, eq(itemVersions.id, questionVersions.itemVersionId))
      .where(and(eq(attemptQuestions.attemptId, attemptId), eq(attemptQuestions.position, position)));
    if (!row) throw new ApiError("not_found");

    const { answer, question } = row;
    const result = async (isCorrect: boolean) => {
      const [open] = await tx
        .select({ position: attemptQuestions.position })
        .from(attemptQuestions)
        .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
        .where(
          and(
            eq(attemptQuestions.attemptId, attemptId),
            eq(questionVersions.itemVersionId, question.itemVersionId),
            isNull(attemptQuestions.confirmedAt),
          ),
        )
        .limit(1);
      const { correctKey, explanationVi } = question;
      return { isCorrect, correctKey, explanationVi, glossary: open ? [] : row.glossary };
    };
    if (answer.confirmedAt) return result(answer.isCorrect === true);
    if (attempt.status !== "in_progress") throw new ApiError("already_submitted", "Lượt luyện này đã dừng.");
    if (!question.choices.some(({ key }) => key === selectedKey)) throw new ApiError("invalid_input");

    const isCorrect = gradeAnswer(question, selectedKey);
    await tx
      .update(attemptQuestions)
      .set({ selectedKey, selectedAt: now, confirmedAt: now, isCorrect })
      .where(and(eq(attemptQuestions.attemptId, attemptId), eq(attemptQuestions.position, position)));
    if (!isCorrect) await addWrongAnswers(tx, learner.id, [question.questionId], now);
    const remaining = await tx.$count(
      attemptQuestions,
      and(eq(attemptQuestions.attemptId, attemptId), isNull(attemptQuestions.confirmedAt)),
    );
    if (remaining === 0) {
      await tx.update(attempts).set({ status: "submitted", submittedAt: now }).where(eq(attempts.id, attemptId));
    }
    return result(isCorrect);
  });
}

/** Các part luyện được, kèm số câu đã xuất bản, số câu đã làm và lượt đang dở. */
export async function listPracticeParts(db: DbExecutor, learner: User) {
  const parts = await db
    .select({ id: examParts.id, code: examParts.code, name: examParts.name })
    .from(examParts)
    .innerJoin(exams, and(eq(exams.id, examParts.examId), eq(exams.enabled, true)))
    .orderBy(asc(exams.name), asc(examParts.position));

  const answered = answeredQuestions(db, learner.id);
  const totals = await db
    .select({
      partId: contentItems.partId,
      questionCount: count(questionVersions.id),
      answeredCount: count(answered.questionId),
    })
    .from(questionVersions)
    .innerJoin(itemVersions, and(eq(itemVersions.id, questionVersions.itemVersionId), eq(itemVersions.status, "published")))
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .leftJoin(answered, eq(answered.questionId, questionVersions.questionId))
    .groupBy(contentItems.partId);

  const current = await db
    .select({
      partId: attempts.partId,
      attemptId: attempts.id,
      answered: count(attemptQuestions.confirmedAt),
      total: count(),
    })
    .from(attempts)
    .innerJoin(attemptQuestions, eq(attemptQuestions.attemptId, attempts.id))
    .where(and(eq(attempts.userId, learner.id), eq(attempts.mode, "practice"), eq(attempts.status, "in_progress")))
    .groupBy(attempts.id);

  return parts.map((part) => {
    const total = totals.find(({ partId }) => partId === part.id);
    const open = current.find(({ partId }) => partId === part.id);
    return {
      ...part,
      questionCount: total?.questionCount ?? 0,
      answeredCount: total?.answeredCount ?? 0,
      current: open ? { attemptId: open.attemptId, answered: open.answered, total: open.total } : null,
    };
  });
}

export type PracticePart = Awaited<ReturnType<typeof listPracticeParts>>[number];

import { and, desc, eq } from "drizzle-orm";
import type { DbExecutor } from "../../db/client";
import {
  attemptQuestions,
  attempts,
  examParts,
  contentItems,
  itemVersions,
  questionReports,
  questions,
  questionVersions,
  type ReportReason,
  type ReportStatus,
  type User,
} from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { assertAdmin } from "./publishing";

export type ReportInput = { attemptId: string; position: number; reason: ReportReason; note?: string };

export async function submitReport(db: DbExecutor, learner: User, input: ReportInput): Promise<void> {
  const [row] = await db
    .select({ questionVersionId: attemptQuestions.questionVersionId })
    .from(attemptQuestions)
    .innerJoin(attempts, eq(attempts.id, attemptQuestions.attemptId))
    .where(
      and(
        eq(attempts.id, input.attemptId),
        eq(attempts.userId, learner.id),
        eq(attemptQuestions.position, input.position),
      ),
    );
  if (!row) throw new ApiError("not_found");
  await db.insert(questionReports).values({
    questionVersionId: row.questionVersionId,
    userId: learner.id,
    reason: input.reason,
    note: input.note || null,
  });
}

/** Không trả về người gửi: quản trị viên không cần biết để sửa câu hỏi. */
export async function listReports(db: DbExecutor, actor: User, status: ReportStatus) {
  assertAdmin(actor);
  return db
    .select({
      id: questionReports.id,
      reason: questionReports.reason,
      note: questionReports.note,
      createdAt: questionReports.createdAt,
      itemId: itemVersions.itemId,
      version: itemVersions.version,
      partName: examParts.name,
      questionIndex: questions.position,
      stem: questionVersions.stem,
    })
    .from(questionReports)
    .innerJoin(questionVersions, eq(questionVersions.id, questionReports.questionVersionId))
    .innerJoin(questions, eq(questions.id, questionVersions.questionId))
    .innerJoin(itemVersions, eq(itemVersions.id, questionVersions.itemVersionId))
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(examParts, eq(examParts.id, contentItems.partId))
    .where(eq(questionReports.status, status))
    .orderBy(desc(questionReports.createdAt))
    .limit(200);
}

export async function resolveReport(db: DbExecutor, actor: User, reportId: string): Promise<void> {
  assertAdmin(actor);
  await db.update(questionReports).set({ status: "resolved" }).where(eq(questionReports.id, reportId));
}

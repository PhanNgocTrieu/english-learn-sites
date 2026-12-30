import { and, eq, isNotNull, max } from "drizzle-orm";
import type { DbExecutor } from "../../db/client";
import { attemptQuestions, attempts, questionVersions } from "../../db/schema";

/** Các câu người học đã trả lời và đã được chấm, mỗi câu một dòng, dùng làm subquery. */
export function answeredQuestions(db: DbExecutor, userId: string) {
  return db
    .select({
      questionId: questionVersions.questionId,
      lastAnsweredAt: max(attemptQuestions.selectedAt).as("last_answered_at"),
    })
    .from(attemptQuestions)
    .innerJoin(attempts, eq(attempts.id, attemptQuestions.attemptId))
    .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
    .where(and(eq(attempts.userId, userId), isNotNull(attemptQuestions.selectedKey), isNotNull(attemptQuestions.isCorrect)))
    .groupBy(questionVersions.questionId)
    .as("answered");
}

import { and, asc, eq } from "drizzle-orm";
import type { DbExecutor } from "../../db/client";
import {
  attemptQuestions,
  attempts,
  contentItems,
  examParts,
  itemVersions,
  questionVersions,
  type Choice,
  type GlossaryEntry,
  type Passage,
  type User,
} from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import type { AnswerResult } from "./practice";

/** Đáp án và giải thích chỉ có mặt khi người học đã được phép xem. */
export type QuestionView = {
  position: number;
  stem: string;
  choices: Choice[];
  selectedKey: string | null;
  marked: boolean;
} & Partial<AnswerResult>;

/** Phần dùng chung của mọi câu trong một mục. */
export type ItemContext = {
  partName: string;
  passages: Passage[];
  attribution: { text: string; url: string | null } | null;
};

export type ItemView = ItemContext & {
  itemId: string;
  partId: string;
  /** Trống cho tới khi mọi câu của mục đã có kết quả, vì nghĩa của từ có thể gợi ý đáp án. */
  glossary: GlossaryEntry[];
  questions: QuestionView[];
};

export type AttemptView = {
  id: string;
  mode: "practice" | "mock";
  status: "in_progress" | "submitted" | "abandoned";
  startedAt: Date;
  submittedAt: Date | null;
  deadlineAt: Date | null;
  serverNow: Date;
  items: ItemView[];
};

/** Dòng ghi nguồn, chỉ có khi giấy phép yêu cầu. */
export function attributionOf(version: typeof itemVersions.$inferSelect): ItemContext["attribution"] {
  if (!version.attributionRequired || !version.attributionText) return null;
  return { text: version.attributionText, url: version.sourceUrl };
}

export async function getAttemptMode(db: DbExecutor, learner: User, attemptId: string): Promise<AttemptView["mode"]> {
  const [attempt] = await db
    .select({ mode: attempts.mode })
    .from(attempts)
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, learner.id)));
  if (!attempt) throw new ApiError("not_found");
  return attempt.mode;
}

export async function getAttempt(
  db: DbExecutor,
  learner: User,
  attemptId: string,
  now = new Date(),
): Promise<AttemptView> {
  const [attempt] = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, learner.id)));
  if (!attempt) throw new ApiError("not_found");

  const rows = await db
    .select({ answer: attemptQuestions, question: questionVersions, version: itemVersions, part: examParts })
    .from(attemptQuestions)
    .innerJoin(questionVersions, eq(questionVersions.id, attemptQuestions.questionVersionId))
    .innerJoin(itemVersions, eq(itemVersions.id, questionVersions.itemVersionId))
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(examParts, eq(examParts.id, contentItems.partId))
    .where(eq(attemptQuestions.attemptId, attemptId))
    .orderBy(asc(attemptQuestions.position));

  const items: ItemView[] = [];
  for (const { answer, question, version, part } of rows) {
    let item = items.at(-1);
    if (item?.itemId !== version.itemId) {
      item = {
        itemId: version.itemId,
        partId: part.id,
        partName: part.name,
        passages: version.passages,
        attribution: attributionOf(version),
        glossary: version.glossary,
        questions: [],
      };
      items.push(item);
    }
    const revealed = attempt.mode === "practice" ? answer.confirmedAt !== null : attempt.status === "submitted";
    item!.questions.push({
      position: answer.position,
      stem: question.stem,
      choices: question.choices,
      selectedKey: answer.selectedKey,
      marked: answer.marked,
      ...(revealed && {
        isCorrect: answer.isCorrect === true,
        correctKey: question.correctKey,
        explanationVi: question.explanationVi,
      }),
    });
    if (!revealed) item!.glossary = [];
  }

  const { id, mode, status, startedAt, submittedAt, deadlineAt } = attempt;
  return { id, mode, status, startedAt, submittedAt, deadlineAt, serverNow: now, items };
}

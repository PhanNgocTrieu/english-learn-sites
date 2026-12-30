import { and, asc, count, eq, inArray, isNotNull, lte, or } from "drizzle-orm";
import type { Database, DbExecutor } from "../../db/client";
import {
  contentItems,
  examParts,
  exams,
  itemVersions,
  questions,
  questionVersions,
  reviewCards,
  reviewLogs,
  type Choice,
  type User,
} from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { gradeAnswer } from "../attempts/grading";
import type { AnswerResult } from "../attempts/practice";
import { attributionOf, type ItemContext } from "../attempts/view";
import { afterMiss, newSchedule, reviewSchedule, type Rating } from "./scheduler";

export type CardView = { id: string; dueAt: Date } & (
  | { kind: "vocab"; term: string; meaningVi: string; context: string | null }
  | { kind: "question"; item: ItemContext; questionIndex: number; stem: string; choices: Choice[] }
);

export type WordInput = { term: string; meaningVi: string; context?: string };

/** Mục ôn kèm phiên bản đang xuất bản của câu hỏi. Câu đã bị gỡ không có dòng nào. */
function visibleCards(db: DbExecutor, userId: string) {
  return db
    .select({
      card: reviewCards,
      question: questionVersions,
      version: itemVersions,
      part: examParts,
      questionIndex: questions.position,
    })
    .from(reviewCards)
    .leftJoin(questions, eq(questions.id, reviewCards.questionId))
    .leftJoin(itemVersions, and(eq(itemVersions.itemId, questions.itemId), eq(itemVersions.status, "published")))
    .leftJoin(
      questionVersions,
      and(eq(questionVersions.itemVersionId, itemVersions.id), eq(questionVersions.questionId, questions.id)),
    )
    .leftJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .leftJoin(examParts, eq(examParts.id, contentItems.partId))
    .leftJoin(exams, and(eq(exams.id, examParts.examId), eq(exams.enabled, true)))
    .$dynamic()
    .where(visible(userId));
}

const visible = (userId: string) =>
  and(
    eq(reviewCards.userId, userId),
    or(eq(reviewCards.kind, "vocab"), and(isNotNull(questionVersions.id), isNotNull(exams.id))),
  );

type VisibleRow = Awaited<ReturnType<typeof visibleCards>>[number];

function toView({ card, question, version, part, questionIndex }: VisibleRow): CardView {
  const { id, dueAt } = card;
  if (card.kind === "vocab") {
    return { id, dueAt, kind: "vocab", term: card.term!, meaningVi: card.meaningVi!, context: card.context };
  }
  return {
    id,
    dueAt,
    kind: "question",
    item: { partName: part!.name, passages: version!.passages, attribution: attributionOf(version!) },
    questionIndex: questionIndex!,
    stem: question!.stem,
    choices: question!.choices,
  };
}

/** Thêm các câu vừa trả lời sai. Câu đã có trong danh sách thì ghi một lần Quên. */
export async function addWrongAnswers(tx: DbExecutor, userId: string, questionIds: string[], now: Date): Promise<void> {
  if (questionIds.length === 0) return;
  const values = await Promise.all(
    // Thứ tự cố định để hai yêu cầu cùng lúc không khóa chéo nhau.
    questionIds.toSorted().map(async (questionId) => {
      const { state, dueAt } = await newSchedule(now);
      return { userId, kind: "question" as const, questionId, fsrsState: state, dueAt };
    }),
  );
  const added = await tx.insert(reviewCards).values(values).onConflictDoNothing().returning({ id: reviewCards.questionId });
  const existing = questionIds.filter((questionId) => !added.some(({ id }) => id === questionId));
  if (existing.length === 0) return;

  const missed = await tx
    .select()
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), inArray(reviewCards.questionId, existing)))
    .orderBy(asc(reviewCards.questionId))
    .for("update");
  for (const card of missed) await record(tx, card, "again", now, afterMiss(now));
}

async function record(
  tx: DbExecutor,
  card: typeof reviewCards.$inferSelect,
  rating: Rating,
  now: Date,
  notBefore = now,
): Promise<Date> {
  const next = await reviewSchedule(card.fsrsState, rating, now);
  const dueAt = next.dueAt > notBefore ? next.dueAt : notBefore;
  await tx.update(reviewCards).set({ fsrsState: next.state, dueAt }).where(eq(reviewCards.id, card.id));
  await tx.insert(reviewLogs).values({ cardId: card.id, rating, reviewedAt: now, fsrsLog: next.log });
  return dueAt;
}

export async function saveWord(
  db: DbExecutor,
  learner: User,
  { term, meaningVi, context }: WordInput,
  now = new Date(),
): Promise<{ created: boolean }> {
  const { state, dueAt } = await newSchedule(now);
  const added = await db
    .insert(reviewCards)
    .values({
      userId: learner.id,
      kind: "vocab",
      term: term.trim().replace(/\s+/g, " "),
      meaningVi: meaningVi.trim(),
      context: context?.trim() || null,
      fsrsState: state,
      dueAt,
    })
    .onConflictDoNothing()
    .returning({ id: reviewCards.id });
  return { created: added.length > 0 };
}

export async function countDue(db: DbExecutor, userId: string, now = new Date()): Promise<number> {
  const due = visibleCards(db, userId)
    .where(and(visible(userId), lte(reviewCards.dueAt, now)))
    .as("due");
  const [row] = await db.select({ total: count() }).from(due);
  return row!.total;
}

/** Mục đến hạn sớm nhất. Khi đã ôn hết, `nextDueAt` là lúc có mục tiếp theo. */
export async function getNextCard(
  db: DbExecutor,
  learner: User,
  now = new Date(),
): Promise<{ card: CardView | null; remaining: number; nextDueAt: Date | null }> {
  const [row] = await visibleCards(db, learner.id).orderBy(asc(reviewCards.dueAt), asc(reviewCards.id)).limit(1);
  if (!row || row.card.dueAt > now) return { card: null, remaining: 0, nextDueAt: row?.card.dueAt ?? null };
  return { card: toView(row), remaining: await countDue(db, learner.id, now), nextDueAt: null };
}

export async function listCards(db: DbExecutor, learner: User): Promise<CardView[]> {
  return (await visibleCards(db, learner.id).orderBy(asc(reviewCards.dueAt), asc(reviewCards.id))).map(toView);
}

async function findCard(db: DbExecutor, learner: User, cardId: string): Promise<VisibleRow> {
  const [row] = await visibleCards(db, learner.id).where(and(visible(learner.id), eq(reviewCards.id, cardId)));
  if (!row) throw new ApiError("not_found");
  return row;
}

function checkAnswer({ question }: VisibleRow, selectedKey: string | undefined): AnswerResult {
  if (!question || !question.choices.some(({ key }) => key === selectedKey)) throw new ApiError("invalid_input");
  const { correctKey, explanationVi } = question;
  return { isCorrect: gradeAnswer(question, selectedKey!), correctKey, explanationVi };
}

/** Chấm câu hỏi đang ôn mà chưa đổi lịch. */
export async function checkCard(db: DbExecutor, learner: User, cardId: string, selectedKey: string) {
  return checkAnswer(await findCard(db, learner, cardId), selectedKey);
}

export async function rateCard(
  db: Database,
  learner: User,
  cardId: string,
  input: { rating: Rating; selectedKey?: string; expectedDueAt: Date },
  now = new Date(),
): Promise<{ dueAt: Date }> {
  return db.transaction(async (tx) => {
    const [card] = await tx
      .select()
      .from(reviewCards)
      .where(and(eq(reviewCards.id, cardId), eq(reviewCards.userId, learner.id)))
      .for("update");
    if (!card) throw new ApiError("not_found");
    const row = await findCard(tx, learner, cardId);
    // Mục đã được đánh giá ở lần gửi trước hoặc ở thiết bị khác.
    if (card.dueAt.getTime() !== input.expectedDueAt.getTime()) return { dueAt: card.dueAt };
    const wrong = card.kind === "question" && !checkAnswer(row, input.selectedKey).isCorrect;
    return { dueAt: await record(tx, card, wrong ? "again" : input.rating, now) };
  });
}

export async function deleteCard(db: DbExecutor, learner: User, cardId: string): Promise<void> {
  const deleted = await db
    .delete(reviewCards)
    .where(and(eq(reviewCards.id, cardId), eq(reviewCards.userId, learner.id)))
    .returning({ id: reviewCards.id });
  if (deleted.length === 0) throw new ApiError("not_found");
}

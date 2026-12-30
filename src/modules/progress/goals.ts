import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { DbExecutor } from "../../db/client";
import { exams, goals, type Goal, type User } from "../../db/schema";
import { ApiError } from "../../lib/api-error";

export type GoalInput = { targetScore: number | null; examDate: string | null };
export type GoalErrors = Partial<Record<keyof GoalInput, string>>;

export async function getGoal(db: DbExecutor, learner: User, examId: string): Promise<Goal | null> {
  const [goal] = await db.select().from(goals).where(and(eq(goals.userId, learner.id), eq(goals.examId, examId)));
  return goal ?? null;
}

async function store(db: DbExecutor, learner: User, examId: string, values: GoalInput & { skippedAt: Date | null }) {
  await db
    .insert(goals)
    .values({ userId: learner.id, examId, ...values })
    .onConflictDoUpdate({ target: [goals.userId, goals.examId], set: values });
}

/** Lưu mục tiêu, hoặc trả về lỗi theo từng trường. `today` là ngày hiện tại ở Việt Nam. */
export async function saveGoal(
  db: DbExecutor,
  learner: User,
  examId: string,
  input: GoalInput,
  today: string,
): Promise<GoalErrors | null> {
  const [exam] = await db.select().from(exams).where(and(eq(exams.id, examId), eq(exams.enabled, true)));
  if (!exam) throw new ApiError("not_found");

  const { targetScore, examDate } = input;
  const errors: GoalErrors = {};
  if (targetScore === null && examDate === null) errors.targetScore = "Hãy điền điểm mục tiêu hoặc ngày thi.";
  if (targetScore !== null) {
    const steps = (targetScore - exam.scoreMin) / exam.scoreStep;
    if (!(targetScore >= exam.scoreMin && targetScore <= exam.scoreMax && Number.isInteger(steps))) {
      errors.targetScore = `Điểm phải từ ${exam.scoreMin} đến ${exam.scoreMax} và là bội của ${exam.scoreStep}.`;
    }
  }
  if (examDate !== null) {
    if (!z.iso.date().safeParse(examDate).success) errors.examDate = "Ngày thi không hợp lệ.";
    else if (examDate < today) errors.examDate = "Ngày thi không được ở quá khứ.";
  }
  if (Object.keys(errors).length > 0) return errors;

  await store(db, learner, examId, { targetScore, examDate, skippedAt: null });
  return null;
}

export async function skipGoal(db: DbExecutor, learner: User, examId: string, now = new Date()): Promise<void> {
  await store(db, learner, examId, { targetScore: null, examDate: null, skippedAt: now });
}

"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { requireUser } from "@/lib/current-user";
import { todayInVietnam } from "@/lib/format";
import { saveGoal, skipGoal, type GoalErrors } from "@/modules/progress/goals";
import { getActiveExam } from "@/modules/progress/stats";

export type GoalFormState = { errors: GoalErrors; targetScore: string; examDate: string };

export async function saveGoalAction(_previous: GoalFormState, form: FormData): Promise<GoalFormState> {
  const targetScore = String(form.get("targetScore") ?? "").trim();
  const examDate = String(form.get("examDate") ?? "").trim();
  const learner = await requireUser();
  const exam = await getActiveExam(getDb());
  const input = { targetScore: targetScore === "" ? null : Number(targetScore), examDate: examDate || null };
  const errors = await saveGoal(getDb(), learner, exam.id, input, todayInVietnam());
  if (errors) return { errors, targetScore, examDate };
  redirect("/");
}

export async function skipGoalAction(): Promise<void> {
  await skipGoal(getDb(), await requireUser(), (await getActiveExam(getDb())).id);
  redirect("/");
}

import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { GoalForm } from "@/components/progress/goal-form";
import { getDb } from "@/db/client";
import { todayInVietnam } from "@/lib/format";
import { requireLearner } from "@/lib/learner";
import { getGoal } from "@/modules/progress/goals";
import { getActiveExam } from "@/modules/progress/stats";

export const metadata: Metadata = { title: "Mục tiêu" };

export default async function GoalPage() {
  const learner = await requireLearner();
  const exam = await getActiveExam(getDb());
  const goal = await getGoal(getDb(), learner, exam.id);
  return (
    <>
      <PageHeader title="Mục tiêu của bạn">{exam.name}</PageHeader>
      <GoalForm
        initial={{ targetScore: goal?.targetScore?.toString() ?? "", examDate: goal?.examDate ?? "" }}
        score={{ min: exam.scoreMin, max: exam.scoreMax, step: exam.scoreStep }}
        today={todayInVietnam()}
      />
    </>
  );
}

import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { GoalSummary } from "@/components/progress/goal-summary";
import { StartPracticeButton } from "@/components/progress/start-practice-button";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getDb } from "@/db/client";
import { formatPercent, todayInVietnam } from "@/lib/format";
import { requireLearner } from "@/lib/learner";
import { findCurrentMock } from "@/modules/attempts/mock";
import { getGoal } from "@/modules/progress/goals";
import { accuracy, chooseNextAction, type NextAction } from "@/modules/progress/next-action";
import { getActiveExam, getPartStats } from "@/modules/progress/stats";
import { countDue } from "@/modules/review/cards";

function reason(action: NextAction): string {
  if (action.kind === "review") return `Bạn có ${action.dueCount} mục đã đến lúc ôn lại.`;
  if (action.kind === "empty") return "Chưa có câu hỏi nào. Hãy quay lại sau.";
  const { part } = action;
  return part.answered === 0
    ? `Bắt đầu với ${part.name}.`
    : `${part.name} đang là phần bạn làm đúng ít nhất: ${formatPercent(accuracy(part))}.`;
}

export default async function HomePage() {
  const learner = await requireLearner();
  const db = getDb();
  const exam = await getActiveExam(db);
  const [dueCount, parts, goal, currentMock] = await Promise.all([
    countDue(db, learner.id),
    getPartStats(db, learner, exam.id),
    getGoal(db, learner, exam.id),
    findCurrentMock(db, learner.id),
  ]);
  const action = chooseNextAction(dueCount, parts);

  return (
    <>
      <PageHeader title="Hôm nay học gì?">{reason(action)}</PageHeader>
      {currentMock && (
        <Notice title="Bạn đang làm dở một bài thi thử" className="mb-8">
          <Link href={`/attempts/${currentMock}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            Làm tiếp bài thi, đồng hồ vẫn đang chạy
          </Link>
        </Notice>
      )}
      {action.kind === "review" && <ButtonLink href="/review">Ôn {action.dueCount} mục</ButtonLink>}
      {action.kind === "practice" && <StartPracticeButton partId={action.part.partId} name={action.part.name} />}
      <GoalSummary goal={goal} today={todayInVietnam()} />
    </>
  );
}

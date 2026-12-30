import Link from "next/link";
import { skipGoalAction } from "@/app/(learner)/goal/actions";
import type { Goal } from "@/db/schema";
import { daysBetween, formatDate } from "@/lib/format";

const linkStyle = "inline-flex min-h-11 items-center text-accent underline underline-offset-4";

function timeLeft(examDate: string, today: string): string {
  const days = daysBetween(today, examDate);
  if (days < 0) return "đã qua";
  return days === 0 ? "là hôm nay" : `còn ${days} ngày`;
}

/** Mục tiêu trên trang Học. Chỉ dùng liên kết để trang vẫn có đúng một nút chính. */
export function GoalSummary({ goal, today }: { goal: Goal | null; today: string }) {
  return (
    <section aria-labelledby="goal-title" className="mt-12 border-t border-line pt-6">
      <h2 id="goal-title" className="text-lg font-semibold">
        Mục tiêu
      </h2>
      {goal && !goal.skippedAt ? (
        <>
          {goal.targetScore !== null && <p className="mt-1">Điểm Reading: {goal.targetScore}</p>}
          {goal.examDate && (
            <p className="mt-1">
              Ngày thi {formatDate(goal.examDate)}, {timeLeft(goal.examDate, today)}
            </p>
          )}
          <Link href="/goal" className={linkStyle}>
            Sửa mục tiêu
          </Link>
        </>
      ) : (
        <>
          {!goal && <p className="mt-1 max-w-prose text-muted">Đặt điểm và ngày thi để theo dõi thời gian còn lại.</p>}
          <div className="flex gap-6">
            <Link href="/goal" className={linkStyle}>
              Đặt mục tiêu
            </Link>
            {!goal && (
              <form action={skipGoalAction}>
                <button type="submit" className="min-h-11 text-muted underline underline-offset-4">
                  Bỏ qua
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </section>
  );
}

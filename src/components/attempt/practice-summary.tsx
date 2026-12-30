import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { AttemptView } from "@/modules/attempts/view";
import { AttemptReview } from "./attempt-review";

export function PracticeSummary({ attempt }: { attempt: AttemptView }) {
  const answered = attempt.items.flatMap((item) => item.questions).filter(({ correctKey }) => correctKey !== undefined);
  const correct = answered.filter(({ isCorrect }) => isCorrect).length;
  return (
    <>
      <PageHeader title={`Đúng ${correct} trên ${answered.length} câu`}>{attempt.items[0]?.partName}</PageHeader>
      {attempt.status === "abandoned" && (
        <Notice title="Lượt này đã dừng vì bạn bắt đầu lượt mới" className="mb-6">
          <p>Dưới đây là các câu bạn đã trả lời.</p>
        </Notice>
      )}
      <ButtonLink href="/practice">Luyện lượt khác</ButtonLink>
      <h2 className="mt-12 mb-6 text-xl font-semibold">Xem lại từng câu</h2>
      <AttemptReview attemptId={attempt.id} items={attempt.items} />
    </>
  );
}

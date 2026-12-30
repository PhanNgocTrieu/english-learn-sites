import type { Metadata } from "next";
import { StartMockButton } from "@/components/attempt/mock/start-mock-button";
import { PracticeTabs } from "@/components/attempt/practice-tabs";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getDb } from "@/db/client";
import { formatMinutes } from "@/lib/format";
import { requireLearner } from "@/lib/learner";
import { findCurrentMock } from "@/modules/attempts/mock";
import { listFormsForLearner } from "@/modules/exams/forms";

export const metadata: Metadata = { title: "Thi thử" };

export default async function MockPage() {
  const learner = await requireLearner();
  const [forms, current] = await Promise.all([listFormsForLearner(getDb()), findCurrentMock(getDb(), learner.id)]);
  return (
    <>
      <PageHeader title="Luyện đề" />
      <PracticeTabs />
      {current && (
        <Notice title="Bạn đang làm dở một bài thi thử" className="mb-8">
          <p className="mb-3">Đồng hồ vẫn đang chạy.</p>
          <ButtonLink href={`/attempts/${current}`}>Làm tiếp</ButtonLink>
        </Notice>
      )}
      {forms.length === 0 ? (
        <p>Chưa có đề thi thử nào. Bạn có thể luyện từng phần trước.</p>
      ) : (
        <>
          <p className="max-w-prose text-muted">
            Giống thi thật: có tính giờ, và chỉ xem được đáp án sau khi nộp. Đồng hồ vẫn chạy khi bạn đóng trang.
          </p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {forms.map((form) => (
              <li key={form.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div>
                  <h2 className="text-lg font-semibold">{form.title}</h2>
                  <p className="text-muted">
                    {form.examName}, {form.questionCount} câu, {formatMinutes(form.durationSeconds)}
                  </p>
                </div>
                {!form.ready ? (
                  <p className="text-muted">Đang cập nhật nội dung</p>
                ) : (
                  !current && <StartMockButton formId={form.id} title={form.title} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AttemptReview } from "@/components/attempt/attempt-review";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { formatMinutes } from "@/lib/format";
import { summarizeAttempt } from "@/modules/attempts/summary";
import { loadAttempt } from "../load-attempt";

export const metadata: Metadata = { title: "Kết quả thi thử" };

export default async function ResultPage({ params, searchParams }: PageProps<"/attempts/[id]/result">) {
  const attempt = await loadAttempt(params);
  if (attempt.mode !== "mock" || attempt.status !== "submitted") redirect(`/attempts/${attempt.id}`);
  const result = summarizeAttempt(attempt);
  const { late } = await searchParams;

  return (
    <>
      <PageHeader title={`Đúng ${result.correct} trên ${result.total} câu`}>
        Thời gian đã dùng: {formatMinutes(result.timeUsedSeconds)}
      </PageHeader>
      {late && (
        <Notice tone="notice" title="Có lựa chọn không được tính" className="mb-6">
          <p>Một số lựa chọn lúc mất mạng tới máy chủ sau khi hết giờ.</p>
        </Notice>
      )}
      <table className="w-full max-w-xl text-left">
        <caption className="sr-only">Kết quả theo phần thi</caption>
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="py-2 font-medium">
              Phần thi
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Số câu đúng
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {result.parts.map((part) => (
            <tr key={part.partId}>
              <th scope="row" className="py-3 font-normal">
                {part.name}
              </th>
              <td className="py-3 text-right tabular-nums">
                {part.correct}/{part.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ButtonLink href="/mock" className="mt-8">
        Về danh sách đề
      </ButtonLink>
      <h2 className="mt-12 mb-6 text-xl font-semibold">Xem lại từng câu</h2>
      <AttemptReview attemptId={attempt.id} items={attempt.items} />
    </>
  );
}

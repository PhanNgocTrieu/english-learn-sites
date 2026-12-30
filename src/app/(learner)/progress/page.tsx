import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/db/client";
import { formatDateTime, formatPercent } from "@/lib/format";
import { requireLearner } from "@/lib/learner";
import { accuracy } from "@/modules/progress/next-action";
import { getActiveExam, getPartStats, listFinishedMocks } from "@/modules/progress/stats";

export const metadata: Metadata = { title: "Tiến độ" };

export default async function ProgressPage() {
  const learner = await requireLearner();
  const exam = await getActiveExam(getDb());
  const [parts, mocks] = await Promise.all([getPartStats(getDb(), learner, exam.id), listFinishedMocks(getDb(), learner)]);
  return (
    <>
      <PageHeader title="Tiến độ">
        {parts.every(({ answered }) => answered === 0)
          ? "Làm vài câu để xem tỉ lệ đúng của từng part."
          : "Tính trên các câu bạn đã trả lời khi luyện và thi thử. Không gồm câu bỏ trống và các lần ôn tập."}
      </PageHeader>
      <table className="w-full max-w-2xl text-left">
        <caption className="sr-only">Tỉ lệ đúng theo phần thi</caption>
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="py-2 font-medium">
              Phần thi
            </th>
            <th scope="col" className="py-2 pl-3 text-right font-medium whitespace-nowrap">
              Đã làm
            </th>
            <th scope="col" className="py-2 pl-3 text-right font-medium whitespace-nowrap">
              Tỉ lệ đúng
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {parts.map((part) => (
            <tr key={part.partId}>
              <th scope="row" className="py-4 font-normal">
                {part.name}
              </th>
              <td className="py-4 pl-3 text-right tabular-nums">{part.answered}</td>
              <td className="py-4 pl-3 text-right font-semibold whitespace-nowrap tabular-nums">
                {part.answered === 0 ? <span className="font-normal text-muted">Chưa có</span> : formatPercent(accuracy(part))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {mocks.length > 0 && (
        <section aria-labelledby="mocks" className="mt-12 max-w-2xl">
          <h2 id="mocks" className="text-xl font-semibold">
            Bài thi thử đã nộp
          </h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {mocks.map((mock) => (
              <li key={mock.id} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
                <Link
                  href={`/attempts/${mock.id}/result`}
                  className="inline-flex min-h-11 items-center text-accent underline underline-offset-4"
                >
                  {mock.title}, {formatDateTime(mock.submittedAt!)}
                </Link>
                <span className="tabular-nums">
                  Đúng {mock.correct}/{mock.total} câu
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

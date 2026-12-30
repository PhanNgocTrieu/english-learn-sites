import type { Metadata } from "next";
import { PracticeStarter } from "@/components/attempt/practice-starter";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/db/client";
import { requireUser } from "@/lib/current-user";
import { listPracticeParts, PRACTICE_COUNTS } from "@/modules/attempts/practice";

export const metadata: Metadata = { title: "Luyện đề" };

export default async function PracticePage() {
  const parts = await listPracticeParts(getDb(), await requireUser());
  return (
    <>
      <PageHeader title="Luyện đề">Chọn một phần thi. Bạn sẽ xem đáp án và giải thích ngay sau mỗi câu.</PageHeader>
      <PracticeStarter parts={parts} counts={PRACTICE_COUNTS} />
    </>
  );
}

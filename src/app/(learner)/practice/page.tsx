import type { Metadata } from "next";
import { PracticeTabs } from "@/components/attempt/practice-tabs";
import { PracticeStarter } from "@/components/attempt/practice-starter";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/db/client";
import { requireLearner } from "@/lib/learner";
import { listPracticeParts, PRACTICE_COUNTS } from "@/modules/attempts/practice";

export const metadata: Metadata = { title: "Luyện đề" };

export default async function PracticePage() {
  const parts = await listPracticeParts(getDb(), await requireLearner());
  return (
    <>
      <PageHeader title="Luyện đề" />
      <PracticeTabs />
      <p className="mb-6 text-muted">Bạn sẽ xem đáp án và giải thích ngay sau mỗi câu.</p>
      <PracticeStarter parts={parts} counts={PRACTICE_COUNTS} />
    </>
  );
}

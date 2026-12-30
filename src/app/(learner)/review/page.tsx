import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ReviewSession } from "@/components/review/review-session";
import { getDb } from "@/db/client";
import { requireLearner } from "@/lib/learner";
import { getNextCard } from "@/modules/review/cards";

export const metadata: Metadata = { title: "Ôn tập" };

export default async function ReviewPage() {
  const next = await getNextCard(getDb(), await requireLearner());
  return (
    <>
      <PageHeader title="Ôn tập" />
      <ReviewSession initial={next} />
      <p className="mt-12">
        <Link href="/review/items" className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">
          Xem mọi mục đang ôn
        </Link>
      </p>
    </>
  );
}

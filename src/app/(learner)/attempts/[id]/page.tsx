import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticePlayer } from "@/components/attempt/practice-player";
import { PracticeSummary } from "@/components/attempt/practice-summary";
import { getDb } from "@/db/client";
import { ApiError } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam } from "@/lib/request";
import { getAttempt } from "@/modules/attempts/view";

export const metadata: Metadata = { title: "Làm bài" };

export default async function AttemptPage({ params, searchParams }: PageProps<"/attempts/[id]">) {
  const id = idParam.safeParse((await params).id);
  if (!id.success) notFound();
  const attempt = await getAttempt(getDb(), await requireUser(), id.data).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  });
  if (attempt.status !== "in_progress") return <PracticeSummary attempt={attempt} />;

  const total = attempt.items.reduce((sum, { questions }) => sum + questions.length, 0);
  const asked = Number((await searchParams).asked);
  const notice =
    asked > 0 && asked !== total
      ? `Lượt này có ${total} câu thay vì ${asked}, ${asked > total ? "vì chưa đủ câu phù hợp" : "để không tách câu hỏi khỏi bài đọc"}.`
      : undefined;
  return <PracticePlayer attempt={attempt} notice={notice} />;
}

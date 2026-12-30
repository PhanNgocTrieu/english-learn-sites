import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MockPlayer } from "@/components/attempt/mock/mock-player";
import { PracticePlayer } from "@/components/attempt/practice-player";
import { PracticeSummary } from "@/components/attempt/practice-summary";
import { loadAttempt } from "./load-attempt";

export const metadata: Metadata = { title: "Làm bài" };

export default async function AttemptPage({ params, searchParams }: PageProps<"/attempts/[id]">) {
  const attempt = await loadAttempt(params);
  if (attempt.mode === "mock") {
    if (attempt.status !== "in_progress") redirect(`/attempts/${attempt.id}/result`);
    const remainingMs = attempt.deadlineAt!.getTime() - attempt.serverNow.getTime();
    return <MockPlayer attempt={attempt} remainingMs={remainingMs} />;
  }
  if (attempt.status !== "in_progress") return <PracticeSummary attempt={attempt} />;

  const total = attempt.items.reduce((sum, { questions }) => sum + questions.length, 0);
  const asked = Number((await searchParams).asked);
  const notice =
    asked > 0 && asked !== total
      ? `Lượt này có ${total} câu thay vì ${asked}, ${asked > total ? "vì chưa đủ câu phù hợp" : "để không tách câu hỏi khỏi bài đọc"}.`
      : undefined;
  return <PracticePlayer attempt={attempt} notice={notice} />;
}

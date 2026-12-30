import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi, UNREACHABLE_MESSAGE } from "@/lib/api-client";

/** Bắt đầu một lượt luyện rồi mở nó. Nếu part đang có lượt dở thì mở lượt đó. */
export function useStartPractice() {
  const router = useRouter();
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(partId: string, count: number, replaceExisting: boolean) {
    setStarting(partId);
    setError(null);
    const response = await callApi<{ attemptId: string }>("POST", "/api/attempts", {
      mode: "practice",
      partId,
      count,
      replaceExisting,
    });
    if (response.status === "ok") {
      router.push(`/attempts/${response.data.attemptId}?asked=${count}`);
    } else if (response.status === "error" && response.code === "attempt_in_progress") {
      router.push(`/attempts/${String(response.data.attemptId)}`);
    } else {
      setError(response.status === "error" ? response.message : UNREACHABLE_MESSAGE);
      setStarting(null);
    }
  }

  return { start, starting, error };
}

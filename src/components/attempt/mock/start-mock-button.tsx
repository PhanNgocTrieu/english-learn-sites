"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { callApi, UNREACHABLE_MESSAGE } from "@/lib/api-client";

export function StartMockButton({ formId, title }: { formId: string; title: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setPending(true);
    setError(null);
    const response = await callApi<{ attemptId: string }>("POST", "/api/attempts", { mode: "mock", formId });
    if (response.status === "ok") {
      router.push(`/attempts/${response.data.attemptId}`);
    } else if (response.status === "error" && response.code === "attempt_in_progress") {
      router.push(`/attempts/${String(response.data.attemptId)}`);
    } else {
      setError(response.status === "error" ? response.message : UNREACHABLE_MESSAGE);
      setPending(false);
    }
  }

  return (
    <div>
      <Button onClick={start} disabled={pending} aria-label={`Bắt đầu ${title}`}>
        {pending ? "Đang mở…" : "Bắt đầu"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-wrong">
          {error}
        </p>
      )}
    </div>
  );
}

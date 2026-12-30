"use client";

import { useStartPractice } from "@/components/attempt/use-start-practice";
import { Button } from "@/components/ui/button";

const COUNT = 10;

export function StartPracticeButton({ partId, name }: { partId: string; name: string }) {
  const { start, starting, error } = useStartPractice();
  return (
    <div>
      <Button disabled={starting !== null} onClick={() => void start(partId, COUNT, false)}>
        {starting ? "Đang mở…" : `Luyện ${name}`}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-wrong">
          {error}
        </p>
      )}
    </div>
  );
}

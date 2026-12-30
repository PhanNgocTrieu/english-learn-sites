"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { PracticePart } from "@/modules/attempts/practice";
import { useStartPractice } from "./use-start-practice";

export function PracticeStarter({ parts, counts }: { parts: PracticePart[]; counts: readonly number[] }) {
  const [count, setCount] = useState(10);
  const { start, starting, error } = useStartPractice();

  return (
    <>
      <fieldset>
        <legend className="font-medium">Số câu mỗi lượt</legend>
        <div className="mt-2 flex gap-2">
          {counts.map((value) => (
            <label
              key={value}
              className="flex min-h-11 min-w-16 cursor-pointer items-center justify-center rounded-md border border-control px-4 has-checked:border-accent has-checked:bg-accent-soft has-checked:font-semibold has-checked:text-accent-strong has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="count"
                value={value}
                checked={count === value}
                onChange={() => setCount(value)}
                className="sr-only"
              />
              {value} câu
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">{error && <Notice tone="wrong" title={error} className="mt-6" />}</div>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {parts.map((part) => (
          <li key={part.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div>
              <h2 className="text-lg font-semibold">{part.name}</h2>
              <p className="text-muted">
                {part.questionCount === 0
                  ? "Chưa có câu hỏi"
                  : `Đã làm ${part.answeredCount} trên ${part.questionCount} câu`}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {part.current && (
                <ButtonLink href={`/attempts/${part.current.attemptId}`} aria-label={`Làm tiếp ${part.name}`}>
                  Làm tiếp ({part.current.answered}/{part.current.total})
                </ButtonLink>
              )}
              {part.questionCount > 0 && (
                <Button
                  variant={part.current ? "secondary" : "primary"}
                  disabled={starting !== null}
                  onClick={() => start(part.id, count, part.current !== null)}
                  aria-label={`${part.current ? "Bắt đầu lượt mới" : "Bắt đầu"} ${part.name}`}
                >
                  {starting === part.id ? "Đang mở…" : part.current ? "Bắt đầu lượt mới" : "Bắt đầu"}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

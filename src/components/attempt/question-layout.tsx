"use client";

import { useState, type ReactNode } from "react";
import { Attribution } from "@/components/content/attribution";
import { PassageView } from "@/components/content/passage-view";
import type { ItemContext } from "@/modules/attempts/view";

/**
 * Desktop: bài đọc bên trái, câu hỏi bên phải. Điện thoại: chuyển qua lại giữa hai phần.
 * Đặt `key` theo mục để mỗi bài đọc mới mở ở phần bài đọc.
 */
export function QuestionLayout({ item, children }: { item: ItemContext; children: ReactNode }) {
  const [view, setView] = useState<"passage" | "question">("passage");
  if (item.passages.length === 0) {
    return (
      <div className="grid max-w-2xl gap-6">
        {children}
        <Attribution attribution={item.attribution} />
      </div>
    );
  }

  const tab = (value: typeof view, label: string) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => setView(value)}
      className={`min-h-11 flex-1 rounded-md font-medium ${view === value ? "bg-page text-accent-strong shadow-sm" : "text-muted"}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <div role="group" aria-label="Phần đang xem" className="mb-4 flex gap-1 rounded-md bg-surface p-1 lg:hidden">
        {tab("passage", item.passages.length > 1 ? `Bài đọc (${item.passages.length})` : "Bài đọc")}
        {tab("question", "Câu hỏi")}
      </div>
      <div className="lg:grid lg:grid-cols-2 lg:gap-8">
        <section
          aria-label="Bài đọc"
          tabIndex={0}
          className={`gap-4 lg:sticky lg:top-6 lg:grid lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:overflow-y-auto ${view === "passage" ? "grid" : "hidden"}`}
        >
          <PassageView passages={item.passages} />
          <Attribution attribution={item.attribution} />
        </section>
        <div className={`lg:block ${view === "question" ? "" : "hidden"}`}>{children}</div>
      </div>
    </>
  );
}

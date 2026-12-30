"use client";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <PageHeader title="Trang này đang gặp lỗi">Bài làm đã lưu của bạn không bị mất. Hãy thử tải lại.</PageHeader>
      <Button onClick={() => retry()}>Thử lại</Button>
    </main>
  );
}

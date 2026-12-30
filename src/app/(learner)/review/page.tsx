import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Ôn tập" };

export default function ReviewPage() {
  return <PageHeader title="Ôn tập">Câu trả lời sai và từ bạn lưu sẽ xuất hiện ở đây khi đến lúc ôn lại.</PageHeader>;
}

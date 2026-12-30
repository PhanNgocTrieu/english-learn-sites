import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Luyện đề" };

export default function PracticePage() {
  return <PageHeader title="Luyện đề">Chưa có câu hỏi nào được xuất bản.</PageHeader>;
}

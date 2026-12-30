import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Tiến độ" };

export default function ProgressPage() {
  return <PageHeader title="Tiến độ">Làm vài câu để xem tỉ lệ đúng của từng part.</PageHeader>;
}

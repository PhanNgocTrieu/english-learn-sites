import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <PageHeader title="Không tìm thấy trang này">Đường dẫn có thể sai, hoặc nội dung không còn nữa.</PageHeader>
      <ButtonLink href="/">Về trang Học</ButtonLink>
    </main>
  );
}

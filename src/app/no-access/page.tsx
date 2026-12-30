import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Không có quyền" };

export default function NoAccessPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <PageHeader title="Bạn không có quyền xem trang này">Trang này chỉ dành cho quản trị viên.</PageHeader>
      <ButtonLink href="/">Về trang Học</ButtonLink>
    </main>
  );
}

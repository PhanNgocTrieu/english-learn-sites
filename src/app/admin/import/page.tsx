import type { Metadata } from "next";
import { ImportForm } from "@/components/admin/import-form";
import { PageHeader } from "@/components/page-header";
import { requireAdminPage } from "@/lib/current-user";

export const metadata: Metadata = { title: "Nhập file" };

export default async function ImportPage() {
  await requireAdminPage();
  return (
    <>
      <PageHeader title="Nhập file">
        Mục hợp lệ sẽ thành bản nháp. Bạn cần duyệt từng mục trước khi người học nhìn thấy.
      </PageHeader>
      <ImportForm />
    </>
  );
}

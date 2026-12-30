import type { Metadata } from "next";
import { FormManager } from "@/components/admin/form-manager";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/db/client";
import { requireAdminPage } from "@/lib/current-user";
import { listBlueprints, listFormsForAdmin } from "@/modules/exams/forms";

export const metadata: Metadata = { title: "Đề thi" };

export default async function FormsPage() {
  const admin = await requireAdminPage();
  const [blueprints, forms] = await Promise.all([listBlueprints(getDb()), listFormsForAdmin(getDb(), admin)]);
  return (
    <>
      <PageHeader title="Đề thi">
        Đề được ghép tự động từ nội dung đang xuất bản, ưu tiên câu chưa dùng ở đề khác.
      </PageHeader>
      <FormManager blueprints={blueprints} forms={forms} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ItemEditor } from "@/components/admin/item-editor";
import { PageHeader } from "@/components/page-header";
import { Notice } from "@/components/ui/notice";
import { getDb } from "@/db/client";
import { requireAdminPage } from "@/lib/current-user";
import { idParam } from "@/lib/request";
import { getItemForAdmin } from "@/modules/content/queries";

export const metadata: Metadata = { title: "Sửa nội dung" };

export default async function EditItemPage({ params }: PageProps<"/admin/content/[itemId]/edit">) {
  await requireAdminPage();
  const { itemId } = await params;
  if (!idParam.safeParse(itemId).success) notFound();
  const item = await getItemForAdmin(getDb(), itemId);
  if (!item) notFound();
  if (item.version.status === "approved") redirect(`/admin/content/${itemId}`);

  return (
    <>
      <PageHeader title="Sửa nội dung">{item.part.name}</PageHeader>
      {item.version.status === "published" && (
        <Notice title="Bạn đang sửa mục đang xuất bản" className="mb-8 max-w-3xl">
          <p>Thay đổi được lưu thành bản nháp mới. Người học vẫn thấy bản hiện tại cho tới khi bạn duyệt và xuất bản bản mới.</p>
        </Notice>
      )}
      <ItemEditor part={item.part} content={item.content} target={{ itemId, baseVersionId: item.version.id }} />
    </>
  );
}

import type { Metadata } from "next";
import { ItemEditor } from "@/components/admin/item-editor";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { getDb } from "@/db/client";
import { requireAdminPage } from "@/lib/current-user";
import { listParts } from "@/modules/content/queries";

export const metadata: Metadata = { title: "Soạn mục mới" };

export default async function NewItemPage({ searchParams }: PageProps<"/admin/content/new">) {
  await requireAdminPage();
  const parts = await listParts(getDb());
  const { part: chosen } = await searchParams;
  const part = parts.find(({ id }) => id === chosen);

  if (!part) {
    return (
      <>
        <PageHeader title="Soạn mục mới">Chọn phần thi.</PageHeader>
        <div className="flex flex-wrap gap-3">
          {parts.map(({ id, name }) => (
            <ButtonLink key={id} href={`/admin/content/new?part=${id}`} variant="secondary">
              {name}
            </ButtonLink>
          ))}
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Soạn mục mới">{part.name}</PageHeader>
      <ItemEditor part={part} target={{ partId: part.id }} />
    </>
  );
}

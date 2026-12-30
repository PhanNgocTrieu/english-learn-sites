import type { Metadata } from "next";
import Link from "next/link";
import { STATUS_LABELS } from "@/components/admin/labels";
import { StatusBadge } from "@/components/admin/status-badge";
import { PageHeader } from "@/components/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { getDb } from "@/db/client";
import type { VersionStatus } from "@/db/schema";
import { requireAdminPage } from "@/lib/current-user";
import { listParts, listVersionsForAdmin } from "@/modules/content/queries";

export const metadata: Metadata = { title: "Nội dung" };

const FILTER_STATUSES = ["draft", "approved", "published", "withdrawn"] as const satisfies VersionStatus[];
const selectStyle = "mt-1 block min-h-11 w-full rounded-md border border-control bg-page px-3";

export default async function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  await requireAdminPage();
  const query = await searchParams;
  const parts = await listParts(getDb());
  // Giá trị lạ trên thanh địa chỉ được coi như không lọc.
  const partId = parts.find(({ id }) => id === query.part)?.id;
  const status = FILTER_STATUSES.find((value) => value === query.status);
  const rows = await listVersionsForAdmin(getDb(), { partId, status });
  const questionCount = rows.reduce((sum, { content }) => sum + content.questions.length, 0);

  return (
    <>
      <PageHeader title="Nội dung" />
      <ButtonLink href="/admin/content/new" className="mb-8">
        Soạn mục mới
      </ButtonLink>
      <form className="mb-6 flex flex-wrap items-end gap-3" key={`${partId}-${status}`}>
        <label className="min-w-40 flex-1 font-medium sm:flex-none">
          Phần thi
          <select name="part" defaultValue={partId ?? ""} className={selectStyle}>
            <option value="">Tất cả</option>
            {parts.map((part) => (
              <option key={part.id} value={part.id}>
                {part.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-40 flex-1 font-medium sm:flex-none">
          Trạng thái
          <select name="status" defaultValue={status ?? ""} className={selectStyle}>
            <option value="">Tất cả</option>
            {FILTER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="secondary">
          Lọc
        </Button>
      </form>

      {rows.length === 0 ? (
        <div className="grid justify-items-start gap-4">
          <p>Không có mục nào khớp.</p>
          <ButtonLink href="/admin/import">Nhập file</ButtonLink>
        </div>
      ) : (
        <>
          <p className="text-muted">
            {rows.length} mục, {questionCount} câu hỏi
          </p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {rows.map(({ version, externalId, partName, content }) => (
              <li key={version.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-0 flex-1 basis-64">
                  <Link
                    href={`/admin/content/${version.itemId}`}
                    className="line-clamp-2 font-medium text-accent underline-offset-4 hover:underline"
                  >
                    <span lang="en">{content.passages[0]?.title ?? content.passages[0]?.text ?? content.questions[0]?.stem}</span>
                  </Link>
                  <p className="text-sm text-muted">
                    {partName}, {content.questions.length} câu{externalId && `, ${externalId}`}
                  </p>
                </div>
                <StatusBadge status={version.status} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

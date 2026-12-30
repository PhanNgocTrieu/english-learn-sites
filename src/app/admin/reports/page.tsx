import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { REASON_LABELS } from "@/components/admin/labels";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db/client";
import { requireAdmin, requireAdminPage } from "@/lib/current-user";
import { formatDateTime } from "@/lib/format";
import { idParam } from "@/lib/request";
import { listReports, resolveReport } from "@/modules/content/reports";

export const metadata: Metadata = { title: "Báo lỗi" };

async function resolveAction(form: FormData) {
  "use server";
  await resolveReport(getDb(), await requireAdmin(), idParam.parse(form.get("id")));
  revalidatePath("/admin", "layout");
}

export default async function ReportsPage() {
  const reports = await listReports(getDb(), await requireAdminPage(), "open");
  return (
    <>
      <PageHeader title="Báo lỗi">
        {reports.length === 0 ? "Không có báo lỗi nào đang chờ." : `${reports.length} báo lỗi đang chờ xử lý.`}
      </PageHeader>
      {reports.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {reports.map((report) => (
            <li key={report.id} className="flex flex-wrap items-start justify-between gap-4 py-5">
              <div className="min-w-0 flex-1 basis-72">
                <p className="font-semibold">{REASON_LABELS[report.reason]}</p>
                {report.note && <p className="mt-1 max-w-prose break-words">{report.note}</p>}
                <p className="mt-2">
                  <Link href={`/admin/content/${report.itemId}`} className="text-accent underline underline-offset-4">
                    {report.partName}, câu {report.questionIndex + 1}, phiên bản {report.version}
                  </Link>
                </p>
                {report.stem && (
                  <p lang="en" className="mt-1 text-muted">
                    {report.stem}
                  </p>
                )}
                <p className="mt-1 text-sm text-muted">{formatDateTime(report.createdAt)}</p>
              </div>
              <form action={resolveAction}>
                <input type="hidden" name="id" value={report.id} />
                <Button type="submit" variant="secondary">
                  Đã xử lý
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

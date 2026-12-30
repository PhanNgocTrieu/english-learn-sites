import { asc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/db/client";
import { examBlueprints, exams } from "@/db/schema";
import { requireAdminPage } from "@/lib/current-user";
import { formatMinutes } from "@/lib/format";

export default async function AdminPage() {
  await requireAdminPage();
  const rows = await getDb()
    .select({ exam: exams.name, id: examBlueprints.id, name: examBlueprints.name, seconds: examBlueprints.durationSeconds })
    .from(examBlueprints)
    .innerJoin(exams, eq(exams.id, examBlueprints.examId))
    .orderBy(asc(exams.name), asc(examBlueprints.name));

  return (
    <>
      <PageHeader title="Tổng quan">Các mẫu đề đã nạp từ cấu hình kỳ thi.</PageHeader>
      <ul className="max-w-xl divide-y divide-line border-y border-line">
        {rows.map((row) => (
          <li key={row.id} className="flex justify-between gap-4 py-3">
            <span>
              {row.exam}: {row.name}
            </span>
            <span className="text-muted">{formatMinutes(row.seconds)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

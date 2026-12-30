import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ORIGIN_LABELS } from "@/components/admin/labels";
import { ReviewActions } from "@/components/admin/review-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { WithdrawButton } from "@/components/admin/withdraw-button";
import { Attribution } from "@/components/content/attribution";
import { PassageView } from "@/components/content/passage-view";
import { QuestionAnswer } from "@/components/content/question-answer";
import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getDb } from "@/db/client";
import { requireAdminPage } from "@/lib/current-user";
import { formatDateTime } from "@/lib/format";
import { idParam } from "@/lib/request";
import { findNextDraft, getItemForAdmin } from "@/modules/content/queries";
import { findMissingForApproval } from "@/modules/content/validation";

export const metadata: Metadata = { title: "Xem và duyệt" };

export default async function ItemPage({ params }: PageProps<"/admin/content/[itemId]">) {
  await requireAdminPage();
  const { itemId } = await params;
  if (!idParam.safeParse(itemId).success) notFound();
  const item = await getItemForAdmin(getDb(), itemId);
  if (!item) notFound();

  const { version, content, part, externalId, reviewerName, publishedVersion } = item;
  const { source } = content;
  const missing = version.status === "draft" ? findMissingForApproval(content) : [];
  const nextDraft = await findNextDraft(getDb(), itemId);

  const facts: [string, React.ReactNode][] = [
    ["Mã", externalId ?? "không có"],
    ["Cách tạo", source.origin ? ORIGIN_LABELS[source.origin] : "chưa có"],
    ["Nguồn", source.name ?? "chưa có"],
    ["Giấy phép", source.license ?? "chưa có"],
  ];
  if (source.url) facts.push(["Liên kết", <a key="url" href={source.url} rel="noreferrer" className="break-all text-accent underline">{source.url}</a>]);
  if (version.reviewedAt) facts.push(["Người duyệt", `${reviewerName}, ${formatDateTime(version.reviewedAt)}`]);

  return (
    <>
      <p className="mb-4">
        <Link href="/admin/content" className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">
          Danh sách nội dung
        </Link>
      </p>
      <PageHeader title={part.name} />
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div className="grid content-start gap-8">
          {content.passages.length > 0 && <PassageView passages={content.passages} />}
          {content.questions.map((question, index) => (
            <QuestionAnswer key={index} title={`Câu ${index + 1}`} question={question} />
          ))}
          <Attribution
            attribution={
              source.attributionRequired && source.attributionText
                ? { text: source.attributionText, url: source.url }
                : null
            }
          />
          {content.glossary.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold">Từ vựng</h2>
              <dl className="mt-2 grid gap-1">
                {content.glossary.map(({ term, meaningVi }) => (
                  <div key={term} className="flex flex-wrap gap-x-2">
                    <dt lang="en" className="font-medium">
                      {term}
                    </dt>
                    <dd>{meaningVi}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <aside aria-label="Duyệt nội dung" className="grid content-start gap-5 lg:sticky lg:top-6 lg:self-start">
          <div className="flex items-center gap-3">
            <StatusBadge status={version.status} />
            <span className="text-sm text-muted">Phiên bản {version.version}</span>
          </div>
          {publishedVersion !== null && publishedVersion !== version.version && (
            <p>Người học đang thấy phiên bản {publishedVersion}.</p>
          )}
          <dl className="grid gap-3">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="text-sm text-muted">{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {missing.length > 0 && (
            <Notice tone="notice" title="Còn thiếu để được duyệt">
              <ul className="list-disc pl-5">
                {missing.map(({ message }) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </Notice>
          )}
          <ReviewActions key={version.id + version.status} versionId={version.id} status={version.status} />
          {version.status !== "approved" && (
            <ButtonLink href={`/admin/content/${itemId}/edit`} variant="secondary" className="justify-self-start">
              Sửa
            </ButtonLink>
          )}
          {publishedVersion !== null && <WithdrawButton itemId={itemId} />}
          {nextDraft && (
            <ButtonLink href={`/admin/content/${nextDraft}`} variant="secondary" className="justify-self-start">
              Bản nháp tiếp theo
            </ButtonLink>
          )}
        </aside>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { PageHeader } from "@/components/page-header";
import { Button, ButtonLink } from "@/components/ui/button";
import { getDb } from "@/db/client";
import { requireUser } from "@/lib/current-user";
import { formatDateTime } from "@/lib/format";
import { requireLearner } from "@/lib/learner";
import { idParam } from "@/lib/request";
import { deleteCard, listCards } from "@/modules/review/cards";

export const metadata: Metadata = { title: "Mục đang ôn" };

async function deleteAction(form: FormData) {
  "use server";
  await deleteCard(getDb(), await requireUser(), idParam.parse(form.get("id")));
  revalidatePath("/review", "layout");
}

export default async function ReviewItemsPage() {
  const cards = await listCards(getDb(), await requireLearner());
  return (
    <>
      <PageHeader title="Mục đang ôn">
        {cards.length === 0
          ? "Câu trả lời sai và từ bạn lưu sẽ xuất hiện ở đây."
          : `${cards.length} mục, mục đến hạn trước xếp trước.`}
      </PageHeader>
      <ButtonLink href="/review" variant="secondary">
        Về trang ôn tập
      </ButtonLink>
      {cards.length > 0 && (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {cards.map((card) => {
            const title =
              card.kind === "vocab"
                ? card.term
                : card.stem || `${card.item.passages[0]?.title ?? "Đoạn văn"}, chỗ trống (${card.questionIndex + 1})`;
            return (
              <li key={card.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p lang="en" className="font-medium break-words">
                    {title}
                  </p>
                  <p className="text-muted">{card.kind === "vocab" ? card.meaningVi : card.item.partName}</p>
                  <p className="text-sm text-muted">Đến hạn: {formatDateTime(card.dueAt)}</p>
                </div>
                <form action={deleteAction}>
                  <input type="hidden" name="id" value={card.id} />
                  <Button type="submit" variant="secondary" aria-label={`Xóa: ${title}`}>
                    Xóa
                  </Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

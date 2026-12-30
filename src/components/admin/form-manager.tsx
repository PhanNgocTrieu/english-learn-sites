"use client";

import { useActionState } from "react";
import { formAction } from "@/app/admin/forms/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { formatMinutes } from "@/lib/format";
import type { listBlueprints, listFormsForAdmin } from "@/modules/exams/forms";

const STATUS = { draft: "Bản nháp", published: "Đang mở", withdrawn: "Đã đóng" };

type FormManagerProps = {
  blueprints: Awaited<ReturnType<typeof listBlueprints>>;
  forms: Awaited<ReturnType<typeof listFormsForAdmin>>;
};

export function FormManager({ blueprints, forms }: FormManagerProps) {
  const [state, action, pending] = useActionState(formAction, null);
  return (
    <form action={action}>
      <div aria-live="polite">
        {state && (
          <Notice tone="wrong" title={state.error} className="mb-8">
            <ul className="list-disc pl-5">
              {state.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </Notice>
        )}
      </div>
      <h2 className="text-xl font-semibold">Tạo đề mới</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        {blueprints.map((blueprint) => (
          <Button key={blueprint.id} type="submit" name="intent" value={`create:${blueprint.id}`} disabled={pending}>
            {blueprint.examName}: {blueprint.name} ({formatMinutes(blueprint.durationSeconds)})
          </Button>
        ))}
      </div>
      <h2 className="mt-12 text-xl font-semibold">Các đề đã tạo</h2>
      {forms.length === 0 ? (
        <p className="mt-2">Chưa có đề nào.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {forms.map((form) => (
            <li key={form.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <h3 className="font-semibold">{form.title}</h3>
                <p className="text-muted">
                  {form.examName}, {form.questionCount} câu, {STATUS[form.status]}
                </p>
                {!form.ready && form.status !== "withdrawn" && (
                  <p className="text-wrong">Có mục đã bị gỡ hoặc không còn đủ câu, nên chưa thi được.</p>
                )}
              </div>
              {form.status === "published" ? (
                <Button
                  type="submit"
                  variant="secondary"
                  name="intent"
                  value={`withdraw:${form.id}`}
                  disabled={pending}
                  aria-label={`Đóng đề: ${form.title}`}
                >
                  Đóng đề
                </Button>
              ) : (
                <Button
                  type="submit"
                  name="intent"
                  value={`publish:${form.id}`}
                  disabled={pending || !form.ready}
                  aria-label={`Mở đề: ${form.title}`}
                >
                  Mở đề
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { REASON_LABELS } from "@/components/admin/labels";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextArea } from "@/components/ui/text-area";
import { callApi, UNREACHABLE_MESSAGE } from "@/lib/api-client";

export function ReportButton({ attemptId, position }: { attemptId: string; position: number }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const formId = `report-${position}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!form.get("reason")) {
      setError("Hãy chọn một lý do.");
      return;
    }
    setStatus("sending");
    setError(null);
    const response = await callApi("POST", "/api/reports", {
      attemptId,
      position,
      reason: form.get("reason"),
      note: form.get("note"),
    });
    if (response.status === "ok") {
      setStatus("sent");
      setOpen(false);
    } else {
      setStatus("idle");
      setError(response.status === "error" ? response.message : UNREACHABLE_MESSAGE);
    }
  }

  if (status === "sent") {
    return (
      <p role="status" className="mt-3 text-sm text-muted">
        Đã gửi báo lỗi. Cảm ơn bạn!
      </p>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        Báo lỗi câu {position}
      </button>
      <Dialog
        open={open}
        title={`Báo lỗi câu ${position}`}
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form={formId} disabled={status === "sending"}>
              Gửi báo lỗi
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={submit} className="grid gap-4">
          <fieldset>
            <legend className="font-medium">Câu này bị lỗi gì?</legend>
            {Object.entries(REASON_LABELS).map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="reason" value={value} className="size-5 shrink-0 accent-accent" />
                {label}
              </label>
            ))}
          </fieldset>
          <TextArea label="Ghi chú" hint="Có thể bỏ trống" name="note" maxLength={500} />
          {error && (
            <p role="alert" className="text-wrong">
              {error}
            </p>
          )}
        </form>
      </Dialog>
    </>
  );
}

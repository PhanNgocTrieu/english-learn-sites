"use client";

import { useActionState } from "react";
import { reviewAction } from "@/app/admin/content/[itemId]/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { VersionStatus } from "@/db/schema";

export function ReviewActions({ versionId, status }: { versionId: string; status: VersionStatus }) {
  const [state, action, pending] = useActionState(reviewAction.bind(null, versionId), null);
  if (status !== "draft" && status !== "approved") return null;

  return (
    <form action={action} className="grid gap-4">
      <div aria-live="polite">
        {state && (
          <Notice tone="wrong" title={state.error}>
            {state.missing.length > 0 && (
              <ul className="list-disc pl-5">
                {state.missing.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
          </Notice>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        {status === "draft" ? (
          <>
            <Button type="submit" name="intent" value="approve-publish" disabled={pending}>
              Duyệt và xuất bản
            </Button>
            <Button type="submit" name="intent" value="approve" variant="secondary" disabled={pending}>
              Chỉ duyệt
            </Button>
          </>
        ) : (
          <>
            <Button type="submit" name="intent" value="publish" disabled={pending}>
              Xuất bản
            </Button>
            <Button type="submit" name="intent" value="return" variant="secondary" disabled={pending}>
              Đưa về bản nháp
            </Button>
          </>
        )}
      </div>
    </form>
  );
}

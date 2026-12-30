"use client";

import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { ImportIssue, ImportResult } from "@/modules/content/import";

type State = { status: "idle" | "sending" } | { status: "failed"; message: string } | { status: "done"; result: ImportResult };

export function ImportForm() {
  const [state, setState] = useState<State>({ status: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    setState({ status: "sending" });
    try {
      const response = await fetch("/api/admin/import", { method: "POST", body });
      const data = await response.json();
      setState(
        response.ok ? { status: "done", result: data } : { status: "failed", message: data.error.message },
      );
    } catch {
      setState({ status: "failed", message: "Không gửi được file. Hãy kiểm tra kết nối rồi thử lại." });
    }
  }

  return (
    <>
      <form onSubmit={submit} className="grid max-w-xl gap-4">
        <div>
          <label htmlFor="file" className="block font-medium">
            File nội dung
          </label>
          <p id="file-hint" className="text-sm text-muted">
            JSON, tối đa 5 MB và 500 mục
          </p>
          <input
            id="file"
            name="file"
            type="file"
            accept=".json,application/json"
            required
            aria-describedby="file-hint"
            className="mt-1 min-h-11 w-full rounded-md border border-control p-2 file:mr-3 file:rounded-md file:border-0 file:bg-accent-soft file:px-3 file:py-1.5 file:font-medium file:text-accent-strong"
          />
        </div>
        <Button type="submit" disabled={state.status === "sending"} className="justify-self-start">
          {state.status === "sending" ? "Đang nhập…" : "Nhập file"}
        </Button>
      </form>
      <div aria-live="polite" className="mt-8">
        {state.status === "failed" && (
          <Notice tone="wrong" title="Chưa nhập được mục nào">
            <p>{state.message}</p>
          </Notice>
        )}
        {state.status === "done" && <Report result={state.result} />}
      </div>
    </>
  );
}

function Report({ result }: { result: ImportResult }) {
  const errors = result.issues.filter(({ severity }) => severity === "error");
  const warnings = result.issues.filter(({ severity }) => severity === "warning");
  return (
    <div className="grid gap-6">
      <Notice
        tone={result.failed === 0 ? "correct" : result.imported === 0 ? "wrong" : "notice"}
        title={`Đã nhập ${result.imported} mục, ${result.failed} mục lỗi`}
      >
        {result.imported > 0 && <p>Các mục đã nhập đang là bản nháp và chưa hiện cho người học.</p>}
      </Notice>
      {result.imported > 0 && (
        <ButtonLink href="/admin/content?status=draft" className="justify-self-start">
          Xem các bản nháp
        </ButtonLink>
      )}
      <IssueList title="Lỗi, chưa nhập" issues={errors} />
      <IssueList title="Cảnh báo, đã nhập nhưng cần xem lại" issues={warnings} />
    </div>
  );
}

function IssueList({ title, issues }: { title: string; issues: ImportIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-semibold">
        {title} ({issues.length})
      </h2>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {issues.map((issue, index) => (
          <li key={index} className="py-3">
            <p>{issue.message}</p>
            <p className="text-sm break-all text-muted">
              {issue.externalId && `${issue.externalId}, `}
              <code>{issue.path}</code>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

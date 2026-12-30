import type { VersionStatus } from "@/db/schema";
import { STATUS_LABELS } from "./labels";

const styles: Record<VersionStatus, string> = {
  draft: "bg-notice-soft text-notice",
  approved: "bg-accent-soft text-accent-strong",
  published: "bg-correct-soft text-correct",
  withdrawn: "bg-surface text-muted",
  superseded: "bg-surface text-muted",
};

export function StatusBadge({ status }: { status: VersionStatus }) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap ${styles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

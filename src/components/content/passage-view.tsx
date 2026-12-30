import type { Passage } from "@/db/schema";

/** Đổi `[[1]]` thành chỗ trống có số, để trình đọc màn hình đọc được. */
function withBlanks(text: string) {
  return text.split(/\[\[(\d+)\]\]/).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <span key={index} className="font-semibold whitespace-nowrap text-accent-strong">
        ({part}) ______
      </span>
    ),
  );
}

export function PassageView({ passages }: { passages: Passage[] }) {
  return (
    <div className="grid gap-5">
      {passages.map((passage, index) => (
        <article key={index} className="rounded-md bg-surface p-4 sm:p-5">
          {passages.length > 1 && <p className="mb-2 text-sm text-muted">Bài đọc {index + 1}</p>}
          <div lang="en">
            {passage.title && <h3 className="mb-2 font-semibold">{passage.title}</h3>}
            <p className="max-w-prose whitespace-pre-line">{withBlanks(passage.text)}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

import type { ContentSource } from "@/modules/content/validation";

/** Dòng ghi nguồn cho người học, chỉ hiện khi giấy phép yêu cầu. */
export function Attribution({ source }: { source: ContentSource }) {
  if (!source.attributionRequired || !source.attributionText) return null;
  return (
    <p className="text-sm text-muted">
      Nguồn:{" "}
      {source.url ? (
        <a href={source.url} rel="noreferrer" className="underline underline-offset-4">
          {source.attributionText}
        </a>
      ) : (
        source.attributionText
      )}
    </p>
  );
}

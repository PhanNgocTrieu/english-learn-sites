type AttributionProps = { attribution: { text: string; url: string | null } | null };

/** Dòng ghi nguồn cho người học, chỉ có khi giấy phép yêu cầu. */
export function Attribution({ attribution }: AttributionProps) {
  if (!attribution) return null;
  return (
    <p className="text-sm text-muted">
      Nguồn:{" "}
      {attribution.url ? (
        <a href={attribution.url} rel="noreferrer" className="underline underline-offset-4">
          {attribution.text}
        </a>
      ) : (
        attribution.text
      )}
    </p>
  );
}

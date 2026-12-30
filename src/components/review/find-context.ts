const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Câu đầu tiên có chứa từ trong các đoạn văn đã cho; chuỗi rỗng nếu không thấy. */
export function findContext(texts: string[], term: string): string {
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escape(term.trim())}(?![\\p{L}\\p{N}])`, "iu");
  const sentences = texts.flatMap((text) => text.replace(/\[\[\d+\]\]/g, "______").split(/(?<=[.!?])\s+|\n+/));
  return sentences.find((sentence) => pattern.test(sentence))?.trim().slice(0, 500) ?? "";
}

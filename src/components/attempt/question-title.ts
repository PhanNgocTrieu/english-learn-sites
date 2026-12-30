import type { ItemView } from "@/modules/attempts/view";

/** Tên câu hỏi. Câu điền đoạn văn không có câu dẫn, nên nêu số của chỗ trống trong bài. */
export function questionTitle(item: ItemView, indexInItem: number): string {
  const { position, stem } = item.questions[indexInItem]!;
  return stem ? `Câu ${position}` : `Câu ${position}, chỗ trống (${indexInItem + 1})`;
}

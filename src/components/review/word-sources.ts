import type { ItemView } from "@/modules/attempts/view";

/** Các đoạn văn của một mục, với chỗ trống trong câu đơn đã điền đáp án đúng. */
export function wordSources(
  item: ItemView,
  correctKeyOf: (question: ItemView["questions"][number]) => string | undefined = ({ correctKey }) => correctKey,
): string[] {
  const stems = item.questions.map((question) => {
    const correct = question.choices.find(({ key }) => key === correctKeyOf(question));
    return correct ? question.stem.replace(/_{3,}/, correct.text) : question.stem;
  });
  const choices = item.questions.flatMap((question) => question.choices.map(({ text }) => text));
  return [...item.passages.map(({ text }) => text), ...stems, ...choices];
}

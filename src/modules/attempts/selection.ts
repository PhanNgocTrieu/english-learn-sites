export type Candidate = {
  id: string;
  questionCount: number;
  /** Số câu của mục mà người học đã từng trả lời. */
  answeredCount: number;
  lastAnsweredAt: Date | null;
};

/**
 * Chọn mục cho một lượt luyện: mục có câu chưa làm trước, rồi tới mục làm lâu nhất.
 * Không tách mục, không vượt `count`, nhưng luôn có ít nhất một mục nếu có thể.
 */
export function selectItems<T extends Candidate>(candidates: T[], count: number): T[] {
  const rank = (item: T) => (item.answeredCount < item.questionCount ? -Infinity : (item.lastAnsweredAt?.getTime() ?? 0));
  const ordered = candidates.toSorted((a, b) => {
    const [first, second] = [rank(a), rank(b)];
    return first === second ? 0 : first - second;
  });

  const selected: T[] = [];
  let total = 0;
  for (const item of ordered) {
    if (selected.length > 0 && total + item.questionCount > count) continue;
    selected.push(item);
    total += item.questionCount;
  }
  return selected;
}

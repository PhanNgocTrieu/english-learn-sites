import type { PartStats } from "./stats";

export type NextAction =
  | { kind: "review"; dueCount: number }
  | { kind: "practice"; part: PartStats }
  /** Chưa có câu hỏi nào được xuất bản. */
  | { kind: "empty" };

export const accuracy = ({ answered, correct }: Pick<PartStats, "answered" | "correct">) => correct / answered;

/** Việc nên làm tiếp: ôn mục đến hạn, rồi tới part yếu nhất, rồi tới part đầu tiên. */
export function chooseNextAction(dueCount: number, parts: PartStats[]): NextAction {
  if (dueCount > 0) return { kind: "review", dueCount };
  const available = parts.filter(({ questionCount }) => questionCount > 0);
  const [weakest] = available.filter(({ answered }) => answered > 0).toSorted((a, b) => accuracy(a) - accuracy(b));
  const part = weakest ?? available[0];
  return part ? { kind: "practice", part } : { kind: "empty" };
}

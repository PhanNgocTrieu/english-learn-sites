import type { AttemptView } from "./view";

export type AttemptResult = {
  correct: number;
  total: number;
  timeUsedSeconds: number;
  parts: { partId: string; name: string; correct: number; total: number }[];
};

export function summarizeAttempt(attempt: AttemptView): AttemptResult {
  const parts = new Map<string, AttemptResult["parts"][number]>();
  for (const { partId, partName, questions } of attempt.items) {
    const part = parts.get(partId) ?? { partId, name: partName, correct: 0, total: 0 };
    part.correct += questions.filter(({ isCorrect }) => isCorrect).length;
    part.total += questions.length;
    parts.set(partId, part);
  }
  const list = [...parts.values()];
  const end = attempt.submittedAt ?? attempt.serverNow;
  return {
    correct: list.reduce((sum, { correct }) => sum + correct, 0),
    total: list.reduce((sum, { total }) => sum + total, 0),
    timeUsedSeconds: Math.round((end.getTime() - attempt.startedAt.getTime()) / 1000),
    parts: list,
  };
}

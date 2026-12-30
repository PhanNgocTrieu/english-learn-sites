export function gradeAnswer(question: { correctKey: string }, selectedKey: string | null): boolean {
  return selectedKey === question.correctKey;
}

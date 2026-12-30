export type FormCandidate = { id: string; questionCount: number; multiPassage: boolean; useCount: number };

export type PartRequirement = {
  questionCount: number;
  itemCount?: number | null;
  multiPassageQuestionCount?: number | null;
};

type Pick = { cost: number; index: number; previous: Pick | null };

/**
 * Chọn các mục khớp chính xác yêu cầu của một part, ưu tiên mục ít được dùng.
 * Quy hoạch động theo (số câu, số mục, số câu nhiều đoạn); hai chiều sau chỉ dùng khi mẫu đề yêu cầu.
 * Trả về `null` khi không có cách ghép nào.
 */
export function assembleItems(candidates: FormCandidate[], requirement: PartRequirement): string[] | null {
  const { questionCount, itemCount, multiPassageQuestionCount: multiCount } = requirement;
  const stateKey = (questions: number, items: number, multi: number) =>
    `${questions}/${itemCount == null ? 0 : items}/${multiCount == null ? 0 : multi}`;

  type State = { questions: number; items: number; multi: number; pick: Pick | null };
  const states = new Map<string, State>([[stateKey(0, 0, 0), { questions: 0, items: 0, multi: 0, pick: null }]]);

  candidates.forEach((candidate, index) => {
    // Duyệt trên bản sao để mỗi mục được chọn tối đa một lần.
    for (const state of [...states.values()]) {
      const questions = state.questions + candidate.questionCount;
      const items = state.items + 1;
      const multi = state.multi + (candidate.multiPassage ? candidate.questionCount : 0);
      if (questions > questionCount) continue;
      if (itemCount != null && items > itemCount) continue;
      if (multiCount != null && multi > multiCount) continue;
      const cost = (state.pick?.cost ?? 0) + candidate.useCount;
      const key = stateKey(questions, items, multi);
      const known = states.get(key);
      if (known && (known.pick?.cost ?? 0) <= cost) continue;
      states.set(key, { questions, items, multi, pick: { cost, index, previous: state.pick } });
    }
  });

  let pick = states.get(stateKey(questionCount, itemCount ?? 0, multiCount ?? 0))?.pick ?? null;
  if (!pick) return null;
  const chosen: number[] = [];
  for (; pick; pick = pick.previous) chosen.unshift(pick.index);
  const items = chosen.map((index) => candidates[index]!);
  // Như đề thật: bài một đoạn trước, bài nhiều đoạn sau.
  return [...items.filter((item) => !item.multiPassage), ...items.filter((item) => item.multiPassage)].map(({ id }) => id);
}

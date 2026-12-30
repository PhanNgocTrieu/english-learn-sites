import { expect, test } from "vitest";
import { assembleItems, type FormCandidate } from "@/modules/exams/assembly";

function item(id: string, questionCount: number, options: Partial<FormCandidate> = {}): FormCandidate {
  return { id, questionCount, multiPassage: false, useCount: 0, ...options };
}

const total = (ids: string[] | null, items: FormCandidate[]) =>
  ids?.reduce((sum, id) => sum + items.find((candidate) => candidate.id === id)!.questionCount, 0);

test("khớp chính xác số câu dù phải bỏ qua mục đứng trước", () => {
  const items = [item("a", 4), item("b", 3), item("c", 3), item("d", 4)];
  expect(assembleItems(items, { questionCount: 6 })).toEqual(["b", "c"]);
  expect(total(assembleItems(items, { questionCount: 11 }), items)).toBe(11);
});

test("không ghép được thì trả về null, không tạo đề thiếu câu", () => {
  expect(assembleItems([item("a", 4), item("b", 4)], { questionCount: 6 })).toBeNull();
  expect(assembleItems([item("a", 1)], { questionCount: 2 })).toBeNull();
  expect(assembleItems([], { questionCount: 1 })).toBeNull();
});

test("đề đầy đủ có đúng 25 câu nhiều bài đọc và 29 câu một bài đọc", () => {
  const items = [
    ...Array.from({ length: 8 }, (_, n) => item(`m${n}`, 5, { multiPassage: true })),
    ...Array.from({ length: 6 }, (_, n) => item(`s4-${n}`, 4)),
    ...Array.from({ length: 5 }, (_, n) => item(`s3-${n}`, 3)),
    item("s2", 2),
  ];
  const ids = assembleItems(items, { questionCount: 54, multiPassageQuestionCount: 25 })!;
  expect(total(ids, items)).toBe(54);
  expect(total(ids.filter((id) => id.startsWith("m")), items)).toBe(25);
  // Bài đơn đứng trước, bài nhiều đoạn đứng sau như đề thật.
  expect(ids.findIndex((id) => id.startsWith("m"))).toBe(ids.length - 5);
  expect(assembleItems(items.slice(4), { questionCount: 54, multiPassageQuestionCount: 25 })).toBeNull();
});

test("khớp cả số mục khi mẫu đề yêu cầu, như 4 bài 40 câu của VSTEP", () => {
  const items = [item("dài", 20), ...Array.from({ length: 4 }, (_, n) => item(`b${n}`, 10))];
  expect(assembleItems(items, { questionCount: 40, itemCount: 4 })).toEqual(["b0", "b1", "b2", "b3"]);
});

test("ưu tiên mục ít dùng ở đề khác", () => {
  const items = [item("đã dùng", 1, { useCount: 1 }), item("mới 1", 1), item("mới 2", 1)];
  expect(assembleItems(items, { questionCount: 2 })).toEqual(["mới 1", "mới 2"]);
  expect(assembleItems(items, { questionCount: 3 })).toHaveLength(3);
});

test("ghép nhanh với vài nghìn mục", () => {
  const items = Array.from({ length: 3000 }, (_, n) => item(`i${n}`, 2 + (n % 4), { multiPassage: n % 3 === 0 }));
  const start = performance.now();
  expect(assembleItems(items, { questionCount: 54, multiPassageQuestionCount: 25 })).not.toBeNull();
  expect(performance.now() - start).toBeLessThan(5_000);
});

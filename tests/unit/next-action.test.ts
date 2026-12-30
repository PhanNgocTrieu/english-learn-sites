import { expect, test } from "vitest";
import { chooseNextAction } from "@/modules/progress/next-action";

const part = (partId: string, answered: number, correct: number, questionCount = 10) => ({
  partId,
  name: partId,
  answered,
  correct,
  questionCount,
});

test("có mục đến hạn thì ôn tập trước", () => {
  expect(chooseNextAction(3, [part("5", 10, 1)])).toEqual({ kind: "review", dueCount: 3 });
});

test("chưa có dữ liệu thì bắt đầu với part đầu tiên", () => {
  expect(chooseNextAction(0, [part("5", 0, 0), part("6", 0, 0)])).toMatchObject({ kind: "practice", part: { partId: "5" } });
});

test("chọn part có tỉ lệ đúng thấp nhất, không phải số câu đúng thấp nhất", () => {
  const parts = [part("5", 4, 3), part("6", 20, 12), part("7", 0, 0)];
  expect(chooseNextAction(0, parts)).toMatchObject({ part: { partId: "6" } });
});

test("bằng tỉ lệ thì theo thứ tự part", () => {
  expect(chooseNextAction(0, [part("5", 2, 1), part("6", 4, 2)])).toMatchObject({ part: { partId: "5" } });
});

test("bỏ qua part chưa có câu hỏi đã xuất bản", () => {
  expect(chooseNextAction(0, [part("5", 4, 0, 0), part("6", 4, 4)])).toMatchObject({ part: { partId: "6" } });
  expect(chooseNextAction(0, [part("5", 0, 0, 0)])).toEqual({ kind: "empty" });
});

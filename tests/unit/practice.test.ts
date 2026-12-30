import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { gradeAnswer } from "@/modules/attempts/grading";
import { selectItems, type Candidate } from "@/modules/attempts/selection";
import { parseImportItem } from "@/modules/content/validation";

const day = (n: number) => new Date(Date.UTC(2027, 0, n));

function candidate(id: string, questionCount: number, answered = 0, lastAnsweredAt: Date | null = null): Candidate {
  return { id, questionCount, answeredCount: answered, lastAnsweredAt };
}

const pick = (candidates: Candidate[], count: number) => selectItems(candidates, count).map(({ id }) => id);

describe("chọn câu", () => {
  test("ưu tiên mục có câu chưa làm, rồi tới mục làm lâu nhất", () => {
    const candidates = [
      candidate("mới làm", 1, 1, day(9)),
      candidate("làm lâu nhất", 1, 1, day(1)),
      candidate("chưa làm", 1),
      candidate("làm dở", 1, 0, null),
    ];
    expect(pick(candidates, 2)).toEqual(["chưa làm", "làm dở"]);
    expect(pick(candidates, 3)).toEqual(["chưa làm", "làm dở", "làm lâu nhất"]);
  });

  test("mục mới làm được một phần vẫn là mục có câu chưa làm", () => {
    expect(pick([candidate("đủ", 4, 4, day(1)), candidate("một phần", 4, 2, day(5))], 4)).toEqual(["một phần"]);
  });

  test("lấy trọn mục và không vượt số câu đã chọn", () => {
    expect(pick([candidate("a", 4), candidate("b", 4), candidate("c", 4)], 10)).toEqual(["a", "b"]);
    expect(pick([candidate("a", 4), candidate("b", 5), candidate("c", 1)], 5)).toEqual(["a", "c"]);
  });

  test("luôn có ít nhất một mục, kể cả khi mục đó dài hơn số câu đã chọn", () => {
    expect(pick([candidate("dài", 8), candidate("ngắn", 2)], 5)).toEqual(["dài"]);
  });

  test("không đủ câu thì dùng hết số hiện có", () => {
    expect(pick([candidate("a", 1), candidate("b", 1)], 20)).toEqual(["a", "b"]);
    expect(pick([], 5)).toEqual([]);
  });
});

test("mọi câu trong bản nháp được chấm đúng theo đáp án", () => {
  let checked = 0;
  for (const part of ["part5", "part6", "part7"]) {
    for (const input of JSON.parse(readFileSync(`content/drafts/${part}.json`, "utf8")).items) {
      const parsed = parseImportItem(input);
      if (!parsed.success) throw new Error(input.externalId);
      parsed.item.content.questions.forEach((question, index) => {
        const right = question.choices.filter(({ key }) => gradeAnswer(question, key)).map(({ key }) => key);
        expect(right).toEqual([input.questions[index].answer]);
        checked += 1;
      });
    }
  }
  expect(checked).toBe(50);
});

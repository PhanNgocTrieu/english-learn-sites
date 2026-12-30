import { describe, expect, test } from "vitest";
import {
  fingerprint,
  findMissingForApproval,
  findStructureErrors,
  formatPath,
  parseImportItem,
  type PartRules,
} from "@/modules/content/validation";
import { clozeItem, question, readingItem, sentenceItem, source } from "../content-factory";

const PARTS: Record<string, PartRules> = {
  "5": { format: "sentence", choiceCount: 4 },
  "6": { format: "cloze", choiceCount: 4 },
  "7": { format: "reading", choiceCount: 4 },
};

function check(input: { part: string }) {
  const parsed = parseImportItem(input);
  const issues = parsed.success
    ? findStructureErrors(parsed.item.content, PARTS[input.part]!)
    : parsed.issues;
  return issues.map(({ path }) => formatPath(path));
}

function parse(input: unknown) {
  const parsed = parseImportItem(input);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.issues));
  return parsed.item.content;
}

test("mục đúng của cả ba part không có lỗi", () => {
  expect(check(sentenceItem(1))).toEqual([]);
  expect(check(clozeItem(1))).toEqual([]);
  expect(check(readingItem(1, 5, 3))).toEqual([]);
});

describe("lỗi chặn nhập", () => {
  const cases: [string, { part: string }, string[]][] = [
    ["thiếu một lựa chọn", sentenceItem(1, { questions: [question(1, { choices: { A: "a", B: "b", C: "c" } })] }), ["questions[0].choices"]],
    ["sai tên lựa chọn", sentenceItem(1, { questions: [question(1, { choices: { A: "a", B: "b", C: "c", E: "e" } })] }), ["questions[0].choices"]],
    ["hai lựa chọn giống nhau", sentenceItem(1, { questions: [question(1, { choices: { A: "by", B: " BY ", C: "c", D: "d" } })] }), ["questions[0].choices"]],
    ["đáp án không có trong lựa chọn", sentenceItem(1, { questions: [question(1, { answer: "E" })] }), ["questions[0].answer"]],
    ["hai đáp án", sentenceItem(1, { questions: [question(1, { answer: ["A", "B"] })] }), ["questions[0].answer"]],
    ["không có câu hỏi", sentenceItem(1, { questions: [] }), ["questions"]],
    ["Part 5 có bài đọc", sentenceItem(1, { passages: [{ title: null, kind: "note", text: "x" }] }), ["passages"]],
    ["Part 5 thiếu câu dẫn", sentenceItem(1, { questions: [question(1, { stem: " " })] }), ["questions[0].stem"]],
    ["Part 7 không có bài đọc", readingItem(1, 2, 0), ["passages"]],
    ["Part 6 thiếu chỗ trống", clozeItem(1, 4, { passages: [{ title: null, kind: "note", text: "[[1]] [[2]] [[3]]" }] }), ["passages"]],
    ["Part 6 lặp chỗ trống", clozeItem(1, 2, { passages: [{ title: null, kind: "note", text: "[[1]] [[1]]" }] }), ["passages"]],
    ["trường lạ", sentenceItem(1, { status: "published" }), [""]],
    ["trường lạ trong nguồn", sentenceItem(1, { source: source({ reviewedBy: "ai" }) }), ["source"]],
    ["liên kết nguồn không an toàn", sentenceItem(1, { source: source({ url: "javascript:alert(1)" }) }), ["source.url"]],
    ["cách tạo không hợp lệ", sentenceItem(1, { source: source({ origin: "copied" }) }), ["source.origin"]],
  ];
  test.each(cases)("%s", (_, input, paths) => expect(check(input)).toEqual(paths));
});

test("thiếu giải thích, nguồn, giấy phép chưa chặn nhập nhưng bị nêu khi duyệt", () => {
  const input = readingItem(1, 2, 1, { source: undefined });
  input.questions[1] = question(2, { explanationVi: undefined });
  expect(check(input)).toEqual([]);
  expect(findMissingForApproval(parse(input)).map(({ path }) => formatPath(path))).toEqual([
    "questions[1].explanationVi",
    "source.origin",
    "source.name",
    "source.license",
  ]);
});

test("giấy phép yêu cầu ghi nguồn thì phải có dòng ghi nguồn", () => {
  const input = sentenceItem(1, { source: source({ attributionRequired: true, attributionText: " " }) });
  expect(findMissingForApproval(parse(input)).map(({ path }) => formatPath(path))).toEqual(["source.attributionText"]);
});

test("fingerprint bỏ qua khoảng trắng và chữ hoa, nhưng phân biệt nội dung khác", () => {
  const base = fingerprint(parse(sentenceItem(1)));
  const spaced = sentenceItem(1, {
    questions: [question(1, { stem: "  EMPLOYEES must submit\nreport 1  ______ friday. " })],
  });
  expect(fingerprint(parse(spaced))).toBe(base);
  expect(fingerprint(parse(sentenceItem(2)))).not.toBe(base);
});

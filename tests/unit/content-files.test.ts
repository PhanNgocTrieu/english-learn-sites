import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { findMissingForApproval, findStructureErrors, fingerprint, parseImportItem } from "@/modules/content/validation";
import { parseExamConfig } from "@/modules/exams/config";

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const { parts } = parseExamConfig(readJson("config/exams/toeic-reading.json"));

function load(file: string) {
  return (readJson(file).items as unknown[]).map((input) => {
    const parsed = parseImportItem(input);
    if (!parsed.success) throw new Error(`${file}: ${JSON.stringify(parsed.issues)}`);
    const part = parts.find(({ code }) => code === parsed.item.part)!;
    expect(findStructureErrors(parsed.item.content, part), parsed.item.externalId!).toEqual([]);
    expect(findMissingForApproval(parsed.item.content), parsed.item.externalId!).toEqual([]);
    return parsed.item.content;
  });
}

const countQuestions = (items: { questions: unknown[] }[]) => items.reduce((sum, { questions }) => sum + questions.length, 0);

test("bản nháp đủ và khớp cấu trúc đề rút gọn: 15, 8 và 27 câu", () => {
  const [part5, part6, part7] = ["part5", "part6", "part7"].map((name) => load(`content/drafts/${name}.json`));
  expect([part5, part6, part7].map((items) => countQuestions(items!))).toEqual([15, 8, 27]);
  expect(countQuestions(part7!.filter(({ passages }) => passages.length > 1))).toBe(15);

  const all = [...part5!, ...part6!, ...part7!];
  expect(new Set(all.map(fingerprint)).size).toBe(all.length);
});

test("file mẫu dùng được", () => {
  expect(load("content/samples/reading.json")).toHaveLength(4);
});

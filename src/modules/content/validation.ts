import { createHash } from "node:crypto";
import { z } from "zod";
import {
  CONTENT_ORIGINS,
  type Choice,
  type ContentOrigin,
  type GlossaryEntry,
  type PartFormat,
  type Passage,
} from "../../db/schema";

z.config(z.locales.vi());

export type PartRules = { format: PartFormat; choiceCount: number };

export type QuestionContent = { stem: string; choices: Choice[]; correctKey: string; explanationVi: string };

export type ContentSource = {
  origin: ContentOrigin | null;
  name: string | null;
  url: string | null;
  license: string | null;
  attributionRequired: boolean;
  attributionText: string | null;
};

export type ItemContent = {
  passages: Passage[];
  questions: QuestionContent[];
  glossary: GlossaryEntry[];
  source: ContentSource;
};

/** `path` dùng tên trường của file nhập, xem contracts/content-import.md. */
export type Issue = { path: PropertyKey[]; message: string };

const required = z.string().trim().min(1);
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);

const questionSchema = z.strictObject({
  stem: z.string().trim().default(""),
  choices: z.record(z.string(), required),
  answer: required,
  explanationVi: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ""),
});

const sourceSchema = z.strictObject({
  origin: z
    .enum(CONTENT_ORIGINS)
    .nullish()
    .transform((value) => value ?? null),
  name: optionalText,
  url: z
    .url({ protocol: /^https?$/ })
    .nullish()
    .transform((value) => value ?? null),
  license: optionalText,
  attributionRequired: z.boolean().default(false),
  attributionText: optionalText,
});

const itemSchema = z.strictObject({
  externalId: z.string().trim().min(1).max(100).nullish(),
  part: required,
  passages: z.array(z.strictObject({ title: optionalText, kind: required, text: required })).default([]),
  questions: z.array(questionSchema).min(1),
  glossary: z.array(z.strictObject({ term: required, meaningVi: required })).default([]),
  source: sourceSchema.nullish().transform((value) => value ?? sourceSchema.parse({})),
});

/** Thông báo dễ hiểu cho các lỗi hay gặp; lỗi khác dùng bản tiếng Việt có sẵn của Zod. */
export const describeIssue: z.core.$ZodErrorMap = (issue) => {
  switch (issue.code) {
    case "invalid_type":
      return issue.input === undefined ? "Thiếu thông tin bắt buộc." : undefined;
    case "too_small":
      return "Không được để trống.";
    case "invalid_value":
      return `Chỉ nhận một trong các giá trị: ${issue.values.join(", ")}.`;
    case "invalid_format":
      return issue.format === "url" ? "Liên kết phải bắt đầu bằng http:// hoặc https://." : undefined;
    case "unrecognized_keys":
      return `Trường không được hỗ trợ: ${issue.keys.join(", ")}.`;
    default:
      return undefined;
  }
};

export type ImportItem = { externalId: string | null; part: string; content: ItemContent };

export function parseImportItem(
  input: unknown,
): { success: true; item: ImportItem } | { success: false; issues: Issue[] } {
  const parsed = itemSchema.safeParse(input, { error: describeIssue });
  if (!parsed.success) {
    return { success: false, issues: parsed.error.issues.map(({ path, message }) => ({ path, message })) };
  }
  const { externalId, part, questions, ...content } = parsed.data;
  return {
    success: true,
    item: {
      externalId: externalId ?? null,
      part,
      content: {
        ...content,
        questions: questions.map(({ choices, answer, ...question }) => ({
          ...question,
          choices: Object.entries(choices).map(([key, text]) => ({ key, text })),
          correctKey: answer,
        })),
      },
    },
  };
}

const normalize = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

/** Lỗi làm câu hỏi không dùng được. Mục có lỗi này không được lưu. */
export function findStructureErrors(content: ItemContent, { format, choiceCount }: PartRules): Issue[] {
  const issues: Issue[] = [];
  const expectedKeys = Array.from({ length: choiceCount }, (_, index) => String.fromCharCode(65 + index));

  if (format === "sentence" && content.passages.length > 0) {
    issues.push({ path: ["passages"], message: "Phần thi này không dùng bài đọc." });
  }
  if (format !== "sentence" && content.passages.length === 0) {
    issues.push({ path: ["passages"], message: "Phần thi này cần ít nhất một bài đọc." });
  }
  if (format === "cloze" && content.passages.length > 0) {
    const blanks = content.passages.flatMap(({ text }) => [...text.matchAll(/\[\[(\d+)\]\]/g)].map((match) => match[1]));
    const expected = content.questions.map((_, index) => String(index + 1));
    if (blanks.join() !== expected.join()) {
      const names = expected.map((n) => `[[${n}]]`).join(", ");
      issues.push({ path: ["passages"], message: `Bài đọc phải có đúng các chỗ trống ${names}, theo thứ tự.` });
    }
  }

  content.questions.forEach((question, index) => {
    const at = (field: string) => ["questions", index, field];
    const keys = question.choices.map(({ key }) => key);
    if (format !== "cloze" && question.stem === "") {
      issues.push({ path: at("stem"), message: "Không được để trống." });
    }
    if ([...keys].sort().join() !== expectedKeys.join()) {
      issues.push({ path: at("choices"), message: `Phải có đúng ${choiceCount} lựa chọn: ${expectedKeys.join(", ")}.` });
    } else if (new Set(question.choices.map(({ text }) => normalize(text))).size !== choiceCount) {
      issues.push({ path: at("choices"), message: "Có lựa chọn bị lặp nội dung." });
    }
    if (!keys.includes(question.correctKey)) {
      issues.push({ path: at("answer"), message: `Đáp án "${question.correctKey}" không có trong các lựa chọn.` });
    }
  });
  return issues;
}

/** Thông tin còn thiếu để được duyệt. Bản nháp vẫn được lưu khi thiếu các thông tin này. */
export function findMissingForApproval({ questions, source }: ItemContent): Issue[] {
  const issues: Issue[] = [];
  questions.forEach(({ explanationVi }, index) => {
    if (!explanationVi.trim()) {
      issues.push({ path: ["questions", index, "explanationVi"], message: `Câu ${index + 1} thiếu giải thích tiếng Việt.` });
    }
  });
  const missing = (field: keyof ContentSource, message: string) => issues.push({ path: ["source", field], message });
  if (!source.origin) missing("origin", "Thiếu cách tạo nội dung.");
  if (!source.name?.trim()) missing("name", "Thiếu tên nguồn.");
  if (!source.license?.trim()) missing("license", "Thiếu giấy phép.");
  if (source.attributionRequired && !source.attributionText?.trim()) {
    missing("attributionText", "Giấy phép yêu cầu ghi nguồn nhưng thiếu dòng ghi nguồn.");
  }
  return issues;
}

/** Hai mục có cùng fingerprint khi bài đọc, câu dẫn và lựa chọn giống nhau, bỏ qua khoảng trắng và chữ hoa. */
export function fingerprint({ passages, questions }: ItemContent): string {
  const parts = [
    passages.map(({ text }) => normalize(text)),
    questions.map(({ stem, choices }) => [normalize(stem), choices.map(({ text }) => normalize(text)).sort()]),
  ];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
}

export function formatPath(path: PropertyKey[]): string {
  return path.reduce<string>(
    (text, part) => (typeof part === "number" ? `${text}[${part}]` : text ? `${text}.${String(part)}` : String(part)),
    "",
  );
}

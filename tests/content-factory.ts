/** Mục Part 5 hợp lệ theo contracts/content-import.md. Mỗi `n` cho một nội dung khác nhau. */
export function sentenceItem(n: number, overrides: Record<string, unknown> = {}) {
  return {
    externalId: `test-p5-${n}`,
    part: "5",
    passages: [],
    questions: [question(n)],
    glossary: [{ term: "submit", meaningVi: "nộp" }],
    source: source(),
    ...overrides,
  };
}

/** Mục Part 6 với `count` chỗ trống. */
export function clozeItem(n: number, count = 4, overrides: Record<string, unknown> = {}) {
  const blanks = Array.from({ length: count }, (_, index) => `Sentence ${index + 1} has [[${index + 1}]] here.`);
  return {
    externalId: `test-p6-${n}`,
    part: "6",
    passages: [{ title: "Notice", kind: "notice", text: `Text ${n}. ${blanks.join(" ")}` }],
    questions: blanks.map((_, index) => ({ ...question(n * 100 + index), stem: "" })),
    glossary: [],
    source: source(),
    ...overrides,
  };
}

/** Mục Part 7 với `passages` bài đọc và `count` câu hỏi. */
export function readingItem(n: number, count = 2, passages = 1, overrides: Record<string, unknown> = {}) {
  return {
    externalId: `test-p7-${n}`,
    part: "7",
    passages: Array.from({ length: passages }, (_, index) => ({
      title: null,
      kind: "email",
      text: `Reading passage ${n}, number ${index + 1}.`,
    })),
    questions: Array.from({ length: count }, (_, index) => question(n * 1000 + index)),
    glossary: [],
    source: source(),
    ...overrides,
  };
}

export function question(n: number, overrides: Record<string, unknown> = {}) {
  return {
    stem: `Employees must submit report ${n} ______ Friday.`,
    choices: { A: "by", B: "until", C: "since", D: "during" },
    answer: "A",
    explanationVi: "“By” chỉ hạn chót.",
    ...overrides,
  };
}

export function source(overrides: Record<string, unknown> = {}) {
  return {
    origin: "ai_draft",
    name: "Dữ liệu kiểm thử",
    url: null,
    license: "Nội dung của dự án",
    attributionRequired: false,
    attributionText: null,
    ...overrides,
  };
}

export function importFile(items: unknown[], overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ schemaVersion: 1, exam: "toeic-reading", items, ...overrides });
}

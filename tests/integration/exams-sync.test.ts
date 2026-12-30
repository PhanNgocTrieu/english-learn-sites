import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { blueprintParts, examBlueprints, examParts, exams } from "@/db/schema";
import { parseExamConfig, readExamConfigs, syncExam, type ExamConfig } from "@/modules/exams/config";
import { db } from "./setup";

async function toeic(): Promise<ExamConfig> {
  const config = (await readExamConfigs("config/exams")).find(({ id }) => id === "toeic-reading");
  if (!config) throw new Error("Không có cấu hình TOEIC Reading");
  return config;
}

async function blueprint(code: string) {
  const [found] = await db.select().from(examBlueprints).where(eq(examBlueprints.code, code));
  const parts = await db
    .select({ code: examParts.code, count: blueprintParts.questionCount, multi: blueprintParts.multiPassageQuestionCount })
    .from(blueprintParts)
    .innerJoin(examParts, eq(examParts.id, blueprintParts.partId))
    .where(eq(blueprintParts.blueprintId, found!.id))
    .orderBy(examParts.position);
  return { seconds: found!.durationSeconds, parts };
}

test("TOEIC Reading có đúng cấu trúc trong spec", async () => {
  await syncExam(db, await toeic());

  expect(await db.select().from(exams)).toMatchObject([
    { id: "toeic-reading", scoreMin: 5, scoreMax: 495, scoreStep: 5, enabled: true },
  ]);
  expect(await blueprint("full")).toEqual({
    seconds: 75 * 60,
    parts: [
      { code: "5", count: 30, multi: null },
      { code: "6", count: 16, multi: null },
      { code: "7", count: 54, multi: 25 },
    ],
  });
  expect(await blueprint("half")).toEqual({
    seconds: 37.5 * 60,
    parts: [
      { code: "5", count: 15, multi: null },
      { code: "6", count: 8, multi: null },
      { code: "7", count: 27, multi: null },
    ],
  });
});

test("nạp lại không tạo trùng, giữ nguyên ID và cập nhật giá trị", async () => {
  const config = await toeic();
  await syncExam(db, config);
  const before = await db.select().from(examParts).orderBy(examParts.position);

  await syncExam(db, { ...config, parts: config.parts.map((part) => ({ ...part, name: `${part.name} (mới)` })) });
  const after = await db.select().from(examParts).orderBy(examParts.position);

  expect(after.map(({ id }) => id)).toEqual(before.map(({ id }) => id));
  expect(after[0]!.name).toBe("Part 5: Hoàn thành câu (mới)");
  expect(await db.$count(examBlueprints)).toBe(2);
  expect(await db.$count(blueprintParts)).toBe(6);
});

test("part không còn trong cấu hình vẫn được giữ và được báo lại", async () => {
  const config = await toeic();
  await syncExam(db, config);

  const result = await syncExam(db, {
    ...config,
    parts: config.parts.filter(({ code }) => code !== "6"),
    blueprints: config.blueprints.map((item) => ({
      ...item,
      parts: item.parts.filter(({ part }) => part !== "6"),
    })),
  });

  expect(result.keptParts).toEqual(["6"]);
  expect(await db.$count(examParts)).toBe(3);
});

test("cấu hình sai bị từ chối", async () => {
  const config = await toeic();
  const [full] = config.blueprints;
  const cases: [string, unknown][] = [
    ["part lạ trong mẫu đề", { ...config, blueprints: [{ ...full, parts: [{ part: "9", questionCount: 1 }] }] }],
    ["trùng mã part", { ...config, parts: [...config.parts, config.parts[0]] }],
    ["thang điểm ngược", { ...config, score: { min: 10, max: 5, step: 1 } }],
    ["trường lạ", { ...config, extra: true }],
  ];
  for (const [name, input] of cases) expect(() => parseExamConfig(input), name).toThrow();
});

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../../db/client";
import { blueprintParts, examBlueprints, examParts, exams, PART_FORMATS } from "../../db/schema";

const code = z.string().regex(/^[a-z0-9-]+$/);
const count = z.int().positive();
const isUnique = (values: string[]) => new Set(values).size === values.length;

const examConfigSchema = z
  .strictObject({
    id: code,
    name: z.string().min(1),
    score: z
      .strictObject({ min: z.number(), max: z.number(), step: z.number().positive() })
      .refine(({ min, max }) => min < max, "Điểm thấp nhất phải nhỏ hơn điểm cao nhất."),
    disclaimer: z.string().min(1),
    enabled: z.boolean(),
    parts: z
      .array(
        z.strictObject({
          code,
          name: z.string().min(1),
          format: z.enum(PART_FORMATS),
          choiceCount: z.int().min(2).max(26),
        }),
      )
      .min(1),
    blueprints: z.array(
      z.strictObject({
        code,
        name: z.string().min(1),
        durationSeconds: count,
        parts: z
          .array(
            z
              .strictObject({
                part: code,
                questionCount: count,
                itemCount: count.optional(),
                multiPassageQuestionCount: z.int().nonnegative().optional(),
              })
              .refine(
                (part) => Math.max(part.itemCount ?? 0, part.multiPassageQuestionCount ?? 0) <= part.questionCount,
                "Số mục và số câu nhiều đoạn không được vượt quá số câu.",
              ),
          )
          .min(1)
          .refine((parts) => isUnique(parts.map(({ part }) => part)), "Trùng part trong mẫu đề."),
      }),
    ),
  })
  .refine(({ parts }) => isUnique(parts.map((part) => part.code)), "Trùng mã part.")
  .refine(({ blueprints }) => isUnique(blueprints.map((item) => item.code)), "Trùng mã mẫu đề.")
  .refine(({ parts, blueprints }) => {
    const known = new Set(parts.map((part) => part.code));
    return blueprints.every((item) => item.parts.every(({ part }) => known.has(part)));
  }, "Mẫu đề dùng part không tồn tại.");

export type ExamConfig = z.infer<typeof examConfigSchema>;

export function parseExamConfig(input: unknown): ExamConfig {
  return examConfigSchema.parse(input);
}

export async function readExamConfigs(folder: string): Promise<ExamConfig[]> {
  const files = (await readdir(folder)).filter((file) => file.endsWith(".json")).sort();
  return Promise.all(
    files.map(async (file) => {
      try {
        return parseExamConfig(JSON.parse(await readFile(join(folder, file), "utf8")));
      } catch (cause) {
        throw new Error(`Cấu hình kỳ thi ${file} không hợp lệ.`, { cause });
      }
    }),
  );
}

/**
 * Đưa cấu hình vào database. Part và mẫu đề được nhận diện bằng mã nên ID không đổi.
 * Part không còn trong cấu hình được giữ lại, vì có thể đã có nội dung và lịch sử làm bài.
 */
export async function syncExam(db: Database, config: ExamConfig): Promise<{ keptParts: string[] }> {
  return db.transaction(async (tx) => {
    const exam = {
      name: config.name,
      scoreMin: config.score.min,
      scoreMax: config.score.max,
      scoreStep: config.score.step,
      disclaimer: config.disclaimer,
      enabled: config.enabled,
    };
    await tx
      .insert(exams)
      .values({ id: config.id, ...exam })
      .onConflictDoUpdate({ target: exams.id, set: exam });

    for (const [position, { code, ...part }] of config.parts.entries()) {
      const values = { ...part, position };
      await tx
        .insert(examParts)
        .values({ examId: config.id, code, ...values })
        .onConflictDoUpdate({ target: [examParts.examId, examParts.code], set: values });
    }
    const storedParts = await tx.select().from(examParts).where(eq(examParts.examId, config.id));
    const partIds = new Map(storedParts.map((part) => [part.code, part.id]));

    for (const { code, parts, ...values } of config.blueprints) {
      const [blueprint] = await tx
        .insert(examBlueprints)
        .values({ examId: config.id, code, ...values })
        .onConflictDoUpdate({ target: [examBlueprints.examId, examBlueprints.code], set: values })
        .returning({ id: examBlueprints.id });
      const blueprintId = blueprint!.id;
      await tx.delete(blueprintParts).where(eq(blueprintParts.blueprintId, blueprintId));
      await tx
        .insert(blueprintParts)
        .values(parts.map(({ part, ...counts }) => ({ blueprintId, partId: partIds.get(part)!, ...counts })));
    }

    const configured = new Set(config.parts.map((part) => part.code));
    return { keptParts: storedParts.map((part) => part.code).filter((stored) => !configured.has(stored)) };
  });
}

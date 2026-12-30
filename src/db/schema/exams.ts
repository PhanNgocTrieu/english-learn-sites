import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, primaryKey, real, text, unique, uuid } from "drizzle-orm/pg-core";

/**
 * Dạng câu hỏi của một part, quyết định cách kiểm tra và hiển thị nội dung:
 * `sentence` = câu độc lập; `cloze` = bài đọc có chỗ trống `[[1]]`; `reading` = bài đọc kèm câu hỏi.
 */
export const PART_FORMATS = ["sentence", "cloze", "reading"] as const;
export type PartFormat = (typeof PART_FORMATS)[number];

export const exams = pgTable(
  "exams",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    scoreMin: real("score_min").notNull(),
    scoreMax: real("score_max").notNull(),
    scoreStep: real("score_step").notNull(),
    disclaimer: text().notNull(),
    enabled: boolean().notNull().default(false),
  },
  (table) => [
    check("exams_score_range", sql`${table.scoreMin} < ${table.scoreMax} and ${table.scoreStep} > 0`),
  ],
);

export const examParts = pgTable(
  "exam_parts",
  {
    id: uuid().primaryKey().defaultRandom(),
    examId: text("exam_id")
      .notNull()
      .references(() => exams.id),
    code: text().notNull(),
    name: text().notNull(),
    position: integer().notNull(),
    choiceCount: integer("choice_count").notNull(),
    format: text({ enum: PART_FORMATS }).notNull().default("reading"),
  },
  (table) => [
    unique("exam_parts_exam_code").on(table.examId, table.code),
    check("exam_parts_choice_count", sql`${table.choiceCount} between 2 and 26`),
    check("exam_parts_format", sql`${table.format} in ('sentence', 'cloze', 'reading')`),
  ],
);

export const examBlueprints = pgTable(
  "exam_blueprints",
  {
    id: uuid().primaryKey().defaultRandom(),
    examId: text("exam_id")
      .notNull()
      .references(() => exams.id),
    code: text().notNull(),
    name: text().notNull(),
    durationSeconds: integer("duration_seconds").notNull(),
  },
  (table) => [
    unique("exam_blueprints_exam_code").on(table.examId, table.code),
    check("exam_blueprints_duration", sql`${table.durationSeconds} > 0`),
  ],
);

export const blueprintParts = pgTable(
  "blueprint_parts",
  {
    blueprintId: uuid("blueprint_id")
      .notNull()
      .references(() => examBlueprints.id, { onDelete: "cascade" }),
    partId: uuid("part_id")
      .notNull()
      .references(() => examParts.id),
    questionCount: integer("question_count").notNull(),
    itemCount: integer("item_count"),
    multiPassageQuestionCount: integer("multi_passage_question_count"),
  },
  (table) => [
    primaryKey({ columns: [table.blueprintId, table.partId] }),
    check("blueprint_parts_question_count", sql`${table.questionCount} > 0`),
    check("blueprint_parts_item_count", sql`${table.itemCount} between 1 and ${table.questionCount}`),
    check(
      "blueprint_parts_multi_passage",
      sql`${table.multiPassageQuestionCount} between 0 and ${table.questionCount}`,
    ),
  ],
);

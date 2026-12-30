import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { questionVersions } from "./content";
import { examParts } from "./exams";
import { testForms } from "./forms";
import { user } from "./user";

export const ATTEMPT_MODES = ["practice", "mock"] as const;
export const ATTEMPT_STATUSES = ["in_progress", "submitted", "abandoned"] as const;

export const attempts = pgTable(
  "attempts",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mode: text({ enum: ATTEMPT_MODES }).notNull(),
    partId: uuid("part_id").references(() => examParts.id),
    formId: uuid("form_id").references(() => testForms.id),
    status: text({ enum: ATTEMPT_STATUSES }).notNull().default("in_progress"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (table) => [
    index("attempts_user").on(table.userId, table.status),
    uniqueIndex("attempts_one_practice_per_part")
      .on(table.userId, table.partId)
      .where(sql`${table.status} = 'in_progress' and ${table.mode} = 'practice'`),
    uniqueIndex("attempts_one_mock")
      .on(table.userId)
      .where(sql`${table.status} = 'in_progress' and ${table.mode} = 'mock'`),
    check("attempts_mode", sql`${table.mode} in ('practice', 'mock')`),
    check("attempts_status", sql`${table.status} in ('in_progress', 'submitted', 'abandoned')`),
    check("attempts_practice_part", sql`${table.mode} <> 'practice' or ${table.partId} is not null`),
    check(
      "attempts_mock_form",
      sql`${table.mode} <> 'mock' or (${table.formId} is not null and ${table.deadlineAt} is not null)`,
    ),
    check("attempts_submitted", sql`(${table.status} = 'submitted') = (${table.submittedAt} is not null)`),
  ],
);

/** Trỏ tới đúng phiên bản câu hỏi đã làm, nên sửa nội dung không đổi lịch sử. */
export const attemptQuestions = pgTable(
  "attempt_questions",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    questionVersionId: uuid("question_version_id")
      .notNull()
      .references(() => questionVersions.id),
    selectedKey: text("selected_key"),
    selectedAt: timestamp("selected_at", { withTimezone: true }),
    marked: boolean().notNull().default(false),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    isCorrect: boolean("is_correct"),
  },
  (table) => [
    primaryKey({ columns: [table.attemptId, table.position] }),
    index("attempt_questions_version").on(table.questionVersionId),
    check("attempt_questions_correct", sql`${table.isCorrect} is not true or ${table.selectedKey} is not null`),
  ],
);

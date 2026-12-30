import { sql } from "drizzle-orm";
import { check, date, pgTable, primaryKey, real, text, timestamp } from "drizzle-orm/pg-core";
import { exams } from "./exams";
import { user } from "./user";

export const goals = pgTable(
  "goals",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    examId: text("exam_id")
      .notNull()
      .references(() => exams.id),
    targetScore: real("target_score"),
    examDate: date("exam_date", { mode: "string" }),
    skippedAt: timestamp("skipped_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.examId] }),
    check(
      "goals_set_or_skipped",
      sql`(${table.skippedAt} is null) = (${table.targetScore} is not null or ${table.examDate} is not null)`,
    ),
  ],
);

export type Goal = typeof goals.$inferSelect;

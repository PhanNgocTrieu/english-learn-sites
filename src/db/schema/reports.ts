import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { questionVersions } from "./content";
import { user } from "./user";

export const REPORT_REASONS = ["wrong_answer", "unclear", "typo", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ["open", "resolved"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const questionReports = pgTable(
  "question_reports",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionVersionId: uuid("question_version_id")
      .notNull()
      .references(() => questionVersions.id),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    reason: text({ enum: REPORT_REASONS }).notNull(),
    note: text(),
    status: text({ enum: REPORT_STATUSES }).notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("question_reports_status").on(table.status, table.createdAt),
    check("question_reports_reason", sql`${table.reason} in ('wrong_answer', 'unclear', 'typo', 'other')`),
    check("question_reports_status_valid", sql`${table.status} in ('open', 'resolved')`),
    check("question_reports_note", sql`char_length(${table.note}) <= 500`),
  ],
);

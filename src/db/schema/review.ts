import { sql } from "drizzle-orm";
import { check, index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { questions } from "./content";
import { user } from "./user";

export const CARD_KINDS = ["question", "vocab"] as const;
export const REVIEW_RATINGS = ["again", "hard", "good", "easy"] as const;

export const reviewCards = pgTable(
  "review_cards",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text({ enum: CARD_KINDS }).notNull(),
    questionId: uuid("question_id").references(() => questions.id),
    term: text(),
    meaningVi: text("meaning_vi"),
    context: text(),
    /** Trạng thái của thư viện FSRS, lưu nguyên vẹn. */
    fsrsState: jsonb("fsrs_state").$type<Record<string, unknown>>().notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("review_cards_due").on(table.userId, table.dueAt),
    uniqueIndex("review_cards_question").on(table.userId, table.questionId),
    uniqueIndex("review_cards_term").on(table.userId, sql`lower(${table.term})`),
    check(
      "review_cards_kind",
      sql`(${table.kind} = 'question' and ${table.questionId} is not null and ${table.term} is null)
        or (${table.kind} = 'vocab' and ${table.questionId} is null and ${table.term} is not null and ${table.meaningVi} is not null)`,
    ),
    check("review_cards_text", sql`char_length(${table.term}) between 1 and 100 and char_length(${table.meaningVi}) between 1 and 300 and char_length(${table.context}) <= 500`),
  ],
);

export const reviewLogs = pgTable(
  "review_logs",
  {
    id: uuid().primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => reviewCards.id, { onDelete: "cascade" }),
    rating: text({ enum: REVIEW_RATINGS }).notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }).notNull(),
    fsrsLog: jsonb("fsrs_log").$type<Record<string, unknown>>().notNull(),
  },
  (table) => [
    index("review_logs_card").on(table.cardId),
    check("review_logs_rating", sql`${table.rating} in ('again', 'hard', 'good', 'easy')`),
  ],
);

import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { examParts } from "./exams";
import { user } from "./user";

export const VERSION_STATUSES = ["draft", "approved", "published", "withdrawn", "superseded"] as const;
export type VersionStatus = (typeof VERSION_STATUSES)[number];

export const CONTENT_ORIGINS = ["ai_draft", "curated", "adapted"] as const;
export type ContentOrigin = (typeof CONTENT_ORIGINS)[number];

export type Passage = { title: string | null; kind: string; text: string };
export type GlossaryEntry = { term: string; meaningVi: string };
export type Choice = { key: string; text: string };

/** Đơn vị duyệt và xuất bản: không hoặc nhiều bài đọc, cùng một hoặc nhiều câu hỏi. */
export const contentItems = pgTable("content_items", {
  id: uuid().primaryKey().defaultRandom(),
  partId: uuid("part_id")
    .notNull()
    .references(() => examParts.id),
  externalId: text("external_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const itemVersions = pgTable(
  "item_versions",
  {
    id: uuid().primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => contentItems.id),
    version: integer().notNull(),
    status: text({ enum: VERSION_STATUSES }).notNull().default("draft"),
    passages: jsonb().$type<Passage[]>().notNull(),
    glossary: jsonb().$type<GlossaryEntry[]>().notNull(),
    fingerprint: text().notNull(),
    origin: text({ enum: CONTENT_ORIGINS }),
    sourceName: text("source_name"),
    sourceUrl: text("source_url"),
    license: text(),
    attributionRequired: boolean("attribution_required").notNull().default(false),
    attributionText: text("attribution_text"),
    reviewedBy: text("reviewed_by").references(() => user.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("item_versions_item_version").on(table.itemId, table.version),
    uniqueIndex("item_versions_one_published").on(table.itemId).where(sql`${table.status} = 'published'`),
    uniqueIndex("item_versions_one_working").on(table.itemId).where(sql`${table.status} in ('draft', 'approved')`),
    index("item_versions_fingerprint").on(table.fingerprint),
    check(
      "item_versions_status",
      sql`${table.status} in ('draft', 'approved', 'published', 'withdrawn', 'superseded')`,
    ),
    check("item_versions_origin", sql`${table.origin} in ('ai_draft', 'curated', 'adapted')`),
    // Nguyên tắc II của constitution: không có nội dung nào qua bước nháp mà thiếu các thông tin này.
    check(
      "item_versions_reviewed",
      sql`${table.status} = 'draft' or (
        ${table.reviewedBy} is not null
        and ${table.reviewedAt} is not null
        and ${table.origin} is not null
        and coalesce(trim(${table.sourceName}), '') <> ''
        and coalesce(trim(${table.license}), '') <> ''
        and (not ${table.attributionRequired} or coalesce(trim(${table.attributionText}), '') <> '')
      )`,
    ),
    check(
      "item_versions_published",
      sql`${table.status} in ('draft', 'approved') or ${table.publishedAt} is not null`,
    ),
  ],
);

/** ID của câu hỏi giữ nguyên qua các phiên bản. */
export const questions = pgTable(
  "questions",
  {
    id: uuid().primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => contentItems.id),
    position: integer().notNull(),
  },
  (table) => [unique("questions_item_position").on(table.itemId, table.position)],
);

export const questionVersions = pgTable(
  "question_versions",
  {
    id: uuid().primaryKey().defaultRandom(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),
    itemVersionId: uuid("item_version_id")
      .notNull()
      .references(() => itemVersions.id),
    stem: text().notNull(),
    choices: jsonb().$type<Choice[]>().notNull(),
    correctKey: text("correct_key").notNull(),
    explanationVi: text("explanation_vi").notNull(),
  },
  (table) => [unique("question_versions_version_question").on(table.itemVersionId, table.questionId)],
);

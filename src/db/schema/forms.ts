import { sql } from "drizzle-orm";
import { check, integer, pgTable, primaryKey, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { contentItems } from "./content";
import { examBlueprints } from "./exams";

export const FORM_STATUSES = ["draft", "published", "withdrawn"] as const;
export type FormStatus = (typeof FORM_STATUSES)[number];

export const testForms = pgTable(
  "test_forms",
  {
    id: uuid().primaryKey().defaultRandom(),
    blueprintId: uuid("blueprint_id")
      .notNull()
      .references(() => examBlueprints.id),
    title: text().notNull(),
    status: text({ enum: FORM_STATUSES }).notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("test_forms_status", sql`${table.status} in ('draft', 'published', 'withdrawn')`)],
);

/** Đề trỏ tới mục, không trỏ tới phiên bản: lượt mới luôn dùng bản đang xuất bản. */
export const testFormItems = pgTable(
  "test_form_items",
  {
    formId: uuid("form_id")
      .notNull()
      .references(() => testForms.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => contentItems.id),
  },
  (table) => [
    primaryKey({ columns: [table.formId, table.position] }),
    unique("test_form_items_item").on(table.formId, table.itemId),
  ],
);

import { sql } from "drizzle-orm";
import { boolean, check, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const USER_ROLES = ["learner", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

// Các trường (trừ role) theo bảng `user` của Better Auth, để bước đăng nhập không phải đổi dữ liệu.
export const user = pgTable(
  "user",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    role: text({ enum: USER_ROLES }).notNull().default("learner"),
  },
  (table) => [check("user_role_valid", sql`${table.role} in ('learner', 'admin')`)],
);

export type User = typeof user.$inferSelect;

import type { Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { createDatabase } from "../../src/db/client";
import { attempts } from "../../src/db/schema";
import { LOCAL_LEARNER_ID } from "../../src/lib/local-users";
import { testDatabaseUrl } from "../database";

export const { db, pool } = createDatabase(testDatabaseUrl("E2E_DATABASE_URL"));

/** Xóa lịch sử của người học cục bộ trong database e2e. */
export async function resetLearner() {
  await db.delete(attempts).where(eq(attempts.userId, LOCAL_LEARNER_ID));
}

/** Trên điện thoại, bài đọc và câu hỏi nằm ở hai phần; mở phần câu hỏi nếu có. */
export async function openQuestion(page: Page) {
  const tab = page.getByRole("button", { name: "Câu hỏi", exact: true });
  if (await tab.isVisible()) await tab.click();
}

import type { Page } from "@playwright/test";
import { createDatabase } from "../../src/db/client";
import { testDatabaseUrl } from "../database";

export const { db, pool } = createDatabase(testDatabaseUrl("E2E_DATABASE_URL"));

/** Trên điện thoại, bài đọc và câu hỏi nằm ở hai phần; mở phần câu hỏi nếu có. */
export async function openQuestion(page: Page) {
  const tab = page.getByRole("button", { name: "Câu hỏi", exact: true });
  if (await tab.isVisible()) await tab.click();
}

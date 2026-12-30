import { eq } from "drizzle-orm";
import { reviewCards } from "../../src/db/schema";
import { expect, test } from "./fixtures";
import { db } from "./learner";

/** Đưa mọi mục ôn của người học về đã đến hạn; mục mới nhất đến hạn trước. */
async function makeDue(userId: string) {
  const cards = await db.select().from(reviewCards).where(eq(reviewCards.userId, userId)).orderBy(reviewCards.createdAt);
  for (const [index, { id }] of cards.entries()) {
    await db.update(reviewCards).set({ dueAt: new Date(Date.now() - (index + 1) * 60_000) }).where(eq(reviewCards.id, id));
  }
  return cards.length;
}

test("làm sai một câu, lưu một từ, rồi ôn cả hai", async ({ page, learnerId, expectAccessible }) => {
  await page.goto("/review");
  await expect(page.getByRole("heading", { name: "Chưa có mục nào đến hạn" })).toBeVisible();
  await expectAccessible();

  await page.goto("/practice");
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).click();
  await page.getByRole("radio", { name: /^B/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await page.getByRole("button", { name: "Lưu từ để ôn" }).click();
  const dialog = page.getByRole("dialog", { name: "Lưu từ để ôn" });
  await dialog.getByRole("button", { name: "Lưu từ" }).click();
  await expect(dialog.getByText("Hãy điền từ và nghĩa.")).toBeVisible();
  await dialog.getByRole("button", { name: "submit" }).click();
  await expect(dialog.getByLabel("Nghĩa tiếng Việt")).toHaveValue("nộp");
  await expect(dialog.getByLabel("Câu chứa từ")).toHaveValue(/^Employees must submit report \d+ by Friday\.$/);
  await expectAccessible();
  await dialog.getByRole("button", { name: "Lưu từ" }).click();
  await expect(page.getByText("Đã lưu “submit”.")).toBeVisible();

  expect(await makeDue(learnerId)).toBe(2);
  await page.goto("/review");
  await expect(page.getByText("Còn 2 mục đến hạn")).toBeVisible();
  await expect(page.getByRole("heading", { name: "submit" })).toBeVisible();
  await expect(page.getByText("nộp", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Xem nghĩa" }).click();
  await expect(page.getByText("nộp", { exact: true })).toBeVisible();
  await expectAccessible();
  await page.getByRole("button", { name: "Nhớ" }).click();

  await expect(page.getByText("Còn 1 mục đến hạn")).toBeVisible();
  await expect(page.getByText("Chính xác")).toHaveCount(0);
  await page.getByRole("radio", { name: /^A/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Chính xác")).toBeVisible();
  await expectAccessible();
  await page.getByRole("button", { name: "Dễ" }).click();
  await expect(page.getByRole("heading", { name: "Đã ôn xong 2 mục" })).toBeVisible();

  await page.getByRole("link", { name: "Xem mọi mục đang ôn" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Đến hạn:" })).toHaveCount(2);
  await expectAccessible();
  await page.getByRole("button", { name: "Xóa: submit" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Đến hạn:" })).toHaveCount(1);
});

test("ôn bằng bàn phím; trả lời sai thì chỉ có thể tiếp tục", async ({ page, learnerId }) => {
  await page.goto("/practice");
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).click();
  await page.getByRole("radio", { name: /^B/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Chưa đúng. Đáp án là A.")).toBeVisible();
  await makeDue(learnerId);

  await page.goto("/review");
  await page.getByRole("radio", { name: /^A/ }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Chưa đúng. Đáp án là A.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Dễ" })).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Tiếp tục" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Đã ôn xong 1 mục" })).toBeFocused();
});

import type { Page } from "@playwright/test";
import { and, eq } from "drizzle-orm";
import { attempts } from "../../src/db/schema";
import { expect, switchToAdmin, test } from "./fixtures";
import { db, openQuestion } from "./learner";

/** Bắt đầu đề rút gọn đã được tạo sẵn trong prepare.ts. */
async function startForm(page: Page) {
  await page.goto("/mock");
  await page.getByRole("button", { name: "Bắt đầu Đề rút gọn 1", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Câu 1", exact: true })).toBeVisible();
}

const currentAttempt = async (userId: string) =>
  (await db.select().from(attempts).where(and(eq(attempts.userId, userId), eq(attempts.status, "in_progress"))))[0]!;

test("thiếu nội dung thì không tạo được đề đầy đủ", async ({ page, expectAccessible }) => {
  await switchToAdmin(page);
  await page.getByRole("link", { name: "Đề thi" }).click();
  await page.getByRole("button", { name: /Đề đầy đủ/ }).click();
  await expect(page.getByText("Chưa đủ nội dung để ghép đề.")).toBeVisible();
  await expect(page.getByText(/^Part 5: .*cần 30 câu/)).toBeVisible();
  await expectAccessible();
});

test("quản trị viên tạo, mở rồi đóng một đề", async ({ page, expectAccessible }, { project }) => {
  test.skip(project.name === "mobile", "Tạo đề đổi dữ liệu chung; bố cục 360px đã được kiểm tra ở test trên.");
  await switchToAdmin(page);
  await page.getByRole("link", { name: "Đề thi" }).click();
  await page.getByRole("button", { name: /Đề rút gọn \(/ }).click();
  await page.getByRole("button", { name: "Mở đề: Đề rút gọn 2" }).click();
  await expectAccessible();
  await page.getByRole("button", { name: "Đóng đề: Đề rút gọn 2" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Đề rút gọn 2" })).toContainText("Đã đóng");
});

test("thi, đánh dấu, dùng bảng câu, tải lại, nộp và xem lại", async ({ page, expectAccessible }) => {
  await startForm(page);
  await expect(page.getByRole("timer")).toHaveText(/^3[67]:\d\d$/);
  await page.getByRole("radio", { name: /^A/ }).check();
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  await expect(page.getByText(/Chính xác|Đáp án đúng|Giải thích/)).toHaveCount(0);
  await page.getByLabel("Đánh dấu để xem lại").check();
  await expectAccessible();

  await page.getByRole("button", { name: "Câu sau" }).click();
  await page.getByRole("radio", { name: /^B/ }).check();
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Đã làm 2/50")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^A/ })).toBeChecked();

  await page.getByRole("button", { name: "Bảng câu" }).click();
  await expect(page.getByRole("button", { name: "Câu 1, đã làm, đã đánh dấu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Câu 3, chưa làm" })).toBeVisible();
  await expectAccessible();
  await page.getByRole("button", { name: "Câu 24, chưa làm" }).click();
  await openQuestion(page);
  await expect(page.getByRole("heading", { name: "Câu 24", exact: true })).toBeVisible();
  await page.getByRole("radio", { name: /^A/ }).check();
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Nộp bài" }).click();
  const dialog = page.getByRole("dialog", { name: "Nộp bài?" });
  await expect(dialog).toContainText("Bạn còn 47 câu chưa trả lời");
  await dialog.getByRole("button", { name: "Nộp bài" }).click();
  await expect(page.getByRole("heading", { name: "Đúng 2 trên 50 câu" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Part 5/ })).toContainText("1/15");
  await expect(page.getByText("Chưa trả lời")).toHaveCount(47);
  await expect(page.getByText("Giải thích:")).toHaveCount(50);
  await expectAccessible();
});

test("chọn đáp án và chuyển câu bằng bàn phím", async ({ page }) => {
  await startForm(page);
  await page.getByRole("radio", { name: /^A/ }).focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Câu sau" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Câu 2", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /^B/ })).toBeChecked();
  await expect(page.getByText("Đã làm 2/50")).toBeVisible();
});

test("hết giờ thì tự nộp, kể cả khi đã đóng trang", async ({ page, learnerId }) => {
  await startForm(page);
  await page.getByRole("radio", { name: /^A/ }).check();
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  const { id } = await currentAttempt(learnerId);
  await db.update(attempts).set({ deadlineAt: new Date(Date.now() + 4_000) }).where(eq(attempts.id, id));
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText(/^0:0\d$/);
  await expect(page.getByRole("heading", { name: "Đúng 1 trên 50 câu" })).toBeVisible({ timeout: 10_000 });

  await startForm(page);
  const second = await currentAttempt(learnerId);
  await page.goto("about:blank");
  const deadlineAt = new Date(Date.now() - 60_000);
  await db.update(attempts).set({ deadlineAt }).where(eq(attempts.id, second.id));
  await page.goto(`/attempts/${second.id}`);
  await expect(page).toHaveURL(/\/result$/);
  expect((await db.select().from(attempts).where(eq(attempts.id, second.id)))[0]!.submittedAt).toEqual(deadlineAt);
});

test("mất mạng giữa bài: giữ lựa chọn rồi tự gửi", async ({ page, context }) => {
  await startForm(page);
  await context.setOffline(true);
  await page.getByRole("radio", { name: /^A/ }).check();
  await expect(page.getByText("Chưa lưu được", { exact: true })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("radio", { name: /^A/ })).toBeChecked();
});

test("hai thiết bị thấy cùng một bài và lựa chọn mới nhất", async ({ page, context }) => {
  await startForm(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await page.getByRole("radio", { name: /^A/ }).check();
  await expect(page.getByText("Đã lưu", { exact: true })).toBeVisible();
  await other.getByRole("radio", { name: /^C/ }).check();
  await expect(other.getByText("Đã lưu", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("radio", { name: /^C/ })).toBeChecked();
});

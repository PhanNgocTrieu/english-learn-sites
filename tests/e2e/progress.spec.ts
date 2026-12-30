import { eq } from "drizzle-orm";
import { reviewCards } from "../../src/db/schema";
import { expect, test } from "./fixtures";
import { db } from "./learner";

test("đặt mục tiêu, sửa và bỏ qua", async ({ page, expectAccessible }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Đặt mục tiêu" }).click();
  await expect(page.getByRole("heading", { name: "Mục tiêu của bạn" })).toBeVisible();
  await page.getByLabel("Điểm mục tiêu").fill("402");
  await page.getByLabel("Ngày thi").fill("2020-01-01");
  await page.getByRole("button", { name: "Lưu mục tiêu" }).click();
  await expect(page.getByText("Điểm phải từ 5 đến 495 và là bội của 5.")).toBeVisible();
  await expect(page.getByText("Ngày thi không được ở quá khứ.")).toBeVisible();
  await expect(page.getByLabel("Điểm mục tiêu")).toHaveValue("402");
  await expectAccessible();

  const examDate = new Date(Date.now() + 30 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  await page.getByLabel("Điểm mục tiêu").fill("400");
  await page.getByLabel("Ngày thi").fill(examDate);
  await page.getByRole("button", { name: "Lưu mục tiêu" }).click();
  await expect(page.getByText("Điểm Reading: 400")).toBeVisible();
  await expect(page.getByText(/còn 30 ngày/)).toBeVisible();
  await expectAccessible();

  await page.getByRole("link", { name: "Sửa mục tiêu" }).click();
  await expect(page.getByLabel("Điểm mục tiêu")).toHaveValue("400");
  await page.getByRole("button", { name: "Bỏ qua mục tiêu" }).click();
  await expect(page.getByRole("link", { name: "Đặt mục tiêu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bỏ qua" })).toHaveCount(0);
});

test("trang Học gợi ý đúng việc tiếp theo và trang Tiến độ khớp kết quả", async ({
  page,
  learnerId,
  expectAccessible,
}) => {
  await page.goto("/progress");
  await expect(page.getByText("Chưa có", { exact: true })).toHaveCount(3);
  await expectAccessible();

  // Người mới: bắt đầu với Part 5.
  await page.goto("/");
  await page.getByRole("main").getByRole("button", { name: /^Luyện Part 5/ }).click();
  for (const key of ["A", "B"]) {
    await page.getByRole("radio", { name: new RegExp(`^${key}`) }).check();
    await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
    await page.getByRole("button", { name: "Câu tiếp theo" }).click();
  }

  await page.goto("/progress");
  await expect(page.getByRole("row", { name: /Part 5/ })).toContainText("50%");
  await expectAccessible();

  await page.goto("/");
  await expect(page.getByText(/^Part 5.*làm đúng ít nhất: 50%/)).toBeVisible();

  // Câu sai đến hạn: việc chính chuyển thành ôn tập.
  await db.update(reviewCards).set({ dueAt: new Date(Date.now() - 1000) }).where(eq(reviewCards.userId, learnerId));
  await page.reload();
  await expect(page.getByRole("main").getByRole("link", { name: "Ôn 1 mục" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Luyện Part/ })).toHaveCount(0);
  await expectAccessible();
});

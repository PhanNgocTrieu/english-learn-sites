import { expect, switchToAdmin, test } from "./fixtures";
import { openQuestion, resetLearner } from "./learner";

test.describe.configure({ mode: "serial" });
test.beforeEach(resetLearner);

test("Part 5: làm, xem giải thích, tải lại trang rồi làm tiếp tới kết quả", async ({ page, expectAccessible }) => {
  await page.goto("/practice");
  await expectAccessible();
  await page.getByText("5 câu", { exact: true }).click();
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).click();

  await expect(page.getByRole("heading", { name: "Câu 1", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Hãy chọn một đáp án.")).toBeVisible();
  await page.getByRole("radio", { name: /^B/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Chưa đúng. Đáp án là A.")).toBeVisible();
  await expect(page.getByText("Bạn đã chọn")).toBeVisible();
  await expect(page.getByText("“By” chỉ hạn chót.")).toBeVisible();
  await expectAccessible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Câu 2", exact: true })).toBeVisible();
  await expect(page.getByText("Đã làm 1/5")).toBeVisible();

  await page.goto("/practice");
  await page.getByRole("link", { name: /^Làm tiếp Part 5/ }).click();
  for (let n = 2; n <= 5; n += 1) {
    await expect(page.getByRole("heading", { name: `Câu ${n}`, exact: true })).toBeVisible();
    await page.getByRole("radio", { name: /^A/ }).check();
    await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
    await page.getByRole("button", { name: n < 5 ? "Câu tiếp theo" : "Xem kết quả" }).click();
  }
  await expect(page.getByRole("heading", { name: "Đúng 4 trên 5 câu" })).toBeVisible();
  await expectAccessible();
});

test("làm hết một lượt chỉ bằng bàn phím, phản hồi dưới 1 giây", async ({ page }) => {
  await page.goto("/practice");
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).focus();
  await page.keyboard.press("Enter");

  const times: number[] = [];
  for (let n = 1; n <= 10; n += 1) {
    const heading = page.getByRole("heading", { name: `Câu ${n}`, exact: true });
    if (n === 1) {
      await page.getByRole("radio", { name: /^A/ }).focus();
    } else {
      await expect(heading).toBeFocused();
      await page.keyboard.press("Tab");
    }
    await page.keyboard.press("Space");
    const start = Date.now();
    await page.keyboard.press("Enter");
    const next = page.getByRole("button", { name: n < 10 ? "Câu tiếp theo" : "Xem kết quả" });
    await expect(next).toBeFocused();
    times.push(Date.now() - start);
    await page.keyboard.press("Enter");
  }
  await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
  // Câu đầu gồm cả thời gian biên dịch API ở chế độ phát triển.
  expect(Math.max(...times.slice(1)), `thời gian: ${times.join(", ")} ms`).toBeLessThan(1_000);
});

test("Part 7: các câu đi cùng bài đọc và xem lại được bài đọc", async ({ page, expectAccessible }, { project }) => {
  await page.goto("/practice");
  await page.getByText("5 câu", { exact: true }).click();
  await page.getByRole("button", { name: /^Bắt đầu Part 7/ }).click();

  const passage = page.getByRole("region", { name: "Bài đọc" });
  await expect(passage).toBeVisible();
  await expectAccessible();
  // Tìm theo thẻ vì bài đọc có thể đang ẩn trên điện thoại.
  const article = page.locator('section[aria-label="Bài đọc"] article').first();
  const first = await article.textContent();

  await openQuestion(page);
  if (project.name === "mobile") {
    await expect(passage).toBeHidden();
    await page.getByRole("button", { name: /^Bài đọc/ }).click();
    await expect(passage).toBeVisible();
    await openQuestion(page);
  }
  await page.getByRole("radio", { name: /^A/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Chính xác")).toBeVisible();
  await expectAccessible();
  await page.getByRole("button", { name: "Câu tiếp theo" }).click();
  await expect(page.getByRole("heading", { name: "Câu 2", exact: true })).toBeVisible();
  expect(await article.textContent()).toBe(first);
});

test("mất mạng: giữ câu trả lời, báo chưa lưu, rồi tự gửi khi có mạng", async ({ page, context }) => {
  await page.goto("/practice");
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).click();
  await page.getByRole("radio", { name: /^A/ }).check();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Chưa lưu được câu trả lời")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Chính xác")).toBeVisible();
  await expect(page.getByText("Chưa lưu được câu trả lời")).toBeHidden();
});

test("câu trả lời chưa gửi vẫn còn sau khi tải lại trang", async ({ page }) => {
  await page.goto("/practice");
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).click();
  await page.route("**/api/attempts/*/questions/*", (route) => route.abort());
  await page.getByRole("radio", { name: /^A/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByText("Chưa lưu được câu trả lời")).toBeVisible();
  await page.unrouteAll();
  await page.reload();
  await expect(page.getByText("Chính xác")).toBeVisible();
});

test("báo lỗi một câu, quản trị viên thấy và xử lý", async ({ page, expectAccessible }, { project }) => {
  const note = `Ghi chú ${project.name}`;
  await page.goto("/practice");
  await page.getByRole("button", { name: /^Bắt đầu Part 5/ }).click();
  await page.getByRole("radio", { name: /^A/ }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await page.getByRole("button", { name: "Báo lỗi câu 1" }).click();
  await page.getByRole("button", { name: "Gửi báo lỗi" }).click();
  await expect(page.getByText("Hãy chọn một lý do.")).toBeVisible();
  await expectAccessible();
  await page.getByLabel("Đáp án sai").check();
  await page.getByLabel("Ghi chú").fill(note);
  await page.getByRole("button", { name: "Gửi báo lỗi" }).click();
  await expect(page.getByText("Đã gửi báo lỗi.")).toBeVisible();

  await switchToAdmin(page);
  await page.getByRole("link", { name: "Báo lỗi" }).click();
  const report = page.getByRole("listitem").filter({ hasText: note });
  await expect(report).toContainText("Đáp án sai");
  await expectAccessible();
  await report.getByRole("button", { name: "Đã xử lý" }).click();
  await expect(report).toBeHidden();
});

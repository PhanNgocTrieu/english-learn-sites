import { expect, switchToAdmin, test } from "./fixtures";

test("người học đi được tới bốn mục chính", async ({ page, expectAccessible }) => {
  await page.goto("/");
  await expect(page.getByText("không được ETS bảo trợ")).toBeVisible();
  await expectAccessible();

  for (const [link, heading] of [
    ["Luyện đề", "Luyện đề"],
    ["Ôn tập", "Ôn tập"],
    ["Tiến độ", "Tiến độ"],
    ["Học", "Hôm nay học gì?"],
  ] as const) {
    const target = page.getByRole("navigation", { name: "Chính" }).getByRole("link", { name: link, exact: true });
    await target.click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(target).toHaveAttribute("aria-current", "page");
    await expectAccessible();
  }
});

test("người học không vào được trang quản trị, quản trị viên thì được", async ({ page, expectAccessible }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL("/no-access");
  await expectAccessible();

  await switchToAdmin(page);
  await expect(page.getByText("TOEIC Reading: Đề rút gọn")).toBeVisible();
  await expect(page.getByText("37 phút 30 giây")).toBeVisible();
  await expectAccessible();

  await page.getByRole("button", { name: "Đổi sang Người học" }).click();
  await expect(page.getByRole("heading", { name: "Hôm nay học gì?" })).toBeVisible();
});

test("dùng bàn phím để bỏ qua menu và chuyển trang", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Đến nội dung chính" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /^Luyện Part 5/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/attempts\//);
});

test("các thành phần giao diện đạt AA và hộp thoại dùng được bằng bàn phím", async ({ page, expectAccessible }) => {
  await page.goto("/dev/ui");
  await expectAccessible();

  const submit = page.getByRole("button", { name: "Nộp bài" });
  await submit.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Nộp bài?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Làm tiếp" })).toBeFocused();
  await expectAccessible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(submit).toBeFocused();
});

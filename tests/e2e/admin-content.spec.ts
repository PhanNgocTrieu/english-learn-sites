import { importFile, question, readingItem, sentenceItem, source } from "../content-factory";
import { expect, switchToAdmin, test } from "./fixtures";

test("nhập file lẫn lỗi, bị từ chối khi thiếu thông tin, rồi duyệt và xuất bản", async ({
  page,
  expectAccessible,
}, { project }) => {
  // Hai kích thước màn hình chạy song song trên cùng database, nên mã và nội dung phải khác nhau.
  const seed = project.name === "mobile" ? 2 : 1;
  const id = (name: string) => `${name}-${project.name}`;
  const file = importFile([
    readingItem(seed, 2, 2, { externalId: id("good") }),
    sentenceItem(seed, { externalId: id("no-license"), source: source({ license: null }) }),
    sentenceItem(seed + 10, { externalId: id("wrong"), questions: [question(1, { answer: "E" })] }),
  ]);

  await switchToAdmin(page);
  await page.getByRole("link", { name: "Nhập file" }).click();
  await page.getByLabel("File nội dung").setInputFiles({ name: "content.json", mimeType: "application/json", buffer: Buffer.from(file) });
  await page.getByRole("button", { name: "Nhập file" }).click();

  await expect(page.getByText("Đã nhập 2 mục, 1 mục lỗi")).toBeVisible();
  await expect(page.getByText('Đáp án "E" không có trong các lựa chọn.')).toBeVisible();
  await expect(page.getByText("items[2].questions[0].answer")).toBeVisible();
  await expect(page.getByText("Thiếu giấy phép.")).toBeVisible();
  await expectAccessible();

  await page.getByRole("link", { name: "Xem các bản nháp" }).click();
  await expect(page).toHaveURL(/status=draft/);
  await expectAccessible();

  await page.getByRole("listitem").filter({ hasText: id("no-license") }).getByRole("link").click();
  await expect(page.getByText("Còn thiếu để được duyệt")).toBeVisible();
  await page.getByRole("button", { name: "Duyệt và xuất bản" }).click();
  await expect(page.getByText("Chưa duyệt được vì còn thiếu thông tin.")).toBeVisible();
  await expect(page.getByText("Bản nháp", { exact: true })).toBeVisible();
  await expectAccessible();

  await page.getByRole("link", { name: "Danh sách nội dung" }).click();
  await page.getByRole("listitem").filter({ hasText: id("good") }).getByRole("link").click();
  await expect(page.getByText("Bài đọc 2")).toBeVisible();
  await expect(page.getByText("Đáp án đúng")).toHaveCount(2);
  await page.getByRole("button", { name: "Chỉ duyệt" }).click();
  await expect(page.getByText("Đã duyệt", { exact: true })).toBeVisible();
  await expect(page.getByText(/^Quản trị viên, /)).toBeVisible();
  await page.getByRole("button", { name: "Xuất bản" }).click();
  await expect(page.getByText("Đang xuất bản", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Xuất bản" })).toBeHidden();
  await expectAccessible();
});

test("file hỏng được báo rõ", async ({ page }) => {
  await switchToAdmin(page);
  await page.goto("/admin/import");
  await page.getByLabel("File nội dung").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{") });
  await page.getByRole("button", { name: "Nhập file" }).click();
  await expect(page.getByText("File không phải JSON hợp lệ.")).toBeVisible();
});

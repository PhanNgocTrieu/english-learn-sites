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

test("soạn trên web, xuất bản, sửa thành bản mới rồi gỡ", async ({ page, expectAccessible }, { project }) => {
  const stem = `The ${project.name} team ______ the plan yesterday.`;
  await switchToAdmin(page);
  await page.getByRole("link", { name: "Nội dung", exact: true }).click();
  await page.getByRole("link", { name: "Soạn mục mới" }).click();
  await page.getByRole("link", { name: /^Part 5/ }).click();
  await page.getByLabel("Câu 1", { exact: true }).fill(stem);
  await page.getByRole("button", { name: "Lưu bản nháp" }).click();
  await expect(page.getByText("Chưa lưu được vì nội dung có lỗi.")).toBeVisible();
  await expect(page.getByText(/^Câu 1, đáp án:/)).toBeVisible();
  await expectAccessible();

  for (const [key, text] of Object.entries({ A: "approved", B: "approve", C: "approving", D: "approves" })) {
    await page.getByLabel(`Câu 1, lựa chọn ${key}`).fill(text);
  }
  await page.getByLabel("Đáp án đúng câu 1 là A").check();
  await page.getByLabel("Giải thích câu 1").fill("“Yesterday” cho biết thì quá khứ.");
  await page.getByLabel("Từ vựng").fill("approve: phê duyệt");
  await page.getByLabel("Cách tạo").selectOption("curated");
  await page.getByLabel("Tên nguồn").fill("Kiểm thử");
  await page.getByLabel("Giấy phép", { exact: true }).fill("Nội dung của dự án");
  await page.getByRole("button", { name: "Lưu bản nháp" }).click();

  await page.getByRole("button", { name: "Duyệt và xuất bản" }).click();
  await expect(page.getByText("Đang xuất bản", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Sửa", exact: true }).click();
  await expect(page.getByText("Bạn đang sửa mục đang xuất bản")).toBeVisible();
  await expect(page.getByLabel("Câu 1", { exact: true })).toHaveValue(stem);
  await page.getByLabel("Giải thích câu 1").fill("Giải thích mới.");
  await page.getByRole("button", { name: "Lưu bản nháp" }).click();
  await expect(page.getByText("Người học đang thấy phiên bản 1.")).toBeVisible();
  await expect(page.getByText("Giải thích mới.")).toBeVisible();
  await expectAccessible();

  await page.getByRole("button", { name: "Duyệt và xuất bản" }).click();
  await expect(page.getByText("Phiên bản 2")).toBeVisible();
  await page.getByRole("button", { name: "Gỡ khỏi trang người học" }).click();
  await expectAccessible();
  await page.getByRole("dialog").getByRole("button", { name: "Gỡ", exact: true }).click();
  await expect(page.getByText("Đã gỡ", { exact: true })).toBeVisible();
});

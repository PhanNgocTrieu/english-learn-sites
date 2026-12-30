import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

type Fixtures = {
  /** Kiểm tra trang hiện tại: không có lỗi axe mức A/AA và không bị cuộn ngang. */
  expectAccessible: () => Promise<void>;
};

export const test = base.extend<Fixtures>({
  expectAccessible: async ({ page }, use) => {
    await use(async () => {
      // Next.js gửi tiêu đề sau phần nội dung khi chuyển trang.
      await expect(page).toHaveTitle(/./);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "trang bị cuộn ngang").toBeLessThanOrEqual(0);
    });
  },
});

export async function switchToAdmin(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Đổi sang Quản trị viên" }).click();
  await expect(page).toHaveURL("/admin");
}

export { expect };

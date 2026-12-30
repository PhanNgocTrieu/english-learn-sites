import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { user } from "../../src/db/schema";
import { LOCAL_USER_COOKIE } from "../../src/lib/local-users";
import { db } from "./learner";

type Fixtures = {
  /** Mỗi test có một người học mới, nên các test chạy song song không ảnh hưởng nhau. */
  learnerId: string;
  /** Kiểm tra trang hiện tại: không có lỗi axe mức A/AA và không bị cuộn ngang. */
  expectAccessible: () => Promise<void>;
};

export const test = base.extend<Fixtures>({
  learnerId: [
    async ({ context }, use, { testId, retry }) => {
      const id = `e2e-${testId}-${retry}`;
      await db.delete(user).where(eq(user.id, id));
      await db.insert(user).values({ id, name: "Người học", email: `${id}@localhost`, role: "learner" });
      await signInAs(context, id);
      await use(id);
    },
    { auto: true },
  ],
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

/** Đổi người dùng cục bộ mà không cần mở trang. */
export async function signInAs(context: BrowserContext, id: string) {
  await context.addCookies([{ name: LOCAL_USER_COOKIE, value: id, domain: "localhost", path: "/" }]);
}

export async function switchToAdmin(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Đổi sang Quản trị viên" }).click();
  await expect(page).toHaveURL("/admin");
}

export { expect };

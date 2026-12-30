import type { Page } from "@playwright/test";
import { and, eq } from "drizzle-orm";
import { attempts, contentItems, reviewCards, testForms } from "../../src/db/schema";
import { saveWord } from "../../src/modules/review/cards";
import { user } from "../../src/db/schema";
import { LOCAL_ADMIN_ID } from "../../src/lib/local-users";
import { startMock, submitMock } from "../../src/modules/attempts/mock";
import { expect, signInAs, test } from "./fixtures";
import { db } from "./learner";

/** Đi hết trang bằng Tab; mỗi điểm dừng phải có viền focus nhìn thấy được. */
async function expectVisibleFocus(page: Page) {
  for (let stop = 0; stop < 60; stop += 1) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return { done: true, visible: true, html: "" };
      // Nút chọn đáp án hiện viền ở nhãn bọc ngoài.
      const outlined = [element, element.closest("label")].some(
        (node) => node && getComputedStyle(node).outlineStyle !== "none" && parseFloat(getComputedStyle(node).outlineWidth) > 0,
      );
      const repeated = element.hasAttribute("data-visited");
      element.setAttribute("data-visited", "");
      return { done: repeated, visible: outlined, html: element.outerHTML.slice(0, 160) };
    });
    if (state.done) return;
    expect(state.visible, `không thấy focus ở ${state.html}`).toBe(true);
  }
}

async function expectGoodPage(page: Page, url: string, expectAccessible: () => Promise<void>) {
  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expectAccessible();
  await expectVisibleFocus(page);
}

for (const url of ["/", "/practice", "/mock", "/review", "/review/items", "/progress", "/goal", "/no-access", "/khong-co"]) {
  test(`trang người học ${url}`, async ({ page, learnerId, expectAccessible }) => {
    const [learner] = await db.select().from(user).where(eq(user.id, learnerId));
    await saveWord(db, learner!, { term: "deadline", meaningVi: "hạn chót", context: "The deadline is Friday." });
    await db.update(reviewCards).set({ dueAt: new Date(Date.now() - 1000) }).where(eq(reviewCards.userId, learnerId));
    await expectGoodPage(page, url, expectAccessible);
  });
}

test("trang làm bài thi, kết quả và tiến độ sau khi thi", async ({ page, learnerId, expectAccessible }) => {
  const [learner] = await db.select().from(user).where(eq(user.id, learnerId));
  const [form] = await db.select().from(testForms).where(eq(testForms.title, "Đề rút gọn 1"));
  const { attemptId } = await startMock(db, learner!, form!.id);
  await expectGoodPage(page, `/attempts/${attemptId}`, expectAccessible);
  await expectGoodPage(page, "/", expectAccessible);
  await expectGoodPage(page, "/mock", expectAccessible);
  await submitMock(db, learner!, attemptId);
  await expectGoodPage(page, `/attempts/${attemptId}/result`, expectAccessible);
  await expectGoodPage(page, "/progress", expectAccessible);
  await expect(page.getByRole("link", { name: /^Đề rút gọn 1/ })).toBeVisible();
  expect(await db.$count(attempts, and(eq(attempts.id, attemptId), eq(attempts.status, "submitted")))).toBe(1);
});

test("các trang quản trị", async ({ page, context, expectAccessible }) => {
  await signInAs(context, LOCAL_ADMIN_ID);
  const [item] = await db.select().from(contentItems).where(eq(contentItems.externalId, "e2e-p7-multi-0"));
  const urls = ["", "/content", "/content/new", `/content/${item!.id}`, `/content/${item!.id}/edit`, "/import", "/forms", "/reports"];
  for (const url of urls) await expectGoodPage(page, `/admin${url}`, expectAccessible);
});

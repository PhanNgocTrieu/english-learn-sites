import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "@/app/api/admin/import/route";
import { contentItems, itemVersions, questionVersions } from "@/db/schema";
import { LOCAL_ADMIN_ID } from "@/lib/local-users";
import { importContent } from "@/modules/content/import";
import { clozeItem, importFile, question, readingItem, sentenceItem, source } from "../content-factory";
import { setUpToeic } from "./content-helpers";
import { db } from "./setup";

const request = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (request.cookie ? { value: request.cookie } : undefined) }),
}));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: () => db,
}));

beforeEach(async () => {
  request.cookie = LOCAL_ADMIN_ID;
  vi.stubEnv("LOCAL_USERS", "true");
  await setUpToeic();
});

test("mục đúng thành nháp; mỗi mục lỗi có vị trí và lý do", async () => {
  const result = await importContent(
    db,
    importFile([
      sentenceItem(1),
      sentenceItem(2, { questions: [question(2, { answer: "E" })] }),
      clozeItem(3),
      sentenceItem(4, { part: "9" }),
      readingItem(5, 3, 2),
      "không phải mục",
    ]),
  );

  expect(result).toMatchObject({ imported: 3, failed: 3 });
  expect(result.issues).toEqual([
    { severity: "error", path: "items[1].questions[0].answer", externalId: "test-p5-2", message: expect.stringContaining('"E"') },
    { severity: "error", path: "items[3].part", externalId: "test-p5-4", message: expect.stringContaining('"9"') },
    { severity: "error", path: "items[5]", externalId: null, message: expect.any(String) },
  ]);
  const versions = await db.select().from(itemVersions);
  expect(versions.map(({ status, version, reviewedBy }) => ({ status, version, reviewedBy }))).toEqual(
    Array(3).fill({ status: "draft", version: 1, reviewedBy: null }),
  );
  expect(await db.$count(questionVersions)).toBe(1 + 4 + 3);
});

test("nhập lại cùng file không tạo bản sao", async () => {
  const file = importFile([sentenceItem(1), sentenceItem(2)]);
  await importContent(db, file);
  const again = await importContent(db, file);
  expect(again).toMatchObject({ imported: 0, failed: 2 });
  expect(again.issues.map(({ path }) => path)).toEqual(["items[0].externalId", "items[1].externalId"]);
  expect(await db.$count(contentItems)).toBe(2);
});

test("externalId trùng trong cùng file: chỉ nhập mục đầu", async () => {
  const result = await importContent(db, importFile([sentenceItem(1), { ...sentenceItem(2), externalId: "test-p5-1" }]));
  expect(result).toMatchObject({ imported: 1, failed: 1, issues: [{ severity: "error", path: "items[1].externalId" }] });
});

test("cảnh báo khi trùng nội dung hoặc thiếu thông tin duyệt, nhưng vẫn nhập", async () => {
  await importContent(db, importFile([sentenceItem(1)]));
  const result = await importContent(
    db,
    importFile([
      { ...sentenceItem(1), externalId: "copy" },
      { ...sentenceItem(2), externalId: undefined },
      { ...sentenceItem(2), externalId: undefined },
      sentenceItem(3, { source: source({ license: null }) }),
    ]),
  );
  expect(result).toMatchObject({ imported: 4, failed: 0 });
  expect(result.issues.map(({ severity, path }) => [severity, path])).toEqual([
    ["warning", "items[0]"],
    ["warning", "items[2]"],
    ["warning", "items[3].source.license"],
  ]);
});

test("file hỏng bị từ chối toàn bộ", async () => {
  const cases = [
    "{ hỏng",
    "[]",
    importFile([sentenceItem(1)], { schemaVersion: 2 }),
    importFile([sentenceItem(1)], { exam: "ielts" }),
    importFile([]),
    importFile([sentenceItem(1)], { status: "published" }),
    importFile(Array.from({ length: 501 }, (_, n) => sentenceItem(n))),
  ];
  for (const file of cases) await expect(importContent(db, file)).rejects.toMatchObject({ code: "invalid_input" });
  expect(await db.$count(contentItems)).toBe(0);
});

test("100 câu được nhập và kiểm tra dưới 2 phút", async () => {
  const start = performance.now();
  const result = await importContent(db, importFile(Array.from({ length: 100 }, (_, n) => sentenceItem(n))));
  expect(result).toMatchObject({ imported: 100, failed: 0 });
  expect(performance.now() - start).toBeLessThan(120_000);
});

test("API: chỉ quản trị viên nhập được, file phải có và không quá 5 MB", async () => {
  const send = (file?: Blob) => {
    const body = new FormData();
    if (file) body.set("file", file, "content.json");
    return POST(new Request("http://localhost/api/admin/import", { method: "POST", body }));
  };
  const valid = new Blob([importFile([sentenceItem(1)])]);

  request.cookie = undefined;
  expect((await send(valid)).status).toBe(403);

  request.cookie = LOCAL_ADMIN_ID;
  expect((await send()).status).toBe(400);
  expect((await send(new Blob([" ".repeat(5 * 1024 * 1024 + 1)]))).status).toBe(400);
  const response = await send(valid);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ imported: 1, failed: 0, issues: [] });
});

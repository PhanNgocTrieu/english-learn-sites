import { eq } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { GET } from "@/app/api/attempts/[id]/route";
import { PUT } from "@/app/api/attempts/[id]/questions/[position]/route";
import { POST } from "@/app/api/attempts/route";
import { attemptQuestions, attempts, itemVersions, questionVersions, type User } from "@/db/schema";
import { LOCAL_ADMIN_ID } from "@/lib/local-users";
import { confirmAnswer, listPracticeParts, startPractice } from "@/modules/attempts/practice";
import { getAttempt } from "@/modules/attempts/view";
import { clozeItem, readingItem, sentenceItem } from "../content-factory";
import { partId, publishItems, setUpToeic } from "./content-helpers";
import { db } from "./setup";

const request = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (request.cookie ? { value: request.cookie } : undefined) }),
}));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: () => db,
}));

let admin: User;
let learner: User;

beforeEach(async () => {
  request.cookie = undefined;
  vi.stubEnv("LOCAL_USERS", "true");
  ({ admin, learner } = await setUpToeic());
});

const start = async (part: string, count: 5 | 10 | 20 = 5, replaceExisting = false) =>
  startPractice(db, learner, { partId: await partId(part), count, replaceExisting });

const statusOf = async (id: string) => (await db.select().from(attempts).where(eq(attempts.id, id)))[0]!.status;

test("làm hết một lượt: chấm từng câu rồi tự hoàn thành", async () => {
  await publishItems(admin, [sentenceItem(1), sentenceItem(2), sentenceItem(3)]);
  const { attemptId, questionCount } = await start("5");
  expect(questionCount).toBe(3);

  expect(await confirmAnswer(db, learner, attemptId, 1, "A")).toEqual({
    isCorrect: true,
    correctKey: "A",
    explanationVi: "“By” chỉ hạn chót.",
    glossary: [{ term: "submit", meaningVi: "nộp" }],
  });
  expect(await confirmAnswer(db, learner, attemptId, 2, "B")).toMatchObject({ isCorrect: false, correctKey: "A" });
  expect(await statusOf(attemptId)).toBe("in_progress");
  await confirmAnswer(db, learner, attemptId, 3, "A");
  expect(await statusOf(attemptId)).toBe("submitted");
});

test("xác nhận hai lần giữ kết quả đầu tiên, kể cả khi gửi cùng lúc", async () => {
  await publishItems(admin, [sentenceItem(1), sentenceItem(2)]);
  const { attemptId } = await start("5");
  const results = await Promise.all([
    confirmAnswer(db, learner, attemptId, 1, "B"),
    confirmAnswer(db, learner, attemptId, 1, "A"),
  ]);
  expect(results[0]).toEqual(results[1]);
  const again = await confirmAnswer(db, learner, attemptId, 1, "A");
  expect(again).toEqual(results[0]);
});

test("không lộ đáp án của câu chưa xác nhận", async () => {
  await publishItems(admin, [readingItem(1, 3, 2)]);
  const { attemptId } = await start("7");
  await confirmAnswer(db, learner, attemptId, 2, "D");

  const response = await GET(new Request("http://localhost"), { params: Promise.resolve({ id: attemptId }) });
  const body = await response.json();
  const [first, second, third] = body.items[0].questions;
  for (const hidden of [first, third]) {
    expect(Object.keys(hidden).sort()).toEqual(["choices", "marked", "position", "selectedKey", "stem"]);
  }
  expect(second).toMatchObject({ selectedKey: "D", isCorrect: false, correctKey: "A", explanationVi: expect.any(String) });
  expect(body.items[0].passages).toHaveLength(2);
  expect(JSON.stringify(first)).not.toContain("hạn chót");
});

test("câu Part 6 và 7 luôn đi cùng nhau và đúng thứ tự", async () => {
  await publishItems(admin, [clozeItem(1), clozeItem(2), clozeItem(3)]);
  const { attemptId, questionCount } = await start("6", 10);
  expect(questionCount).toBe(8);
  const { items } = await getAttempt(db, learner, attemptId);
  expect(items.map(({ questions }) => questions.map(({ position }) => position))).toEqual([
    [1, 2, 3, 4],
    [5, 6, 7, 8],
  ]);
});

test("đang có lượt dở thì báo lại; thay lượt thì lượt cũ dừng nhưng câu đã làm vẫn được tính", async () => {
  await publishItems(admin, Array.from({ length: 7 }, (_, n) => sentenceItem(n)));
  const first = await start("5");
  await confirmAnswer(db, learner, first.attemptId, 1, "A");
  await expect(start("5")).rejects.toMatchObject({
    code: "attempt_in_progress",
    details: { attemptId: first.attemptId },
  });

  const second = await start("5", 5, true);
  expect(await statusOf(first.attemptId)).toBe("abandoned");
  await expect(confirmAnswer(db, learner, first.attemptId, 2, "A")).rejects.toMatchObject({ code: "already_submitted" });

  // Câu đã làm bị xếp sau 6 câu chưa làm.
  const versionIds = async (id: string) =>
    (await db.select().from(attemptQuestions).where(eq(attemptQuestions.attemptId, id)).orderBy(attemptQuestions.position)).map(
      ({ questionVersionId }) => questionVersionId,
    );
  expect(await versionIds(second.attemptId)).not.toContain((await versionIds(first.attemptId))[0]);

  const part = (await listPracticeParts(db, learner)).find(({ code }) => code === "5")!;
  expect(part).toMatchObject({
    questionCount: 7,
    answeredCount: 1,
    current: { attemptId: second.attemptId, answered: 0, total: 5 },
  });
});

test("hai yêu cầu bắt đầu cùng lúc chỉ tạo một lượt", async () => {
  await publishItems(admin, [sentenceItem(1)]);
  const results = await Promise.allSettled([start("5"), start("5")]);
  expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await db.$count(attempts)).toBe(1);
});

test("sửa nội dung sau đó không đổi kết quả và câu hỏi của lượt cũ", async () => {
  const [item] = await publishItems(admin, [sentenceItem(1), sentenceItem(2)]);
  const { attemptId } = await start("5");
  await confirmAnswer(db, learner, attemptId, 1, "A");
  const before = (await getAttempt(db, learner, attemptId)).items;

  // Mô phỏng một phiên bản mới với đáp án khác; phiên bản cũ được giữ nguyên.
  const [old] = await db.select().from(itemVersions).where(eq(itemVersions.id, item!.versionId));
  const [oldQuestion] = await db.select().from(questionVersions).where(eq(questionVersions.itemVersionId, old!.id));
  await db.update(itemVersions).set({ status: "superseded" }).where(eq(itemVersions.id, old!.id));
  const [next] = await db
    .insert(itemVersions)
    .values({ ...old!, id: undefined, version: 2 })
    .returning();
  await db.insert(questionVersions).values({ ...oldQuestion!, id: undefined, itemVersionId: next!.id, correctKey: "B" });

  expect((await getAttempt(db, learner, attemptId)).items).toEqual(before);
});

test("chưa có câu nào được xuất bản, hoặc kỳ thi chưa bật, thì không tạo lượt", async () => {
  await expect(start("5")).rejects.toMatchObject({ code: "not_enough_content" });
  expect(await db.$count(attempts)).toBe(0);
});

test("API: kiểm tra dữ liệu gửi lên và không đọc được lượt của người khác", async () => {
  await publishItems(admin, [sentenceItem(1), sentenceItem(2)]);
  const post = (body: unknown) =>
    POST(new Request("http://localhost/api/attempts", { method: "POST", body: JSON.stringify(body) }));
  const part = await partId("5");

  for (const body of [{}, { mode: "practice", partId: part, count: 7 }, { mode: "practice", partId: "x", count: 5 }]) {
    expect((await post(body)).status, JSON.stringify(body)).toBe(400);
  }
  const created = await post({ mode: "practice", partId: part, count: 5 });
  expect(created.status).toBe(201);
  const { attemptId } = await created.json();
  const conflict = await post({ mode: "practice", partId: part, count: 5 });
  expect(conflict.status).toBe(409);
  expect(await conflict.json()).toMatchObject({ attemptId, error: { code: "attempt_in_progress" } });

  const get = (id: string) => GET(new Request("http://localhost"), { params: Promise.resolve({ id }) });
  const put = (position: string, selectedKey: string, id = attemptId) =>
    PUT(new Request("http://localhost", { method: "PUT", body: JSON.stringify({ selectedKey }) }), {
      params: Promise.resolve({ id, position }),
    });
  expect((await get("không-phải-uuid")).status).toBe(404);
  expect((await put("1", "E")).status).toBe(400);
  expect((await put("99", "A")).status).toBe(404);
  expect((await put("một", "A")).status).toBe(404);

  request.cookie = LOCAL_ADMIN_ID;
  expect((await get(attemptId)).status).toBe(404);
  expect((await put("1", "A")).status).toBe(404);
  request.cookie = undefined;
  expect((await get(attemptId)).status).toBe(200);
  expect((await put("1", "A")).status).toBe(200);
});

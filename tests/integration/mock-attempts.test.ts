import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { PUT } from "@/app/api/attempts/[id]/questions/[position]/route";
import { GET } from "@/app/api/attempts/[id]/route";
import { POST as SUBMIT } from "@/app/api/attempts/[id]/submit/route";
import { POST } from "@/app/api/attempts/route";
import { attemptQuestions, attempts, contentItems, itemVersions, testForms, type User } from "@/db/schema";
import { LOCAL_ADMIN_ID } from "@/lib/local-users";
import { saveMockAnswer, settleExpired, startMock, submitMock } from "@/modules/attempts/mock";
import { getAttempt } from "@/modules/attempts/view";
import { withdrawItem } from "@/modules/content/editing";
import { createForm, listFormsForLearner, publishForm, withdrawForm } from "@/modules/exams/forms";
import { sentenceItem } from "../content-factory";
import { setUpToeic } from "./content-helpers";
import { miniBlueprintId, MINI_SECONDS, publishMiniForm, publishMiniItems, setUpMiniExam } from "./mini-exam";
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

const T0 = new Date("2027-01-01T00:00:00Z");
const at = (seconds: number) => new Date(T0.getTime() + seconds * 1000);

beforeEach(async () => {
  request.cookie = undefined;
  vi.stubEnv("LOCAL_USERS", "true");
  ({ admin, learner } = await setUpToeic());
});

afterEach(() => vi.useRealTimers());

async function begin() {
  const formId = await publishMiniForm(admin);
  const { attemptId } = await startMock(db, learner, formId, T0);
  const save = (position: number, selectedKey: string | null, seconds: number, ageMs = 0) =>
    saveMockAnswer(db, learner, attemptId, position, { selectedKey, ageMs }, at(seconds));
  return { formId, attemptId, save };
}

const rowsOf = (attemptId: string) =>
  db.select().from(attemptQuestions).where(eq(attemptQuestions.attemptId, attemptId)).orderBy(attemptQuestions.position);
const attemptOf = async (id: string) => (await db.select().from(attempts).where(eq(attempts.id, id)))[0]!;

describe("ghép đề", () => {
  test("thiếu nội dung thì từ chối và nêu part còn thiếu", async () => {
    await setUpMiniExam();
    await publishMiniItems(admin, [sentenceItem(1), sentenceItem(2)]);
    await expect(createForm(db, admin, await miniBlueprintId())).rejects.toMatchObject({
      issues: [{ message: expect.stringMatching(/Phần đọc.*cần 2.*có 0/) }],
    });
    expect(await db.$count(testForms)).toBe(0);
  });

  test("mục bị gỡ thì đề không cho bắt đầu lượt mới", async () => {
    const formId = await publishMiniForm(admin);
    expect(await listFormsForLearner(db)).toMatchObject([{ id: formId, ready: true, questionCount: 4 }]);
    const [item] = await db.select().from(contentItems).where(eq(contentItems.externalId, "mini-3"));
    await withdrawItem(db, admin, item!.id);
    expect(await listFormsForLearner(db)).toMatchObject([{ id: formId, ready: false }]);
    await expect(startMock(db, learner, formId, T0)).rejects.toMatchObject({ code: "not_enough_content" });
  });

  test("chỉ đề đã xuất bản mới thi được, và chỉ quản trị viên quản lý đề", async () => {
    const published = await publishMiniForm(admin);
    const draft = await createForm(db, admin, await miniBlueprintId());
    await expect(startMock(db, learner, draft, T0)).rejects.toMatchObject({ code: "not_found" });
    await withdrawForm(db, admin, published);
    await expect(startMock(db, learner, published, T0)).rejects.toMatchObject({ code: "not_found" });
    for (const action of [
      createForm(db, learner, await miniBlueprintId()),
      publishForm(db, learner, draft),
      withdrawForm(db, learner, draft),
    ]) {
      await expect(action).rejects.toMatchObject({ code: "forbidden" });
    }
  });
});

test("câu theo thứ tự part, hạn nộp do máy chủ đặt", async () => {
  const { attemptId } = await begin();
  const view = await getAttempt(db, learner, attemptId, T0);
  expect(view.deadlineAt).toEqual(at(MINI_SECONDS));
  expect(view.items.map(({ partName, questions }) => [partName, questions.length])).toEqual([
    ["Phần câu đơn", 1],
    ["Phần câu đơn", 1],
    ["Phần đọc", 2],
  ]);
});

test("nộp bài: chấm từng part, câu trống là chưa đúng", async () => {
  const { attemptId, save } = await begin();
  await save(1, "A", 10);
  await save(2, "B", 20);
  await save(3, "A", 30);
  const result = await submitMock(db, learner, attemptId, at(300));
  expect(result).toMatchObject({
    correct: 2,
    total: 4,
    timeUsedSeconds: 300,
    parts: [
      { name: "Phần câu đơn", correct: 1, total: 2 },
      { name: "Phần đọc", correct: 1, total: 2 },
    ],
  });
  expect((await rowsOf(attemptId)).map(({ selectedKey, isCorrect }) => [selectedKey, isCorrect])).toEqual([
    ["A", true],
    ["B", false],
    ["A", true],
    [null, false],
  ]);
});

test("nộp nhiều lần, kể cả cùng lúc, cho cùng kết quả", async () => {
  const { attemptId, save } = await begin();
  await save(1, "A", 10);
  const [first, second] = await Promise.all([
    submitMock(db, learner, attemptId, at(100)),
    submitMock(db, learner, attemptId, at(100)),
  ]);
  expect(second).toEqual(first);
  expect(await submitMock(db, learner, attemptId, at(500))).toEqual(first);
  await expect(save(2, "A", 200)).rejects.toMatchObject({ code: "already_submitted" });
});

test("hết giờ: tự nộp các đáp án đã lưu, giờ nộp là lúc hết giờ", async () => {
  const { attemptId, save } = await begin();
  await save(1, "A", 10);
  await settleExpired(db, learner.id, at(MINI_SECONDS - 1));
  expect((await attemptOf(attemptId)).status).toBe("in_progress");
  await settleExpired(db, learner.id, at(MINI_SECONDS + 3600));
  expect(await attemptOf(attemptId)).toMatchObject({ status: "submitted", submittedAt: at(MINI_SECONDS) });
  expect((await rowsOf(attemptId)).filter(({ isCorrect }) => isCorrect)).toHaveLength(1);
});

test("đáp án tới sau hạn không được tính, dù thiết bị nói đã chọn trước đó", async () => {
  const { attemptId, save } = await begin();
  await expect(save(1, "A", MINI_SECONDS + 1, 60_000)).rejects.toMatchObject({ code: "deadline_passed" });
  expect(await attemptOf(attemptId)).toMatchObject({ status: "submitted", submittedAt: at(MINI_SECONDS) });
  expect((await rowsOf(attemptId))[0]).toMatchObject({ selectedKey: null, isCorrect: false });
});

test("nộp sau hạn được tính là nộp đúng lúc hết giờ", async () => {
  const { attemptId } = await begin();
  const result = await submitMock(db, learner, attemptId, at(MINI_SECONDS + 30));
  expect(result.timeUsedSeconds).toBe(MINI_SECONDS);
});

test("hai thiết bị: giữ lựa chọn mới nhất, không phải lựa chọn tới sau", async () => {
  const { attemptId, save } = await begin();
  await save(1, "B", 100);
  // Chọn ở giây 60 lúc mất mạng, tới máy chủ ở giây 120.
  expect(await save(1, "C", 120, 60_000)).toMatchObject({ selectedKey: "B" });
  // Chọn ở giây 110, tới ở giây 130.
  expect(await save(1, "D", 130, 20_000)).toMatchObject({ selectedKey: "D" });
  // Thời gian chờ vô lý được giới hạn trong lượt làm.
  expect(await save(2, "A", 140, 10 ** 12)).toMatchObject({ selectedKey: "A" });
  expect((await rowsOf(attemptId))[1]!.selectedAt).toEqual(T0);
});

test("đánh dấu, bỏ chọn, và từ chối lựa chọn không tồn tại", async () => {
  const { attemptId, save } = await begin();
  await save(1, "A", 10);
  const marked = await saveMockAnswer(db, learner, attemptId, 1, { marked: true, ageMs: 0 }, at(11));
  expect(marked).toEqual({ saved: true, selectedKey: "A", marked: true });
  expect(await save(1, null, 12)).toEqual({ saved: true, selectedKey: null, marked: true });
  await expect(save(1, "Z", 13)).rejects.toMatchObject({ code: "invalid_input" });
  await expect(save(9, "A", 13)).rejects.toMatchObject({ code: "not_found" });
});

test("mỗi người chỉ có một lượt thi đang làm; lượt quá hạn không chặn lượt mới", async () => {
  const { formId, attemptId } = await begin();
  await expect(startMock(db, learner, formId, at(5))).rejects.toMatchObject({
    code: "attempt_in_progress",
    details: { attemptId },
  });
  await expect(startMock(db, learner, formId, at(MINI_SECONDS + 1))).resolves.toBeDefined();
  expect((await attemptOf(attemptId)).status).toBe("submitted");
});

test("API: không phản hồi nào trước khi nộp làm lộ đáp án", async () => {
  const formId = await publishMiniForm(admin);
  const created = await POST(
    new Request("http://localhost", { method: "POST", body: JSON.stringify({ mode: "mock", formId }) }),
  );
  expect(created.status).toBe(201);
  const { attemptId: id } = await created.clone().json();
  const get = () => GET(new Request("http://localhost"), { params: Promise.resolve({ id }) });
  const put = (body: object) =>
    PUT(new Request("http://localhost", { method: "PUT", body: JSON.stringify(body) }), {
      params: Promise.resolve({ id, position: "1" }),
    });
  const submit = () => SUBMIT(new Request("http://localhost", { method: "POST" }), { params: Promise.resolve({ id }) });

  const saved = await put({ selectedKey: "B", marked: false, ageMs: 0 });
  expect(saved.status).toBe(200);
  for (const response of [created, saved, await get(), await put({ selectedKey: "Z" })]) {
    expect(await response.text()).not.toMatch(/correctKey|isCorrect|explanationVi|hạn chót/);
  }

  request.cookie = LOCAL_ADMIN_ID;
  expect((await submit()).status).toBe(404);
  request.cookie = undefined;
  expect((await submit()).status).toBe(200);
  expect(await (await get()).text()).toMatch(/correctKey/);
});

test("sửa nội dung giữa lúc thi không đổi câu hỏi và cách chấm", async () => {
  const { attemptId, save } = await begin();
  await db.update(itemVersions).set({ status: "superseded" });
  await save(1, "A", 10);
  expect(await submitMock(db, learner, attemptId, at(20))).toMatchObject({ correct: 1, total: 4 });
});

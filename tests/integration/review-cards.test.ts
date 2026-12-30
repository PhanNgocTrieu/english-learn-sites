import { eq } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { DELETE } from "@/app/api/review/[cardId]/route";
import { POST as CHECK } from "@/app/api/review/[cardId]/check/route";
import { POST as RATE } from "@/app/api/review/[cardId]/rate/route";
import { GET as NEXT } from "@/app/api/review/next/route";
import { POST as SAVE_WORD } from "@/app/api/review/vocab/route";
import { reviewCards, reviewLogs, type User } from "@/db/schema";
import { LOCAL_ADMIN_ID } from "@/lib/local-users";
import { saveMockAnswer, settleExpired, startMock, submitMock } from "@/modules/attempts/mock";
import { confirmAnswer, startPractice } from "@/modules/attempts/practice";
import { getAttempt } from "@/modules/attempts/view";
import { withdrawItem } from "@/modules/content/editing";
import { countDue, deleteCard, getNextCard, listCards, rateCard, saveWord } from "@/modules/review/cards";
import { clozeItem, sentenceItem } from "../content-factory";
import { partId, publishItems, setUpToeic } from "./content-helpers";
import { publishMiniForm } from "./mini-exam";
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
const DAY = 86_400;
const at = (seconds: number) => new Date(T0.getTime() + seconds * 1000);
const word = { term: "submit", meaningVi: "nộp", context: "Please submit the form." };

beforeEach(async () => {
  request.cookie = undefined;
  vi.stubEnv("LOCAL_USERS", "true");
  ({ admin, learner } = await setUpToeic());
});

/** Luyện một câu và trả lời bằng `key`. Đáp án đúng luôn là A. */
async function answer(key: string, now = T0) {
  const { attemptId } = await startPractice(
    db,
    learner,
    { partId: await partId("5"), count: 5, replaceExisting: true },
    now,
  );
  await confirmAnswer(db, learner, attemptId, 1, key, now);
  return attemptId;
}

const cards = () => db.select().from(reviewCards);
const logs = () => db.select().from(reviewLogs);

test("câu sai vào danh sách và đến hạn sau 1 ngày, câu đúng thì không", async () => {
  await publishItems(admin, [sentenceItem(1)]);
  await answer("A");
  expect(await cards()).toEqual([]);
  await answer("B");
  expect(await cards()).toMatchObject([{ kind: "question", dueAt: at(DAY) }]);
  expect((await getNextCard(db, learner, at(DAY - 1))).card).toBeNull();
  expect(await countDue(db, learner.id, at(DAY - 1))).toBe(0);
  expect(await getNextCard(db, learner, at(DAY))).toMatchObject({ card: { kind: "question" }, remaining: 1 });
});

test("sai lại cùng một câu thì không có mục trùng và ghi một lần Quên", async () => {
  await publishItems(admin, [sentenceItem(1)]);
  await answer("B");
  await answer("C", at(10));
  expect(await cards()).toHaveLength(1);
  expect(await logs()).toMatchObject([{ rating: "again", reviewedAt: at(10) }]);
  // Vừa đọc giải thích xong nên vẫn hoãn 1 ngày.
  expect((await cards())[0]!.dueAt).toEqual(at(10 + DAY));
});

test("gửi lại cùng một câu trả lời thì không ghi thêm", async () => {
  await publishItems(admin, [sentenceItem(1)]);
  const attemptId = await answer("B");
  await confirmAnswer(db, learner, attemptId, 1, "B", at(5));
  expect(await cards()).toHaveLength(1);
  expect(await logs()).toEqual([]);
});

test("thi thử: chỉ câu trả lời sai vào danh sách, câu trống thì không", async () => {
  const formId = await publishMiniForm(admin);
  const { attemptId } = await startMock(db, learner, formId, T0);
  await saveMockAnswer(db, learner, attemptId, 1, { selectedKey: "A", ageMs: 0 }, at(1));
  await saveMockAnswer(db, learner, attemptId, 2, { selectedKey: "B", ageMs: 0 }, at(2));
  expect(await cards()).toEqual([]);
  await submitMock(db, learner, attemptId, at(3));
  await submitMock(db, learner, attemptId, at(4));
  expect(await cards()).toHaveLength(1);
  expect(await logs()).toEqual([]);
});

test("bài thi hết giờ cũng đưa câu sai vào danh sách, tính từ lúc hết giờ", async () => {
  const formId = await publishMiniForm(admin);
  const { attemptId } = await startMock(db, learner, formId, T0);
  await saveMockAnswer(db, learner, attemptId, 1, { selectedKey: "D", ageMs: 0 }, at(1));
  await settleExpired(db, learner.id, at(5 * DAY));
  expect(await cards()).toMatchObject([{ dueAt: at(600 + DAY) }]);
});

test("mục bị gỡ thì ẩn khỏi danh sách và không ôn được", async () => {
  const [item] = await publishItems(admin, [sentenceItem(1)]);
  await answer("B");
  const [card] = await cards();
  await withdrawItem(db, admin, item!.itemId);
  expect((await getNextCard(db, learner, at(DAY))).card).toBeNull();
  expect(await countDue(db, learner.id, at(DAY))).toBe(0);
  expect(await listCards(db, learner)).toEqual([]);
  await expect(
    rateCard(db, learner, card!.id, { rating: "good", selectedKey: "A", expectedDueAt: card!.dueAt }, at(DAY)),
  ).rejects.toMatchObject({ code: "not_found" });
});

test("trả lời sai khi ôn luôn là Quên, dù chọn Dễ", async () => {
  await publishItems(admin, [sentenceItem(1)]);
  await answer("B");
  const [card] = await cards();
  const rate = (selectedKey?: string) =>
    rateCard(db, learner, card!.id, { rating: "easy", selectedKey, expectedDueAt: card!.dueAt }, at(DAY));
  await expect(rate()).rejects.toMatchObject({ code: "invalid_input" });
  await rate("C");
  expect(await logs()).toMatchObject([{ rating: "again" }]);
});

test("đánh giá hai lần cùng lúc chỉ ghi một lần", async () => {
  await saveWord(db, learner, word, T0);
  const [card] = await cards();
  const rate = () => rateCard(db, learner, card!.id, { rating: "good", expectedDueAt: card!.dueAt }, at(DAY));
  const [first, second] = await Promise.all([rate(), rate()]);
  expect(first).toEqual(second);
  expect(first.dueAt.getTime()).toBeGreaterThan(at(DAY).getTime());
  expect(await logs()).toHaveLength(1);
});

test("từ trùng, chỉ khác chữ hoa và khoảng trắng, không tạo mục mới", async () => {
  expect(await saveWord(db, learner, { ...word, term: "carry out" }, T0)).toEqual({ created: true });
  expect(await saveWord(db, learner, { ...word, term: "  Carry   OUT " }, T0)).toEqual({ created: false });
  expect(await saveWord(db, admin, { ...word, term: "carry out" }, T0)).toEqual({ created: true });
  expect(await listCards(db, learner)).toMatchObject([{ kind: "vocab", term: "carry out" }]);
});

test("mục đến hạn trước được ôn trước; xóa rồi thì không còn", async () => {
  await saveWord(db, learner, { ...word, term: "second" }, at(60));
  await saveWord(db, learner, { ...word, term: "first" }, T0);
  const { card, remaining } = await getNextCard(db, learner, at(2 * DAY));
  expect(card).toMatchObject({ kind: "vocab", term: "first" });
  expect(remaining).toBe(2);
  await deleteCard(db, learner, card!.id);
  expect((await getNextCard(db, learner, at(2 * DAY))).card).toMatchObject({ term: "second" });
});

test("gợi ý nghĩa của từ chỉ có khi mọi câu của mục đã có kết quả", async () => {
  await publishItems(admin, [clozeItem(1, 2, { glossary: [{ term: "sentence", meaningVi: "câu" }] })]);
  const { attemptId } = await startPractice(db, learner, { partId: await partId("6"), count: 5, replaceExisting: false });
  expect((await getAttempt(db, learner, attemptId)).items[0]!.glossary).toEqual([]);
  expect((await confirmAnswer(db, learner, attemptId, 1, "A")).glossary).toEqual([]);
  expect((await confirmAnswer(db, learner, attemptId, 2, "A")).glossary).toHaveLength(1);
  expect((await getAttempt(db, learner, attemptId)).items[0]!.glossary).toHaveLength(1);
});

test("API: không lộ đáp án trước khi trả lời, chấm, đánh giá, lưu từ và xóa", async () => {
  await publishItems(admin, [sentenceItem(1)]);
  await answer("B");
  await db.update(reviewCards).set({ dueAt: at(-10 * 365 * DAY) });
  const response = await NEXT();
  const text = await response.text();
  expect(text).not.toMatch(/correctKey|explanationVi|By” chỉ/);
  const { card } = JSON.parse(text);

  const params = { params: Promise.resolve({ cardId: card.id as string }) };
  const post = (body: unknown) => new Request("http://test", { method: "POST", body: JSON.stringify(body) });
  expect(await (await CHECK(post({ selectedKey: "B" }), params)).json()).toMatchObject({ isCorrect: false, correctKey: "A" });
  const body = { rating: "good", selectedKey: "A", expectedDueAt: card.dueAt };
  expect(await (await RATE(post(body), params)).json()).toEqual({ dueAt: expect.any(String) });
  expect((await RATE(post({ ...body, rating: "maybe" }), params)).status).toBe(400);

  expect((await SAVE_WORD(post(word))).status).toBe(201);
  expect((await SAVE_WORD(post(word))).status).toBe(200);
  expect((await SAVE_WORD(post({ ...word, term: "  " }))).status).toBe(400);

  request.cookie = LOCAL_ADMIN_ID;
  expect((await CHECK(post({ selectedKey: "A" }), params)).status).toBe(404);
  expect((await RATE(post(body), params)).status).toBe(404);
  expect((await DELETE(post({}), params)).status).toBe(404);
  request.cookie = undefined;
  expect((await DELETE(post({}), params)).status).toBe(204);
  expect(await db.select().from(reviewCards).where(eq(reviewCards.id, card.id))).toEqual([]);
});

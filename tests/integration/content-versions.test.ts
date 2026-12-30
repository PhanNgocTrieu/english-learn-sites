import { eq } from "drizzle-orm";
import { beforeEach, expect, test } from "vitest";
import { itemVersions, questions, type User } from "@/db/schema";
import { confirmAnswer, startPractice } from "@/modules/attempts/practice";
import { getAttempt } from "@/modules/attempts/view";
import { createItem, saveContent, withdrawItem } from "@/modules/content/editing";
import { approveVersion, publishVersion } from "@/modules/content/publishing";
import { getItemForAdmin, listPublishedItems } from "@/modules/content/queries";
import { parseImportItem, type ItemContent } from "@/modules/content/validation";
import { clozeItem, question, sentenceItem, source } from "../content-factory";
import { partId, publishItems, setUpToeic } from "./content-helpers";
import { db } from "./setup";

let admin: User;
let learner: User;

beforeEach(async () => {
  ({ admin, learner } = await setUpToeic());
});

function content(input: unknown): ItemContent {
  const parsed = parseImportItem(input);
  if (!parsed.success) throw new Error(JSON.stringify(parsed.issues));
  return parsed.item.content;
}

const versionsOf = (itemId: string) =>
  db.select().from(itemVersions).where(eq(itemVersions.itemId, itemId)).orderBy(itemVersions.version);
const statuses = async (itemId: string) => (await versionsOf(itemId)).map(({ status }) => status);
const publishedStems = async () =>
  (await listPublishedItems(db, await partId("5"))).map(({ content }) => content.questions[0]!.stem);

test("soạn mục mới thành bản nháp; mục sai cấu trúc bị từ chối", async () => {
  const part = await partId("5");
  const itemId = await createItem(db, admin, part, content(sentenceItem(1)));
  expect(await statuses(itemId)).toEqual(["draft"]);
  expect((await getItemForAdmin(db, itemId))!.content.questions[0]).toMatchObject({ correctKey: "A" });

  const broken = content(sentenceItem(2, { questions: [question(2, { answer: "E" })] }));
  await expect(createItem(db, admin, part, broken)).rejects.toMatchObject({
    issues: [{ path: ["questions", 0, "answer"] }],
  });
});

test("sửa bản nháp thì ghi đè, không tạo phiên bản mới", async () => {
  const itemId = await createItem(db, admin, await partId("5"), content(sentenceItem(1)));
  const [draft] = await versionsOf(itemId);
  await saveContent(db, admin, itemId, draft!.id, content(sentenceItem(2, { source: source({ name: "Nguồn mới" }) })));
  const after = await versionsOf(itemId);
  expect(after).toHaveLength(1);
  expect(after[0]).toMatchObject({ id: draft!.id, sourceName: "Nguồn mới" });
  expect(after[0]!.fingerprint).not.toBe(draft!.fingerprint);
});

test("sửa bản đã xuất bản: bản cũ vẫn hiển thị tới khi bản mới được xuất bản", async () => {
  const [item] = await publishItems(admin, [sentenceItem(1)]);
  const before = await publishedStems();
  const { attemptId } = await startPractice(db, learner, { partId: await partId("5"), count: 5, replaceExisting: false });
  await confirmAnswer(db, learner, attemptId, 1, "A");
  const history = (await getAttempt(db, learner, attemptId)).items;

  const changed = content(sentenceItem(2, { questions: [question(2, { answer: "B" })] }));
  const versionId = await saveContent(db, admin, item!.itemId, item!.versionId, changed);
  expect(await statuses(item!.itemId)).toEqual(["published", "draft"]);
  expect(await publishedStems()).toEqual(before);

  await approveVersion(db, versionId, admin);
  await publishVersion(db, versionId, admin);
  expect(await statuses(item!.itemId)).toEqual(["superseded", "published"]);
  expect(await publishedStems()).toEqual([changed.questions[0]!.stem]);
  expect((await getAttempt(db, learner, attemptId)).items).toEqual(history);
  expect(await db.$count(questions)).toBe(1);
});

test("tối đa một bản đang soạn, và không ghi đè thay đổi của người khác", async () => {
  const [item] = await publishItems(admin, [sentenceItem(1)]);
  const save = (n: number, base: string) => saveContent(db, admin, item!.itemId, base, content(sentenceItem(n)));
  const results = await Promise.allSettled([save(2, item!.versionId), save(3, item!.versionId)]);
  expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await statuses(item!.itemId)).toEqual(["published", "draft"]);
});

test("bản đã duyệt phải đưa về nháp trước khi sửa", async () => {
  const itemId = await createItem(db, admin, await partId("5"), content(sentenceItem(1)));
  const [draft] = await versionsOf(itemId);
  await approveVersion(db, draft!.id, admin);
  await expect(saveContent(db, admin, itemId, draft!.id, content(sentenceItem(2)))).rejects.toThrow(/bản nháp/);
});

test("thêm và bớt câu ở cuối giữ nguyên ID của các câu còn lại", async () => {
  const [item] = await publishItems(admin, [clozeItem(1, 3)]);
  const ids = async () => (await db.select().from(questions).orderBy(questions.position)).map(({ id }) => id);
  const before = await ids();
  const versionId = await saveContent(db, admin, item!.itemId, item!.versionId, content(clozeItem(1, 4)));
  expect((await ids()).slice(0, 3)).toEqual(before);
  await saveContent(db, admin, item!.itemId, versionId, content(clozeItem(1, 2)));
  expect((await getItemForAdmin(db, item!.itemId))!.content.questions).toHaveLength(2);
});

test("gỡ mục: không vào lượt mới, lượt cũ vẫn xem được, có thể sửa để xuất bản lại", async () => {
  const [item] = await publishItems(admin, [sentenceItem(1)]);
  const part = await partId("5");
  const { attemptId } = await startPractice(db, learner, { partId: part, count: 5, replaceExisting: false });
  await confirmAnswer(db, learner, attemptId, 1, "B");

  await withdrawItem(db, admin, item!.itemId);
  expect(await statuses(item!.itemId)).toEqual(["withdrawn"]);
  await expect(startPractice(db, learner, { partId: part, count: 5, replaceExisting: false })).rejects.toMatchObject({
    code: "not_enough_content",
  });
  expect((await getAttempt(db, learner, attemptId)).items[0]!.questions[0]).toMatchObject({ correctKey: "A" });
  await expect(withdrawItem(db, admin, item!.itemId)).rejects.toThrow();

  const versionId = await saveContent(db, admin, item!.itemId, item!.versionId, content(sentenceItem(1)));
  await approveVersion(db, versionId, admin);
  await publishVersion(db, versionId, admin);
  expect(await publishedStems()).toHaveLength(1);
});

test("người học không soạn, sửa hay gỡ được", async () => {
  const [item] = await publishItems(admin, [sentenceItem(1)]);
  const forbidden = { code: "forbidden" };
  await expect(createItem(db, learner, await partId("5"), content(sentenceItem(2)))).rejects.toMatchObject(forbidden);
  await expect(saveContent(db, learner, item!.itemId, item!.versionId, content(sentenceItem(2)))).rejects.toMatchObject(forbidden);
  await expect(withdrawItem(db, learner, item!.itemId)).rejects.toMatchObject(forbidden);
});

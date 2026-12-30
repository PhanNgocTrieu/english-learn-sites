import { eq } from "drizzle-orm";
import { beforeEach, expect, test } from "vitest";
import { itemVersions, user, type User } from "@/db/schema";
import { approveVersion, publishVersion, returnToDraft } from "@/modules/content/publishing";
import { findNextDraft, listPublishedItems } from "@/modules/content/queries";
import { question, readingItem, sentenceItem, source } from "../content-factory";
import { importOne, partId, setUpToeic } from "./content-helpers";
import { db } from "./setup";

let admin: User;
let learner: User;

beforeEach(async () => {
  ({ admin, learner } = await setUpToeic());
});

const version = async (id: string) => (await db.select().from(itemVersions).where(eq(itemVersions.id, id)))[0]!;

test("nháp → duyệt → xuất bản, lưu người và thời điểm duyệt", async () => {
  const { itemId, versionId } = await importOne(readingItem(1, 3, 2));
  const part = await partId("7");
  expect(await listPublishedItems(db, part)).toEqual([]);

  const now = new Date("2027-01-02T03:04:05Z");
  await approveVersion(db, versionId, admin, now);
  expect(await version(versionId)).toMatchObject({ status: "approved", reviewedBy: admin.id, reviewedAt: now });
  expect(await listPublishedItems(db, part)).toEqual([]);

  await publishVersion(db, versionId, admin, now);
  expect(await version(versionId)).toMatchObject({ status: "published", publishedAt: now });
  const published = await listPublishedItems(db, part);
  expect(published).toHaveLength(1);
  expect(published[0]).toMatchObject({ itemId, versionId });
  expect(published[0]!.content.passages).toHaveLength(2);
  expect(published[0]!.content.questions.map(({ stem }) => stem)).toEqual([
    "Employees must submit report 1000 ______ Friday.",
    "Employees must submit report 1001 ______ Friday.",
    "Employees must submit report 1002 ______ Friday.",
  ]);
});

test("thiếu giải thích, nguồn hoặc giấy phép thì bị từ chối và nêu đủ phần thiếu", async () => {
  const { versionId } = await importOne(
    sentenceItem(1, {
      questions: [question(1, { explanationVi: "" })],
      source: source({ name: null, license: "  " }),
    }),
  );
  await expect(approveVersion(db, versionId, admin)).rejects.toMatchObject({
    issues: [{ path: ["questions", 0, "explanationVi"] }, { path: ["source", "name"] }, { path: ["source", "license"] }],
  });
  expect(await version(versionId)).toMatchObject({ status: "draft", reviewedBy: null });
});

test("người học không duyệt hay xuất bản được", async () => {
  const { versionId } = await importOne(sentenceItem(1));
  await expect(approveVersion(db, versionId, learner)).rejects.toMatchObject({ code: "forbidden" });
  await approveVersion(db, versionId, admin);
  await expect(publishVersion(db, versionId, learner)).rejects.toMatchObject({ code: "forbidden" });
  await expect(returnToDraft(db, versionId, learner)).rejects.toMatchObject({ code: "forbidden" });
  expect((await version(versionId)).status).toBe("approved");
});

test("chuyển trạng thái sai thứ tự bị từ chối", async () => {
  const { versionId } = await importOne(sentenceItem(1));
  await expect(publishVersion(db, versionId, admin)).rejects.toThrow(/chưa được duyệt/);
  await expect(returnToDraft(db, versionId, admin)).rejects.toThrow();
  await approveVersion(db, versionId, admin);
  await expect(approveVersion(db, versionId, admin)).rejects.toThrow();
  await publishVersion(db, versionId, admin);
  await expect(publishVersion(db, versionId, admin)).rejects.toThrow();
  await expect(returnToDraft(db, versionId, admin)).rejects.toThrow();
  expect((await version(versionId)).status).toBe("published");
});

test("đưa về nháp xóa thông tin duyệt", async () => {
  const { versionId } = await importOne(sentenceItem(1));
  await approveVersion(db, versionId, admin);
  await returnToDraft(db, versionId, admin);
  expect(await version(versionId)).toMatchObject({ status: "draft", reviewedBy: null, reviewedAt: null });
});

test("database chặn việc ghi thẳng trạng thái khi thiếu người duyệt, nguồn hoặc giấy phép", async () => {
  const { versionId } = await importOne(sentenceItem(1));
  const write = (values: Partial<typeof itemVersions.$inferInsert>) =>
    db.update(itemVersions).set(values).where(eq(itemVersions.id, versionId));
  const reviewed = { reviewedBy: admin.id, reviewedAt: new Date(), publishedAt: new Date() };

  await expect(write({ status: "published", publishedAt: new Date() })).rejects.toThrow();
  await expect(write({ status: "approved", ...reviewed, license: " " })).rejects.toThrow();
  await expect(write({ status: "approved", ...reviewed, sourceName: null })).rejects.toThrow();
  await expect(write({ status: "approved", ...reviewed, attributionRequired: true })).rejects.toThrow();
  await expect(write({ status: "published", ...reviewed })).resolves.toBeDefined();
  await expect(db.delete(user).where(eq(user.id, admin.id))).rejects.toThrow();
});

test("đi lần lượt qua các bản nháp, bỏ qua mục đã duyệt và quay vòng ở cuối", async () => {
  const items = [await importOne(sentenceItem(1)), await importOne(sentenceItem(2)), await importOne(sentenceItem(3))];
  const [first, second, third] = items.map(({ itemId }) => itemId);
  expect(await findNextDraft(db, first!)).toBe(second);
  expect(await findNextDraft(db, third!)).toBe(first);

  await approveVersion(db, items[1]!.versionId, admin);
  expect(await findNextDraft(db, first!)).toBe(third);
  expect(await findNextDraft(db, second!)).toBe(third);

  await approveVersion(db, items[2]!.versionId, admin);
  expect(await findNextDraft(db, first!)).toBeNull();
});

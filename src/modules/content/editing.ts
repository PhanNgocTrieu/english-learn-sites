import { and, asc, desc, eq } from "drizzle-orm";
import type { Database, DbExecutor } from "../../db/client";
import { contentItems, examParts, itemVersions, questions, questionVersions, type User } from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { assertAdmin, ContentError } from "./publishing";
import { insertQuestionVersions, versionColumns } from "./storage";
import { findStructureErrors, type ItemContent, type PartRules } from "./validation";

function assertStructure(content: ItemContent, part: PartRules) {
  const issues = findStructureErrors(content, part);
  if (issues.length > 0) throw new ContentError("Chưa lưu được vì nội dung có lỗi.", issues);
}

/** Câu hỏi được nhận diện theo thứ tự: sửa nội dung không đổi ID, câu mới được thêm ở cuối. */
async function writeQuestions(tx: DbExecutor, itemId: string, itemVersionId: string, content: ItemContent) {
  const existing = await tx
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.itemId, itemId))
    .orderBy(asc(questions.position));
  const missing = content.questions.slice(existing.length).map((_, index) => ({
    itemId,
    position: existing.length + index,
  }));
  const added = missing.length > 0 ? await tx.insert(questions).values(missing).returning({ id: questions.id }) : [];
  const ids = [...existing, ...added];
  await insertQuestionVersions(
    tx,
    content.questions.map((question, index) => ({ questionId: ids[index]!.id, itemVersionId, question })),
  );
}

export async function createItem(db: Database, actor: User, partId: string, content: ItemContent): Promise<string> {
  assertAdmin(actor);
  return db.transaction(async (tx) => {
    const [part] = await tx.select().from(examParts).where(eq(examParts.id, partId));
    if (!part) throw new ApiError("not_found");
    assertStructure(content, part);
    const [item] = await tx.insert(contentItems).values({ partId }).returning({ id: contentItems.id });
    const [version] = await tx
      .insert(itemVersions)
      .values({ itemId: item!.id, version: 1, ...versionColumns(content) })
      .returning({ id: itemVersions.id });
    await writeQuestions(tx, item!.id, version!.id, content);
    return item!.id;
  });
}

/**
 * Lưu nội dung đã sửa. Bản nháp được ghi đè; bản đã xuất bản hoặc đã gỡ thì tạo bản nháp mới.
 * `baseVersionId` là phiên bản người sửa đã mở, để không ghi đè thay đổi mới hơn.
 */
export async function saveContent(
  db: Database,
  actor: User,
  itemId: string,
  baseVersionId: string,
  content: ItemContent,
): Promise<string> {
  assertAdmin(actor);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ part: examParts })
      .from(contentItems)
      .innerJoin(examParts, eq(examParts.id, contentItems.partId))
      .where(eq(contentItems.id, itemId))
      .for("update", { of: contentItems });
    if (!row) throw new ApiError("not_found");
    assertStructure(content, row.part);

    const [latest] = await tx
      .select()
      .from(itemVersions)
      .where(eq(itemVersions.itemId, itemId))
      .orderBy(desc(itemVersions.version))
      .limit(1);
    if (latest!.id !== baseVersionId) {
      throw new ContentError("Mục này đã được sửa ở nơi khác. Hãy tải lại trang rồi sửa tiếp.");
    }
    if (latest!.status === "approved") throw new ContentError("Hãy đưa bản đã duyệt về bản nháp trước khi sửa.");

    if (latest!.status === "draft") {
      await tx.update(itemVersions).set(versionColumns(content)).where(eq(itemVersions.id, latest!.id));
      await tx.delete(questionVersions).where(eq(questionVersions.itemVersionId, latest!.id));
      await writeQuestions(tx, itemId, latest!.id, content);
      return latest!.id;
    }
    const [version] = await tx
      .insert(itemVersions)
      .values({ itemId, version: latest!.version + 1, ...versionColumns(content) })
      .returning({ id: itemVersions.id });
    await writeQuestions(tx, itemId, version!.id, content);
    return version!.id;
  });
}

/** Gỡ cả mục khỏi các lượt mới. Lịch sử làm bài vẫn trỏ tới phiên bản cũ. */
export async function withdrawItem(db: Database, actor: User, itemId: string): Promise<void> {
  assertAdmin(actor);
  const withdrawn = await db
    .update(itemVersions)
    .set({ status: "withdrawn" })
    .where(and(eq(itemVersions.itemId, itemId), eq(itemVersions.status, "published")))
    .returning({ id: itemVersions.id });
  if (withdrawn.length === 0) throw new ContentError("Mục này không có bản nào đang xuất bản.");
}

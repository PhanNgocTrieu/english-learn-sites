import { and, eq } from "drizzle-orm";
import type { Database, DbExecutor } from "../../db/client";
import { contentItems, examParts, itemVersions, type User } from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { getVersionContent } from "./queries";
import { findMissingForApproval, findStructureErrors, type Issue } from "./validation";

/** Thao tác không hợp lệ với trạng thái hoặc nội dung hiện tại; thông báo hiển thị được cho quản trị viên. */
export class ContentError extends Error {
  constructor(
    message: string,
    readonly issues: Issue[] = [],
  ) {
    super(message);
    this.name = "ContentError";
  }
}

export function assertAdmin(actor: User) {
  if (actor.role !== "admin") throw new ApiError("forbidden");
}

/** Khóa mục để hai thao tác cùng lúc chạy lần lượt. */
async function lockVersion(tx: DbExecutor, versionId: string) {
  const [row] = await tx
    .select({ version: itemVersions, part: examParts })
    .from(itemVersions)
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(examParts, eq(examParts.id, contentItems.partId))
    .where(eq(itemVersions.id, versionId))
    .for("update", { of: contentItems });
  if (!row) throw new ApiError("not_found");
  // Đọc lại sau khi có khóa: thao tác chạy trước có thể vừa đổi trạng thái.
  const [version] = await tx.select().from(itemVersions).where(eq(itemVersions.id, versionId));
  return { version: version!, part: row.part };
}

export async function approveVersion(db: Database, versionId: string, reviewer: User, now = new Date()) {
  assertAdmin(reviewer);
  await db.transaction(async (tx) => {
    const { version, part } = await lockVersion(tx, versionId);
    if (version.status !== "draft") throw new ContentError("Chỉ duyệt được bản nháp.");
    const content = await getVersionContent(tx, version);
    const issues = [...findStructureErrors(content, part), ...findMissingForApproval(content)];
    if (issues.length > 0) throw new ContentError("Chưa duyệt được vì còn thiếu thông tin.", issues);
    await tx
      .update(itemVersions)
      .set({ status: "approved", reviewedBy: reviewer.id, reviewedAt: now })
      .where(eq(itemVersions.id, versionId));
  });
}

export async function returnToDraft(db: Database, versionId: string, actor: User) {
  assertAdmin(actor);
  await db.transaction(async (tx) => {
    const { version } = await lockVersion(tx, versionId);
    if (version.status !== "approved") throw new ContentError("Chỉ đưa về nháp được bản đã duyệt và chưa xuất bản.");
    await tx
      .update(itemVersions)
      .set({ status: "draft", reviewedBy: null, reviewedAt: null })
      .where(eq(itemVersions.id, versionId));
  });
}

export async function publishVersion(db: Database, versionId: string, actor: User, now = new Date()) {
  assertAdmin(actor);
  await db.transaction(async (tx) => {
    const { version } = await lockVersion(tx, versionId);
    if (version.status === "published") throw new ContentError("Bản này đã được xuất bản.");
    if (version.status !== "approved") throw new ContentError("Bản này chưa được duyệt nên không xuất bản được.");
    await tx
      .update(itemVersions)
      .set({ status: "superseded" })
      .where(and(eq(itemVersions.itemId, version.itemId), eq(itemVersions.status, "published")));
    await tx.update(itemVersions).set({ status: "published", publishedAt: now }).where(eq(itemVersions.id, versionId));
  });
}

import { and, asc, desc, eq, inArray, ne, or } from "drizzle-orm";
import type { DbExecutor } from "../../db/client";
import {
  contentItems,
  examParts,
  exams,
  itemVersions,
  questions,
  questionVersions,
  user,
  type VersionStatus,
} from "../../db/schema";
import type { ItemContent } from "./validation";

type VersionRow = typeof itemVersions.$inferSelect;

/** Ghép nội dung đầy đủ cho các phiên bản, câu hỏi theo đúng thứ tự. */
async function withContent(db: DbExecutor, versions: VersionRow[]): Promise<Map<string, ItemContent>> {
  if (versions.length === 0) return new Map();
  const rows = await db
    .select({
      versionId: questionVersions.itemVersionId,
      stem: questionVersions.stem,
      choices: questionVersions.choices,
      correctKey: questionVersions.correctKey,
      explanationVi: questionVersions.explanationVi,
    })
    .from(questionVersions)
    .innerJoin(questions, eq(questions.id, questionVersions.questionId))
    .where(inArray(questionVersions.itemVersionId, versions.map(({ id }) => id)))
    .orderBy(asc(questions.position));
  const byVersion = Map.groupBy(rows, ({ versionId }) => versionId);

  return new Map(
    versions.map((version) => [
      version.id,
      {
        passages: version.passages,
        glossary: version.glossary,
        questions: (byVersion.get(version.id) ?? []).map(({ stem, choices, correctKey, explanationVi }) => ({
          stem,
          choices,
          correctKey,
          explanationVi,
        })),
        source: {
          origin: version.origin,
          name: version.sourceName,
          url: version.sourceUrl,
          license: version.license,
          attributionRequired: version.attributionRequired,
          attributionText: version.attributionText,
        },
      },
    ]),
  );
}

export async function getVersionContent(db: DbExecutor, version: VersionRow): Promise<ItemContent> {
  return (await withContent(db, [version])).get(version.id)!;
}

/** Nội dung người học được thấy: chỉ các phiên bản đang xuất bản. */
export async function listPublishedItems(db: DbExecutor, partId: string) {
  const versions = await db
    .select({ version: itemVersions })
    .from(itemVersions)
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .where(and(eq(contentItems.partId, partId), eq(itemVersions.status, "published")))
    .orderBy(asc(contentItems.createdAt), asc(contentItems.id));
  const contents = await withContent(db, versions.map(({ version }) => version));
  return versions.map(({ version }) => ({
    itemId: version.itemId,
    versionId: version.id,
    content: contents.get(version.id)!,
  }));
}

export type AdminFilter = { partId?: string; status?: VersionStatus };

/** Danh sách cho quản trị viên, bỏ các phiên bản đã được thay. */
export async function listVersionsForAdmin(db: DbExecutor, filter: AdminFilter) {
  const rows = await db
    .select({ version: itemVersions, externalId: contentItems.externalId, partName: examParts.name })
    .from(itemVersions)
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(examParts, eq(examParts.id, contentItems.partId))
    .where(
      and(
        filter.partId ? eq(contentItems.partId, filter.partId) : undefined,
        filter.status ? eq(itemVersions.status, filter.status) : ne(itemVersions.status, "superseded"),
      ),
    )
    .orderBy(asc(examParts.position), asc(contentItems.externalId), asc(contentItems.createdAt));
  const contents = await withContent(db, rows.map(({ version }) => version));
  return rows.map(({ version, ...row }) => ({ ...row, version, content: contents.get(version.id)! }));
}

export async function listParts(db: DbExecutor) {
  return db
    .select({
      id: examParts.id,
      code: examParts.code,
      name: examParts.name,
      format: examParts.format,
      choiceCount: examParts.choiceCount,
      examName: exams.name,
    })
    .from(examParts)
    .innerJoin(exams, and(eq(exams.id, examParts.examId), eq(exams.enabled, true)))
    .orderBy(asc(exams.name), asc(examParts.position));
}

/** Phiên bản mới nhất của một mục, cho trang xem trước và duyệt. */
export async function getItemForAdmin(db: DbExecutor, itemId: string) {
  const [row] = await db
    .select({
      version: itemVersions,
      externalId: contentItems.externalId,
      part: examParts,
      reviewerName: user.name,
    })
    .from(itemVersions)
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(examParts, eq(examParts.id, contentItems.partId))
    .leftJoin(user, eq(user.id, itemVersions.reviewedBy))
    .where(eq(itemVersions.itemId, itemId))
    .orderBy(desc(itemVersions.version))
    .limit(1);
  if (!row) return null;
  const [published] = await db
    .select({ version: itemVersions.version })
    .from(itemVersions)
    .where(and(eq(itemVersions.itemId, itemId), eq(itemVersions.status, "published")));
  return {
    ...row,
    content: await getVersionContent(db, row.version),
    /** Số phiên bản mà người học đang thấy, nếu có. */
    publishedVersion: published?.version ?? null,
  };
}

/** Bản nháp đứng sau mục đang xem, theo thứ tự của danh sách; hết thì quay lại đầu. */
export async function findNextDraft(db: DbExecutor, currentItemId: string): Promise<string | null> {
  const rows = await db
    .selectDistinct({
      itemId: contentItems.id,
      position: examParts.position,
      externalId: contentItems.externalId,
      createdAt: contentItems.createdAt,
    })
    .from(itemVersions)
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(examParts, eq(examParts.id, contentItems.partId))
    .where(or(eq(itemVersions.status, "draft"), eq(contentItems.id, currentItemId)))
    .orderBy(asc(examParts.position), asc(contentItems.externalId), asc(contentItems.createdAt));
  const ids = rows.map(({ itemId }) => itemId);
  const current = ids.indexOf(currentItemId);
  return [...ids.slice(current + 1), ...ids.slice(0, Math.max(current, 0))][0] ?? null;
}

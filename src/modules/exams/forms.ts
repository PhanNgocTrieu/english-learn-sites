import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import type { Database, DbExecutor } from "../../db/client";
import {
  blueprintParts,
  contentItems,
  examBlueprints,
  examParts,
  exams,
  itemVersions,
  questionVersions,
  testFormItems,
  testForms,
  type User,
} from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import { assertAdmin, ContentError } from "../content/publishing";
import { assembleItems } from "./assembly";

/** Các mục đang xuất bản, kèm số câu và có nhiều bài đọc hay không. */
function publishedItems(db: DbExecutor) {
  return db
    .select({
      itemId: contentItems.id,
      partId: contentItems.partId,
      versionId: sql<string>`${itemVersions.id}`.as("published_version_id"),
      createdAt: contentItems.createdAt,
      questionCount: count(questionVersions.id).as("question_count"),
      multiPassage: sql<boolean>`jsonb_array_length(${itemVersions.passages}) > 1`.as("multi_passage"),
    })
    .from(itemVersions)
    .innerJoin(contentItems, eq(contentItems.id, itemVersions.itemId))
    .innerJoin(questionVersions, eq(questionVersions.itemVersionId, itemVersions.id))
    .where(eq(itemVersions.status, "published"))
    .groupBy(contentItems.id, itemVersions.id)
    .as("published");
}

async function getRequirements(db: DbExecutor, blueprintId: string) {
  return db
    .select({
      partId: blueprintParts.partId,
      partName: examParts.name,
      questionCount: blueprintParts.questionCount,
      itemCount: blueprintParts.itemCount,
      multiPassageQuestionCount: blueprintParts.multiPassageQuestionCount,
    })
    .from(blueprintParts)
    .innerJoin(examParts, eq(examParts.id, blueprintParts.partId))
    .where(eq(blueprintParts.blueprintId, blueprintId))
    .orderBy(asc(examParts.position));
}

/** Ghép một đề nháp từ các mục đã xuất bản. Không bao giờ tạo đề thiếu câu. */
export async function createForm(db: Database, actor: User, blueprintId: string): Promise<string> {
  assertAdmin(actor);
  return db.transaction(async (tx) => {
    const [blueprint] = await tx
      .select()
      .from(examBlueprints)
      .where(eq(examBlueprints.id, blueprintId))
      .for("update");
    if (!blueprint) throw new ApiError("not_found");

    const used = tx
      .select({ itemId: testFormItems.itemId, useCount: count().as("use_count") })
      .from(testFormItems)
      .innerJoin(testForms, and(eq(testForms.id, testFormItems.formId), sql`${testForms.status} <> 'withdrawn'`))
      .groupBy(testFormItems.itemId)
      .as("used");
    const published = publishedItems(tx);
    const available = await tx
      .select({
        id: published.itemId,
        partId: published.partId,
        questionCount: published.questionCount,
        multiPassage: published.multiPassage,
        useCount: sql<number>`coalesce(${used.useCount}, 0)`.mapWith(Number),
      })
      .from(published)
      .leftJoin(used, eq(used.itemId, published.itemId))
      .orderBy(asc(published.createdAt), asc(published.itemId));

    const selected: string[] = [];
    const issues = [];
    for (const requirement of await getRequirements(tx, blueprintId)) {
      const candidates = available.filter(({ partId }) => partId === requirement.partId);
      const items = assembleItems(candidates, requirement);
      if (items) {
        selected.push(...items);
        continue;
      }
      const total = candidates.reduce((sum, { questionCount }) => sum + questionCount, 0);
      const multi =
        requirement.multiPassageQuestionCount == null
          ? ""
          : `, trong đó ${requirement.multiPassageQuestionCount} câu có nhiều bài đọc`;
      issues.push({
        path: [],
        message: `${requirement.partName}: cần ${requirement.questionCount} câu${multi}; đã xuất bản và có ${total} câu${
          total >= requirement.questionCount ? ", nhưng không nhóm nào ghép vừa số câu" : ""
        }.`,
      });
    }
    if (issues.length > 0) throw new ContentError("Chưa đủ nội dung để ghép đề.", issues);

    const number = (await tx.$count(testForms, eq(testForms.blueprintId, blueprintId))) + 1;
    const [form] = await tx
      .insert(testForms)
      .values({ blueprintId, title: `${blueprint.name} ${number}` })
      .returning({ id: testForms.id });
    await tx
      .insert(testFormItems)
      .values(selected.map((itemId, position) => ({ formId: form!.id, itemId, position })));
    return form!.id;
  });
}

/** Phiên bản đang xuất bản của từng mục trong đề, theo thứ tự; `null` nếu đề không còn khớp mẫu. */
export async function getReadyVersions(db: DbExecutor, formId: string): Promise<string[] | null> {
  const [form] = await db.select().from(testForms).where(eq(testForms.id, formId));
  if (!form) return null;
  const published = publishedItems(db);
  const rows = await db
    .select({
      versionId: published.versionId,
      partId: published.partId,
      questionCount: published.questionCount,
      multiPassage: published.multiPassage,
    })
    .from(testFormItems)
    .leftJoin(published, eq(published.itemId, testFormItems.itemId))
    .where(eq(testFormItems.formId, formId))
    .orderBy(asc(testFormItems.position));
  if (rows.some(({ versionId }) => versionId === null)) return null;

  const sum = (list: typeof rows) => list.reduce((total, row) => total + (row.questionCount ?? 0), 0);
  const matches = (await getRequirements(db, form.blueprintId)).every((requirement) => {
    const items = rows.filter(({ partId }) => partId === requirement.partId);
    return (
      sum(items) === requirement.questionCount &&
      (requirement.itemCount == null || items.length === requirement.itemCount) &&
      (requirement.multiPassageQuestionCount == null ||
        sum(items.filter(({ multiPassage }) => multiPassage)) === requirement.multiPassageQuestionCount)
    );
  });
  return matches ? rows.map(({ versionId }) => versionId!) : null;
}

export async function publishForm(db: DbExecutor, actor: User, formId: string): Promise<void> {
  assertAdmin(actor);
  if (!(await getReadyVersions(db, formId))) {
    throw new ContentError("Đề có mục đã bị gỡ hoặc không còn đủ câu. Hãy tạo đề mới.");
  }
  await db.update(testForms).set({ status: "published" }).where(eq(testForms.id, formId));
}

export async function withdrawForm(db: DbExecutor, actor: User, formId: string): Promise<void> {
  assertAdmin(actor);
  await db.update(testForms).set({ status: "withdrawn" }).where(eq(testForms.id, formId));
}

function selectForms(db: DbExecutor) {
  return db
    .select({
      id: testForms.id,
      title: testForms.title,
      status: testForms.status,
      createdAt: testForms.createdAt,
      examName: exams.name,
      durationSeconds: examBlueprints.durationSeconds,
      questionCount: sql<number>`(
        select sum(${blueprintParts.questionCount}) from ${blueprintParts}
        where ${blueprintParts.blueprintId} = ${examBlueprints.id}
      )`.mapWith(Number),
    })
    .from(testForms)
    .innerJoin(examBlueprints, eq(examBlueprints.id, testForms.blueprintId))
    .innerJoin(exams, eq(exams.id, examBlueprints.examId));
}

const withReadiness = <T extends { id: string }>(db: DbExecutor, forms: T[]) =>
  Promise.all(forms.map(async (form) => ({ ...form, ready: (await getReadyVersions(db, form.id)) !== null })));

export async function listFormsForLearner(db: DbExecutor) {
  const forms = await selectForms(db)
    .where(and(eq(testForms.status, "published"), eq(exams.enabled, true)))
    .orderBy(asc(testForms.createdAt));
  return withReadiness(db, forms);
}

export async function listFormsForAdmin(db: DbExecutor, actor: User) {
  assertAdmin(actor);
  return withReadiness(db, await selectForms(db).orderBy(desc(testForms.createdAt)));
}

export async function listBlueprints(db: DbExecutor) {
  return db
    .select({
      id: examBlueprints.id,
      name: examBlueprints.name,
      examName: exams.name,
      durationSeconds: examBlueprints.durationSeconds,
    })
    .from(examBlueprints)
    .innerJoin(exams, and(eq(exams.id, examBlueprints.examId), eq(exams.enabled, true)))
    .orderBy(asc(exams.name), desc(examBlueprints.durationSeconds));
}

import { and, eq } from "drizzle-orm";
import { examParts, itemVersions, contentItems, user, type User } from "@/db/schema";
import { importContent } from "@/modules/content/import";
import { approveVersion, publishVersion } from "@/modules/content/publishing";
import { readExamConfigs, syncExam } from "@/modules/exams/config";
import { createLocalUsers, LOCAL_ADMIN_ID, LOCAL_LEARNER_ID } from "@/lib/local-users";
import { importFile } from "../content-factory";
import { db } from "./setup";

export async function setUpToeic(): Promise<{ admin: User; learner: User }> {
  for (const config of await readExamConfigs("config/exams")) await syncExam(db, config);
  await createLocalUsers(db);
  const find = async (id: string) => (await db.select().from(user).where(eq(user.id, id)))[0]!;
  return { admin: await find(LOCAL_ADMIN_ID), learner: await find(LOCAL_LEARNER_ID) };
}

export async function partId(code: string): Promise<string> {
  const [part] = await db
    .select()
    .from(examParts)
    .where(and(eq(examParts.examId, "toeic-reading"), eq(examParts.code, code)));
  return part!.id;
}

/** Nhập một mục và trả về ID của mục và phiên bản nháp. */
export async function importOne(item: { externalId: string }): Promise<{ itemId: string; versionId: string }> {
  const result = await importContent(db, importFile([item]));
  if (result.imported !== 1) throw new Error(JSON.stringify(result.issues));
  const [row] = await db
    .select({ itemId: contentItems.id, versionId: itemVersions.id })
    .from(contentItems)
    .innerJoin(itemVersions, eq(itemVersions.itemId, contentItems.id))
    .where(eq(contentItems.externalId, item.externalId));
  return row!;
}

/** Nhập, duyệt và xuất bản các mục, theo đúng quy trình thật. */
export async function publishItems(admin: User, items: { externalId: string }[]) {
  const published = [];
  for (const item of items) {
    const imported = await importOne(item);
    await approveVersion(db, imported.versionId, admin);
    await publishVersion(db, imported.versionId, admin);
    published.push(imported);
  }
  return published;
}

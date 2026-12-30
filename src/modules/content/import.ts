import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../../db/client";
import { contentItems, examParts, itemVersions, questions, questionVersions } from "../../db/schema";
import { ApiError } from "../../lib/api-error";
import {
  describeIssue,
  findMissingForApproval,
  findStructureErrors,
  fingerprint,
  formatPath,
  parseImportItem,
  type ImportItem,
  type Issue,
} from "./validation";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_IMPORT_ITEMS = 500;

export type ImportIssue = { severity: "error" | "warning"; path: string; externalId: string | null; message: string };
export type ImportResult = { imported: number; failed: number; issues: ImportIssue[] };

const fileSchema = z.strictObject({
  schemaVersion: z.literal(1),
  exam: z.string(),
  items: z
    .array(z.unknown())
    .min(1)
    .max(MAX_IMPORT_ITEMS, `Mỗi file có tối đa ${MAX_IMPORT_ITEMS} mục.`),
});

function parseFile(text: string) {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError("invalid_input", "File không phải JSON hợp lệ.");
  }
  const parsed = fileSchema.safeParse(json, { error: describeIssue });
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    const path = formatPath(issue!.path);
    throw new ApiError("invalid_input", `File không đúng định dạng${path && ` tại "${path}"`}: ${issue!.message}`);
  }
  return parsed.data;
}

function readExternalId(input: unknown): string | null {
  const id = (input as { externalId?: unknown } | null)?.externalId;
  return typeof id === "string" ? id : null;
}

/** Nhập file theo contracts/content-import.md. Mọi mục hợp lệ thành bản nháp, không bao giờ tự được duyệt. */
export async function importContent(db: Database, text: string): Promise<ImportResult> {
  const file = parseFile(text);

  return db.transaction(async (tx) => {
    const parts = new Map(
      (await tx.select().from(examParts).where(eq(examParts.examId, file.exam))).map((part) => [part.code, part]),
    );
    if (parts.size === 0) throw new ApiError("invalid_input", `Không có kỳ thi "${file.exam}".`);

    const issues: ImportIssue[] = [];
    const accepted: (ImportItem & { index: number; partId: string; fingerprint: string })[] = [];
    const report = (severity: ImportIssue["severity"], index: number, externalId: string | null, found: Issue[]) =>
      issues.push(
        ...found.map(({ path, message }) => ({
          severity,
          path: formatPath(["items", index, ...path]),
          externalId,
          message,
        })),
      );

    const givenIds = file.items.map(readExternalId).filter((id) => id !== null);
    const usedIds = new Set(
      givenIds.length === 0
        ? []
        : (
            await tx
              .select({ id: contentItems.externalId })
              .from(contentItems)
              .where(inArray(contentItems.externalId, givenIds))
          ).map(({ id }) => id),
    );

    file.items.forEach((input, index) => {
      const parsed = parseImportItem(input);
      if (!parsed.success) return report("error", index, readExternalId(input), parsed.issues);

      const { item } = parsed;
      const part = parts.get(item.part);
      const errors = part
        ? findStructureErrors(item.content, part)
        : [{ path: ["part"], message: `Không có part "${item.part}" trong kỳ thi này.` }];
      if (item.externalId && usedIds.has(item.externalId)) {
        errors.push({ path: ["externalId"], message: `Mã "${item.externalId}" đã được dùng.` });
      }
      if (!part || errors.length > 0) return report("error", index, item.externalId, errors);

      if (item.externalId) usedIds.add(item.externalId);
      accepted.push({ ...item, index, partId: part.id, fingerprint: fingerprint(item.content) });
    });

    if (accepted.length > 0) {
      const existing = await tx
        .select({ fingerprint: itemVersions.fingerprint })
        .from(itemVersions)
        .where(inArray(itemVersions.fingerprint, accepted.map((item) => item.fingerprint)));
      const seen = new Set(existing.map((row) => row.fingerprint));
      for (const item of accepted) {
        const warnings = findMissingForApproval(item.content);
        if (seen.has(item.fingerprint)) warnings.unshift({ path: [], message: "Nội dung trùng với một mục đã có." });
        seen.add(item.fingerprint);
        report("warning", item.index, item.externalId, warnings);
      }

      const rows = accepted.map((item) => ({ ...item, itemId: randomUUID(), versionId: randomUUID() }));
      const questionRows = rows.flatMap(({ itemId, versionId, content }) =>
        content.questions.map((question, position) => ({ ...question, id: randomUUID(), itemId, versionId, position })),
      );
      await tx
        .insert(contentItems)
        .values(rows.map(({ itemId, partId, externalId }) => ({ id: itemId, partId, externalId })));
      await tx.insert(itemVersions).values(
        rows.map(({ itemId, versionId, content: { passages, glossary, source }, fingerprint }) => ({
          id: versionId,
          itemId,
          version: 1,
          passages,
          glossary,
          fingerprint,
          origin: source.origin,
          sourceName: source.name,
          sourceUrl: source.url,
          license: source.license,
          attributionRequired: source.attributionRequired,
          attributionText: source.attributionText,
        })),
      );
      await tx.insert(questions).values(questionRows.map(({ id, itemId, position }) => ({ id, itemId, position })));
      await tx.insert(questionVersions).values(
        questionRows.map(({ id, versionId, stem, choices, correctKey, explanationVi }) => ({
          questionId: id,
          itemVersionId: versionId,
          stem,
          choices,
          correctKey,
          explanationVi,
        })),
      );
    }

    return { imported: accepted.length, failed: file.items.length - accepted.length, issues };
  });
}

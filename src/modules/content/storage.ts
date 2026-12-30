import type { DbExecutor } from "../../db/client";
import { questionVersions } from "../../db/schema";
import { fingerprint, type ItemContent, type QuestionContent } from "./validation";

/** Các cột nội dung của một dòng `item_versions`. */
export function versionColumns(content: ItemContent) {
  const { passages, glossary, source } = content;
  return {
    passages,
    glossary,
    fingerprint: fingerprint(content),
    origin: source.origin,
    sourceName: source.name,
    sourceUrl: source.url,
    license: source.license,
    attributionRequired: source.attributionRequired,
    attributionText: source.attributionText,
  };
}

export async function insertQuestionVersions(
  tx: DbExecutor,
  rows: { questionId: string; itemVersionId: string; question: QuestionContent }[],
) {
  await tx.insert(questionVersions).values(
    rows.map(({ questionId, itemVersionId, question: { stem, choices, correctKey, explanationVi } }) => ({
      questionId,
      itemVersionId,
      stem,
      choices,
      correctKey,
      explanationVi,
    })),
  );
}

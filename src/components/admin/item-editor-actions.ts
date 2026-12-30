"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { ApiError } from "@/lib/api-error";
import { requireAdmin } from "@/lib/current-user";
import { createItem, saveContent } from "@/modules/content/editing";
import { ContentError } from "@/modules/content/publishing";
import { parseImportItem } from "@/modules/content/validation";
import { labelPath } from "./labels";

export type EditorTarget = { partId: string } | { itemId: string; baseVersionId: string };
export type EditorError = { message: string; issues: string[] };

const targetSchema = z.union([
  z.strictObject({ partId: z.uuid() }),
  z.strictObject({ itemId: z.uuid(), baseVersionId: z.uuid() }),
]);

/** `input` có cùng dạng với một mục trong file nhập, nên dùng chung cách kiểm tra. */
export async function saveItemAction(target: EditorTarget, input: unknown): Promise<EditorError> {
  let itemId: string;
  try {
    const admin = await requireAdmin();
    const to = targetSchema.parse(target);
    const parsed = parseImportItem(input);
    if (!parsed.success) throw new ContentError("Chưa lưu được vì nội dung có lỗi.", parsed.issues);
    if ("partId" in to) {
      itemId = await createItem(getDb(), admin, to.partId, parsed.item.content);
    } else {
      itemId = to.itemId;
      await saveContent(getDb(), admin, itemId, to.baseVersionId, parsed.item.content);
    }
  } catch (error) {
    if (error instanceof ContentError) {
      return { message: error.message, issues: error.issues.map((issue) => `${labelPath(issue.path)}: ${issue.message}`) };
    }
    if (error instanceof ApiError) return { message: error.message, issues: [] };
    throw error;
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/content/${itemId}`);
}

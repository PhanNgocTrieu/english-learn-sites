"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { ApiError } from "@/lib/api-error";
import { requireAdmin } from "@/lib/current-user";
import { approveVersion, ContentError, publishVersion, returnToDraft } from "@/modules/content/publishing";

export type ReviewState = { error: string; missing: string[] } | null;

export async function reviewAction(versionId: string, _previous: ReviewState, form: FormData): Promise<ReviewState> {
  try {
    const admin = await requireAdmin();
    const db = getDb();
    switch (form.get("intent")) {
      case "approve":
        await approveVersion(db, versionId, admin);
        break;
      case "approve-publish":
        await approveVersion(db, versionId, admin);
        await publishVersion(db, versionId, admin);
        break;
      case "publish":
        await publishVersion(db, versionId, admin);
        break;
      case "return":
        await returnToDraft(db, versionId, admin);
        break;
      default:
        throw new ApiError("invalid_input");
    }
  } catch (error) {
    if (error instanceof ContentError) return { error: error.message, missing: error.issues.map(({ message }) => message) };
    if (error instanceof ApiError) return { error: error.message, missing: [] };
    throw error;
  }
  revalidatePath("/admin", "layout");
  return null;
}

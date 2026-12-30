"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/current-user";
import { idParam } from "@/lib/request";
import { ContentError } from "@/modules/content/publishing";
import { createForm, publishForm, withdrawForm } from "@/modules/exams/forms";

export type FormState = { error: string; issues: string[] } | null;

const actions = { create: createForm, publish: publishForm, withdraw: withdrawForm };

export async function formAction(_previous: FormState, form: FormData): Promise<FormState> {
  const [intent, id] = String(form.get("intent")).split(":");
  try {
    await actions[intent as keyof typeof actions](getDb(), await requireAdmin(), idParam.parse(id));
  } catch (error) {
    if (!(error instanceof ContentError)) throw error;
    return { error: error.message, issues: error.issues.map(({ message }) => message) };
  }
  revalidatePath("/admin", "layout");
  return null;
}

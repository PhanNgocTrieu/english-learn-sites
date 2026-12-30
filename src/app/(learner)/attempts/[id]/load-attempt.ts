import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { ApiError } from "@/lib/api-error";
import { requireLearner } from "@/lib/learner";
import { idParam } from "@/lib/request";
import { getAttempt, type AttemptView } from "@/modules/attempts/view";

export async function loadAttempt(params: Promise<{ id: string }>): Promise<AttemptView> {
  const id = idParam.safeParse((await params).id);
  if (!id.success) notFound();
  try {
    return await getAttempt(getDb(), await requireLearner(), id.data);
  } catch (error) {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  }
}

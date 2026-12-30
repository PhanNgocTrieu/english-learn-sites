import { z } from "zod";
import { getDb } from "@/db/client";
import { REPORT_REASONS } from "@/db/schema";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { readJson } from "@/lib/request";
import { submitReport } from "@/modules/content/reports";

const bodySchema = z.strictObject({
  attemptId: z.uuid(),
  position: z.int().positive(),
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(500).optional(),
});

export const POST = withApiErrors(async (request: Request) => {
  const learner = await requireUser();
  await submitReport(getDb(), learner, await readJson(request, bodySchema));
  return Response.json({}, { status: 201 });
});

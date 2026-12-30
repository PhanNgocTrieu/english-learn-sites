import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { readJson } from "@/lib/request";
import { PRACTICE_COUNTS, startPractice } from "@/modules/attempts/practice";

const bodySchema = z.strictObject({
  mode: z.literal("practice"),
  partId: z.uuid(),
  count: z.literal(PRACTICE_COUNTS),
  replaceExisting: z.boolean().default(false),
});

export const POST = withApiErrors(async (request: Request) => {
  const learner = await requireUser();
  const body = await readJson(request, bodySchema);
  return Response.json(await startPractice(getDb(), learner, body), { status: 201 });
});

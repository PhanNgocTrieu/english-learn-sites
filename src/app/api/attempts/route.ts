import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireLearner } from "@/lib/learner";
import { readJson } from "@/lib/request";
import { startMock } from "@/modules/attempts/mock";
import { PRACTICE_COUNTS, startPractice } from "@/modules/attempts/practice";

const bodySchema = z.discriminatedUnion("mode", [
  z.strictObject({
    mode: z.literal("practice"),
    partId: z.uuid(),
    count: z.literal(PRACTICE_COUNTS),
    replaceExisting: z.boolean().default(false),
  }),
  z.strictObject({ mode: z.literal("mock"), formId: z.uuid() }),
]);

export const POST = withApiErrors(async (request: Request) => {
  const learner = await requireLearner();
  const body = await readJson(request, bodySchema);
  const started =
    body.mode === "mock" ? await startMock(getDb(), learner, body.formId) : await startPractice(getDb(), learner, body);
  return Response.json(started, { status: 201 });
});

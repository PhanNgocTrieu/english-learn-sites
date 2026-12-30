import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, positionParam, readJson, readParam } from "@/lib/request";
import { confirmAnswer } from "@/modules/attempts/practice";

const bodySchema = z.strictObject({ selectedKey: z.string().max(1) });

type Context = { params: Promise<{ id: string; position: string }> };

export const PUT = withApiErrors(async (request: Request, { params }: Context) => {
  const learner = await requireUser();
  const { id, position } = await params;
  const attemptId = readParam(id, idParam);
  const number = readParam(position, positionParam);
  const { selectedKey } = await readJson(request, bodySchema);
  return Response.json(await confirmAnswer(getDb(), learner, attemptId, number, selectedKey));
});

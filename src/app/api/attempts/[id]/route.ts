import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, readParam } from "@/lib/request";
import { getAttempt } from "@/modules/attempts/view";

type Context = { params: Promise<{ id: string }> };

export const GET = withApiErrors(async (_request: Request, { params }: Context) => {
  const learner = await requireUser();
  const id = readParam((await params).id, idParam);
  return Response.json(await getAttempt(getDb(), learner, id));
});

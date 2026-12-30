import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, readParam } from "@/lib/request";
import { submitMock } from "@/modules/attempts/mock";

type Context = { params: Promise<{ id: string }> };

export const POST = withApiErrors(async (_request: Request, { params }: Context) => {
  const learner = await requireUser();
  const id = readParam((await params).id, idParam);
  return Response.json(await submitMock(getDb(), learner, id));
});

import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, readJson, readParam } from "@/lib/request";
import { checkCard } from "@/modules/review/cards";

const bodySchema = z.strictObject({ selectedKey: z.string().max(1) });

type Context = { params: Promise<{ cardId: string }> };

export const POST = withApiErrors(async (request: Request, { params }: Context) => {
  const learner = await requireUser();
  const cardId = readParam((await params).cardId, idParam);
  const { selectedKey } = await readJson(request, bodySchema);
  return Response.json(await checkCard(getDb(), learner, cardId, selectedKey));
});

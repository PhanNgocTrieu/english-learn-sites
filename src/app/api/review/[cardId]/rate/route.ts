import { z } from "zod";
import { getDb } from "@/db/client";
import { REVIEW_RATINGS } from "@/db/schema";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, readJson, readParam } from "@/lib/request";
import { rateCard } from "@/modules/review/cards";

const bodySchema = z.strictObject({
  rating: z.enum(REVIEW_RATINGS),
  selectedKey: z.string().max(1).optional(),
  expectedDueAt: z.iso.datetime().transform((value) => new Date(value)),
});

type Context = { params: Promise<{ cardId: string }> };

export const POST = withApiErrors(async (request: Request, { params }: Context) => {
  const learner = await requireUser();
  const cardId = readParam((await params).cardId, idParam);
  return Response.json(await rateCard(getDb(), learner, cardId, await readJson(request, bodySchema)));
});

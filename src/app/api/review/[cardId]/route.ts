import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, readParam } from "@/lib/request";
import { deleteCard } from "@/modules/review/cards";

type Context = { params: Promise<{ cardId: string }> };

export const DELETE = withApiErrors(async (_request: Request, { params }: Context) => {
  await deleteCard(getDb(), await requireUser(), readParam((await params).cardId, idParam));
  return new Response(null, { status: 204 });
});

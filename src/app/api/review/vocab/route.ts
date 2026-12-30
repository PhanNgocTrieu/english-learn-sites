import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { readJson } from "@/lib/request";
import { saveWord } from "@/modules/review/cards";

const bodySchema = z.strictObject({
  term: z.string().trim().min(1).max(100),
  meaningVi: z.string().trim().min(1).max(300),
  context: z.string().trim().max(500).optional(),
});

export const POST = withApiErrors(async (request: Request) => {
  const learner = await requireUser();
  const { created } = await saveWord(getDb(), learner, await readJson(request, bodySchema));
  return Response.json({ created }, { status: created ? 201 : 200 });
});

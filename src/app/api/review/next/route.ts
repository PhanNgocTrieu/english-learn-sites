import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireLearner } from "@/lib/learner";
import { getNextCard } from "@/modules/review/cards";

export const GET = withApiErrors(async () => Response.json(await getNextCard(getDb(), await requireLearner())));

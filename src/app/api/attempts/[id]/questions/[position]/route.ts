import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiErrors } from "@/lib/api-error";
import { requireUser } from "@/lib/current-user";
import { idParam, positionParam, readJson, readParam } from "@/lib/request";
import { saveMockAnswer } from "@/modules/attempts/mock";
import { confirmAnswer } from "@/modules/attempts/practice";
import { getAttemptMode } from "@/modules/attempts/view";

const key = z.string().max(1);
const practiceBody = z.strictObject({ selectedKey: key });
const mockBody = z.strictObject({
  selectedKey: key.nullable().optional(),
  marked: z.boolean().optional(),
  ageMs: z.number().nonnegative().default(0),
});

type Context = { params: Promise<{ id: string; position: string }> };

export const PUT = withApiErrors(async (request: Request, { params }: Context) => {
  // Không dùng requireLearner: saveMockAnswer tự chốt bài quá hạn và báo đúng lỗi hết giờ.
  const learner = await requireUser();
  const { id, position } = await params;
  const attemptId = readParam(id, idParam);
  const number = readParam(position, positionParam);
  if ((await getAttemptMode(getDb(), learner, attemptId)) === "mock") {
    const change = await readJson(request, mockBody);
    return Response.json(await saveMockAnswer(getDb(), learner, attemptId, number, change));
  }
  const { selectedKey } = await readJson(request, practiceBody);
  return Response.json(await confirmAnswer(getDb(), learner, attemptId, number, selectedKey));
});

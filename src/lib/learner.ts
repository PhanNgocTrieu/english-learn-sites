import { getDb } from "../db/client";
import type { User } from "../db/schema";
import { settleExpired } from "../modules/attempts/mock";
import { requireUser } from "./current-user";

/** Người học của yêu cầu này, sau khi đã chốt các bài thi hết giờ. Dùng ở mọi trang và API làm bài. */
export async function requireLearner(): Promise<User> {
  const learner = await requireUser();
  await settleExpired(getDb(), learner.id);
  return learner;
}

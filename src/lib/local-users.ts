import type { Database } from "../db/client";
import { user } from "../db/schema";

export const LOCAL_LEARNER_ID = "local-learner";
export const LOCAL_ADMIN_ID = "local-admin";
export const LOCAL_USER_COOKIE = "local_user";

export async function createLocalUsers(db: Database): Promise<void> {
  await db
    .insert(user)
    .values([
      { id: LOCAL_LEARNER_ID, name: "Người học", email: "learner@localhost", role: "learner" },
      { id: LOCAL_ADMIN_ID, name: "Quản trị viên", email: "admin@localhost", role: "admin" },
    ])
    .onConflictDoNothing({ target: user.id });
}

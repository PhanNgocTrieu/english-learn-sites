import { eq } from "drizzle-orm";
import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "@/app/api/reports/route";
import { questionReports, user, type User } from "@/db/schema";
import { LOCAL_ADMIN_ID } from "@/lib/local-users";
import { startPractice } from "@/modules/attempts/practice";
import { listReports, resolveReport } from "@/modules/content/reports";
import { sentenceItem } from "../content-factory";
import { partId, publishItems, setUpToeic } from "./content-helpers";
import { db } from "./setup";

const request = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (request.cookie ? { value: request.cookie } : undefined) }),
}));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: () => db,
}));

let admin: User;
let learner: User;
let attemptId: string;

beforeEach(async () => {
  request.cookie = undefined;
  vi.stubEnv("LOCAL_USERS", "true");
  ({ admin, learner } = await setUpToeic());
  await publishItems(admin, [sentenceItem(1)]);
  ({ attemptId } = await startPractice(db, learner, { partId: await partId("5"), count: 5, replaceExisting: false }));
});

const send = (body: object) =>
  POST(new Request("http://localhost/api/reports", { method: "POST", body: JSON.stringify(body) }));

test("người học báo lỗi câu trong lượt của mình; quản trị viên xem và xử lý", async () => {
  expect((await send({ attemptId, position: 1, reason: "typo", note: "  Thiếu chữ  " })).status).toBe(201);
  const [report] = await listReports(db, admin, "open");
  expect(report).toMatchObject({ reason: "typo", note: "Thiếu chữ", stem: expect.stringContaining("report 1") });

  await resolveReport(db, admin, report!.id);
  expect(await listReports(db, admin, "open")).toEqual([]);
  expect(await listReports(db, admin, "resolved")).toHaveLength(1);
});

test("không báo lỗi được câu ngoài lượt của mình hoặc dữ liệu sai", async () => {
  expect((await send({ attemptId, position: 9, reason: "typo" })).status).toBe(404);
  expect((await send({ attemptId, position: 1, reason: "khác" })).status).toBe(400);
  expect((await send({ attemptId, position: 1, reason: "other", note: "x".repeat(501) })).status).toBe(400);
  request.cookie = LOCAL_ADMIN_ID;
  expect((await send({ attemptId, position: 1, reason: "typo" })).status).toBe(404);
  expect(await db.$count(questionReports)).toBe(0);
});

test("người học không xem hay xử lý được báo lỗi", async () => {
  await expect(listReports(db, learner, "open")).rejects.toMatchObject({ code: "forbidden" });
  await expect(resolveReport(db, learner, attemptId)).rejects.toMatchObject({ code: "forbidden" });
});

test("xóa người học vẫn giữ báo lỗi nhưng bỏ danh tính", async () => {
  await send({ attemptId, position: 1, reason: "typo" });
  await db.delete(user).where(eq(user.id, learner.id));
  expect(await db.select().from(questionReports)).toMatchObject([{ userId: null }]);
});

import { beforeEach, expect, test, vi } from "vitest";
import { user } from "@/db/schema";
import { assertSafeIdentity, getCurrentUser, requireAdmin, requireUser } from "@/lib/current-user";
import { createLocalUsers, LOCAL_ADMIN_ID, LOCAL_LEARNER_ID } from "@/lib/local-users";
import { db } from "./setup";

const request = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (request.cookie ? { value: request.cookie } : undefined) }),
}));
vi.mock("@/db/client", async (original) => ({
  ...(await original<typeof import("@/db/client")>()),
  getDb: () => db,
}));

beforeEach(async () => {
  request.cookie = undefined;
  vi.stubEnv("DATABASE_URL", "postgres://localhost/unused");
  vi.stubEnv("LOCAL_USERS", "true");
  vi.stubEnv("NODE_ENV", "test");
  await createLocalUsers(db);
});

test("mặc định là người học, đổi được sang quản trị viên", async () => {
  expect(await getCurrentUser()).toMatchObject({ id: LOCAL_LEARNER_ID, role: "learner" });
  request.cookie = LOCAL_ADMIN_ID;
  expect(await getCurrentUser()).toMatchObject({ id: LOCAL_ADMIN_ID, role: "admin" });
});

test("người học bị từ chối ở phần quản trị", async () => {
  await expect(requireAdmin()).rejects.toMatchObject({ code: "forbidden" });
  request.cookie = LOCAL_ADMIN_ID;
  await expect(requireAdmin()).resolves.toMatchObject({ role: "admin" });
});

test("cookie không chọn được tài khoản ngoài hai tài khoản cục bộ", async () => {
  await db.insert(user).values({ id: "other", name: "Khác", email: "other@example.test", role: "admin" });
  request.cookie = "other";
  expect(await getCurrentUser()).toMatchObject({ id: LOCAL_LEARNER_ID });
});

test("tắt tài khoản cục bộ thì không còn ai đăng nhập", async () => {
  vi.stubEnv("LOCAL_USERS", "false");
  request.cookie = LOCAL_ADMIN_ID;
  expect(await getCurrentUser()).toBeNull();
  await expect(requireUser()).rejects.toMatchObject({ code: "sign_in_required" });
  await expect(requireAdmin()).rejects.toMatchObject({ code: "sign_in_required" });
});

test("production không dùng được tài khoản cục bộ", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(() => assertSafeIdentity()).toThrow(/production/);
  await expect(getCurrentUser()).rejects.toThrow(/production/);

  vi.stubEnv("LOCAL_USERS", "false");
  expect(() => assertSafeIdentity()).not.toThrow();
});

test("tạo tài khoản cục bộ nhiều lần không tạo trùng", async () => {
  await createLocalUsers(db);
  expect(await db.$count(user)).toBe(2);
});

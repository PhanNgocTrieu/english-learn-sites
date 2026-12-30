import { and, inArray, like } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../db/client";
import { user, type User } from "../db/schema";
import { ApiError } from "./api-error";
import { getEnv } from "./env";
import { LOCAL_LEARNER_ID, LOCAL_USER_COOKIE } from "./local-users";

/** Tài khoản cục bộ không có mật khẩu, nên không bao giờ được chạy ở production. */
export function assertSafeIdentity(): void {
  const env = getEnv();
  if (env.NODE_ENV === "production" && env.LOCAL_USERS) {
    throw new Error("LOCAL_USERS=true không được dùng ở production: ai cũng sẽ vào được trang quản trị.");
  }
}

/**
 * Nơi duy nhất xác định người dùng của một yêu cầu.
 * Bước đăng nhập chỉ cần thay phần bên trong hàm này.
 */
export async function getCurrentUser(): Promise<User | null> {
  // Đọc cookie trước tiên để Next.js luôn dựng trang theo từng yêu cầu, không tạo sẵn trang tĩnh.
  const cookieStore = await cookies();
  assertSafeIdentity();
  if (!getEnv().LOCAL_USERS) return null;

  const chosen = cookieStore.get(LOCAL_USER_COOKIE)?.value ?? LOCAL_LEARNER_ID;
  // Chỉ tài khoản cục bộ mới có email `@localhost`; cookie không bao giờ chọn được tài khoản thật.
  const local = await getDb()
    .select()
    .from(user)
    .where(and(inArray(user.id, [chosen, LOCAL_LEARNER_ID]), like(user.email, "%@localhost")));
  const found = local.find(({ id }) => id === chosen) ?? local[0];
  if (!found) throw new Error("Chưa có tài khoản cục bộ. Hãy chạy `pnpm users:local`.");
  return found;
}

export async function requireUser(): Promise<User> {
  const current = await getCurrentUser();
  if (!current) throw new ApiError("sign_in_required");
  return current;
}

/** Dùng cho API và Server Action. */
export async function requireAdmin(): Promise<User> {
  const current = await requireUser();
  if (current.role !== "admin") throw new ApiError("forbidden");
  return current;
}

/** Dùng ở đầu mọi trang quản trị. Layout không bảo vệ được trang con khi chuyển trang phía client. */
export async function requireAdminPage(): Promise<User> {
  const current = await getCurrentUser();
  if (current?.role !== "admin") redirect("/no-access");
  return current;
}

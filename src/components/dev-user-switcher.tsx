import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@/db/schema";
import { assertSafeIdentity } from "@/lib/current-user";
import { getEnv } from "@/lib/env";
import { LOCAL_ADMIN_ID, LOCAL_LEARNER_ID, LOCAL_USER_COOKIE } from "@/lib/local-users";

/** Chỉ hiện khi dùng tài khoản cục bộ. Sẽ được bỏ ở bước đăng nhập. */
export function DevUserSwitcher({ current }: { current: User }) {
  if (!getEnv().LOCAL_USERS) return null;
  const toAdmin = current.role !== "admin";

  async function switchUser() {
    "use server";
    assertSafeIdentity();
    if (!getEnv().LOCAL_USERS) return;
    (await cookies()).set(LOCAL_USER_COOKIE, toAdmin ? LOCAL_ADMIN_ID : LOCAL_LEARNER_ID, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    redirect(toAdmin ? "/admin" : "/");
  }

  return (
    <form action={switchUser} className="flex flex-wrap items-center gap-x-3 text-sm">
      <span className="text-muted">Đang thử với: {current.name}</span>
      <button type="submit" className="min-h-11 font-medium text-accent underline underline-offset-4">
        Đổi sang {toAdmin ? "Quản trị viên" : "Người học"}
      </button>
    </form>
  );
}

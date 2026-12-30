import { assertSafeIdentity } from "./lib/current-user";

try {
  assertSafeIdentity();
} catch (error) {
  // Chỉ ném lỗi thì Next.js vẫn giữ tiến trình và trả 500, nên phải thoát hẳn.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

import type { NextConfig } from "next";

// Test e2e dùng thư mục và tsconfig riêng để chạy được cùng lúc với `pnpm dev` và `pnpm build`.
const e2eDir = process.env.NEXT_DIST_DIR;

const nextConfig: NextConfig = {
  distDir: e2eDir ?? ".next",
  typescript: { tsconfigPath: e2eDir ? "tsconfig.e2e.json" : "tsconfig.json" },
  // Nút của Next.js đè lên menu dưới ở màn hình hẹp. Thông báo lỗi vẫn hiện.
  devIndicators: false,
};

export default nextConfig;

import { defineConfig, devices } from "@playwright/test";
import "./scripts/env";
import { testDatabaseUrl } from "./tests/database";

const port = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}`, locale: "vi-VN", actionTimeout: 10_000, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Hai kích thước dùng chung người học cục bộ, nên chạy lần lượt.
    { name: "mobile", dependencies: ["desktop"], use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `pnpm exec tsx tests/e2e/prepare.ts && pnpm exec next dev -H localhost -p ${port}`,
    url: `http://localhost:${port}`,
    env: { DATABASE_URL: testDatabaseUrl("E2E_DATABASE_URL"), LOCAL_USERS: "true", NEXT_DIST_DIR: ".next-e2e" },
  },
});

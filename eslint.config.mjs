import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["tests/e2e/**"],
    // `use` của Playwright không phải React hook.
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  globalIgnores([".next/**", ".next-e2e/**", "next-env.d.ts", "drizzle/**", "playwright-report/**", "test-results/**"]),
]);

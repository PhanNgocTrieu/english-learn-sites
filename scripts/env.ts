import { existsSync } from "node:fs";

// Biến đã có sẵn trong môi trường được ưu tiên hơn giá trị trong .env.
if (existsSync(".env")) process.loadEnvFile(".env");

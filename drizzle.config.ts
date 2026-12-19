import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Drizzle Kit does not automatically load Next.js' .env.local file.
// Load it before reading DATABASE_URL for local migrations.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

export default defineConfig({
  schema: "./server/db/schema/index.ts",
  out: "./server/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});

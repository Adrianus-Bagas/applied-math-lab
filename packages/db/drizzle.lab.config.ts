import { defineConfig } from "drizzle-kit";

// Database antrean Lab (`lab_hello`): `pnpm --filter @lab/db generate:lab --name <nama>`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lab/skema.ts",
  out: "./migrations/lab",
});

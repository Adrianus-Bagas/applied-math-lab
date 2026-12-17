import { defineConfig } from "drizzle-kit";

// `pnpm --filter @lab/db generate` menulis migrasi SQL dari skema; tidak menyentuh database.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lab-data/schema.ts",
  out: "./migrations/lab-data",
});

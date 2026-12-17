import { defineConfig } from "vitest/config";

// Batas heap kecil supaya tes "heap" cepat; di produksi nilainya dari Dockerfile.
export default defineConfig({
  test: { execArgv: ["--max-old-space-size=256"] },
});

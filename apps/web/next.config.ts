import path from "node:path";
import type { NextConfig } from "next";

// LAB_EXPORT=1 → situs statis di out/ untuk GitHub Pages (LAB-ADR-017 §3).
// Tanpa itu → standalone untuk image `web` di VPS, yang dihapus setelah DNS portal pindah (U17c).
const isStaticExport = process.env.LAB_EXPORT === "1";

const nextConfig: NextConfig = {
  output: isStaticExport ? "export" : "standalone",
  // GitHub Pages tidak punya server untuk mengoptimasi gambar.
  images: { unoptimized: true },
  // Tanpa loader ini kelas Tailwind tidak pernah dihasilkan.
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Akar monorepo, supaya file tracing menemukan dependensi pnpm di root.
  outputFileTracingRoot: path.join(__dirname, "..", ".."),
};

export default nextConfig;

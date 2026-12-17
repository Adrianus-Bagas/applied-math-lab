import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Situs statis di out/ untuk GitHub Pages (LAB-ADR-017 §3).
  output: "export",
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

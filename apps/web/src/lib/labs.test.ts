import { readdirSync } from "node:fs";

import { expect, it } from "vitest";

import { LAB_GROUPS } from "./labs";

it("mendaftarkan setiap halaman di app/coba tepat satu kali", () => {
  const folder = new URL("../../app/coba/", import.meta.url);
  const pages = readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/coba/${entry.name}`);
  const listed = LAB_GROUPS.flatMap(({ labs }) => labs.map((lab) => lab.href));
  expect([...listed].sort()).toEqual(pages.sort());
});

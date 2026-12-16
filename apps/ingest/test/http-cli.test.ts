import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { bacaArgumen, SalahPakai } from "../src/cli.js";
import { ambilJson, DitolakSumber } from "../src/http.js";
import {
  geserHari,
  hariKerja,
  hariKerjaSebelum,
  perTahun,
  tanggalWib,
} from "../src/waktu.js";

let hitung = 0;
let ua = "";
const server = createServer((req, res) => {
  hitung++;
  ua = req.headers["user-agent"] ?? "";
  if (req.url === "/blokir") res.writeHead(403).end();
  else if (req.url === "/captcha") res.end("<html>captcha</html>");
  else if (req.url === "/pulih" && hitung < 3) res.writeHead(503).end();
  else res.end('{"ok":true}');
});
let dasar = "";
beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  dasar = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => void server.close());
beforeEach(() => void (hitung = 0));

test("galat sementara dicoba ulang, User-Agent jujur", async () => {
  await ambilJson(`${dasar}/pulih`, { backoffMs: 1 });
  expect(hitung).toBe(3);
  expect(ua).toContain("applied-math-lab");
});

test.each(["blokir", "captcha"])(
  "%s: berhenti tanpa mencoba lagi",
  async (j) => {
    await expect(ambilJson(`${dasar}/${j}`, { backoffMs: 1 })).rejects.toThrow(
      DitolakSumber,
    );
    expect(hitung).toBe(1);
  },
);

test.each([
  "",
  "ambil",
  "ambil pihps 0",
  "isi-mundur pihps 2025-01-01",
  "isi-mundur pihps 2025-02-30 2025-03-01",
  "olah-ulang pihps 2025-03-01 2025-02-01",
])("salah pakai: '%s'", (s) => {
  expect(() => bacaArgumen(s.split(" ").filter(Boolean))).toThrow(SalahPakai);
});

test("waktu", () => {
  expect(tanggalWib(new Date("2026-12-16T17:30:00Z"))).toBe("2026-12-17");
  expect(geserHari("2027-01-01", -1)).toBe("2026-12-31");
  expect([hariKerja("2026-12-18"), hariKerja("2026-12-19")]).toEqual([
    true,
    false,
  ]);
  expect(hariKerjaSebelum("2026-12-21")).toBe("2026-12-18");
  expect(perTahun("2024-06-01", "2026-02-03")).toEqual([
    ["2024-06-01", "2024-12-31"],
    ["2025-01-01", "2025-12-31"],
    ["2026-01-01", "2026-02-03"],
  ]);
});

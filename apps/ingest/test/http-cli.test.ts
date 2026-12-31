import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { parseArguments, UsageError } from "../src/cli.js";
import { HARI_LIBUR } from "../src/holidays.js";
import {
  fetchJson,
  FormSession,
  SourceRejectedError,
  summarizeHtml,
} from "../src/http.js";
import {
  isValidDate,
  isWeekday,
  previousWorkday,
  shiftDays,
  splitByYear,
  toWibDate,
} from "../src/time.js";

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

// Situs formulir tiruan: token berlaku `umur` kali kirim, lalu 403 sampai halaman dibuka lagi.
let umur = 0;
let sisa = 0;
let buka = 0;
let isian = new URLSearchParams();
const situs = createServer(async (req, res) => {
  if (req.method === "GET") {
    buka++;
    sisa = umur;
    res.setHeader("Set-Cookie", `sesi=s${buka}; path=/; HttpOnly`);
    res.end(`<input type="hidden" name="csrf_token" value="t${buka}">`);
    return;
  }
  let isi = "";
  for await (const c of req) isi += String(c);
  isian = new URLSearchParams(isi);
  const sah =
    req.headers.cookie === `sesi=s${buka}` &&
    isian.get("csrf_token") === `t${buka}` &&
    sisa-- > 0;
  if (sah) res.end(req.url === "/aneh" ? "<p>captcha</p>" : "<b>TABEL</b>");
  else res.writeHead(403).end();
});
let dasar = "";
let formulir = "";
beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  dasar = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await new Promise<void>((r) => situs.listen(0, "127.0.0.1", r));
  formulir = `http://127.0.0.1:${(situs.address() as AddressInfo).port}`;
});
afterAll(() => void (server.close(), situs.close()));
beforeEach(() => void (hitung = 0));

test("galat sementara dicoba ulang, User-Agent jujur", async () => {
  await fetchJson(`${dasar}/pulih`, { backoffMs: 1 });
  expect(hitung).toBe(3);
  expect(ua).toContain("applied-math-lab");
});

test.each(["blokir", "captcha"])(
  "%s: berhenti tanpa mencoba lagi",
  async (j) => {
    await expect(fetchJson(`${dasar}/${j}`, { backoffMs: 1 })).rejects.toThrow(
      SourceRejectedError,
    );
    expect(hitung).toBe(1);
  },
);

/** Sesi ke situs tiruan tanpa jeda. */
const openSession = () =>
  new FormSession(
    { url: formulir, penanda: "TABEL" },
    { jedaMs: 0, backoffMs: 1 },
  );

test("formulir: cookie dan token dikirim, token kedaluwarsa diperbarui", async () => {
  [umur, buka] = [2, 0];
  const s = openSession();
  for (let i = 0; i < 5; i++) await s.submit(formulir, { tanggal: `${i}` });
  expect(buka).toBe(3);
  expect(isian.get("tanggal")).toBe("4");
});

test("formulir: 403 pada token baru atau isi asing = ditolak", async () => {
  [umur, buka] = [0, 0];
  await expect(openSession().submit(formulir, {})).rejects.toThrow(
    SourceRejectedError,
  );
  expect(buka).toBe(1);
  umur = 1;
  await expect(openSession().submit(`${formulir}/aneh`, {})).rejects.toThrow(
    "captcha",
  );
});

test("summarizeHtml: judul dan teks tanpa komentar, skrip, dan tag", () => {
  const html = `<!-- saved from url=(0014)about:internet -->
<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">
<html><head><title>Ditolak</title><script>var a = "<b>";</script></head>
<body><p>ID   kejadian: 123</p></body></html>`;
  expect(summarizeHtml(html)).toBe("Ditolak ID kejadian: 123");
  expect(summarizeHtml("<script>x()</script>")).toBe("<script>x()</script>");
  expect(summarizeHtml("a".repeat(500))).toHaveLength(300);
});

test.each([
  "",
  "ambil",
  "ambil pihps 0",
  "isi-mundur pihps 2025-01-01",
  "isi-mundur pihps 2025-02-30 2025-03-01",
  "olah-ulang pihps 2025-03-01 2025-02-01",
])("salah pakai: '%s'", (s) => {
  expect(() => parseArguments(s.split(" ").filter(Boolean))).toThrow(
    UsageError,
  );
});

test("waktu", () => {
  expect(toWibDate(new Date("2026-12-16T17:30:00Z"))).toBe("2026-12-17");
  expect(shiftDays("2027-01-01", -1)).toBe("2026-12-31");
  expect([isWeekday("2026-12-18"), isWeekday("2026-12-19")]).toEqual([
    true,
    false,
  ]);
  expect(previousWorkday("2026-12-21")).toBe("2026-12-18");
  expect(previousWorkday("2026-12-28")).toBe("2026-12-23"); // Natal
  expect(previousWorkday("2027-03-16")).toBe("2027-03-05"); // Nyepi dan Idulfitri
  expect(splitByYear("2024-06-01", "2026-02-03")).toEqual([
    ["2024-06-01", "2024-12-31"],
    ["2025-01-01", "2025-12-31"],
    ["2026-01-01", "2026-02-03"],
  ]);
});

test("daftar libur: tanggal sah, Senin–Jumat, urut", () => {
  const daftar = [...HARI_LIBUR];
  expect(daftar.filter((t) => !isValidDate(t) || !isWeekday(t))).toEqual([]);
  expect(daftar).toEqual(daftar.toSorted());
});

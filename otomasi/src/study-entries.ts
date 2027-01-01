import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Context } from "./context.js";
import { saveGrades } from "./grade-store.js";
import { saveEvent } from "./notes.js";
import type { Grade } from "./score.js";
import { findUnit } from "./units.js";

/** Satu kiriman portal; bentuknya sama dengan `StudyEntry` di apps/api. */
interface StudyEntry {
  id: string;
  unit: string;
  waktu: string;
  jenis: "nilai" | "catatan";
  latihan?: string;
  /** Kosong = nilai sebelumnya dibatalkan. */
  nilai?: Grade | "";
  teks?: string;
}

interface Page {
  entries: StudyEntry[];
  next: number;
  more: boolean;
}

/** Kode pribadi di VPS berbeda dengan kode di API: salah pasang, bukan gangguan sesaat. */
export class CodeRejectedError extends Error {}

/** Ambil satu halaman kiriman setelah posisi `after`. */
async function fetchPage(
  api: { url: string; kode: string },
  after: number,
): Promise<Page> {
  const r = await fetch(`${api.url}/belajar/entries?after=${after}`, {
    headers: { Authorization: `Bearer ${api.kode}` },
    signal: AbortSignal.timeout(20_000),
  });
  if (r.status === 401)
    throw new CodeRejectedError(
      "LAB_BELAJAR_KODE di kanal/.env berbeda dengan yang di API",
    );
  if (!r.ok) throw new Error(`API belajar: HTTP ${r.status}`);
  return (await r.json()) as Page;
}

/**
 * Tulis satu kiriman sebagai kejadian mui-catatan, dengan bentuk yang sama seperti `mui nilai` dan
 * `mui catatan`. Unit dan latihan dicocokkan dengan `unit/`, jadi nama berkasnya tidak pernah
 * berasal dari masukan.
 */
function saveEntry(akar: string, catatan: string, e: StudyEntry): void {
  const waktu = new Date(e.waktu).toISOString();
  const { unit, latihan } = findUnit(akar, e.latihan ?? e.unit);
  try {
    if (e.jenis === "nilai") {
      if (latihan.length !== 1 || !/^[bsx?-]?$/.test(e.nilai ?? "!"))
        throw new Error("nilai tidak sah");
      saveGrades(catatan, {
        versi: 1,
        unit: unit.id,
        waktu,
        // Dibatalkan = belum dikerjakan, supaya format mui-catatan tidak bertambah.
        hasil: { [latihan[0]!.id]: e.nilai || "-" },
      });
    } else if (e.jenis === "catatan" && e.teks?.trim()) {
      saveEvent(catatan, "umpan", unit.id, {
        versi: 1,
        jenis: "catatan",
        unit: unit.id,
        waktu,
        teks: e.teks.trim(),
      } as { waktu: string });
    } else throw new Error("jenis tidak dikenal");
  } catch (g) {
    // Nama berkas = waktu sampai milidetik + unit. Sudah ada = tersimpan pada jalan sebelumnya yang
    // terputus sebelum posisinya dicatat.
    if ((g as NodeJS.ErrnoException).code !== "EEXIST") throw g;
  }
}

/**
 * Salin nilai dan catatan baru dari API ke mui-catatan.
 *
 * Posisi terakhir disimpan di folder antrean setelah berkasnya ditulis, jadi proses yang mati di
 * tengah jalan mengulang, bukan melewatkan. Kiriman yang ditolak (unit tidak dikenal) dilaporkan
 * sekali dan tetap ada di database API.
 *
 * @returns jumlah kiriman yang disalin.
 */
export async function pullStudyEntries(k: Context): Promise<number> {
  if (!k.apiBelajar) return 0;
  const { akar, catatan, antrean } = k.config;
  const tanda = path.join(antrean, "belajar-entri");
  let posisi = existsSync(tanda)
    ? Number(readFileSync(tanda, "utf8").trim())
    : 0;
  if (!Number.isSafeInteger(posisi)) throw new Error(`${tanda} rusak`);
  let jumlah = 0;
  for (let lagi = true; lagi;) {
    const halaman = await fetchPage(k.apiBelajar, posisi);
    const ditolak: string[] = [];
    for (const e of halaman.entries) {
      try {
        saveEntry(akar, catatan, e);
        jumlah++;
      } catch (g) {
        ditolak.push(`${e.latihan ?? e.unit}: ${(g as Error).message}`);
      }
    }
    posisi = halaman.next;
    writeFileSync(tanda, `${posisi}\n`);
    if (ditolak.length > 0)
      await k.kirim.text(
        `⚠️ ${ditolak.length} kiriman dari /belajar tidak bisa disimpan:\n${ditolak.join("\n")}`,
      );
    lagi = halaman.more;
  }
  return jumlah;
}

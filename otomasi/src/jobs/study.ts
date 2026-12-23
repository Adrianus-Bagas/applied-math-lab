import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import type { Context } from "../context.js";
import { dateInJakarta, shortDate } from "../dates.js";
import { archiveStudyPdf, studyVideoLinks } from "../drive.js";
import { composeMail, composeRetryMail, sendMail } from "../mail.js";
import { syncNotes } from "../notes.js";
import { buildPdf, materialCode } from "../pdf.js";
import { pickRetryItems } from "../retry.js";
import { loadSent, recordSent } from "../sent-log.js";
import { listDatedMaterials } from "../units.js";
import { loadGradeHistory } from "../worklist.js";

/** Penanda di `terkirim.tsv` bahwa pagi ini modul belum ada dan "Ulang soal" sudah diputuskan. */
export function retryKey(unit: Unit): string {
  return `${unit.id}#ulang`;
}

/** Arsip ke Drive hanya pelengkap: gagal dilaporkan, pekerjaan utama tetap dianggap berhasil. */
async function tryArchive(
  k: Context,
  berkas: string,
  folder: "pdf" | "draf",
): Promise<void> {
  try {
    archiveStudyPdf(k, berkas, folder);
  } catch (e) {
    await k.kirim.text(
      `⚠️ ${path.basename(berkas)} belum terarsip ke Drive ${folder}/\n${(e as Error).message}`,
    );
  }
}

/** `mui pdf` dan modul baru di `main`: PDF draf ke Telegram + Drive `draf/`. */
export async function sendDraftPdf(k: Context, unit: Unit): Promise<void> {
  const pdf = buildPdf(k, unit, path.join(k.config.keluaran, "draf"));
  const kirim = unit.kirim ? ` · kirim ${shortDate(unit.kirim)}` : "";
  await k.kirim.media(
    "document",
    pdf.berkas,
    `📄 ${materialCode(unit)} (draf, ${pdf.info})${kirim}`,
  );
  await tryArchive(k, pdf.berkas, "draf");
}

/**
 * Kirim email materi. Yang terjadwal dicek ulang terhadap `terkirim.tsv` di sini, karena timer 06.30
 * mengantre ulang kiriman 05.30 untuk berjaga-jaga.
 */
export async function sendMaterial(
  k: Context,
  unit: Unit,
  uji: boolean,
): Promise<void> {
  const { catatan, keluaran } = k.config;
  if (!uji && loadSent(catatan).has(unit.id)) {
    console.log(`${unit.id} sudah terkirim; dilewati`);
    return;
  }
  if (!k.smtp) throw new Error("SMTP_USER/SMTP_PASS belum ada di .env");
  if (!unit.kirim) throw new Error(`${unit.id} tidak punya tanggal kirim`);
  const kode = materialCode(unit);
  const pdf = buildPdf(k, unit, path.join(keluaran, "kirim"));
  const tautan = studyVideoLinks(k);
  const surat = composeMail(unit, kode, pdf, tautan ?? new Map(), uji);
  await sendMail(surat, k.smtp);

  const belum = (unit.video ?? []).filter((v) => !tautan?.has(v.nama));
  const catatanVideo =
    belum.length > 0
      ? `\n⚠️ video menyusul: ${belum.map((v) => v.nama).join(", ")}${tautan ? "" : " (Drive tidak terjangkau)"}`
      : "";
  if (uji) {
    await k.kirim.text(
      `🧪 Email uji ${kode} terkirim (${pdf.info}); tidak dicatat${catatanVideo}`,
    );
    return;
  }
  recordSent(catatan, unit.id, k.kini());
  const tersimpan = syncNotes(k.run, catatan, `terkirim ${unit.id}`);
  await tryArchive(k, pdf.berkas, "pdf");
  await k.kirim.text(
    `📧 ${kode} terkirim · ${unit.judul} (${pdf.info})${catatanVideo}${tersimpan ? "" : "\n(catatan terkirim belum masuk GitHub; dicoba lagi otomatis)"}`,
  );
}

/** Pra-cek H-1 19.00: PDF besok bisa dibuat dan videonya ada di Drive. */
export async function precheckMaterial(k: Context, unit: Unit): Promise<void> {
  const kode = materialCode(unit);
  const pdf = buildPdf(k, unit, path.join(k.config.keluaran, "precek"));
  const tautan = studyVideoLinks(k);
  const belum = (unit.video ?? []).filter((v) => !tautan?.has(v.nama));
  await k.kirim.text(
    [
      `🗓️ Besok ${kode} · ${unit.judul}: PDF siap (${pdf.info})`,
      ...(belum.length > 0
        ? [
            `⚠️ video belum di Drive: ${belum.map((v) => v.nama).join(", ")}${tautan ? "" : " (Drive tidak terjangkau)"}. Email tetap terkirim dengan "menyusul".`,
          ]
        : []),
    ].join("\n"),
  );
}

/**
 * Email "Ulang soal" (U08d D7), dikirim 05.30 bila modul hari ini belum ditulis. Penandanya tetap
 * dicatat walau tidak ada soal yang bisa diulang, karena penanda itu juga izin bagi `segarkan`
 * untuk mengirim modulnya begitu masuk `main` (sampai 21.00).
 */
export async function sendRetrySheet(
  k: Context,
  unit: Unit,
  uji: boolean,
): Promise<void> {
  const { akar, catatan } = k.config;
  const sudah = loadSent(catatan);
  if (!uji && (sudah.has(retryKey(unit)) || sudah.has(unit.id))) {
    console.log(
      `${unit.id}: ulang soal atau modulnya sudah terkirim; dilewati`,
    );
    return;
  }
  if (!k.smtp) throw new Error("SMTP_USER/SMTP_PASS belum ada di .env");
  if (!unit.kirim) throw new Error(`${unit.id} tidak punya tanggal kirim`);
  const kode = materialCode(unit);
  const sumber = listDatedMaterials(akar).map((u) => {
    const tex = path.join(akar, u.sumber ?? "", `${materialCode(u)}.tex`);
    return {
      unit: u,
      kode: materialCode(u),
      ...(existsSync(tex) ? { tex: readFileSync(tex, "utf8") } : {}),
    };
  });
  const soal = pickRetryItems(
    sumber,
    loadGradeHistory(catatan),
    dateInJakarta(k.kini()),
  );
  const susulan = `modul dikirim begitu masuk main (sampai 21.00); setelah itu 'mui kirim ${unit.id}'`;
  if (soal.length > 0)
    await sendMail(composeRetryMail(unit, kode, soal, uji), k.smtp);
  if (uji) {
    await k.kirim.text(
      soal.length > 0
        ? `🧪 Email uji Ulang soal (${soal.length} soal) terkirim; tidak dicatat`
        : "🧪 Tidak ada soal x/s L1–L3 dalam 21 hari terakhir; email uji tidak dikirim",
    );
    return;
  }
  recordSent(catatan, retryKey(unit), k.kini());
  syncNotes(k.run, catatan, `ulang ${unit.id}`);
  await k.kirim.text(
    soal.length > 0
      ? `⚠️ ${kode} belum ditulis. 📧 Ulang soal terkirim (${soal.length} soal); ${susulan}.`
      : `⚠️ ${kode} belum ditulis dan tidak ada soal x/s untuk diulang; email tidak dikirim. Bila tugas Claude menulisnya, ${susulan}.`,
  );
}

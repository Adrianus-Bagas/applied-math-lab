import { readFileSync } from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import nodemailer from "nodemailer";
import type { Pdf } from "./pdf.js";
import type { RetryItem } from "./retry.js";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = "Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des".split(" ");

/** Rahasia dan alamat SMTP dari `.env` user `mui` (dahulu user `bmt`). */
export interface Smtp {
  user: string;
  sandi: string;
  ke: string;
  host: string;
  port: number;
}

/** Baca SMTP dari lingkungan; `undefined` bila belum diisi. */
export function readSmtp(env: NodeJS.ProcessEnv): Smtp | undefined {
  const { SMTP_USER: user, SMTP_PASS: sandi } = env;
  if (!user || !sandi) return undefined;
  return {
    user,
    sandi: sandi.replace(/ /g, ""),
    ke: env.EMAIL_KE || user,
    host: env.SMTP_HOST || "smtp.gmail.com",
    port: Number(env.SMTP_PORT || 465),
  };
}

/** `2027-01-04` → `Senin 4 Jan 2027`. */
export function longDate(tanggal: string): string {
  const [t, b, h] = tanggal.split("-").map(Number);
  const hari = new Date(Date.UTC(t!, b! - 1, h!)).getUTCDay();
  return `${HARI[hari]} ${h} ${BULAN[b! - 1]} ${t}`;
}

/** Escape HTML, sama dengan `html.escape` Python (termasuk tanda kutip). */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/** Isi email satu kiriman, sebelum dikemas. */
export interface Mail {
  subjek: string;
  teks: string;
  html: string;
  /** Email materi selalu berlampiran PDF; "Ulang soal" tanpa lampiran. */
  lampiran?: { nama: string; berkas: string };
}

/**
 * Susun email materi. Isi sama dengan `tools/kirim.py` lama (T05), supaya peralihan U08c bisa diuji
 * banding; kode di subjek tetap kode sampul PDF (`P1-M1`).
 *
 * @param tautan nama video → tautan Drive; video tanpa tautan ditulis "menyusul"
 */
export function composeMail(
  unit: Unit,
  kode: string,
  pdf: Pdf,
  tautan: Map<string, string>,
  uji: boolean,
): Mail {
  const judul = unit.judul;
  const tanggal = longDate(unit.kirim!);
  const nama = path.basename(pdf.berkas);
  const video = (unit.video ?? []).map(
    (v) => [v.nama, tautan.get(v.nama)] as const,
  );
  const langkah = [
    ...(video.length > 0 ? ["Tonton video intuisi (tanpa mencatat)."] : []),
    `Baca PDF terlampir (${nama}, ${pdf.info}): kerjakan kotak KERJAKAN, salin kotak CATAT.`,
    "Tutup PDF, tulis Ringkasan di buku catatan dari ingatan.",
    "Kerjakan latihan L1–L4 sampai halaman BERHENTI, baru cocokkan dengan kunci di akhir PDF.",
    ...(video.length > 0
      ? [
          'Tonton ulang video: sekarang semestinya setiap langkah terasa "kenapa"-nya.',
        ]
      : []),
  ];
  const pengantar = unit.pengantar?.trim();

  const teks = [`${kode} — ${judul}`, `Jadwal: ${tanggal}`, ""];
  if (video.length > 0) {
    teks.push("Video:");
    for (const [v, u] of video)
      teks.push(`  ${v}: ${u ?? "menyusul (belum ada di Drive)"}`);
    teks.push("");
  }
  teks.push("Alur:", ...langkah.map((s, i) => `  ${i + 1}. ${s}`));
  if (pengantar) teks.push("", pengantar);
  teks.push(
    "",
    'Pertanyaan atau laporan hasil latihan: bawa ke Project "Belajar Matematika Terapan" di Claude.',
    "— dikirim otomatis oleh pipeline bmt",
  );

  const h = escapeHtml;
  const daftarVideo = video
    .map(([v, u]) =>
      u
        ? `<li><a href="${h(u)}">${h(v)}</a></li>`
        : `<li>${h(v)}: menyusul (belum ada di Drive)</li>`,
    )
    .join("");
  const paragraf = (pengantar ?? "")
    .split("\n\n")
    .filter((p) => p.trim())
    .map((p) => `<p>${h(p.trim())}</p>`.replace(/\n/g, "<br>"))
    .join("");
  const html = `<div style="font-family:Georgia,serif;max-width:560px;line-height:1.5;color:#1f2937">
<p style="font-size:12px;color:#6b7280;margin:0">${h(tanggal)} · Belajar Matematika Terapan</p>
<h2 style="margin:4px 0 16px">${h(kode)} — ${h(judul)}</h2>
${video.length > 0 ? `<p><b>Video</b></p><ul>${daftarVideo}</ul>` : ""}
<p><b>Alur</b></p><ol>${langkah.map((s) => `<li>${h(s)}</li>`).join("")}</ol>
${paragraf}

<p style="font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:8px">
Pertanyaan atau laporan hasil latihan: bawa ke Project “Belajar Matematika Terapan” di Claude.<br>
Dikirim otomatis oleh pipeline bmt.</p></div>`;

  return {
    subjek: `${uji ? "[UJI] " : ""}[BMT] ${kode} · ${judul}`,
    teks: `${teks.join("\n")}\n`,
    html: `${html}\n`,
    lampiran: { nama, berkas: pdf.berkas },
  };
}

/** HTML soal (keluaran `texToHtml`) menjadi teks polos untuk bagian `text/plain`. */
function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|li|div)>/g, "\n")
    .replace(/<li>/g, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Email "Ulang soal" (U08d D7): modul hari ini belum ditulis, jadi yang dikirim adalah soal yang
 * pernah dijawab `x`/`s`. Soal dulu, kunci di bagian bawah, supaya jawaban tidak terbaca lebih dulu.
 * Rumus tetap notasi LaTeX, karena klien email tidak merender MathJax.
 */
export function composeRetryMail(
  unit: Unit,
  kode: string,
  soal: readonly RetryItem[],
  uji: boolean,
): Mail {
  const tanggal = longDate(unit.kirim!);
  const pembuka = `Modul ${kode} (${unit.judul}) belum siap dan dikirim menyusul hari ini. Sambil menunggu, kerjakan ulang ${soal.length} soal yang pernah salah atau baru sebagian benar, tanpa melihat modul dan kunci (±${soal.length * 7} menit). Kunci ada di bagian bawah email.`;
  const label = (s: RetryItem, i: number) =>
    `${i + 1}. ${s.kode} Soal ${s.nomor} (${s.level}, dulu ${s.nilai === "x" ? "salah" : "sebagian"})`;
  const penutup =
    "Rumus ditulis dalam notasi LaTeX. Nilai ulang tidak perlu dikirim; bila sekarang benar, cukup lanjut ke modul.";

  const teks = [
    `Ulang soal — ${tanggal}`,
    "",
    pembuka,
    "",
    ...soal.flatMap((s, i) => [label(s, i), htmlToText(s.soal), ""]),
    "— KUNCI —",
    "",
    ...soal.flatMap((s, i) => [label(s, i), htmlToText(s.jawaban), ""]),
    penutup,
    "— dikirim otomatis oleh pipeline bmt",
  ];

  const h = escapeHtml;
  const blok = (isi: (s: RetryItem) => string) =>
    soal
      .map(
        (s, i) =>
          `<p style="margin:16px 0 4px"><b>${h(label(s, i))}</b></p><div>${isi(s)}</div>`,
      )
      .join("\n");
  const html = `<div style="font-family:Georgia,serif;max-width:560px;line-height:1.5;color:#1f2937">
<p style="font-size:12px;color:#6b7280;margin:0">${h(tanggal)} · Belajar Matematika Terapan</p>
<h2 style="margin:4px 0 16px">Ulang soal</h2>
<p>${h(pembuka)}</p>
${blok((s) => s.soal)}
<hr style="margin:32px 0;border:0;border-top:1px solid #e5e7eb">
<p><b>Kunci</b></p>
${blok((s) => s.jawaban)}
<p style="font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:8px">
${h(penutup)}<br>Dikirim otomatis oleh pipeline bmt.</p></div>`;

  return {
    subjek: `${uji ? "[UJI] " : ""}[BMT] Ulang soal · ${kode} menyusul`,
    teks: `${teks.join("\n")}\n`,
    html: `${html}\n`,
  };
}

/** Opsi nodemailer untuk satu email. */
function mailOptions(m: Mail, dari: string, ke: string) {
  return {
    from: { name: "Belajar Matematika Terapan", address: dari },
    to: ke,
    subject: m.subjek,
    text: m.teks,
    html: m.html,
    attachments: m.lampiran
      ? [
          {
            filename: m.lampiran.nama,
            content: readFileSync(m.lampiran.berkas),
            contentType: "application/pdf",
          },
        ]
      : [],
  };
}

/** Kirim lewat SMTP (Gmail, port 465, app password). */
export async function sendMail(m: Mail, smtp: Smtp): Promise<void> {
  const t = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.sandi },
    connectionTimeout: 60_000,
  });
  await t.sendMail(mailOptions(m, smtp.user, smtp.ke));
}

/** Kemas tanpa mengirim; untuk uji banding dan pratinjau (`.eml`). */
export async function packMail(
  m: Mail,
  dari = "bmt@localhost",
): Promise<Buffer> {
  const t = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: "unix",
  });
  const info = await t.sendMail(mailOptions(m, dari, dari));
  return info.message as Buffer;
}

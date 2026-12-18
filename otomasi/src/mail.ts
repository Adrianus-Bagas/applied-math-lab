import { readFileSync } from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import nodemailer from "nodemailer";
import type { Pdf } from "./pdf.js";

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
  lampiran: { nama: string; berkas: string };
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

/** Opsi nodemailer untuk satu email. */
function mailOptions(m: Mail, dari: string, ke: string) {
  return {
    from: { name: "Belajar Matematika Terapan", address: dari },
    to: ke,
    subject: m.subjek,
    text: m.teks,
    html: m.html,
    attachments: [
      {
        filename: m.lampiran.nama,
        content: readFileSync(m.lampiran.berkas),
        contentType: "application/pdf",
      },
    ],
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

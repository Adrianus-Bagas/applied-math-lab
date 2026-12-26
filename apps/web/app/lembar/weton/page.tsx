import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lembar kegiatan: kapan Sabtu Kliwon datang lagi? · Applied Math Lab",
  description:
    "Satu lembar A4 gratis untuk kelas 5–8: menemukan sisa pembagian, KPK, dan FPB dari kalender Jawa, lengkap dengan kunci dan panduan pendamping.",
};

/** Halaman unduh lembar kegiatan weton (U23), pendamping mini-lab /coba/siklus dan episode K6. */
export default function WetonWorksheetPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-60">
          Lembar kegiatan · Matematika untuk Indonesia
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Kapan Sabtu&nbsp;Kliwon datang lagi?
        </h1>
        <p>
          Satu lembar A4 untuk kelas 5–8, sekitar 20 menit. Anak menebak,
          menghitung dengan tabel, mencoba roda lain, lalu menjelaskan
          alasannya. Di dalamnya ada sisa pembagian, KPK, dan FPB.
        </p>
      </header>

      <div className="flex flex-col gap-2">
        <a
          href="/lembar/weton.pdf"
          download="lembar-weton.pdf"
          className="rounded-lg bg-foreground px-4 py-3 text-center font-medium text-background hover:opacity-85"
        >
          Unduh PDF (2 halaman, 150 KB)
        </a>
        <p className="text-sm opacity-70">
          Kalau tombolnya tidak bereaksi, misalnya di dalam aplikasi Instagram,
          buka halaman ini lewat browser.
        </p>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold tracking-tight">
          Cara memakainya
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          <li>
            Cetak bolak-balik. Tidak ada printer? Buka di HP, lalu salin
            tabelnya ke kertas.
          </li>
          <li>
            Halaman 2 berisi kunci dan panduan untuk kakak, orang tua, atau
            guru. Simpan dulu sampai halaman 1 selesai.
          </li>
          <li>
            Cek hasilnya di{" "}
            <Link href="/coba/siklus" className="underline underline-offset-2">
              Kalkulator siklus
            </Link>
            . Di sana kamu juga bisa mencari weton hari lahir.
          </li>
          <li>
            Setelah mencobanya, tulis satu baris di kolom komentar Matematika
            untuk Indonesia, tanpa nama atau foto anak. Contohnya:
            <strong className="my-1 block font-semibold">
              Kelas&nbsp;6&nbsp;· sebelum&nbsp;2, sesudah&nbsp;3&nbsp;·
              “kalimat&nbsp;penjelasannya”
            </strong>
            Angka sebelum dan sesudah dilingkari anak di lembarnya. Kalau ia
            berhenti di tengah, tulis langkahnya.
          </li>
        </ul>
      </section>

      <figure className="flex flex-col gap-2">
        <Image
          src="/lembar/weton.png"
          width={1191}
          height={1685}
          alt="Halaman depan lembar: dua roda gigi berisi hari dan pasaran, pertanyaan sebelum dan sesudah, kotak tebakan, tabel 7 kali 5, dua baris kelipatan, tabel 4 kali 6, dan dua tempat menulis alasan."
          className="h-auto w-full rounded-xl border border-foreground/15"
        />
        <figcaption className="text-sm opacity-70">
          Halaman 1, untuk dikerjakan anak.
        </figcaption>
      </figure>

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Lembar ini hanya menghitung putaran kalender. Makna weton dalam
          primbon adalah tradisi dan tidak dinilai di sini.
        </p>
        <p>
          Disusun dengan bantuan AI (Claude). Persetujuan akhir ada pada Bagas.
        </p>
      </footer>
    </main>
  );
}

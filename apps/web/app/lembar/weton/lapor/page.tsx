import type { Metadata } from "next";
import Link from "next/link";

import ReportForm from "@/src/components/lembar/ReportForm";
import { REPORT_URL } from "@/src/lib/worksheet-report";

export const metadata: Metadata = {
  title: "Ceritakan hasil lembar weton · Applied Math Lab",
  description:
    "Form singkat untuk pendamping yang sudah mencoba lembar kegiatan weton, tanpa nama atau foto anak.",
  // Hanya untuk yang sudah memegang lembarnya; tidak perlu ditemukan lewat mesin pencari.
  robots: { index: false },
};

/** Form laporan lembar weton (U33); alamatnya tercetak di halaman 2 lembar. */
export default function WetonReportPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-60">
          <Link href="/lembar/weton" className="underline underline-offset-2">
            Lembar kegiatan
          </Link>{" "}
          · Matematika untuk Indonesia
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Ceritakan hasil lembar weton
        </h1>
        <p>
          Diisi kakak, orang tua, atau guru yang mendampingi. Satu laporan untuk
          satu anak, sekitar satu menit. Kalau ia berhenti di tengah, tetap
          laporkan; itu sama bergunanya. Angka berapa pun boleh.
        </p>
      </header>

      {REPORT_URL ? (
        <ReportForm worksheet="weton" />
      ) : (
        <p className="rounded-md bg-foreground/5 px-3 py-2">
          Form ini sedang ditutup. Coba lagi nanti, ya.
        </p>
      )}
    </main>
  );
}

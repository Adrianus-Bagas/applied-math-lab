import type { Metadata } from "next";
import Link from "next/link";

import SingleTrigger from "@/src/components/macet/SingleTrigger";
import TrafficLab from "@/src/components/macet/TrafficLab";

export const metadata: Metadata = {
  title:
    "Simulator macet: kenapa macet bisa muncul tanpa sebab? · Applied Math Lab",
  description:
    "Coba sendiri: model lalu lintas Nagel–Schreckenberg, diagram ruang–waktu, arus dan kepadatan kritis. Pendamping episode Ada Matematikanya tentang macet arus balik.",
};

/** Mini-lab ML.2 (U13): pendamping episode A6 "Kenapa macet bisa muncul tanpa sebab?". */
export default function TrafficJamPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-60">
          <Link href="/coba" className="underline underline-offset-2">
            Coba sendiri
          </Link>{" "}
          · Matematika untuk Indonesia
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Simulator macet
        </h1>
        <p>
          Jalan dibayangkan sebagai deretan kotak. Setiap kotak kosong atau
          berisi satu mobil, dan setiap langkah semua mobil mengikuti empat
          aturan bersamaan: (1) tambah kecepatan satu sampai batasnya, (2)
          jangan menabrak: kecepatan paling besar sama dengan banyak kotak
          kosong di depan, (3) dengan peluang p, kurangi kecepatan satu tanpa
          alasan, (4) maju sesuai kecepatan. Hanya itu, dan macet tetap bisa
          muncul sendiri.
        </p>
      </header>

      <TrafficLab />
      <SingleTrigger />

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Model: Nagel dan Schreckenberg (1992), satu lajur, jalan melingkar.
          Satu kotak = 7,5 m dan satu langkah = 1 detik, jadi kecepatan 5
          kotak/langkah ≈ 135 km/jam.
        </p>
        <p>
          Model ini sengaja disederhanakan: tanpa pindah lajur, tanpa truk atau
          bus, tanpa gerbang tol dan jalan menyempit. Ia menjelaskan pola macet,
          bukan meramal di kilometer berapa kamu akan terjebak. Semua hitungan
          berjalan di browser kamu.
        </p>
      </footer>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import DateWeton from "@/src/components/siklus/DateWeton";
import FindDates from "@/src/components/siklus/FindDates";
import JumpDays from "@/src/components/siklus/JumpDays";
import TwoWheels from "@/src/components/siklus/TwoWheels";

export const metadata: Metadata = {
  title:
    "Kalkulator siklus: kenapa weton berulang tiap 35 hari? · Applied Math Lab",
  description:
    "Coba sendiri: weton dan wuku sebuah tanggal, dua roda siklus, KPK, dan Teorema Sisa Cina. Pendamping episode Kilas Balik Matematika tentang weton dan pawukon.",
};

/** Mini-lab ML.1 (U10): pendamping episode K6 "Kenapa weton berulang tiap 35 hari?". */
export default function CycleCalculatorPage() {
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
          Kalkulator siklus
        </h1>
        <p>
          Pekan tujuh hari dan pasaran lima hari berputar bersama seperti dua
          roda gigi. Di halaman ini kamu bisa memutar rodanya sendiri: mencari
          weton sebuah tanggal, melihat kenapa weton berulang tiap 35 hari, dan
          menebak tanggal dari beberapa petunjuk siklus.
        </p>
        <p className="text-sm">
          Mau mengerjakannya di kertas?{" "}
          <Link href="/lembar/weton" className="underline underline-offset-2">
            Unduh lembar kegiatan untuk kelas 5–8
          </Link>
          .
        </p>
      </header>

      <DateWeton />
      <TwoWheels />
      <JumpDays />
      <FindDates />

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Matematikanya: kelipatan persekutuan terkecil (KPK), aritmetika
          modular, dan Teorema Sisa Cina. Halaman ini hanya menghitung siklus
          kalender; makna weton dalam primbon adalah tradisi dan tidak dinilai
          di sini.
        </p>
        <p>
          Semua hitungan berjalan di browser kamu. Rentang tanggal: 1600–2400,
          kalender Gregorius.
        </p>
      </footer>
    </main>
  );
}

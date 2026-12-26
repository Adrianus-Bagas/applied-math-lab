import type { Metadata } from "next";
import Link from "next/link";

import DriverRound from "@/src/components/braess/DriverRound";
import PlannerRound from "@/src/components/braess/PlannerRound";
import ThresholdRound from "@/src/components/braess/ThresholdRound";

export const metadata: Metadata = {
  title: "Permainan jalan pintas: paradoks Braess · Applied Math Lab",
  description:
    "Main sendiri: jadi pengemudi, lalu perencana kota, dan temukan kapan membuka jalan pintas justru membuat perjalanan semua orang lebih lama.",
};

/** Permainan paradoks Braess (U27). */
export default function BraessPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-60">
          <Link href="/coba" className="underline underline-offset-2">
            Permainan
          </Link>{" "}
          · Matematika untuk Indonesia
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Permainan jalan pintas
        </h1>
        <p>
          Membuka jalan baru mestinya membuat perjalanan lebih cepat. Benarkah
          selalu begitu? Mainkan tiga babak ini dan cari tahu sendiri.
        </p>
        <p className="rounded-md bg-foreground/5 px-3 py-2 text-sm">
          Kota, jalan, dan semua angka di sini khayalan, hanya untuk ilustrasi.
        </p>
      </header>

      <DriverRound />
      <PlannerRound />
      <ThresholdRound />

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Model: paradoks Braess (Dietrich Braess, 1968) dengan keseimbangan
          Nash. Waktu di ruas padat sebanding dengan banyaknya mobil.
        </p>
        <p>
          Yang disederhanakan: semua orang tahu waktu tempuh kemarin, hanya ada
          satu asal dan satu tujuan, jumlah mobil tetap, dan jalan pintas tidak
          memakan waktu. Permainan ini menunjukkan bahwa hal itu bisa terjadi,
          bukan bahwa jalan tertentu di dunia nyata mengalaminya. Semua hitungan
          berjalan di browser kamu.
        </p>
      </footer>
    </main>
  );
}

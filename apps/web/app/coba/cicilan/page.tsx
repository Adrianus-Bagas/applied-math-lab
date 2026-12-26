import type { Metadata } from "next";
import Link from "next/link";

import CompareOffers from "@/src/components/cicilan/CompareOffers";
import CompoundGrowth from "@/src/components/cicilan/CompoundGrowth";
import EquivalentRate from "@/src/components/cicilan/EquivalentRate";

export const metadata: Metadata = {
  title: "Simulator bunga: flat atau efektif? · Applied Math Lab",
  description:
    "Coba sendiri: bandingkan cicilan bunga flat dan efektif, cari bunga efektif yang setara dengan metode bagi dua dan Newton, dan lihat bunga majemuk serta aturan 72. Pendamping episode Ada Matematikanya tentang cicilan.",
};

/** Mini-lab ML.3 (U13): pendamping episode A5 "Bunga lebih kecil, cicilan lebih mahal?". */
export default function LoanSimulatorPage() {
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
          Simulator bunga
        </h1>
        <p>
          Bunga 2% bisa lebih mahal dari bunga 3%. Bedanya ada pada dari mana
          bunga itu dihitung: dari pinjaman awal (flat) atau dari sisa utang
          (efektif). Di halaman ini kamu bisa menghitung sendiri cicilan, total
          yang dibayar, dan bunga efektif yang tersembunyi di balik angka flat.
        </p>
      </header>

      <CompareOffers />
      <EquivalentRate />
      <CompoundGrowth />

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Hitungan ini hanya memuat bunga. Biaya administrasi, asuransi, denda,
          bunga yang berubah, pelunasan lebih cepat, dan inflasi tidak dihitung.
          Bank biasanya membulatkan cicilan ke rupiah dan menyesuaikan bulan
          terakhir; di sini angka dihitung tanpa pembulatan dan hanya
          ditampilkan bulat.
        </p>
        <p>
          Halaman ini bukan nasihat keuangan. Untuk pinjaman daring, cek batas
          bunga dan daftar penyelenggara berizin yang terbaru di situs Otoritas
          Jasa Keuangan (OJK). Semua hitungan berjalan di browser kamu.
        </p>
      </footer>
    </main>
  );
}

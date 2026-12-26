import type { Metadata } from "next";
import Link from "next/link";

import ChiliLab from "@/src/components/cabai/ChiliLab";

export const metadata: Metadata = {
  title:
    "Simulator harga cabai: kenapa melonjak lalu anjlok? · Applied Math Lab",
  description:
    "Coba sendiri: lonjakan harga saat panen berkurang, jaring laba-laba (model cobweb) dari musim ke musim, dan tiga cara meredam ayunannya. Pendamping episode Ada Matematikanya tentang harga cabai.",
};

/** Mini-lab cabai (U28): pendamping episode A2 "Kenapa harga cabai melonjak?". */
export default function ChiliPage() {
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
          Simulator harga cabai
        </h1>
        <p>
          Harga cabai bisa melonjak dalam hitungan minggu, lalu anjlok beberapa
          bulan kemudian. Di halaman ini kamu bisa mengubah sendiri dua hal yang
          menentukan ayunannya: seberapa peka pembeli dan seberapa peka petani
          terhadap harga.
        </p>
        <p className="rounded-md bg-foreground/5 px-3 py-2 text-sm">
          Pasar dan semua angka di sini khayalan, hanya untuk ilustrasi. Bukan
          data atau ramalan harga.
        </p>
      </header>

      <ChiliLab />

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Model: jaring laba-laba atau cobweb (Mordecai Ezekiel, 1938) dengan
          garis permintaan dan penawaran lurus. Satu musim dianggap tiga bulan.
        </p>
        <p>
          Yang disederhanakan: hujan hanya datang sekali di awal, hanya ada satu
          pasar dengan satu harga, harga di petani dianggap sama dengan harga di
          pasar, semua petani serupa, dan cabai segar tidak bisa disimpan. Harga
          yang sesungguhnya juga dipengaruhi cuaca, jarak, dan ongkos angkut.
          Semua hitungan berjalan di browser kamu.
        </p>
      </footer>
    </main>
  );
}

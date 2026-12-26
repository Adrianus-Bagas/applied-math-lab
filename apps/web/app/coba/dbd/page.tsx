import type { Metadata } from "next";
import Link from "next/link";

import DengueLab from "@/src/components/dbd/DengueLab";

export const metadata: Metadata = {
  title: "Simulator DBD: kapan wabah tumbuh atau padam? · Applied Math Lab",
  description:
    "Coba sendiri: angka reproduksi R dari model Ross–Macdonald, putaran kasus sebagai barisan geometri, dan perbandingan fogging dengan PSN. Pendamping episode Ada Matematikanya tentang DBD.",
};

/** Mini-lab DBD (U26): pendamping episode A1 "Kenapa DBD melonjak saat musim hujan?". */
export default function DenguePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-60">
          <Link href="/coba" className="underline underline-offset-2">
            Coba sendiri
          </Link>{" "}
          · Matematika untuk Indonesia
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Simulator DBD</h1>
        <p>
          Demam berdarah menular lewat rantai orang → nyamuk → orang. Satu
          angka, R, meringkas rantai itu: di atas 1 wabah tumbuh, di bawah 1
          wabah padam. Di halaman ini kamu bisa memutar sendiri kenop yang
          menyusun R, lalu menguji cara menurunkannya.
        </p>
        <p className="rounded-md bg-foreground/5 px-3 py-2 text-sm">
          Semua angka di sini ilustrasi, bukan data atau ramalan untuk kota
          tertentu.
        </p>
      </header>

      <DengueLab />

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Model: angka reproduksi gaya Ross–Macdonald dan simulasi harian orang
          (rentan, terpajan, menular, kebal) dan nyamuk (bersih, masa tunggu,
          menularkan).
        </p>
        <p>
          Yang disederhanakan: hanya satu dari empat jenis virus dengue, semua
          orang sama mungkin digigit, tanpa pergantian musim dan suhu, tanpa
          perpindahan orang, tanpa kelahiran, dan fogging dianggap tidak
          mengenai jentik. Model ini membandingkan arah, bukan menentukan
          tindakan di lapangan. Untuk pencegahan dan gejala DBD, ikuti informasi
          Kementerian Kesehatan atau tenaga kesehatan. Semua hitungan berjalan
          di browser kamu.
        </p>
      </footer>
    </main>
  );
}

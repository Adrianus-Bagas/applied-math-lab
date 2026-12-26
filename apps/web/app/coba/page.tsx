import type { Metadata } from "next";
import Link from "next/link";

import { LAB_GROUPS } from "@/src/lib/labs";

export const metadata: Metadata = {
  title: "Coba sendiri: simulator dan permainan · Matematika untuk Indonesia",
  description:
    "Tersedia simulator dan permainan matematika yang bisa dicoba langsung di browser: wabah DBD, harga cabai, macet, bunga cicilan, weton, dan jalan pintas.",
};

/** Daftar simulator dan permainan yang bisa dicoba. */
export default function LabIndexPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-70">
          <Link href="/" className="underline underline-offset-2">
            Matematika untuk Indonesia
          </Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Coba sendiri</h1>
        <p>
          Tersedia simulator dan permainan yang bisa dicoba. Ubah angkanya, lalu
          lihat apa yang terjadi. Semuanya gratis dan berjalan di browser kamu.
        </p>
      </header>

      {LAB_GROUPS.map(({ title, labs }) => (
        <section key={title} className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {labs.map((lab) => (
              <li key={lab.href}>
                <Link
                  href={lab.href}
                  className="flex h-full flex-col gap-1 rounded-xl border border-foreground/15 px-4 py-3 hover:bg-foreground/5"
                >
                  <span className="font-medium">{lab.title}</span>
                  <span className="text-sm opacity-70">{lab.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import { hasLesson, studyUnits } from "@/src/lib/lessons";
import { formatDate, groupByWeek } from "@/src/lib/study-week";

export const metadata: Metadata = {
  title: "Belajar matematika terapan · Matematika untuk Indonesia",
  description:
    "Modul belajar mandiri matematika terapan: teori, bukti, dan kasus Indonesia yang dihitung dengan tangan.",
};

/** Daftar semua modul per minggu, menurut urutan belajarnya. */
export default function StudyIndexPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-70">
          <Link href="/" className="underline underline-offset-2">
            Matematika untuk Indonesia
          </Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Belajar matematika terapan
        </h1>
        <p>
          Setiap minggu ada dua modul. Modul teori membangun konsep dan
          buktinya; modul kasus memakainya pada masalah di Indonesia dengan
          angka yang bisa dihitung di kertas. Mulai dari atas: tiap modul
          memakai bekal modul sebelumnya.
        </p>
      </header>

      {groupByWeek(studyUnits()).map(({ name, units }) => (
        <section key={name} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold tracking-tight">{name}</h2>
          <ul className="flex flex-col divide-y divide-foreground/10 rounded-xl border border-foreground/15">
            {units.map((u) => {
              const isi = (
                <>
                  <span className="font-medium">{u.judul}</span>
                  <span className="text-sm opacity-70">
                    {u.bentuk === "m1" ? "Teori" : "Kasus"}
                    {u.kirim && ` · ${formatDate(u.kirim)}`}
                    {!hasLesson(u) && " · belum ditulis"}
                  </span>
                </>
              );
              const kelas = "flex flex-col gap-0.5 px-4 py-3";
              return (
                <li key={u.id}>
                  {hasLesson(u) ? (
                    <Link
                      href={`/belajar/${u.id}`}
                      prefetch={false}
                      className={`${kelas} hover:bg-foreground/5`}
                    >
                      {isi}
                    </Link>
                  ) : (
                    <div className={`${kelas} opacity-60`}>{isi}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

import Link from "next/link";

/** Dua pintu masuk portal. */
const ENTRANCES = [
  {
    href: "/belajar",
    title: "Belajar",
    text: "Modul matematika terapan: teori, bukti, kasus Indonesia, dan latihan dengan jawaban.",
  },
  {
    href: "/coba",
    title: "Coba sendiri",
    text: "Tersedia simulator dan permainan yang bisa dicoba.",
  },
];

/** Halaman depan portal: hanya mengarahkan ke /belajar dan /coba. */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-4 py-12 sm:px-6">
      <div className="my-auto flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">
            Matematika untuk Indonesia
          </h1>
          <p>Matematika ada di mana-mana.</p>
        </header>

        <nav aria-label="Menu utama" className="grid gap-4 sm:grid-cols-2">
          {ENTRANCES.map(({ href, title, text }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col gap-2 rounded-2xl border border-foreground/15 p-6 hover:bg-foreground/5"
            >
              <h2 className="flex items-baseline justify-between text-2xl font-semibold tracking-tight">
                {title}
                <span aria-hidden>→</span>
              </h2>
              <p className="opacity-70">{text}</p>
            </Link>
          ))}
        </nav>
      </div>

      <footer className="flex flex-col gap-2 text-sm opacity-70">
        <p>
          Kode, naskah, dan materi di sini disusun dengan bantuan AI (Claude).
          Keputusan dan persetujuan akhir ada pada Bagas.
        </p>
        <p>
          Applied Math Lab, karya pribadi Adrianus Bagas Tantyo Dananjaya.{" "}
          <a
            href="https://github.com/Adrianus-Bagas/applied-math-lab"
            className="underline underline-offset-2"
          >
            Kode sumber
          </a>
        </p>
      </footer>
    </main>
  );
}

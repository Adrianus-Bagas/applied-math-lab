import Link from "next/link";

/** Mini-lab "Coba sendiri" yang sudah tayang di portal. */
const LABS = [
  {
    href: "/coba/siklus",
    title: "Kalkulator siklus",
    text: "Kenapa weton berulang tiap 35 hari? KPK dan sisa pembagian.",
  },
  {
    href: "/coba/macet",
    title: "Simulator macet",
    text: "Macet bisa muncul tanpa sebab dari empat aturan sederhana.",
  },
  {
    href: "/coba/cicilan",
    title: "Simulator bunga",
    text: "Bandingkan bunga flat dan efektif, lalu cari bunga setaranya.",
  },
  {
    href: "/coba/dbd",
    title: "Simulator DBD",
    text: "Kapan wabah tumbuh atau padam, dan apa beda fogging dengan PSN?",
  },
  {
    href: "/coba/cabai",
    title: "Simulator harga cabai",
    text: "Kenapa harga melonjak lalu anjlok, dan kapan ayunannya mereda?",
  },
  {
    href: "/coba/braess",
    title: "Permainan jalan pintas",
    text: "Bisakah jalan baru membuat semua orang lebih lama di jalan?",
  },
];

const cardClass =
  "flex flex-col gap-0.5 rounded-xl border border-foreground/15 px-4 py-3 hover:bg-foreground/5";

/** Halaman depan portal: modul Belajar dan mini-lab. */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 py-16 sm:px-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Matematika untuk Indonesia
        </h1>
        <p>
          Belajar matematika terapan dari dasar, lalu mencobanya pada masalah
          yang dekat: harga pangan, kemacetan, cicilan, dan penanggalan Jawa.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Belajar</h2>
        <Link href="/belajar" className={cardClass}>
          <span className="font-medium">Modul matematika terapan</span>
          <span className="text-sm opacity-70">
            Teori, bukti, kasus Indonesia, dan latihan dengan jawaban.
          </span>
        </Link>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Coba sendiri</h2>
        {LABS.map(({ href, title, text }) => (
          <Link key={href} href={href} className={cardClass}>
            <span className="font-medium">{title}</span>
            <span className="text-sm opacity-70">{text}</span>
          </Link>
        ))}
      </section>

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
          {" · "}
          <Link href="/hello" className="underline underline-offset-2">
            Uji jalur komputasi
          </Link>
        </p>
      </footer>
    </main>
  );
}

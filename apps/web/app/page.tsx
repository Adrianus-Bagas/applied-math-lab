import Link from "next/link";

/** Halaman depan sementara, sampai portal dirancang di U14. */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        Applied Math Lab
      </h1>
      <p>
        Laboratorium matematika terapan untuk masalah di Indonesia, bagian dari
        Matematika untuk Indonesia. Situs ini sedang dibangun.
      </p>
      <p>
        <Link href="/hello" className="underline">
          Uji jalur komputasi
        </Link>
      </p>
    </main>
  );
}

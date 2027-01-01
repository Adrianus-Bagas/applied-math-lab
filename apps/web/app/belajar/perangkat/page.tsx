import type { Metadata } from "next";
import Link from "next/link";

import { DeviceSetup } from "@/src/components/belajar/DeviceSetup";

export const metadata: Metadata = {
  title: "Pencatatan nilai di perangkat ini",
  robots: { index: false },
};

/** Halaman pribadi pemilik situs; tidak ditautkan dari halaman yang dilihat pengunjung. */
export default function DevicePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm opacity-70">
          <Link href="/belajar" className="underline underline-offset-2">
            Belajar
          </Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Pencatatan nilai di perangkat ini
        </h1>
        <p>
          Halaman ini untuk pemilik situs. Modulnya terbuka untuk siapa saja dan
          tidak butuh kode.
        </p>
      </header>
      <DeviceSetup />
    </main>
  );
}

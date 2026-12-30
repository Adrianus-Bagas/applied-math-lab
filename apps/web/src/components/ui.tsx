import type { ReactNode } from "react";

/** Kartu satu bagian mini-lab, dengan judul dan penjelasan singkat. */
export function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="flex flex-col gap-4 rounded-xl border border-foreground/15 p-5"
    >
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="text-sm leading-relaxed opacity-80">{intro}</div>
      {children}
    </section>
  );
}

/** Label dan kontrol masukan yang tersusun vertikal. */
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="opacity-70">{label}</span>
      {children}
    </label>
  );
}

/** Kelas bersama untuk input dan select. */
export const inputClass =
  "rounded-md border border-foreground/25 bg-background px-2 py-1.5 font-mono text-base";

/** Kelas bersama untuk tombol. */
export const buttonClass =
  "rounded-md border border-foreground/30 px-3 py-1.5 text-sm hover:bg-foreground/10 disabled:opacity-40";

/**
 * Kelas bersama untuk radio. Digambar sendiri karena radio bawaan browser yang
 * dinonaktifkan nyaris tidak menampilkan pilihannya di mode gelap.
 */
export const radioClass =
  "size-4 shrink-0 appearance-none rounded-full border border-foreground/50 checked:border-[5px] checked:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2";

/** Contoh garis di legenda grafik, putus-putus bila garisnya begitu. */
export function Swatch({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <span
      className="mr-1 inline-block w-4 border-t-2 align-middle"
      style={{ borderColor: color, borderStyle: dashed ? "dashed" : "solid" }}
    />
  );
}

/** Baris rumus kecil berhuruf monospasi. */
export function Formula({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md bg-foreground/5 px-3 py-2 font-mono text-sm">
      {children}
    </p>
  );
}

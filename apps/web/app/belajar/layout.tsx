import type { Metadata } from "next";

/** Belum diindeks mesin pencari sampai audit hak cipta modul selesai (LAB-ADR-016 §4, U14 D7). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Bungkus semua halaman Belajar; hanya membawa aturan indeks. */
export default function StudyLayout({ children }: LayoutProps<"/belajar">) {
  return children;
}

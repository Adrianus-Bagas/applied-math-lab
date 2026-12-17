/**
 * Tanggal tayang per episode dari kanal/docs/jadwal.yaml.
 *
 * Berkas itu bukan YAML baku (teks bebas boleh memuat ": "), jadi dibaca dengan aturan yang sama
 * seperti kanal/tools/jadwal.py: satu `kunci: nilai` per baris, `- ` membuka entri baru.
 */
export function readSchedule(teks: string): Map<string, string> {
  const hasil = new Map<string, string>();
  let ep: string | undefined;
  for (const baris of teks.split("\n")) {
    if (baris.trimStart().startsWith("#")) continue;
    const cocok = /^\s*(-\s+)?(\w+):\s*(.*)$/.exec(baris);
    if (!cocok) continue;
    const [, awal, kunci, mentah = ""] = cocok;
    const nilai = mentah.trim().replace(/^(["'])(.*)\1$/, "$2");
    if (awal) ep = undefined;
    if (kunci === "ep") ep = nilai;
    else if (kunci === "tayang" && ep !== undefined) hasil.set(ep, nilai);
  }
  return hasil;
}

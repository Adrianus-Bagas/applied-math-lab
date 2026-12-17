export interface Card {
  /** id latihan; menjadi GUID catatan Anki. */
  id: string;
  /** HTML; rumus memakai \( … \) atau \[ … \]. */
  depan: string;
  belakang: string;
  tag: string[];
}

/** Satu kolom: selalu dikutip, kutip di dalamnya digandakan, baris baru menjadi <br>. */
function quoteField(teks: string): string {
  return `"${teks.replace(/\r?\n/g, "<br>").replaceAll('"', '""')}"`;
}

/**
 * Dek Anki sebagai berkas teks impor.
 *
 * GUID = id latihan, jadi impor ulang memperbarui kartu yang sama dan jadwal review-nya tetap.
 *
 * @param ulang id latihan yang kartunya diberi tag `ulang`.
 */
export function renderDeck(
  kartu: readonly Card[],
  ulang: ReadonlySet<string> = new Set(),
): string {
  const kepala = [
    "#separator:tab",
    "#html:true",
    "#notetype:Basic",
    "#deck:Matematika untuk Indonesia::Belajar",
    "#guid column:1",
    "#tags column:4",
  ];
  const baris = kartu.map(({ id, depan, belakang, tag }) =>
    [
      id,
      depan,
      belakang,
      [...tag, ...(ulang.has(id) ? ["ulang"] : [])].join(" "),
    ]
      .map(quoteField)
      .join("\t"),
  );
  return `${[...kepala, ...baris].join("\n")}\n`;
}

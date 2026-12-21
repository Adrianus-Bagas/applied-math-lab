/** Isi unit/<id>.toml sesuai contracts/unit/unit.v1.schema.json (LAB-ADR-016 §5). */
export interface Unit {
  id: string;
  pilar: "belajar" | "kanal" | "lab";
  bentuk:
    "m1" | "m2" | "episode" | "shorts" | "kilas-balik" | "fitur" | "mini-lab";
  jenis: "penerapan" | "teori";
  konteks: "indonesia" | "luar" | "campuran";
  judul: string;
  audiens: string;
  level: string;
  sumber?: string;
  prasyarat: string[];
  terkait: string[];
  menggantikan: string[];
  status: "aktif" | "pensiun";
  /** Tanggal ISO (YYYY-MM-DD). */
  tayang?: string;
  kirim?: string;
  posting?: string;
  tenggat?: string;
  catatan?: string;
  tautan?: string;
  /** Paragraf tambahan di email kiriman Belajar. */
  pengantar?: string;
  video?: { id: string; nama: string; tautan?: string }[];
  latihan?: { id: string; level: string; review: boolean; fixture: boolean }[];
  rujukan?: Rujukan[];
}

/** Satu bacaan pendamping atau sumber data; dicetak di akhir PDF Belajar. */
export interface Rujukan {
  jenis: "buku" | "artikel" | "data";
  judul: string;
  penulis?: string;
  edisi?: string;
  tahun?: number;
  penerbit?: string;
  bagian?: string;
  tautan?: string;
  catatan?: string;
}

/** Semua id permanen milik satu unit: unitnya sendiri dan anak-anaknya. */
export function ownedIds(unit: Unit): string[] {
  return [unit.id, ...(unit.video ?? []), ...(unit.latihan ?? [])].map((x) =>
    typeof x === "string" ? x : x.id,
  );
}

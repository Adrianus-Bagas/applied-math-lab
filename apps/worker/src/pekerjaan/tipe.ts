/** Kegagalan yang tidak akan sembuh dengan retry, misalnya input yang mustahil dipenuhi. */
export class GalatPermanen extends Error {
  override name = "GalatPermanen";
}

export interface Konteks {
  payload: unknown;
  /** Kirim progres ke klien. Murah, tetapi jangan dipanggil di setiap iterasi loop panas. */
  progres: (data: Record<string, unknown>) => void;
}

/**
 * Satu jenis job. Boleh sinkron dan memblokir: dijalankan di thread sendiri. Hasilnya harus
 * deterministik terhadap payload, karena job bisa dijalankan lebih dari sekali.
 */
export type Penangan = (
  k: Konteks,
) => Record<string, unknown> | Promise<Record<string, unknown>>;

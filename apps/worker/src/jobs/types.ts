/** Kegagalan yang tidak akan sembuh dengan retry, misalnya input yang mustahil dipenuhi. */
export class PermanentError extends Error {
  // Tersimpan di `lab_jobs.error.kind`, jadi nilainya tidak ikut diganti.
  override name = "GalatPermanen";
}

export interface JobContext {
  payload: unknown;
  /** Kirim progres ke klien. Murah, tetapi jangan dipanggil di setiap iterasi loop panas. */
  reportProgress: (data: Record<string, unknown>) => void;
}

/**
 * Satu jenis job. Boleh sinkron dan memblokir: dijalankan di thread sendiri. Hasilnya harus
 * deterministik terhadap payload, karena job bisa dijalankan lebih dari sekali.
 */
export type JobHandler = (
  k: JobContext,
) => Record<string, unknown> | Promise<Record<string, unknown>>;

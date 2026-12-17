import { parentPort, workerData } from "node:worker_threads";
import { GalatPermanen, type Penangan } from "./pekerjaan/tipe.js";

/** Pesan dari thread komputasi ke pengendali. */
export type Pesan =
  | { jenis: "progres"; data: Record<string, unknown> }
  | { jenis: "hasil"; data: Record<string, unknown> }
  | { jenis: "galat"; nama: string; pesan: string; permanen: boolean };

export interface DataThread {
  kind: string;
  payload: unknown;
}

/** JSON mengubah NaN dan Infinity menjadi null tanpa peringatan; di sini ditolak. */
function pastikanBerhingga(nilai: unknown, jalur = "hasil"): void {
  if (typeof nilai === "number" && !Number.isFinite(nilai)) {
    throw new GalatPermanen(`${jalur} tidak berhingga: ${nilai}`);
  }
  if (typeof nilai === "object" && nilai !== null) {
    for (const [k, v] of Object.entries(nilai)) {
      pastikanBerhingga(v, `${jalur}.${k}`);
    }
  }
}

/** Isi thread komputasi: jalankan satu job, kirim hasil atau galatnya, lalu selesai. */
export async function jalankanThread(
  pekerjaan: Record<string, Penangan>,
): Promise<void> {
  const { kind, payload } = workerData as DataThread;
  const kirim = (p: Pesan) => parentPort!.postMessage(p);
  try {
    const penangan = pekerjaan[kind];
    if (!penangan) throw new GalatPermanen(`tidak ada penangan untuk ${kind}`);
    const data = await penangan({
      payload,
      progres: (d) => kirim({ jenis: "progres", data: d }),
    });
    pastikanBerhingga(data);
    kirim({ jenis: "hasil", data });
  } catch (galat) {
    const e = galat instanceof Error ? galat : new Error(String(galat));
    kirim({
      jenis: "galat",
      nama: e.name,
      pesan: e.message,
      permanen: e instanceof GalatPermanen,
    });
  }
}

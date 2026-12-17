import { parentPort, workerData } from "node:worker_threads";
import { type JobHandler, PermanentError } from "./jobs/types.js";

/** Pesan dari thread komputasi ke pengendali. */
export type ThreadMessage =
  | { jenis: "progres"; data: Record<string, unknown> }
  | { jenis: "hasil"; data: Record<string, unknown> }
  | { jenis: "galat"; nama: string; pesan: string; permanen: boolean };

export interface ThreadData {
  kind: string;
  payload: unknown;
}

/** JSON mengubah NaN dan Infinity menjadi null tanpa peringatan; di sini ditolak. */
function assertFinite(nilai: unknown, jalur = "hasil"): void {
  if (typeof nilai === "number" && !Number.isFinite(nilai)) {
    throw new PermanentError(`${jalur} tidak berhingga: ${nilai}`);
  }
  if (typeof nilai === "object" && nilai !== null) {
    for (const [k, v] of Object.entries(nilai)) {
      assertFinite(v, `${jalur}.${k}`);
    }
  }
}

/** Isi thread komputasi: jalankan satu job, kirim hasil atau galatnya, lalu selesai. */
export async function runThread(
  pekerjaan: Record<string, JobHandler>,
): Promise<void> {
  const { kind, payload } = workerData as ThreadData;
  /** Kirim pesan ke pengendali di thread utama. */
  const send = (p: ThreadMessage) => parentPort!.postMessage(p);
  try {
    const handler = pekerjaan[kind];
    if (!handler) throw new PermanentError(`tidak ada penangan untuk ${kind}`);
    const data = await handler({
      payload,
      reportProgress: (d) => send({ jenis: "progres", data: d }),
    });
    assertFinite(data);
    send({ jenis: "hasil", data });
  } catch (galat) {
    const e = galat instanceof Error ? galat : new Error(String(galat));
    send({
      jenis: "galat",
      nama: e.name,
      pesan: e.message,
      permanen: e instanceof PermanentError,
    });
  }
}

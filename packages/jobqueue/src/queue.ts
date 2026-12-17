import { type LabDb, labJobs } from "@lab/db/lab";
import { and, eq, lt, sql } from "drizzle-orm";
import type { Contracts } from "./contracts.js";

// Operasi antrean di PostgreSQL (LAB-ADR-003, LAB-ADR-010).
//
// Lock untuk mengklaim, lease untuk menjalankan: klaim adalah satu perintah singkat, lalu
// kepemilikan dicatat di baris job (worker_id, attempts, heartbeat_at), bukan ditahan sebagai
// transaksi. Setiap tulisan worker menyaring ketiganya; 0 baris berarti lease sudah hilang
// dan hasil kerja harus dibuang.

/** Payload: kind job. Membangunkan worker. */
export const KANAL_JOB = "lab_jobs";
/** Payload: id job. Dikirim trigger saat status atau progres berubah; dipakai SSE. */
export const KANAL_PROGRES = "lab_job_progress";

/** Koneksi biasa atau transaksi, supaya enqueue bisa ikut transaksi data domain. */
export type Executor = Pick<LabDb, "insert" | "execute" | "update">;

export interface NewJob {
  kind: string;
  schemaVersion: number;
  payload: unknown;
  priority?: number;
  maxAttempts?: number;
  timeoutS?: number;
}

/**
 * Validasi payload, simpan job, dan kirim NOTIFY; mengembalikan id.
 * Panggil di dalam `db.transaction` supaya baris dan notifikasinya terlihat bersamaan.
 */
export async function enqueue(
  db: Executor,
  kontrak: Contracts,
  job: NewJob,
): Promise<string> {
  kontrak.validate(job.kind, job.schemaVersion, job.payload);
  const [baris] = await db
    .insert(labJobs)
    .values(job)
    .returning({ id: labJobs.id });
  await db.execute(sql`select pg_notify(${KANAL_JOB}, ${job.kind})`);
  return baris!.id;
}

/** Bukti kepemilikan; `attempts` berperan sebagai fencing token. */
export interface Lease {
  id: string;
  workerId: string;
  attempts: number;
}

export interface ClaimedJob extends Lease {
  kind: string;
  schemaVersion: number;
  payload: unknown;
  maxAttempts: number;
  timeoutS: number;
}

/** Klaim satu job queued berprioritas tertinggi; `undefined` bila tidak ada. */
export async function claim(
  db: Executor,
  workerId: string,
  kinds: string[],
): Promise<ClaimedJob | undefined> {
  // SKIP LOCKED: baris yang sedang diklaim worker lain dilewati, bukan ditunggu.
  // started_at diisi ulang tiap percobaan, jadi timeout_s berlaku per percobaan.
  const [job] = await db
    .update(labJobs)
    .set({
      status: "running",
      attempts: sql`${labJobs.attempts} + 1`,
      workerId,
      startedAt: sql`now()`,
      heartbeatAt: sql`now()`,
      progress: sql`null`,
    })
    .where(
      eq(
        labJobs.id,
        sql`(select id from lab_jobs
             where status = 'queued' and run_after <= now()
               and kind = any(${sql.param(kinds)}::text[])
             order by priority desc, run_after, id
             for update skip locked
             limit 1)`,
      ),
    )
    .returning({
      id: labJobs.id,
      kind: labJobs.kind,
      schemaVersion: labJobs.schemaVersion,
      payload: labJobs.payload,
      attempts: labJobs.attempts,
      maxAttempts: labJobs.maxAttempts,
      timeoutS: labJobs.timeoutS,
    });
  return job && { ...job, workerId };
}

/** Saringan baris yang masih dimiliki lease ini. */
const ownedBy = (l: Lease) =>
  and(
    eq(labJobs.id, l.id),
    eq(labJobs.status, "running"),
    eq(labJobs.workerId, l.workerId),
    eq(labJobs.attempts, l.attempts),
  );

/** `false` berarti lease hilang: pekerjaan harus dihentikan. */
export async function heartbeat(db: Executor, lease: Lease): Promise<boolean> {
  const r = await db
    .update(labJobs)
    .set({ heartbeatAt: sql`now()` })
    .where(ownedBy(lease));
  return r.rowCount === 1;
}

/** Simpan progres; trigger database yang mengirim NOTIFY ke KANAL_PROGRES. */
export async function reportProgress(
  db: Executor,
  lease: Lease,
  progress: unknown,
): Promise<boolean> {
  const r = await db
    .update(labJobs)
    .set({ progress, heartbeatAt: sql`now()` })
    .where(ownedBy(lease));
  return r.rowCount === 1;
}

/** `false` berarti lease hilang dan hasil ini dibuang. */
export async function complete(
  db: Executor,
  lease: Lease,
  result: unknown,
): Promise<boolean> {
  const r = await db
    .update(labJobs)
    .set({ status: "succeeded", result, finishedAt: sql`now()` })
    .where(ownedBy(lease));
  return r.rowCount === 1;
}

/**
 * Catat kegagalan: kembali ke antrean bila boleh diulang dan jatah masih ada.
 * Keputusannya memakai attempts/max_attempts di database, sama dengan `reclaimStale`.
 */
export async function fail(
  db: Executor,
  lease: Lease,
  galat: { kind: string; [k: string]: unknown },
  ulangDalamDetik: number | undefined,
): Promise<"ulang" | "gagal" | "hilang"> {
  const ulang = sql`${ulangDalamDetik !== undefined}::boolean and attempts < max_attempts`;
  const [baris] = await db
    .update(labJobs)
    .set({
      status: sql`case when ${ulang} then 'queued' else 'failed' end`,
      runAfter: sql`case when ${ulang}
        then now() + make_interval(secs => ${ulangDalamDetik ?? 0}::float8) else run_after end`,
      finishedAt: sql`case when ${ulang} then null else now() end`,
      workerId: null,
      heartbeatAt: null,
      error: { ...galat, worker_id: lease.workerId, attempt: lease.attempts },
    })
    .where(ownedBy(lease))
    .returning({ status: labJobs.status });
  if (!baris) return "hilang";
  return baris.status === "queued" ? "ulang" : "gagal";
}

/** Ambil alih job running yang heartbeat-nya basi (worker mati). */
export async function reclaimStale(
  db: Executor,
  basiSetelahDetik: number,
): Promise<{ id: string; status: string }[]> {
  // Ekspresi di SET membaca nilai baris LAMA, jadi worker_id di `error` = pemilik yang mati.
  return db
    .update(labJobs)
    .set({
      status: sql`case when attempts < max_attempts then 'queued' else 'failed' end`,
      finishedAt: sql`case when attempts < max_attempts then null else now() end`,
      runAfter: sql`now()`,
      error: sql`jsonb_build_object(
        'kind', 'lease_expired', 'worker_id', worker_id, 'attempt', attempts)`,
      workerId: null,
      heartbeatAt: null,
    })
    .where(
      and(
        eq(labJobs.status, "running"),
        lt(
          labJobs.heartbeatAt,
          sql`now() - make_interval(secs => ${basiSetelahDetik}::float8)`,
        ),
      ),
    )
    .returning({ id: labJobs.id, status: labJobs.status });
}

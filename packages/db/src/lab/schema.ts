import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Skema antrean job Lab (LAB-ADR-003, LAB-ADR-010). Nama kolom, indeks, dan constraint sama
// persis dengan migrasi goose lama, supaya baseline 0000 bisa diterapkan di database produksi.
// Trigger NOTIFY tidak bisa ditulis di Drizzle; definisinya hanya ada di 0000_awal.sql.

const timestamptz = (nama: string) => timestamp(nama, { withTimezone: true });

export const STATUS_JOB = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "cancelled",
] as const;
export type JobStatus = (typeof STATUS_JOB)[number];

export const labJobs = pgTable(
  "lab_jobs",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`uuidv7()`),
    /** Jenis job, misalnya 'lab.stats.summary'. */
    kind: text("kind").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    payload: jsonb("payload").notNull(),
    status: text("status", { enum: STATUS_JOB }).notNull().default("queued"),
    /** Lebih besar = lebih dulu. */
    priority: smallint("priority").notNull().default(0),
    /** Naik saat diklaim; sekaligus fencing token. */
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    runAfter: timestamptz("run_after").notNull().defaultNow(),
    timeoutS: integer("timeout_s").notNull().default(600),
    workerId: text("worker_id"),
    heartbeatAt: timestamptz("heartbeat_at"),
    progress: jsonb("progress"),
    result: jsonb("result"),
    error: jsonb("error"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    startedAt: timestamptz("started_at"),
    finishedAt: timestamptz("finished_at"),
  },
  (t) => [
    check(
      "lab_jobs_status_check",
      sql`status IN ('queued', 'running', 'succeeded', 'failed', 'cancelled')`,
    ),
    check("lab_jobs_max_attempts_check", sql`max_attempts >= 1`),
    check("lab_jobs_timeout_s_check", sql`timeout_s > 0`),
    check(
      "lab_jobs_running_has_lease",
      sql`status <> 'running' OR (worker_id IS NOT NULL AND heartbeat_at IS NOT NULL)`,
    ),
    // Parsial: hanya job menunggu, urutannya sama dengan ORDER BY saat klaim.
    index("lab_jobs_queued_idx")
      .on(t.priority.desc().nullsFirst(), t.runAfter, t.id)
      .where(sql`status = 'queued'`),
    // Untuk reaper: mencari lease yang basi.
    index("lab_jobs_running_idx")
      .on(t.heartbeatAt)
      .where(sql`status = 'running'`),
  ],
);

/**
 * Nilai dan catatan belajar dari portal. Hanya ditambah, tidak pernah diubah: nilai terakhir
 * diperoleh dengan melipat kejadian menurut waktunya, sama seperti di mui-catatan.
 */
export const studyEntries = pgTable("study_entries", {
  /** Dibuat perangkat, supaya kiriman ulang tidak tercatat dua kali. */
  id: uuid("id").primaryKey(),
  /** Urutan penerimaan; penanda posisi bagi pembaca. */
  seq: bigint("seq", { mode: "number" })
    .generatedAlwaysAsIdentity()
    .notNull()
    .unique(),
  entry: jsonb("entry").notNull(),
  receivedAt: timestamptz("received_at").notNull().defaultNow(),
});

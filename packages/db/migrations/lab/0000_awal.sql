-- Baseline antrean Lab. DIUBAH TANGAN setelah dibuat drizzle-kit: setiap perintah aman di database
-- yang sudah berisi skema goose lama (produksi), jadi satu migrasi berlaku untuk keduanya.
-- Tes lab.test.ts membandingkan hasil kedua jalur.
CREATE TABLE IF NOT EXISTS "lab_jobs" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"kind" text NOT NULL,
	"schema_version" integer NOT NULL,
	"payload" jsonb NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"priority" smallint DEFAULT 0 NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 3 NOT NULL,
	"run_after" timestamp with time zone DEFAULT now() NOT NULL,
	"timeout_s" integer DEFAULT 600 NOT NULL,
	"worker_id" text,
	"heartbeat_at" timestamp with time zone,
	"progress" jsonb,
	"result" jsonb,
	"error" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "lab_jobs_status_check" CHECK (status IN ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
	CONSTRAINT "lab_jobs_max_attempts_check" CHECK (max_attempts >= 1),
	CONSTRAINT "lab_jobs_timeout_s_check" CHECK (timeout_s > 0),
	CONSTRAINT "lab_jobs_running_has_lease" CHECK (status <> 'running' OR (worker_id IS NOT NULL AND heartbeat_at IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "lab_jobs_queued_idx" ON "lab_jobs" USING btree ("priority" DESC NULLS FIRST,"run_after","id") WHERE status = 'queued';--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "lab_jobs_running_idx" ON "lab_jobs" USING btree ("heartbeat_at") WHERE status = 'running';--> statement-breakpoint
-- Setiap perubahan status atau progres memicu NOTIFY (payload: id job) saat commit.
-- Notifikasi hanya petunjuk; pendengar (SSE) membaca ulang tabel.
CREATE OR REPLACE FUNCTION lab_jobs_notify_progress() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_notify('lab_job_progress', NEW.id::text);
    RETURN NULL; -- trigger AFTER: nilai kembalian diabaikan
END;
$$;--> statement-breakpoint
-- WHEN menyaring UPDATE yang tidak mengubah nilai, misalnya heartbeat.
CREATE OR REPLACE TRIGGER lab_jobs_progress_notify
    AFTER UPDATE OF status, progress ON lab_jobs
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status
          OR OLD.progress IS DISTINCT FROM NEW.progress)
    EXECUTE FUNCTION lab_jobs_notify_progress();

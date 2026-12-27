"use client";

import Link from "next/link";
import { type SubmitEvent, type ReactNode, useRef, useState } from "react";

import {
  type FieldErrors,
  GRADES,
  LEVELS,
  MAX_EXPLANATION,
  newReportId,
  readReport,
  REQUIRED,
  type SendResult,
  sendReport,
  STEPS,
  type Worksheet,
} from "../../lib/worksheet-report";

const SEND_ERRORS: Record<Exclude<SendResult, "saved">, string> = {
  busy: "Form sedang ramai. Coba kirim lagi sekitar satu jam lagi, ya.",
  failed:
    "Laporannya belum terkirim. Periksa koneksi internetmu, lalu tekan Kirim laporan sekali lagi. Isianmu masih ada.",
};

const actionClass =
  "min-h-11 rounded-lg border border-foreground/30 px-4 py-2.5 text-center font-medium hover:bg-foreground/5";

/** Pesan galat di bawah satu pertanyaan. */
function ErrorText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="mt-2 text-sm font-medium text-red-700 dark:text-red-400"
    >
      {children}
    </p>
  );
}

/** Satu pertanyaan pilihan: tombol radio berbentuk kepingan yang mudah ditekan di HP. */
function Choices({
  name,
  legend,
  hint,
  options,
  error,
}: {
  name: string;
  legend: string;
  hint?: string;
  options: readonly { value: string; label: string }[];
  error?: string;
}) {
  return (
    <fieldset
      aria-describedby={error ? `${name}-error` : hint && `${name}-hint`}
    >
      <legend className="font-medium">{legend}</legend>
      {hint && (
        <p id={`${name}-hint`} className="text-sm opacity-70">
          {hint}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(({ value, label }) => (
          <label key={value} className="relative">
            <input
              type="radio"
              name={name}
              value={value}
              className="peer absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <span className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-foreground/30 px-4 peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
              {label}
            </span>
          </label>
        ))}
      </div>
      {error && <ErrorText id={`${name}-error`}>{error}</ErrorText>}
    </fieldset>
  );
}

/** Pertanyaan laporan, dari kelas sampai kalimat penjelasan. */
function Questions({
  worksheet,
  onSaved,
}: {
  worksheet: Worksheet;
  onSaved: () => void;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sendError, setSendError] = useState("");
  const [isSending, setIsSending] = useState(false);
  // Id tetap sama selama form ini belum tersimpan, jadi kiriman ulang tidak tercatat dua kali.
  const reportId = useRef("");

  /** Periksa isian, lalu kirim; isian tetap ada bila pengiriman gagal. */
  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const result = readReport(worksheet, new FormData(form));
    if ("errors" in result) {
      setErrors(result.errors);
      const first =
        REQUIRED.find((name) => result.errors[name]) ?? "explanation";
      const input = form.querySelector<HTMLElement>(`[name="${first}"]`);
      input?.focus({ preventScroll: true });
      input?.closest("fieldset, div")?.scrollIntoView({ block: "center" });
      return;
    }

    setIsSending(true);
    setSendError("");
    reportId.current ||= newReportId();
    const sent = await sendReport(reportId.current, result.report);
    if (sent === "saved") return onSaved();
    setIsSending(false);
    setSendError(SEND_ERRORS[sent]);
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      onChange={(event) => {
        const { name } = event.target;
        setErrors((before) => ({ ...before, [name]: undefined }));
      }}
      className="flex flex-col gap-7"
    >
      <Choices
        name="grade"
        legend="Kelas berapa?"
        options={GRADES.map((grade) => ({ value: grade, label: grade }))}
        error={errors.grade}
      />
      <Choices
        name="before"
        legend="Angka yang ia lingkari sebelum mulai"
        hint="Di kotak kuning bagian atas lembar."
        options={LEVELS}
        error={errors.before}
      />
      <Choices
        name="lastStep"
        legend="Langkah terakhir yang ia kerjakan"
        hint="Kalau berhenti di tengah, pilih langkah tempat ia berhenti."
        options={STEPS}
        error={errors.lastStep}
      />
      <Choices
        name="after"
        legend="Angka yang ia lingkari sesudahnya"
        hint="Di kotak kuning bagian bawah lembar."
        options={LEVELS}
        error={errors.after}
      />

      <div>
        <label htmlFor="explanation" className="font-medium">
          Kalimat penjelasannya{" "}
          <span className="font-normal opacity-70">(boleh dikosongkan)</span>
        </label>
        <p id="explanation-hint" className="text-sm opacity-70">
          Salin dari langkah 4 apa adanya, tanpa nama.
        </p>
        <textarea
          id="explanation"
          name="explanation"
          rows={3}
          maxLength={MAX_EXPLANATION}
          placeholder="Karena …"
          aria-invalid={Boolean(errors.explanation)}
          aria-describedby={
            errors.explanation ? "explanation-error" : "explanation-hint"
          }
          className="mt-2 block w-full rounded-lg border border-foreground/30 bg-background px-3 py-2 text-base placeholder:text-foreground/50"
        />
        {errors.explanation && (
          <ErrorText id="explanation-error">{errors.explanation}</ErrorText>
        )}
      </div>

      {/* Jebakan bot: tidak terlihat, tidak bisa dicapai dengan Tab, dan dilewati pembaca layar. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Situs web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-3">
        <button
          disabled={isSending}
          className="min-h-11 rounded-lg bg-foreground px-4 py-3 font-medium text-background hover:opacity-85 disabled:opacity-50"
        >
          {isSending ? "Mengirim…" : "Kirim laporan"}
        </button>
        <div role="alert">
          {sendError && <ErrorText id="send-error">{sendError}</ErrorText>}
        </div>
        <p className="text-sm opacity-70">
          Yang tersimpan hanya jawaban di atas dan waktu kirimnya, di Google
          Spreadsheet milik Matematika untuk Indonesia. Nama, sekolah, kontak,
          dan foto tidak diminta, jadi jangan ditulis, ya.
        </p>
      </div>
    </form>
  );
}

/** Ucapan terima kasih setelah laporan dipastikan tersimpan. */
function ThankYou({ onAgain }: { onAgain: () => void }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-foreground/15 p-5">
      {/* Fokus dipindah ke sini karena form yang tadi memegang fokus sudah hilang. */}
      <h2
        ref={(heading) => heading?.focus()}
        tabIndex={-1}
        className="text-xl font-semibold tracking-tight outline-none"
      >
        Terima kasih, laporannya sudah masuk.
      </h2>
      <p>Laporan ini dipakai untuk memperbaiki lembar berikutnya.</p>
      <div className="flex flex-wrap gap-3">
        <button className={actionClass} onClick={onAgain}>
          Laporkan anak lain
        </button>
        <Link href="/coba/siklus" className={actionClass}>
          Cari weton hari lahir
        </Link>
      </div>
    </section>
  );
}

/** Form laporan hasil lembar kegiatan, diisi pendamping; satu laporan untuk satu anak. */
export default function ReportForm({ worksheet }: { worksheet: Worksheet }) {
  const [isSaved, setIsSaved] = useState(false);
  return isSaved ? (
    <ThankYou onAgain={() => setIsSaved(false)} />
  ) : (
    <Questions worksheet={worksheet} onSaved={() => setIsSaved(true)} />
  );
}

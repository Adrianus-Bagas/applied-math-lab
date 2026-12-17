"use client";

import { useState } from "react";

import JobProgress from "@/src/components/JobProgress";
import { validPayload } from "@/src/constants";
import { createHelloJob, HelloApiError } from "@/src/lib/hello-api";

/** Ubah galat pengajuan job menjadi kalimat untuk pengunjung. */
function describeError(err: unknown): string {
  if (err instanceof HelloApiError && err.status === 422) {
    return `Payload ditolak skema: ${err.message}`;
  }
  if (err instanceof HelloApiError) {
    return `Server error (${err.status}): ${err.message}`;
  }
  // fetch melempar TypeError bila server mati, jaringan putus, atau CORS ditolak.
  return "Server komputasi tidak bisa dihubungi. Coba lagi nanti.";
}

/** Uji semua lapisan Lab: browser → API → antrean → worker → SSE kembali ke browser. */
export default function HelloPage() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  /** Ajukan job contoh dan simpan id-nya, atau tampilkan pesan galat. */
  const submitJob = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      setJobId((await createHelloJob(validPayload)).id);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">
        Uji jalur komputasi
      </h1>
      <p>
        {validPayload.n.toLocaleString("id-ID")} bilangan acak normal dengan
        seed {validPayload.seed} dihitung dua kali: di server dan di browser
        ini. Kode matematikanya sama, jadi hasilnya harus identik.
      </p>
      <button
        disabled={isSubmitting}
        onClick={submitJob}
        className="self-start rounded border px-4 py-2 disabled:opacity-50"
      >
        Ajukan
      </button>
      {jobId && <JobProgress id={jobId} key={jobId} />}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

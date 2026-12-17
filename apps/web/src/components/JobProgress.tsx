"use client";

import { useMemo } from "react";

import { validPayload } from "../constants";
import { progressStage, readSummary } from "../lib/hello-api";
import { summarizeInBrowser } from "../lib/summary";
import { useJobEvents } from "../lib/use-job-events";

/** Progres satu job hello, lalu perbandingan hasil server dengan hitungan di browser. */
export default function JobProgress({ id }: { id: string }) {
  const { job, connection } = useJobEvents(id);
  const server = readSummary(job?.result);
  const done = server !== null;
  // Dihitung setelah server selesai, supaya progresnya tidak tertahan oleh hitungan ini.
  const browser = useMemo(
    () => (done ? summarizeInBrowser(validPayload.n, validPayload.seed) : null),
    [done],
  );

  if (!job) return <p>Menunggu server…</p>;

  const stage = progressStage(job.progress);
  return (
    <section className="flex flex-col gap-2" aria-live="polite">
      <p>
        Status: {job.status}
        {stage && !done && ` (${stage})`}
        {connection === "reconnecting" && ", menyambung ulang…"}
      </p>
      {job.status === "failed" && <p role="alert">Job gagal di server.</p>}
      {server && browser && (
        <>
          <table className="text-left tabular-nums">
            <thead>
              <tr>
                <th></th>
                <th>Rata-rata</th>
                <th>Variansi</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Server</th>
                <td>{server.mean}</td>
                <td>{server.variance}</td>
              </tr>
              <tr>
                <th>Browser</th>
                <td>{browser.mean}</td>
                <td>{browser.variance}</td>
              </tr>
            </tbody>
          </table>
          <p>
            {server.mean === browser.mean &&
            server.variance === browser.variance
              ? "Identik sampai bit terakhir."
              : "Hasil berbeda."}
          </p>
        </>
      )}
    </section>
  );
}

"use client";

import Link from "next/link";

import type { SyncStatus } from "../../lib/study-log";
import { useStudyLog, useStudySync } from "../../lib/use-study-log";

const PROBLEMS: Partial<Record<SyncStatus, string>> = {
  offline: "Server belum terjangkau.",
  denied: "Kode pribadi ditolak server.",
  inactive: "Server belum menerima nilai.",
  rejected: "Server menolak isinya.",
};

/** Keadaan pengiriman: semua terkirim, atau berapa yang masih menunggu di perangkat ini. */
export function SyncLine() {
  const { unsent } = useStudyLog();
  const status = useStudySync();
  const problem = PROBLEMS[status] ?? "";
  let text = problem || "Semua isian sudah terkirim.";
  if (unsent.length > 0)
    text =
      status === "sending"
        ? "Mengirim…"
        : `${unsent.length} isian tersimpan di perangkat ini dan menunggu dikirim. ${problem}`;
  return (
    <p role="status" className="text-sm opacity-80">
      {text}{" "}
      <Link
        href="/belajar/perangkat"
        prefetch={false}
        className="underline underline-offset-2"
      >
        Atur perangkat
      </Link>
    </p>
  );
}

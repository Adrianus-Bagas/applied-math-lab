"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import {
  parseLog,
  readRaw,
  readStatus,
  type StudyLog,
  subscribe,
  sync,
  type SyncStatus,
} from "./study-log";

const RETRY_MS = 60_000;

/** Nilai dan catatan di perangkat ini; kosong saat HTML statis dibuat. */
export function useStudyLog(): StudyLog {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return useMemo(() => parseLog(raw), [raw]);
}

/** Keadaan pengiriman, sekaligus pemicunya: saat dibuka, tersambung lagi, dan tiap menit. */
export function useStudySync(): SyncStatus {
  useEffect(() => {
    /** Coba kirim bila halaman sedang dilihat. */
    const trySync = () => {
      if (document.visibilityState === "visible") void sync();
    };
    /** Ulangan berkala hanya perlu selama masih ada yang tertunda. */
    const retry = () => {
      if (parseLog(readRaw()).unsent.length > 0) trySync();
    };
    trySync();
    const timer = setInterval(retry, RETRY_MS);
    window.addEventListener("online", trySync);
    document.addEventListener("visibilitychange", trySync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", trySync);
      document.removeEventListener("visibilitychange", trySync);
    };
  }, []);
  return useSyncExternalStore(subscribe, readStatus, () => "idle");
}

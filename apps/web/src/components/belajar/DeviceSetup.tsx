"use client";

import Link from "next/link";
import type { SubmitEvent } from "react";

import { forgetDevice, setCode } from "../../lib/study-log";
import { useStudyLog, useStudySync } from "../../lib/use-study-log";
import { SyncLine } from "./SyncLine";

const buttonClass =
  "min-h-11 self-start rounded-lg border border-foreground/30 px-4 font-medium hover:bg-foreground/5 disabled:opacity-50";

/** Isian kode pribadi. Server yang sedang mati tidak menghalangi pemasangan. */
function CodeForm() {
  /** Pasang kode; pemeriksaannya terjadi pada pengiriman pertama. */
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code")).trim();
    if (code) void setCode(code);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label htmlFor="code" className="font-medium">
        Kode pribadi
      </label>
      <input
        id="code"
        name="code"
        type="password"
        autoComplete="current-password"
        autoCapitalize="none"
        spellCheck={false}
        required
        className="w-full rounded-lg border border-foreground/30 bg-background px-3 py-2 font-mono text-base"
      />
      <button className={buttonClass}>Pasang di perangkat ini</button>
    </form>
  );
}

/** Pasang atau lepas pencatatan nilai di perangkat ini. */
export function DeviceSetup() {
  const { code, entries, unsent } = useStudyLog();
  const isDenied = useStudySync() === "denied";

  if (!code || isDenied) {
    return (
      <>
        <CodeForm />
        {isDenied && (
          <p
            role="alert"
            className="text-sm font-medium text-red-700 dark:text-red-400"
          >
            Kodenya ditolak server. Periksa lagi, lalu coba sekali lagi.
          </p>
        )}
      </>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p>
        Perangkat ini sudah mencatat nilai. {entries.length} isian tersimpan di
        sini.
      </p>
      <SyncLine />
      <Link href="/belajar" className={`${buttonClass} flex items-center`}>
        Buka daftar modul
      </Link>
      <button
        type="button"
        disabled={unsent.length > 0}
        onClick={forgetDevice}
        className={buttonClass}
      >
        Lepas dari perangkat ini
      </button>
      {unsent.length > 0 && (
        <p className="text-sm opacity-80">
          Bisa dilepas setelah semua isian terkirim, supaya tidak ada yang
          hilang.
        </p>
      )}
    </div>
  );
}

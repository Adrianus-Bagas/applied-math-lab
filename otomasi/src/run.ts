import { spawnSync } from "node:child_process";

export interface RunOptions {
  cwd?: string;
  /** Tambahan lingkungan; satu-satunya cara memberi rahasia ke proses anak. */
  env?: Record<string, string>;
  input?: string;
}

/** Jalankan program sampai selesai dan kembalikan stdout; melempar `CommandError` bila gagal. */
export type Run = (program: string, arg: string[], opsi?: RunOptions) => string;

/** Program keluar dengan kode selain 0. `keluaran` = ekor stdout + stderr untuk laporan. */
export class CommandError extends Error {
  constructor(
    program: string,
    readonly kode: number | null,
    readonly keluaran: string,
  ) {
    super(`${program} gagal (kode ${kode ?? "sinyal"})\n${keluaran}`);
  }
}

const RAHASIA = /^(TELEGRAM_|ELEVENLABS_|SMTP_|LAB_BELAJAR_)/;

/** Lingkungan proses anak tanpa token; yang membutuhkan token menerimanya lewat `env`. */
function safeEnvironment(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !RAHASIA.test(k)),
  );
}

/** Baris terakhir teks, cukup untuk satu pesan Telegram. */
export function lastLines(teks: string, jumlah: number): string {
  return teks.trimEnd().split("\n").slice(-jumlah).join("\n");
}

/** `Run` sungguhan. Sinkron, karena runner memang mengerjakan satu hal pada satu waktu. */
export const runCommand: Run = (program, arg, opsi = {}) => {
  const h = spawnSync(program, arg, {
    cwd: opsi.cwd,
    env: { ...safeEnvironment(), ...opsi.env },
    input: opsi.input ?? "",
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (h.error) throw h.error;
  if (h.status !== 0)
    throw new CommandError(
      program,
      h.status,
      lastLines(`${h.stdout}\n${h.stderr}`, 25),
    );
  return h.stdout;
};

import type { Config } from "./config.js";
import type { Smtp } from "./mail.js";
import type { Run } from "./run.js";
import type { Messenger } from "./telegram.js";

/** Semua yang dibutuhkan satu pekerjaan; tes mengganti `run`, `kirim`, dan `kini`. */
export interface Context {
  config: Config;
  run: Run;
  kirim: Messenger;
  kini: () => Date;
  /** Key ElevenLabs kanal; hanya diteruskan ke `media vo`. */
  kunciVo?: string;
  /** SMTP untuk email Belajar; tanpa ini email ditolak. */
  smtp?: Smtp;
}

import { createHash } from "node:crypto";
import {
  appendFile,
  mkdir,
  readdir,
  readFile,
  rename,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Meta, SourceRequest } from "./sources/types.js";
import { shiftDays, toWibIso } from "./time.js";

const AKHIRAN = /\.(json|html)\.gz$/;

/** Sidik SHA-256 dalam heksadesimal. */
const sha256 = (isi: Uint8Array) =>
  createHash("sha256").update(isi).digest("hex");

// Tulis ke nama sementara lalu rename: pembaca tidak pernah melihat berkas setengah jadi.
async function writeAtomic(jalur: string, isi: Uint8Array | string) {
  await writeFile(`${jalur}.tmp`, isi, { flag: "wx" });
  await rename(`${jalur}.tmp`, jalur);
}

/**
 * Arsip mentah = sumber kebenaran (L1-DESAIN §3):
 * <akar>/<sumber>/<YYYY>/<MM>/<DD>/<YYYYMMDDTHHMMSS>-<kunci>.<json|html>.gz  (waktu WIB)
 * ditemani <...>.meta.json (URL dan parameter, yang tidak ada di respons) dan SHA256SUMS per hari.
 */
export class Archive {
  constructor(private readonly akar: string) {}

  /** Arsipkan satu respons mentah beserta meta dan checksum-nya. */
  async save(
    sumber: string,
    p: SourceRequest,
    mentah: Uint8Array,
    waktu: Date,
    format: "json" | "html" = "json",
  ): Promise<{ arsip: string; meta: Meta }> {
    const iso = toWibIso(waktu);
    const nama = `${iso.replaceAll(/[-:]/g, "")}-${p.kunci}`;
    const folder = join(sumber, ...iso.slice(0, 10).split("-"));
    const arsip = join(folder, `${nama}.${format}.gz`);
    const meta: Meta = {
      sumber,
      ...p,
      diambilPada: waktu.toISOString(),
      sha256: sha256(mentah),
    };
    const gz = gzipSync(mentah);
    await mkdir(join(this.akar, folder), { recursive: true });
    // Meta lebih dulu: berkas .gz yang terlihat selalu sudah punya meta.
    await writeAtomic(this.metaPath(arsip), JSON.stringify(meta, null, 2));
    await writeAtomic(join(this.akar, arsip), gz);
    await appendFile(
      join(this.akar, folder, "SHA256SUMS"),
      `${sha256(gz)}  ${nama}.${format}.gz\n`,
    );
    return { arsip, meta };
  }

  /** Baca arsip dan pastikan isinya masih cocok dengan SHA-256 di meta. */
  async read(arsip: string): Promise<{ mentah: Uint8Array; meta: Meta }> {
    const mentah = gunzipSync(await readFile(join(this.akar, arsip)));
    const meta = JSON.parse(
      await readFile(this.metaPath(arsip), "utf8"),
    ) as Meta;
    if (sha256(mentah) !== meta.sha256) {
      throw new Error(`arsip rusak (SHA-256 tidak cocok): ${arsip}`);
    }
    return { mentah, meta };
  }

  /** Berkas arsip dengan tanggal ambil (WIB) dalam [dari, sampai], urut waktu. */
  async *list(sumber: string, dari: string, sampai: string) {
    for (let t = dari; t <= sampai; t = shiftDays(t, 1)) {
      const folder = join(sumber, ...t.split("-"));
      const isi = await readdir(join(this.akar, folder)).catch(
        (g: NodeJS.ErrnoException) => {
          if (g.code === "ENOENT") return [];
          throw g;
        },
      );
      for (const n of isi.filter((n) => AKHIRAN.test(n)).sort()) {
        yield join(folder, n);
      }
    }
  }

  /** Jalur berkas meta pendamping satu arsip. */
  private metaPath(arsip: string): string {
    return join(this.akar, arsip.replace(AKHIRAN, ".meta.json"));
  }
}

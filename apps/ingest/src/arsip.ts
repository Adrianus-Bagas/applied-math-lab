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
import type { Meta, Permintaan } from "./sumber/tipe.js";
import { geserHari, isoWib } from "./waktu.js";

const sha256 = (isi: Uint8Array) =>
  createHash("sha256").update(isi).digest("hex");

// Tulis ke nama sementara lalu rename: pembaca tidak pernah melihat berkas setengah jadi.
async function tulisAtomik(jalur: string, isi: Uint8Array | string) {
  await writeFile(`${jalur}.tmp`, isi, { flag: "wx" });
  await rename(`${jalur}.tmp`, jalur);
}

/**
 * Arsip mentah = sumber kebenaran (L1-DESAIN §3):
 * <akar>/<sumber>/<YYYY>/<MM>/<DD>/<YYYYMMDDTHHMMSS>-<kunci>.json.gz  (waktu WIB)
 * ditemani <...>.meta.json (URL dan parameter, yang tidak ada di respons) dan SHA256SUMS per hari.
 */
export class Arsip {
  constructor(private readonly akar: string) {}

  async simpan(
    sumber: string,
    p: Permintaan,
    mentah: Uint8Array,
    waktu: Date,
  ): Promise<{ arsip: string; meta: Meta }> {
    const iso = isoWib(waktu);
    const nama = `${iso.replaceAll(/[-:]/g, "")}-${p.kunci}`;
    const folder = join(sumber, ...iso.slice(0, 10).split("-"));
    const arsip = join(folder, `${nama}.json.gz`);
    const meta: Meta = {
      sumber,
      ...p,
      diambilPada: waktu.toISOString(),
      sha256: sha256(mentah),
    };
    const gz = gzipSync(mentah);
    await mkdir(join(this.akar, folder), { recursive: true });
    // Meta lebih dulu: berkas .gz yang terlihat selalu sudah punya meta.
    await tulisAtomik(this.jalurMeta(arsip), JSON.stringify(meta, null, 2));
    await tulisAtomik(join(this.akar, arsip), gz);
    await appendFile(
      join(this.akar, folder, "SHA256SUMS"),
      `${sha256(gz)}  ${nama}.json.gz\n`,
    );
    return { arsip, meta };
  }

  async baca(arsip: string): Promise<{ mentah: Uint8Array; meta: Meta }> {
    const mentah = gunzipSync(await readFile(join(this.akar, arsip)));
    const meta = JSON.parse(
      await readFile(this.jalurMeta(arsip), "utf8"),
    ) as Meta;
    if (sha256(mentah) !== meta.sha256) {
      throw new Error(`arsip rusak (SHA-256 tidak cocok): ${arsip}`);
    }
    return { mentah, meta };
  }

  /** Berkas arsip dengan tanggal ambil (WIB) dalam [dari, sampai], urut waktu. */
  async *daftar(sumber: string, dari: string, sampai: string) {
    for (let t = dari; t <= sampai; t = geserHari(t, 1)) {
      const folder = join(sumber, ...t.split("-"));
      const isi = await readdir(join(this.akar, folder)).catch(
        (g: NodeJS.ErrnoException) => {
          if (g.code === "ENOENT") return [];
          throw g;
        },
      );
      for (const n of isi.filter((n) => n.endsWith(".json.gz")).sort()) {
        yield join(folder, n);
      }
    }
  }

  private jalurMeta(arsip: string): string {
    return join(this.akar, arsip.replace(/\.json\.gz$/, ".meta.json"));
  }
}

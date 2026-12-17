import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { type Decision, saveDecision } from "./notes.js";
import { findEpisode } from "./units.js";

/** Urutan tahap runner lama (`kanal/pipeline/jalan.sh`). */
const TAHAP =
  "ide lds naskah verifikasi vo animasi render_draf qa render_final paket unggah".split(
    " ",
  );

/**
 * Keputusan yang tersirat dari tahap lama. `qa` di runner lama berarti draf MENUNGGU QA, jadi QA
 * baru dianggap lolos sejak `render_final`.
 */
function impliedDecisions(tahap: string): Decision[] {
  const n = TAHAP.indexOf(tahap);
  const sejak: [Decision, string][] = [
    ["naskah", "naskah"],
    ["qa", "render_final"],
    ["unggah", "unggah"],
  ];
  return sejak.filter(([, t]) => n >= TAHAP.indexOf(t)).map(([k]) => k);
}

/** Impor `~mui/status/*.yaml` ke mui-catatan. Waktunya waktu lama, jadi impor ulang tidak menggandakan. */
export function importLegacyStatus(
  akar: string,
  folder: string,
  catatan: string,
): string[] {
  const hasil: string[] = [];
  for (const b of readdirSync(folder).sort()) {
    if (!b.endsWith(".yaml")) continue;
    const isi = readFileSync(path.join(folder, b), "utf8");
    const tahap = /^tahap:\s*(\S+)/m.exec(isi)?.[1] ?? "";
    const waktu = /^diperbarui:\s*(\S+)/m.exec(isi)?.[1] ?? "";
    const ep = path.basename(b, ".yaml");
    try {
      const keputusan = impliedDecisions(tahap);
      if (keputusan.length === 0) {
        hasil.push(`${ep} [${tahap}]: tanpa keputusan`);
        continue;
      }
      const unit = findEpisode(akar, ep);
      saveDecision(catatan, unit.id, keputusan, new Date(waktu).toISOString());
      hasil.push(`${unit.id} [${tahap}]: ${keputusan.join(", ")}`);
    } catch (e) {
      const ada = (e as NodeJS.ErrnoException).code === "EEXIST";
      hasil.push(`${ep}: ${ada ? "sudah diimpor" : (e as Error).message}`);
    }
  }
  return hasil;
}

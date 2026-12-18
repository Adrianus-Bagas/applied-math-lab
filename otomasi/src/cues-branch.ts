import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Context } from "./context.js";
import { runMedia } from "./media-tool.js";
import type { Video } from "./units.js";

/** Satu-satunya branch yang boleh ditulis VPS di repo publik (LAB-ADR-016 §2). */
const CABANG = "vps/hasil";

/**
 * Kirim `cues.json` satu video ke branch `vps/hasil` tanpa menyentuh salinan kerja.
 *
 * Commit dirakit langsung dari objek git dengan indeks sementara, jadi `main` di VPS tetap bersih
 * dan `git pull --ff-only` selalu aman. Claude memindahkan isinya ke `main` lalu menghapus branch.
 */
export function pushCues(k: Context, v: Video, pesan: string): string {
  const berkas = `${v.folder}/cues.json`;
  const folder = mkdtempSync(path.join(tmpdir(), "cues-"));
  const indeks = { GIT_INDEX_FILE: path.join(folder, "indeks") };
  /** git di repo; tanpa baris baru di akhir. */
  const git = (...arg: string[]) =>
    k.run("git", arg, { cwd: k.config.akar, env: indeks }).trimEnd();
  try {
    git("fetch", "-q", "--prune", "origin");
    const ada = git("ls-remote", "--heads", "origin", CABANG) !== "";
    const induk = git("rev-parse", ada ? `origin/${CABANG}` : "origin/main");
    const salinan = path.join(folder, "cues.json");
    if (git("ls-tree", "--name-only", induk, berkas) !== "")
      writeFileSync(salinan, git("show", `${induk}:${berkas}`));
    runMedia(k, ["gabung", v.pilar, v.nama, salinan]);
    git("read-tree", induk);
    const blob = git("hash-object", "-w", salinan);
    git("update-index", "--add", "--cacheinfo", `100644,${blob},${berkas}`);
    const pohon = git("write-tree");
    if (pohon === git("rev-parse", `${induk}^{tree}`))
      return "cues tidak berubah";
    const baru = git(
      "-c",
      "user.name=MUI VPS",
      "-c",
      "user.email=mui-vps@users.noreply.github.com",
      "commit-tree",
      pohon,
      "-p",
      induk,
      "-m",
      pesan,
    );
    git("push", "-q", "origin", `${baru}:refs/heads/${CABANG}`);
    return `cues di-push ke ${CABANG} (${baru.slice(0, 7)})`;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

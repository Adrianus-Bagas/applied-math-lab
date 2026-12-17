import { existsSync } from "node:fs";
import path from "node:path";
import type { Unit } from "@lab/unit";
import type { Context } from "./context.js";
import { listFinals } from "./drive.js";
import { readVoices, type SceneVoice, staleScenes } from "./media-tool.js";
import { type Decision, loadDecisions } from "./notes.js";
import { episodeName } from "./units.js";

export type Stage =
  "rencana" | "naskah" | "vo" | "animasi" | "final" | "terbit";

/** Bukti yang ada untuk satu episode. */
export interface Evidence {
  naskah: boolean;
  vo: Record<string, SceneVoice>;
  kode: boolean;
  /** `undefined` = Drive tidak terjangkau. */
  final: boolean | undefined;
  keputusan: ReadonlySet<Decision>;
}

export interface StageResult {
  tahap: Stage;
  /** Yang seharusnya sudah ada sebelum tahap ini, tetapi belum. */
  kurang: string[];
}

/**
 * Tahap dihitung dari bukti, tidak disimpan (OTOMASI_V3 §2): tahap terjauh yang terbukti, ditambah
 * daftar yang terlewat di belakangnya. Fungsi murni, jadi hasilnya selalu sama untuk bukti yang sama.
 */
export function computeStage(b: Evidence): StageResult {
  if (b.keputusan.has("unggah")) return { tahap: "terbit", kurang: [] };
  const basi = staleScenes(b.vo);
  const langkah: [Stage, boolean, string][] = [
    ["naskah", b.naskah, "naskah"],
    ["naskah", b.keputusan.has("naskah"), "persetujuan naskah"],
    [
      "vo",
      Object.keys(b.vo).length > 0 && basi.length === 0,
      basi.length > 0 ? `VO ${basi.join(", ")}` : "VO",
    ],
    ["animasi", b.kode, "animasi"],
    ["animasi", b.keputusan.has("qa"), "QA"],
    ["final", b.final === true, "final"],
  ];
  const terjauh = langkah.findLastIndex(([, ada]) => ada);
  const tahap = langkah[terjauh]?.[0] ?? "rencana";
  return {
    tahap,
    kurang: langkah
      .filter(([t, ada], i) => !ada && (i < terjauh || t === tahap))
      .map(([, , nama]) => nama),
  };
}

/** Kumpulkan bukti semua episode sekaligus: satu panggilan `media` dan satu panggilan Drive. */
export function readStages(
  k: Context,
  unit: Unit[],
): { tahap: Map<string, StageResult>; driveTerbaca: boolean } {
  const suara = readVoices(k, unit.map(episodeName));
  const final = listFinals(k);
  const keputusan = loadDecisions(k.config.catatan);
  const tahap = new Map(
    unit.map((u) => {
      const ep = episodeName(u);
      const folder = path.join(k.config.akar, "kanal/episodes", ep);
      return [
        u.id,
        computeStage({
          naskah: existsSync(path.join(folder, "naskah.txt")),
          vo: suara[ep] ?? {},
          kode: existsSync(path.join(folder, `${ep}.py`)),
          final: final?.has(ep),
          keputusan: keputusan.get(u.id) ?? new Set(),
        }),
      ];
    }),
  );
  return { tahap, driveTerbaca: final !== undefined };
}

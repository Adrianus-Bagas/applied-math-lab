import type { Context } from "../context.js";
import { describeJob, type Job, type JobQueue } from "../queue.js";
import { findAnyUnit, findVideo } from "../units.js";
import { pullRepository } from "./common.js";
import { renderDraft } from "./draft.js";
import { renderFinal } from "./final.js";
import {
  precheckMaterial,
  sendDraftPdf,
  sendMaterial,
  sendRetrySheet,
} from "./study.js";
import { recordVoiceover } from "./voiceover.js";

/** Kerjakan satu job dengan repo terbaru. */
async function runJob(k: Context, job: Job): Promise<void> {
  pullRepository(k);
  if (
    ["pdf", "kirim", "ujiemail", "precek", "ulang", "ujiulang"].includes(
      job.jenis,
    )
  ) {
    const materi = findAnyUnit(k.config.akar, job.unit);
    if (job.jenis === "pdf") await sendDraftPdf(k, materi);
    else if (job.jenis === "precek") await precheckMaterial(k, materi);
    else if (job.jenis === "ulang" || job.jenis === "ujiulang")
      await sendRetrySheet(k, materi, job.jenis === "ujiulang");
    else await sendMaterial(k, materi, job.jenis === "ujiemail");
    return;
  }
  const video = findVideo(k.config.akar, job.unit);
  if (job.jenis === "vo")
    await recordVoiceover(k, video, job.scene, job.otomatis === true);
  else if (job.jenis === "draf") await renderDraft(k, video, job.scene);
  else await renderFinal(k, video);
}

/** Kosongkan antrean satu per satu. Satu job gagal dilaporkan dan tidak menghentikan yang lain. */
export async function drainQueue(k: Context, antrean: JobQueue): Promise<void> {
  for (const job of antrean.takeAbandoned())
    await k.kirim.text(
      `❌ ${describeJob(job)} terputus di tengah jalan. Tidak diulang otomatis; kirim lagi perintahnya.`,
    );
  for (let a = antrean.take(); a; a = antrean.take()) {
    console.log(`mulai ${describeJob(a.job)}`);
    try {
      await runJob(k, a.job);
      console.log(`selesai ${describeJob(a.job)}`);
    } catch (e) {
      console.error((e as Error).stack);
      await k.kirim.text(
        `❌ ${describeJob(a.job)} gagal\n${(e as Error).message}`,
      );
    } finally {
      a.done();
    }
  }
}

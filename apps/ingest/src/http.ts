import { setTimeout as sleep } from "node:timers/promises";

const USER_AGENT =
  "applied-math-lab-ingest/0.1 (+https://github.com/Adrianus-Bagas/applied-math-lab)";

/** Sumber menolak kita: berhenti, jangan dicoba lagi dan jangan diakali (L1-DESAIN §4). */
export class SourceRejectedError extends Error {}

export interface FetchOptions {
  percobaan?: number;
  backoffMs?: number;
  batasWaktuMs?: number;
}

/** Isi halaman HTML yang terbaca (judul lalu teks), supaya alert memuat alasan penolakan. */
export function summarizeHtml(html: string, maks = 300): string {
  const teks = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Halaman yang isinya hanya skrip tidak punya teks: tampilkan awalnya apa adanya.
  return (teks || html.trim()).slice(0, maks);
}

/** GET yang hanya menerima JSON; galat sementara dicoba ulang dengan backoff 2^k. */
export async function fetchJson(
  url: string,
  {
    percobaan = 3,
    backoffMs = 10_000,
    batasWaktuMs = 90_000,
  }: FetchOptions = {},
): Promise<Uint8Array> {
  for (let ke = 1; ; ke++) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(batasWaktuMs),
      });
      if ([401, 403, 451].includes(r.status)) {
        throw new SourceRejectedError(`HTTP ${r.status} dari ${url}`);
      }
      if (!r.ok) throw new Error(`HTTP ${r.status} dari ${url}`);
      const isi = new Uint8Array(await r.arrayBuffer());
      const teks = new TextDecoder().decode(isi);
      try {
        JSON.parse(teks);
      } catch {
        // 200 berisi HTML biasanya halaman CAPTCHA atau pemeliharaan.
        throw new SourceRejectedError(
          `respons bukan JSON dari ${url}: ${summarizeHtml(teks)}`,
        );
      }
      return isi;
    } catch (galat) {
      if (galat instanceof SourceRejectedError || ke >= percobaan) throw galat;
      await sleep(backoffMs * 2 ** (ke - 1));
    }
  }
}

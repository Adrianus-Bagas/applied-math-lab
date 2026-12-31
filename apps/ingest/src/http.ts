import { setTimeout as sleep } from "node:timers/promises";
import type { FormPage } from "./sources/types.js";

const USER_AGENT =
  "applied-math-lab-ingest/0.1 (+https://github.com/Adrianus-Bagas/applied-math-lab)";

/** Sumber menolak kita: berhenti, jangan dicoba lagi dan jangan diakali (L1-DESAIN §4). */
export class SourceRejectedError extends Error {}

/** 403 pada formulir: token kedaluwarsa atau penolakan; FormSession yang membedakannya. */
class ForbiddenError extends SourceRejectedError {}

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

/** Jalankan `kerja`; galat sementara dicoba ulang dengan backoff 2^k, penolakan tidak. */
async function withRetry<T>(
  { percobaan = 3, backoffMs = 10_000 }: FetchOptions,
  kerja: () => Promise<T>,
): Promise<T> {
  for (let ke = 1; ; ke++) {
    try {
      return await kerja();
    } catch (galat) {
      if (galat instanceof SourceRejectedError || ke >= percobaan) throw galat;
      await sleep(backoffMs * 2 ** (ke - 1));
    }
  }
}

/** Lempar bila status bukan 2xx; 401/403/451 berarti sumber menolak kita. */
function checkStatus(r: Response, url: string): void {
  if ([401, 403, 451].includes(r.status)) {
    throw new SourceRejectedError(`HTTP ${r.status} dari ${url}`);
  }
  if (!r.ok) throw new Error(`HTTP ${r.status} dari ${url}`);
}

/** GET yang hanya menerima JSON; galat sementara dicoba ulang dengan backoff 2^k. */
export async function fetchJson(
  url: string,
  opsi: FetchOptions = {},
): Promise<Uint8Array> {
  return withRetry(opsi, async () => {
    const r = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(opsi.batasWaktuMs ?? 90_000),
    });
    checkStatus(r, url);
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
  });
}

/** Nilai isian tersembunyi `csrf_token` di halaman formulir. */
function findToken(html: string): string | undefined {
  const isian = /<input\b[^>]*\bname=["']csrf_token["'][^>]*>/i.exec(html)?.[0];
  return isian && /\bvalue=["']([^"']+)["']/i.exec(isian)?.[1];
}

/**
 * Satu sesi formulir web, dipakai seperti halaman aslinya: buka halaman, simpan cookie dan token,
 * lalu kirim isian berkali-kali. Token yang kedaluwarsa dijawab 403, jadi halaman dibuka ulang
 * satu kali; 403 pada token yang baru berarti penolakan sungguhan.
 */
export class FormSession {
  private readonly cookie = new Map<string, string>();
  private token?: string;

  constructor(
    private readonly halaman: FormPage,
    private readonly opsi: FetchOptions & { jedaMs?: number } = {},
  ) {}

  /** Kirim satu isian dan kembalikan HTML mentahnya. */
  async submit(
    url: string,
    isian: Record<string, string>,
  ): Promise<Uint8Array> {
    const baru = this.token === undefined;
    if (baru) await this.open();
    try {
      return await this.post(url, isian);
    } catch (galat) {
      if (baru || !(galat instanceof ForbiddenError)) throw galat;
      await sleep(this.jeda);
      await this.open();
      return this.post(url, isian);
    }
  }

  /** Jeda sopan antarpermintaan di dalam sesi. */
  private get jeda(): number {
    return this.opsi.jedaMs ?? 5_000;
  }

  /** Buka halaman formulir dengan sesi kosong, ambil token, lalu beri jeda. */
  private async open(): Promise<void> {
    this.cookie.clear();
    this.token = undefined;
    const { url } = this.halaman;
    const html = await withRetry(this.opsi, async () => {
      const r = await this.request(url);
      checkStatus(r, url);
      return r.text();
    });
    this.token = findToken(html);
    if (!this.token) {
      throw new SourceRejectedError(
        `token tidak ada di ${url}: ${summarizeHtml(html)}`,
      );
    }
    await sleep(this.jeda);
  }

  /** POST isian beserta token; respons tanpa penanda dianggap penolakan. */
  private async post(
    url: string,
    isian: Record<string, string>,
  ): Promise<Uint8Array> {
    return withRetry(this.opsi, async () => {
      // Sebagian situs mengganti token lewat cookie setiap kali formulir dikirim.
      const dariCookie = [...this.cookie].find(([n]) => /csrf/i.test(n))?.[1];
      const r = await this.request(url, {
        method: "POST",
        body: new URLSearchParams({
          csrf_token: dariCookie ?? this.token ?? "",
          ...isian,
        }),
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (r.status === 403) throw new ForbiddenError(`HTTP 403 dari ${url}`);
      checkStatus(r, url);
      const isi = new Uint8Array(await r.arrayBuffer());
      const teks = new TextDecoder().decode(isi);
      if (!teks.includes(this.halaman.penanda)) {
        throw new SourceRejectedError(
          `respons tanpa "${this.halaman.penanda}" dari ${url}: ${summarizeHtml(teks)}`,
        );
      }
      return isi;
    });
  }

  /** Satu permintaan dengan User-Agent jujur; cookie dikirim dan diperbarui. */
  private async request(url: string, init: RequestInit = {}) {
    const cookie = [...this.cookie].map(([n, v]) => `${n}=${v}`).join("; ");
    const r = await fetch(url, {
      ...init,
      redirect: "manual",
      headers: {
        "User-Agent": USER_AGENT,
        ...(cookie && { Cookie: cookie }),
        ...(init.headers as Record<string, string>),
      },
      signal: AbortSignal.timeout(this.opsi.batasWaktuMs ?? 90_000),
    });
    for (const c of r.headers.getSetCookie()) {
      const [, nama, nilai] = /^([^=;]+)=([^;]*)/.exec(c) ?? [];
      if (nama !== undefined) this.cookie.set(nama.trim(), nilai ?? "");
    }
    return r;
  }
}

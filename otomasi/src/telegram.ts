import { openAsBlob } from "node:fs";
import path from "node:path";

/** Saluran laporan ke Bagas; tes memakai tiruan. */
export interface Messenger {
  /** Kirim teks. Kegagalan hanya dicatat: pekerjaan tidak boleh batal karena Telegram mati. */
  text(isi: string): Promise<void>;
  /** Kirim berkas audio, video, atau dokumen (PDF). */
  media(
    jenis: "audio" | "video" | "document",
    berkas: string,
    keterangan: string,
  ): Promise<void>;
}

/** Batas satu pesan Telegram, dengan sedikit ruang. */
const BATAS = 4000;

/** Pengirim lewat Bot API. Token berada di URL, jadi URL tidak pernah ikut ke pesan galat. */
export function createTelegram(token: string, obrolan: string): Messenger {
  /**
   * Panggil satu metode Bot API; galat dicatat ke log. Gagal di jaringan dicoba ulang sekali: setelah
   * render panjang, koneksi lama yang disimpan fetch bisa sudah diputus di tengah jalan.
   */
  const call = async (metode: string, isi: FormData): Promise<void> => {
    isi.set("chat_id", obrolan);
    for (let coba = 1; coba <= 2; coba++) {
      try {
        const r = await fetch(
          `https://api.telegram.org/bot${token}/${metode}`,
          { method: "POST", body: isi, signal: AbortSignal.timeout(300_000) },
        );
        if (!r.ok) console.error(`Telegram ${metode}: HTTP ${r.status}`);
        return;
      } catch (e) {
        const sebab = (e as { cause?: { code?: string } }).cause?.code ?? "";
        console.error(
          `Telegram ${metode} (${coba}): ${(e as Error).name} ${sebab}`,
        );
        if ((e as Error).name !== "TypeError" || coba === 2) return;
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  };
  return {
    text: (isi) => {
      const f = new FormData();
      f.set("text", isi.length > BATAS ? `…${isi.slice(-BATAS)}` : isi);
      return call("sendMessage", f);
    },
    media: async (jenis, berkas, keterangan) => {
      const f = new FormData();
      f.set("caption", keterangan);
      if (jenis === "video") f.set("supports_streaming", "true");
      f.set(jenis, await openAsBlob(berkas), path.basename(berkas));
      const metode = {
        video: "sendVideo",
        audio: "sendAudio",
        document: "sendDocument",
      };
      await call(metode[jenis], f);
    },
  };
}

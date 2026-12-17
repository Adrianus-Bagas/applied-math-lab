import { openAsBlob } from "node:fs";
import path from "node:path";

/** Saluran laporan ke Bagas; tes memakai tiruan. */
export interface Messenger {
  /** Kirim teks. Kegagalan hanya dicatat: pekerjaan tidak boleh batal karena Telegram mati. */
  text(isi: string): Promise<void>;
  /** Kirim berkas audio atau video. */
  media(
    jenis: "audio" | "video",
    berkas: string,
    keterangan: string,
  ): Promise<void>;
}

/** Batas satu pesan Telegram, dengan sedikit ruang. */
const BATAS = 4000;

/** Pengirim lewat Bot API. Token berada di URL, jadi URL tidak pernah ikut ke pesan galat. */
export function createTelegram(token: string, obrolan: string): Messenger {
  /** Panggil satu metode Bot API; galat dicatat ke log. */
  const call = async (metode: string, isi: FormData): Promise<void> => {
    isi.set("chat_id", obrolan);
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/${metode}`, {
        method: "POST",
        body: isi,
        signal: AbortSignal.timeout(300_000),
      });
      if (!r.ok) console.error(`Telegram ${metode}: HTTP ${r.status}`);
    } catch (e) {
      console.error(`Telegram ${metode}: ${(e as Error).name}`);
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
      await call(jenis === "video" ? "sendVideo" : "sendAudio", f);
    },
  };
}

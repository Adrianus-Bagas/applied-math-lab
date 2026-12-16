import { z } from "zod";
import { bacaJson, type Sumber } from "./tipe.js";

// Per 16 Des 2026 daftar posnya kosong. Diambil sekali sehari hanya untuk tahu kapan hidup lagi;
// begitu ada isinya, tugas sengaja gagal supaya peringatan terkirim dan parser ditulis.
const Respons = z.object({
  result: z.object({ features: z.array(z.unknown()) }),
});

export const petabencana: Sumber = {
  nama: "petabencana",
  berentang: false,
  hariBawaan: 1,
  permintaan: () => [
    {
      kunci: "floodgauges",
      url: "https://data.petabencana.id/floodgauges?admin=ID-JK&geoformat=geojson",
      param: {},
    },
  ],
  urai(mentah) {
    const n = Respons.parse(bacaJson(mentah)).result.features.length;
    if (n > 0) {
      throw new Error(
        `PetaBencana hidup lagi (${n} pos): tulis parsernya, atau matikan timer petabencana`,
      );
    }
    return { ditolak: [] };
  },
};

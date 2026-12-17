// Thread komputasi untuk tes, memakai jalankanThread hasil build yang sama dengan produksi.
import { GalatPermanen } from "../../dist/pekerjaan/tipe.js";
import { jalankanThread } from "../../dist/thread.js";

const sibuk = (ms) => {
  const akhir = performance.now() + ms;
  while (performance.now() < akhir); // loop sinkron: memblokir event loop thread ini
};

await jalankanThread({
  "uji.kerja": ({ payload, progres }) => {
    switch (payload.mode) {
      case "echo":
        progres({ tahap: "mulai" });
        return { echo: payload.x };
      case "sibuk":
        sibuk(payload.x);
        return { selesai: true };
      case "cerewet":
        for (let i = 0; i <= payload.x; i++) progres({ i });
        sibuk(200);
        return { selesai: true };
      case "galat":
        throw new TypeError("sementara");
      case "permanen":
        throw new GalatPermanen("input mustahil");
      case "nan":
        return { dalam: { nilai: 0 / 0 } };
      case "keluar":
        return process.exit(3);
      case "heap": {
        const a = [];
        for (;;) a.push({ i: a.length, s: String(a.length) });
      }
    }
  },
});

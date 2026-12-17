// Thread komputasi untuk tes, memakai runThread hasil build yang sama dengan produksi.
import { PermanentError } from "../../dist/jobs/types.js";
import { runThread } from "../../dist/thread.js";

/** Sibuk selama `ms` milidetik. */
const busyWait = (ms) => {
  const akhir = performance.now() + ms;
  while (performance.now() < akhir); // loop sinkron: memblokir event loop thread ini
};

await runThread({
  "uji.kerja": ({ payload, reportProgress }) => {
    switch (payload.mode) {
      case "echo":
        reportProgress({ tahap: "mulai" });
        return { echo: payload.x };
      case "sibuk":
        busyWait(payload.x);
        return { selesai: true };
      case "cerewet":
        for (let i = 0; i <= payload.x; i++) reportProgress({ i });
        busyWait(200);
        return { selesai: true };
      case "galat":
        throw new TypeError("sementara");
      case "permanen":
        throw new PermanentError("input mustahil");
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

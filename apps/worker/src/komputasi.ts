import { PEKERJAAN } from "./pekerjaan/index.js";
import { jalankanThread } from "./thread.js";

// Titik masuk thread komputasi; dibuat sekali per job oleh Pekerja.
await jalankanThread(PEKERJAAN);

import { PEKERJAAN } from "./jobs/index.js";
import { runThread } from "./thread.js";

// Titik masuk thread komputasi; dibuat sekali per job oleh Worker.
await runThread(PEKERJAAN);

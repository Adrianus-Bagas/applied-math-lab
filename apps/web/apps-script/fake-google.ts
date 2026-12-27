// Tiruan layanan Google secukupnya, supaya Code.gs bisa dijalankan dan diuji di Node.
import { readFileSync } from "node:fs";
import vm from "node:vm";

type Cell = string | number | Date;

/** Memuat Code.gs dengan spreadsheet, cache, dan kunci tiruan yang masih kosong. */
export function loadScript() {
  const sheets = new Map<string, Cell[][]>();
  const cache = new Map<string, { value: string; expires: number }>();
  /** `writable: false` meniru spreadsheet yang tidak bisa ditulis. */
  const state = { locked: false, writable: true };

  /** Tab tiruan; metode tata letak tidak perlu melakukan apa pun. */
  const openSheet = (name: string) => ({
    appendRow(row: Cell[]) {
      if (!state.writable) throw new Error("spreadsheet terkunci");
      sheets.get(name)!.push(row);
    },
    getRange: () => ({ setNumberFormat() {}, setWrap() {} }),
    setColumnWidth() {},
    setFrozenRows() {},
  });

  const context = vm.createContext({
    Date,
    console: { error() {} },
    CacheService: {
      getScriptCache: () => ({
        get(key: string) {
          const entry = cache.get(key);
          return entry && entry.expires > Date.now() ? entry.value : null;
        },
        put(key: string, value: string, seconds: number) {
          cache.set(key, { value, expires: Date.now() + seconds * 1000 });
        },
      }),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (text: string) => ({ setMimeType: () => text }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() {
          if (state.locked) throw new Error("kunci masih dipegang");
          state.locked = true;
        },
        releaseLock() {
          state.locked = false;
        },
      }),
    },
    SpreadsheetApp: {
      flush() {},
      getActiveSpreadsheet: () => ({
        getSheetByName: (name: string) =>
          sheets.has(name) ? openSheet(name) : null,
        insertSheet(name: string) {
          sheets.set(name, []);
          return openSheet(name);
        },
        setSpreadsheetTimeZone() {},
      }),
    },
  });
  const run = (code: string): unknown => vm.runInContext(code, context);
  run(readFileSync(new URL("./Code.gs", import.meta.url), "utf8"));
  const { doGet, doPost } = context as {
    doGet: () => string;
    doPost: (event: { postData: { contents: string } }) => string;
  };

  return {
    state,
    /** Nilai konstanta di Code.gs. */
    constant: (name: string) => run(name),
    /** Isi tab laporan, termasuk baris judul. */
    rows: () => sheets.get("Laporan lembar") ?? [],
    get: () => JSON.parse(doGet()),
    post: (body: string) =>
      JSON.parse(doPost({ postData: { contents: body } })),
  };
}

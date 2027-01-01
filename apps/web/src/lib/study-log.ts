import { apiUrl } from "./api-url";

// Nilai dan catatan belajar. Selalu disimpan di perangkat dulu, lalu dikirim ke API; yang belum
// terkirim dicoba lagi sampai berhasil. Bentuk kiriman = StudyEntry di apps/api/src/study/entry.ts.

export type Grade = "b" | "s" | "x" | "-" | "?";

export type StudyEntry = {
  id: string;
  unit: string;
  /** ISO 8601 UTC menurut jam perangkat. */
  waktu: string;
} &
  /** `nilai` kosong = nilai sebelumnya dibatalkan. */
  (
    | { jenis: "nilai"; latihan: string; nilai: Grade | "" }
    | { jenis: "catatan"; teks: string }
  );

/** Isi entri tanpa id dan waktu, yang diberikan saat disimpan. */
export type NewEntry =
  | { unit: string; jenis: "nilai"; latihan: string; nilai: Grade | "" }
  | { unit: string; jenis: "catatan"; teks: string };

export interface StudyLog {
  /** Kode pribadi; kosong = perangkat ini tidak mencatat apa pun. */
  code: string;
  /** Posisi terakhir yang sudah diambil dari API. */
  cursor: number;
  entries: StudyEntry[];
  /** id entri yang belum dipastikan tersimpan di API. */
  unsent: string[];
}

export type SyncStatus =
  "idle" | "sending" | "offline" | "denied" | "inactive" | "rejected";

export const MAX_NOTE = 4000;
const KEY = "mui-belajar";
/** Lima catatan terpanjang masih muat dalam batas 64 KB milik API dan `keepalive`. */
const BATCH = 5;
const EMPTY: StudyLog = { code: "", cursor: 0, entries: [], unsent: [] };

/** Baca isi penyimpanan; isi yang kosong atau rusak menjadi catatan kosong. */
export function parseLog(raw: string | null): StudyLog {
  try {
    return { ...EMPTY, ...(JSON.parse(raw ?? "{}") as Partial<StudyLog>) };
  } catch {
    return EMPTY;
  }
}

/** Gabungkan entri dari API tanpa menggandakan yang sudah ada di perangkat. */
export function mergeEntries(
  log: StudyLog,
  incoming: StudyEntry[],
  cursor: number,
): StudyLog {
  const known = new Set(log.entries.map((e) => e.id));
  const arrived = new Set(incoming.map((e) => e.id));
  return {
    ...log,
    cursor,
    entries: [...log.entries, ...incoming.filter((e) => !known.has(e.id))],
    unsent: log.unsent.filter((id) => !arrived.has(id)),
  };
}

/** Nilai terakhir tiap latihan satu unit, menurut waktu pengisiannya; yang dibatalkan tidak ikut. */
export function latestGrades(
  entries: StudyEntry[],
  unit: string,
): Map<string, Grade> {
  const latest = new Map(
    entries
      .flatMap((e) => (e.jenis === "nilai" && e.unit === unit ? [e] : []))
      .sort((a, b) => Date.parse(a.waktu) - Date.parse(b.waktu))
      .map((e) => [e.latihan, e.nilai]),
  );
  return new Map([...latest].flatMap(([id, g]) => (g ? [[id, g]] : [])));
}

/** Catatan satu unit, yang terbaru lebih dulu. */
export function unitNotes(
  entries: StudyEntry[],
  unit: string,
): (StudyEntry & { jenis: "catatan" })[] {
  return entries
    .flatMap((e) => (e.jenis === "catatan" && e.unit === unit ? [e] : []))
    .sort((a, b) => Date.parse(b.waktu) - Date.parse(a.waktu));
}

// ---------- penyimpanan perangkat ----------

const listeners = new Set<() => void>();
let status: SyncStatus = "idle";

/** Beri tahu semua komponen yang sedang membaca. */
function notify(): void {
  for (const f of listeners) f();
}

/** Ubah isi penyimpanan. Selalu membaca ulang dulu, karena tab lain bisa baru saja menulis. */
function update(change: (log: StudyLog) => StudyLog): void {
  const next = change(parseLog(localStorage.getItem(KEY)));
  localStorage.setItem(KEY, JSON.stringify(next));
  notify();
}

/** Untuk `useSyncExternalStore`: perubahan di tab ini dan di tab lain. */
export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Isi mentah penyimpanan; teks, supaya perbandingan React stabil. */
export function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // penyimpanan diblokir browser
  }
}

/** Keadaan pengiriman terakhir. */
export function readStatus(): SyncStatus {
  return status;
}

/** Simpan satu nilai atau catatan, lalu kirim. Melempar bila perangkat menolak menyimpan. */
export function record(entry: NewEntry): void {
  const full: StudyEntry = {
    ...entry,
    id: crypto.randomUUID(),
    waktu: new Date().toISOString(),
  };
  update((log) => ({
    ...log,
    entries: [...log.entries, full],
    unsent: [...log.unsent, full.id],
  }));
  void sync();
}

/** Pasang kode pribadi di perangkat ini; riwayat diambil ulang dari awal. */
export function setCode(code: string): Promise<SyncStatus> {
  update((log) => ({ ...log, code, cursor: 0 }));
  return sync();
}

/** Hapus kode, nilai, dan catatan dari perangkat ini. Yang sudah terkirim tetap ada di API. */
export function forgetDevice(): void {
  localStorage.removeItem(KEY);
  status = "idle";
  notify();
}

// ---------- pengiriman ----------

/** Satu permintaan ke API; selain sukses dilempar sebagai keadaan pengiriman. */
async function call(
  code: string,
  query: string,
  init: RequestInit = {},
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(apiUrl(`/belajar/entries${query}`), {
      ...init,
      headers: {
        Authorization: `Bearer ${code}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw "offline" satisfies SyncStatus;
  }
  if (res.status === 401) throw "denied" satisfies SyncStatus;
  if (res.status === 503) throw "inactive" satisfies SyncStatus;
  if (res.status === 422) throw "rejected" satisfies SyncStatus;
  if (!res.ok) throw "offline" satisfies SyncStatus;
  try {
    return await res.json();
  } catch {
    throw "offline" satisfies SyncStatus;
  }
}

/** Kirim semua yang tertunda, lalu ambil yang baru dari perangkat lain. */
async function exchange(): Promise<void> {
  for (;;) {
    const { code, entries, unsent } = parseLog(readRaw());
    if (!code || unsent.length === 0) break;
    const ids = new Set(unsent.slice(0, BATCH));
    await call(code, "", {
      method: "POST",
      // Tetap terkirim walaupun halamannya langsung ditutup.
      keepalive: true,
      body: JSON.stringify({ entries: entries.filter((e) => ids.has(e.id)) }),
    });
    update((log) => ({
      ...log,
      unsent: log.unsent.filter((id) => !ids.has(id)),
    }));
  }
  for (let more = true; more;) {
    const { code, cursor } = parseLog(readRaw());
    if (!code) return;
    const page = (await call(code, `?after=${cursor}`)) as {
      entries: StudyEntry[];
      next: number;
      more: boolean;
    };
    if (page.entries.length > 0)
      update((log) => mergeEntries(log, page.entries, page.next));
    more = page.more;
  }
}

let running: Promise<SyncStatus> | null = null;
let again = false;

/** Samakan perangkat dengan API. Panggilan yang bertumpuk digabung menjadi satu putaran lagi. */
export function sync(): Promise<SyncStatus> {
  if (running) {
    again = true;
    return running;
  }
  /** Ubah keadaan dan gambar ulang. */
  const setStatus = (s: SyncStatus) => {
    status = s;
    notify();
  };
  running = (async () => {
    if (!parseLog(readRaw()).code) return status;
    setStatus("sending");
    try {
      do {
        again = false;
        await exchange();
      } while (again);
      setStatus("idle");
    } catch (e) {
      setStatus(typeof e === "string" ? (e as SyncStatus) : "offline");
    }
    return status;
  })().finally(() => {
    running = null;
  });
  return running;
}

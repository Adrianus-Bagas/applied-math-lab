// Laporan hasil lembar kegiatan. Portal statis tidak bisa memegang kunci Google, jadi laporan
// dikirim ke skrip apps-script/Code.gs, yang menulisnya sebagai satu baris di spreadsheet.

/** Alamat skrip penerima. Bukan rahasia: terlihat di browser setiap pengunjung. Kosong = form ditutup. */
export const REPORT_URL =
  process.env.NEXT_PUBLIC_REPORT_URL ??
  "https://script.google.com/macros/s/AKfycby1hul6L_rCn0gDHVFcbc9qtD39aNeQOZwXAmtsqtkqt6VPRaZQU-IK3OO7O-oQ-ICDUQ/exec";

// Pilihan di form. Harus sama dengan Code.gs; apps-script/Code.test.ts menjaganya.
export const WORKSHEETS = ["weton"] as const;
export const GRADES = ["4 ke bawah", "5", "6", "7", "8", "9 ke atas"] as const;
export const LEVELS = [
  { value: "1", label: "1 belum" },
  { value: "2", label: "2 sedikit" },
  { value: "3", label: "3 cukup" },
  { value: "4", label: "4 sangat" },
  { value: "", label: "tidak diisi" },
] as const;
export const STEPS = [
  { value: "1", label: "1 Tebak" },
  { value: "2", label: "2 Hitung" },
  { value: "3", label: "3 Coba" },
  { value: "4", label: "4 Jelaskan" },
] as const;
export const MAX_EXPLANATION = 300;
/** Tautan, email, atau nomor HP: ciri spam, sekaligus data pribadi yang tidak boleh tersimpan. */
const CONTACT = /https?:|www\.|@|(\+62[\s-]?|\b0)8[\d\s-]{7,}/i;

export type Worksheet = (typeof WORKSHEETS)[number];

/** Isian form seperti yang diterima Code.gs. */
export interface WorksheetReport {
  worksheet: Worksheet;
  grade: string;
  /** Angka minat 1–4; null = tidak diisi anak. */
  before: number | null;
  after: number | null;
  /** Langkah terakhir yang dikerjakan, 1–4. */
  lastStep: number;
  explanation: string;
  /** Kotak tersembunyi; hanya bot yang mengisinya. */
  website: string;
}

/** Pertanyaan yang wajib dijawab, sesuai urutannya di form. */
export const REQUIRED = ["grade", "before", "lastStep", "after"] as const;
export type FieldName = (typeof REQUIRED)[number] | "explanation";
export type FieldErrors = Partial<Record<FieldName, string>>;

/** Membaca isian form; bila ada yang belum benar, `errors` berisi pesan per pertanyaan. */
export function readReport(
  worksheet: Worksheet,
  form: FormData,
): { report: WorksheetReport } | { errors: FieldErrors } {
  const errors: FieldErrors = {};
  for (const name of REQUIRED) {
    if (!form.has(name)) errors[name] = "Pilih salah satu dulu, ya.";
  }
  const text = (name: string) => String(form.get(name) ?? "");
  const level = (name: string) => (text(name) ? Number(text(name)) : null);
  const explanation = text("explanation").trim().replace(/\s+/g, " ");
  if (explanation.length > MAX_EXPLANATION) {
    errors.explanation = `Terlalu panjang. Cukup ${MAX_EXPLANATION} huruf.`;
  } else if (CONTACT.test(explanation)) {
    errors.explanation =
      "Hapus dulu tautan, alamat email, atau nomor HP dari kalimatnya.";
  }
  if (Object.keys(errors).length > 0) return { errors };

  return {
    report: {
      worksheet,
      grade: text("grade"),
      before: level("before"),
      after: level("after"),
      lastStep: Number(text("lastStep")),
      explanation,
      website: text("website"),
    },
  };
}

/** Id acak satu laporan, supaya kiriman ulang karena jaringan putus tidak tercatat dua kali. */
export function newReportId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Hasil pengiriman; selain "saved", laporan belum tentu tersimpan dan boleh dikirim ulang. */
export type SendResult = "saved" | "busy" | "failed";

/** Mengirim laporan dan menunggu kepastian dari Code.gs bahwa barisnya sudah tertulis. */
export async function sendReport(
  id: string,
  report: WorksheetReport,
): Promise<SendResult> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 30_000);
  try {
    // Tanpa header Content-Type, isi dikirim sebagai text/plain. Dengan application/json browser
    // mengirim preflight OPTIONS dulu, dan Apps Script tidak bisa menjawabnya.
    const res = await fetch(REPORT_URL, {
      method: "POST",
      body: JSON.stringify({ id, ...report }),
      signal: abort.signal,
    });
    const reply = (await res.json()) as { ok?: boolean; error?: string };
    if (reply.ok) return "saved";
    return reply.error === "busy" ? "busy" : "failed";
  } catch {
    // Jaringan putus, waktu habis, atau Google membalas halaman galat yang bukan JSON.
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}

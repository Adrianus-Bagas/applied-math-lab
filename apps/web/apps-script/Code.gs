/**
 * Penerima laporan lembar kegiatan dari portal: satu laporan menjadi satu baris di spreadsheet ini.
 * Cara memasang dan memperbaruinya: apps/web/apps-script/README.md di repo applied-math-lab.
 *
 * Anotasi berikut membatasi izin skrip ke spreadsheet tempat ia dipasang, bukan semua spreadsheet.
 * @OnlyCurrentDoc
 */

const SHEET_NAME = "Laporan lembar";
const HEADERS = [
  "Waktu",
  "Lembar",
  "Kelas",
  "Sebelum",
  "Sesudah",
  "Langkah terakhir",
  "Penjelasan",
];

// Isian yang sah. Harus sama dengan src/lib/worksheet-report.ts; Code.test.ts menjaganya.
const WORKSHEETS = ["weton"];
const GRADES = ["4 ke bawah", "5", "6", "7", "8", "9 ke atas"];
const LEVELS = [1, 2, 3, 4, null]; // null = tidak diisi
const STEPS = [1, 2, 3, 4];
const MAX_EXPLANATION = 300;
// Tautan, email, atau nomor HP: ciri spam, sekaligus data pribadi yang tidak boleh tersimpan.
const CONTACT = /https?:|www\.|@|(\+62[\s-]?|\b0)8[\d\s-]{7,}/i;

const MAX_BODY = 2000;
// Alamat skrip terbuka untuk umum; batas ini mencegah spreadsheet dibanjiri baris.
const MAX_PER_HOUR = 100;
const HOUR_SECONDS = 3600;
const REMEMBER_SECONDS = 6 * HOUR_SECONDS; // paling lama yang diizinkan CacheService

/** Menerima satu laporan (POST berisi JSON); {"ok": true} berarti barisnya sudah tersimpan. */
function doPost(e) {
  try {
    const report = parseReport(e.postData.contents);
    if (!report) return reply({ ok: false, error: "invalid" });
    // Kotak tersembunyi di form hanya diisi bot; laporannya dibuang tanpa memberi tahu.
    if (report.website) return reply({ ok: true });
    return reply(saveReport(report));
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: "internal" });
  }
}

/** Dibuka di browser setelah skrip dipasang, untuk memastikan spreadsheet-nya terjangkau. */
function doGet() {
  try {
    openReportSheet();
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

/** Laporan dari teks JSON, atau null bila ada isian di luar pilihan form. */
function parseReport(text) {
  if (text.length > MAX_BODY) return null;
  const report = JSON.parse(text);
  const valid =
    /^[0-9a-f]{32}$/.test(report.id) &&
    WORKSHEETS.includes(report.worksheet) &&
    GRADES.includes(report.grade) &&
    LEVELS.includes(report.before) &&
    LEVELS.includes(report.after) &&
    STEPS.includes(report.lastStep) &&
    typeof report.explanation === "string" &&
    report.explanation.length <= MAX_EXPLANATION &&
    !CONTACT.test(report.explanation);
  return valid ? report : null;
}

/** Menulis satu baris, kecuali laporan yang sama sudah masuk atau jatah jam ini habis. */
function saveReport(report) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    // Pengirim yang jaringannya putus sebelum menerima balasan akan mengirim id yang sama lagi.
    if (cache.get(report.id)) return { ok: true };

    const hourKey = `jumlah-${Math.floor(Date.now() / 1000 / HOUR_SECONDS)}`;
    const count = Number(cache.get(hourKey));
    if (count >= MAX_PER_HOUR) return { ok: false, error: "busy" };

    openReportSheet().appendRow([
      new Date(),
      report.worksheet,
      report.grade,
      report.before || "",
      report.after || "",
      report.lastStep,
      // Tanda petik membuat Sheets menyimpannya sebagai teks, bukan rumus atau tanggal.
      report.explanation && `'${report.explanation}`,
    ]);
    SpreadsheetApp.flush(); // galat menulis harus muncul sebelum laporan dianggap tersimpan
    cache.put(report.id, "1", REMEMBER_SECONDS);
    cache.put(hourKey, String(count + 1), HOUR_SECONDS);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/** Tab laporan; dibuat beserta judul kolomnya saat pertama kali dibutuhkan. */
function openReportSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const existing = book.getSheetByName(SHEET_NAME);
  if (existing) return existing;

  book.setSpreadsheetTimeZone("Asia/Jakarta");
  const sheet = book.insertSheet(SHEET_NAME);
  sheet.appendRow(HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm");
  sheet.getRange("G:G").setWrap(true);
  sheet.setColumnWidth(7, 420);
  return sheet;
}

/** Balasan JSON. Apps Script selalu mengirim status 200, jadi hasilnya dibaca dari isinya. */
function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

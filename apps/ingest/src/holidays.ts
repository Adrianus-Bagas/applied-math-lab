// Libur nasional dan cuti bersama menurut SKB 3 Menteri, hanya yang jatuh Senin–Jumat karena PIHPS
// tidak memuat akhir pekan. Tambahkan satu tahun penuh setiap SKB baru terbit (sekitar September).
// Tahun yang belum ada dianggap tanpa libur; gejalanya alarm palsu cek-lengkap sesudah tanggal merah.
// 2026: https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026
// 2027: https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027
export const HARI_LIBUR: ReadonlySet<string> = new Set([
  "2026-01-01", // Tahun Baru
  "2026-01-16", // Isra Mikraj
  "2026-02-16", // cuti bersama Imlek
  "2026-02-17", // Imlek
  "2026-03-18", // cuti bersama Nyepi
  "2026-03-19", // Nyepi
  "2026-03-20", // cuti bersama Idulfitri
  "2026-03-23", // cuti bersama Idulfitri
  "2026-03-24", // cuti bersama Idulfitri
  "2026-04-03", // Wafat Yesus Kristus
  "2026-05-01", // Hari Buruh
  "2026-05-14", // Kenaikan Yesus Kristus
  "2026-05-15", // cuti bersama Kenaikan Yesus Kristus
  "2026-05-27", // Iduladha
  "2026-05-28", // cuti bersama Iduladha
  "2026-06-01", // Hari Lahir Pancasila
  "2026-06-16", // Tahun Baru Islam
  "2026-08-17", // Proklamasi Kemerdekaan
  "2026-08-25", // Maulid Nabi
  "2026-12-24", // cuti bersama Natal
  "2026-12-25", // Natal

  "2027-01-01", // Tahun Baru
  "2027-01-05", // Isra Mikraj
  "2027-02-05", // cuti bersama Imlek
  "2027-03-08", // Nyepi
  "2027-03-09", // cuti bersama Idulfitri
  "2027-03-10", // Idulfitri
  "2027-03-11", // Idulfitri
  "2027-03-12", // cuti bersama Idulfitri
  "2027-03-15", // cuti bersama Idulfitri
  "2027-03-25", // cuti bersama Wafat Yesus Kristus
  "2027-03-26", // Wafat Yesus Kristus
  "2027-05-06", // Kenaikan Yesus Kristus
  "2027-05-17", // Iduladha
  "2027-05-18", // cuti bersama Iduladha
  "2027-05-19", // cuti bersama Waisak
  "2027-05-20", // Waisak
  "2027-06-01", // Hari Lahir Pancasila
  "2027-08-17", // Proklamasi Kemerdekaan
  "2027-12-24", // cuti bersama Natal
]);

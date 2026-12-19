import { cpSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  checkAnswerKeys,
  checkImports,
  compareKeys,
  findKeyUses,
  formatKeyChecks,
} from "../src/answer-keys.js";
import { createRepository, write } from "./helpers.js";

const AKAR = fileURLToPath(new URL("../..", import.meta.url));

/** Modul contoh: rerata tiga harga cabai (data ilustrasi), satu soal dua angka. */
const TEX = String.raw`\documentclass{bmt}
\begin{document}
% \kunci{dikomentari}{99} tidak dihitung
Rerata $\bar y = \kunci{rerata}{60{,}67}$ ribu rupiah.
\begin{jawab}{1}
Selisih $\kunci{selisih}{\frac{22}{1}}$? Tidak: $\kunci{selisih_bersih}{22}$, lalu
$\kunci{rerata}{60{,}67}$ dan $\kunci{persen}{36{,}7\%}$.
\end{jawab}
\end{document}
`;

const KUNCI = `import { decimal, frac, integer, mean, percent, q } from "@lab/matematika/pecahan";

const y = [50, 60, 72].map((v) => q(v));
export default {
  rerata: decimal(mean(y), 2),
  selisih: "\\\\frac{22}{1}",
  selisih_bersih: integer(q(72).sub(50)),
  persen: percent(q(22, 60), 1),
};
`;

/** Repo sementara dengan unit Mg05-M2 (tanggal kirim bisa diubah) dan pecahan yang sudah dibangun. */
function createKeyRepository(kirim = "2027-03-01"): string {
  const akar = createRepository();
  const isi = readFileSync(path.join(AKAR, "unit/f1-mg05-m2.toml"), "utf8")
    .replace(/^prasyarat = .*$/m, "prasyarat = []")
    .replace(/^kirim = .*$/m, `kirim = ${kirim}`);
  write(path.join(akar, "unit/f1-mg05-m2.toml"), isi);
  cpSync(
    path.join(AKAR, "packages/matematika/dist"),
    path.join(akar, "packages/matematika/dist"),
    { recursive: true },
  );
  return akar;
}

const modul = (akar: string, b: string) =>
  path.join(akar, "belajar/materi/Mg05-M2", b);

describe("membaca \\kunci", () => {
  it("kurung bersarang, komentar, dan nomor baris", () => {
    const { pakai, galat } = findKeyUses(TEX, "Mg05-M2.tex");
    expect(galat).toEqual([]);
    expect(pakai.map((p) => [p.nama, p.tampil, p.baris])).toEqual([
      ["rerata", "60{,}67", 4],
      ["selisih", "\\frac{22}{1}", 6],
      ["selisih_bersih", "22", 6],
      ["rerata", "60{,}67", 7],
      ["persen", "36{,}7\\%", 7],
    ]);
  });

  it("bentuk rusak dilaporkan, \\kuncix bukan \\kunci", () => {
    const { pakai, galat } = findKeyUses(
      "\\kunci{a}\n\\kunci{1x}{2}\n\\kuncix{a}{b}",
      "m.tex",
    );
    expect(pakai).toEqual([]);
    expect(galat).toEqual([
      "m.tex:1: \\kunci harus {nama}{tampil}",
      'm.tex:2: nama kunci tidak sah: "1x"',
    ]);
  });
});

describe("aturan impor kunci.ts", () => {
  it("hanya @lab/matematika/pecahan", () => {
    expect(checkImports(KUNCI)).toEqual([]);
    expect(
      checkImports(
        'import { olsFit } from "@lab/matematika";\nimport fs from "node:fs";\nexport * from "./x.js";\nconst m = await import("node:child_process");',
      ),
    ).toEqual([
      "import() dinamis dilarang",
      'impor "@lab/matematika" dilarang; hanya "@lab/matematika/pecahan"',
      'impor "node:fs" dilarang; hanya "@lab/matematika/pecahan"',
      'impor "./x.js" dilarang; hanya "@lab/matematika/pecahan"',
    ]);
  });
});

describe("membandingkan", () => {
  it("dua arah: beda tampil, kunci hilang, kunci tak terpakai", () => {
    const { pakai } = findKeyUses(
      "$\\kunci{a}{1{,}5}$ $\\kunci{b}{2}$",
      "m.tex",
    );
    expect(compareKeys(pakai, { a: "1{,}50", c: "3" })).toEqual([
      'm.tex:1: a: modul "1{,}5", kunci.ts "1{,}50"',
      "m.tex:1: \\kunci{b} tidak ada di kunci.ts",
      "kunci c tidak dipakai di modul",
    ]);
  });
});

describe("cek modul", () => {
  let akar: string;
  const vps = process.env.MUI_VPS;
  beforeEach(() => {
    akar = createKeyRepository();
    delete process.env.MUI_VPS;
  });
  afterEach(() => {
    if (vps === undefined) delete process.env.MUI_VPS;
    else process.env.MUI_VPS = vps;
  });

  it("modul dan kunci.ts cocok", () => {
    write(modul(akar, "Mg05-M2.tex"), TEX);
    write(modul(akar, "kunci.ts"), KUNCI);
    const [h] = checkAnswerKeys(akar, ["Mg05-M2"]);
    expect(h).toMatchObject({ kode: "Mg05-M2", hasil: "ok", jumlah: 5 });
    expect(formatKeyChecks([h!])).toBe("OK Mg05-M2: 5 \\kunci cocok");
  });

  it("angka salah ketik di modul tertangkap", () => {
    write(modul(akar, "Mg05-M2.tex"), TEX.replace("36{,}7", "36{,}6"));
    write(modul(akar, "kunci.ts"), KUNCI);
    const [h] = checkAnswerKeys(akar);
    expect(h!.hasil).toBe("gagal");
    expect(h!.galat).toEqual([
      'Mg05-M2.tex:7: persen: modul "36{,}6\\%", kunci.ts "36{,}7\\%"',
    ]);
  });

  it("galat saat kunci.ts berjalan dan nilai bukan teks", () => {
    write(modul(akar, "Mg05-M2.tex"), "$\\kunci{a}{1}$");
    write(
      modul(akar, "kunci.ts"),
      'import { q, integer } from "@lab/matematika/pecahan";\nexport default { a: integer(q(1, 2)) };\n',
    );
    expect(checkAnswerKeys(akar)[0]!.galat[0]).toMatch(
      /kunci.ts gagal: .*bukan bilangan bulat/,
    );
    write(modul(akar, "kunci.ts"), "export default { a: 1 };\n");
    expect(checkAnswerKeys(akar)[0]!.galat).toEqual([
      "a: nilai harus teks LaTeX (pakai decimal, integer, percent, frac)",
    ]);
  });

  it("proses kunci.ts tidak mewarisi rahasia", () => {
    process.env.SMTP_PASS = "rahasia";
    write(modul(akar, "Mg05-M2.tex"), "$\\kunci{a}{tidak ada}$");
    write(
      modul(akar, "kunci.ts"),
      'export default { a: process.env.SMTP_PASS ?? "tidak ada" };\n',
    );
    try {
      expect(checkAnswerKeys(akar)[0]!.hasil).toBe("ok");
    } finally {
      delete process.env.SMTP_PASS;
    }
  });

  it("wajib mulai 1 Mar 2027; modul lama tanpa kunci.ts dilewati", () => {
    write(modul(akar, "Mg05-M2.tex"), "tanpa kunci\n");
    expect(checkAnswerKeys(akar)[0]!.galat).toEqual([
      "kunci.ts wajib untuk materi yang dikirim mulai 2027-03-01",
    ]);
    const lama = createKeyRepository("2027-02-25");
    write(modul(lama, "Mg05-M2.tex"), "tanpa kunci\n");
    expect(formatKeyChecks(checkAnswerKeys(lama))).toBe(
      "-- Mg05-M2: tanpa kunci.ts (modul lama)",
    );
  });

  it("menolak jalan di VPS (U08d D1)", () => {
    write(modul(akar, "Mg05-M2.tex"), TEX);
    write(modul(akar, "kunci.ts"), KUNCI);
    process.env.MUI_VPS = "1";
    expect(checkAnswerKeys(akar)[0]!.galat[0]).toMatch(
      /tidak dijalankan di VPS/,
    );
  });

  it("modul yang belum ditulis tidak diperiksa; kode tak dikenal ditolak", () => {
    expect(checkAnswerKeys(akar)).toEqual([]);
    expect(() => checkAnswerKeys(akar, ["Mg99-M1"])).toThrow(/tidak dikenal/);
  });
});

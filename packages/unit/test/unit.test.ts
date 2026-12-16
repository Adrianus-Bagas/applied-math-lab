import { describe, expect, it } from "vitest";
import { buatPembaca } from "../src/baca.js";
import { bacaJadwal } from "../src/jadwal.js";
import { periksa, type Repo } from "../src/periksa.js";
import { idMilik, type Unit } from "../src/tipe.js";

const baca = buatPembaca(
  new URL("../../../contracts/unit/unit.v1.schema.json", import.meta.url),
);

const CABAI = `
id = "a2-cabai"
pilar = "kanal"
bentuk = "episode"
jenis = "penerapan"
konteks = "indonesia"
judul = "Kenapa harga cabai melonjak?"
audiens = "A05"
level = "L0"
sumber = "kanal/episodes/cabai"
prasyarat = []
terkait = []
menggantikan = []
status = "aktif"
tayang = 2027-02-13

[[video]]
id = "a2-cabai-v1"
nama = "cabai"
`;

function unit(ubah: Partial<Unit> = {}): Unit {
  const { unit: u, galat } = baca(CABAI);
  if (!u) throw new Error(galat.join("; "));
  return { ...u, ...ubah };
}

const repo: Repo = {
  adaFolder: (j) =>
    ["kanal/episodes/cabai", "belajar/materi/Mg03-M1"].includes(j),
  baca: (j) =>
    j.endsWith("cabai.py") ? "class ShortsCabai(CabaiVO):\n" : undefined,
};
const jadwal = new Map([["cabai", "2027-02-13"]]);
const cek = (...u: Unit[]) =>
  periksa(
    u.map((x) => ({ berkas: `${x.id}.toml`, unit: x })),
    repo,
    { jadwal },
  );

describe("struktur", () => {
  it("menerima contoh yang sah dan mengubah tanggal menjadi ISO", () => {
    expect(baca(CABAI).galat).toEqual([]);
    expect(unit().tayang).toBe("2027-02-13");
  });

  it.each([
    ["kunci tak dikenal", `warna = "biru"\n${CABAI}`, "warna"],
    ["enum", CABAI.replace('"A05"', '"A09"'), "audiens"],
    [
      "id huruf besar",
      CABAI.replace('id = "a2-cabai"', 'id = "A2-cabai"'),
      "id",
    ],
    [
      "penerapan berkonteks luar",
      CABAI.replace('"indonesia"', '"luar"'),
      "konteks",
    ],
    ["kunci wajib hilang", CABAI.replace('level = "L0"\n', ""), "level"],
    ["TOML rusak", "id = ", "TOML"],
  ])("menolak %s", (_, teks, petunjuk) => {
    const { unit: u, galat } = baca(teks);
    expect(u).toBeUndefined();
    expect(galat.join("\n")).toContain(petunjuk);
  });
});

describe("aturan antarberkas", () => {
  it("meloloskan episode dan Shorts-nya", () => {
    const shorts = unit({
      id: "a2-cabai-shorts",
      bentuk: "shorts",
      terkait: ["a2-cabai"],
      video: [{ id: "a2-cabai-shorts-v1", nama: "cabai/ShortsCabai" }],
    });
    delete shorts.tayang;
    expect(cek(unit(), shorts)).toEqual([]);
    shorts.video = [{ id: "a2-cabai-shorts-v1", nama: "cabai/ShortsLain" }];
    expect(cek(unit(), shorts).join()).toContain("kelas Shorts");
  });

  it("meloloskan materi belajar dengan latihan", () => {
    const m1 = unit({
      id: "f1-mg03-m1",
      pilar: "belajar",
      bentuk: "m1",
      sumber: "belajar/materi/Mg03-M1",
      video: [],
      latihan: [
        { id: "f1-mg03-m1-l1-01", level: "L1", review: true, fixture: false },
      ],
    });
    expect(cek(m1)).toEqual([]);
    m1.latihan = [
      { id: "f1-mg03-l1-01", level: "L1", review: true, fixture: false },
    ];
    expect(cek(m1).join()).toContain("id latihan");
  });

  it.each<[string, Partial<Unit>, string]>([
    ["rujukan hilang", { prasyarat: ["a9-hilang"] }, "a9-hilang"],
    ["awalan pilar", { id: "cabai", video: [] }, "awalan"],
    ["bentuk milik pilar lain", { bentuk: "m1" }, "bentuk m1"],
    [
      "anak tanpa awalan unit",
      { video: [{ id: "a1-dbd-v1", nama: "cabai" }] },
      "a1-dbd-v1",
    ],
    [
      "folder sumber hilang",
      { sumber: "kanal/episodes/tidakada" },
      "folder sumber",
    ],
    ["sumber kosong", { sumber: "" }, "sumber wajib"],
    ["tayang berbeda", { tayang: "2027-02-14" }, "jadwal.yaml"],
  ])("menolak %s", (_, ubah, petunjuk) => {
    expect(cek(unit(ubah)).join("\n")).toContain(petunjuk);
  });

  it("menolak nama berkas yang berbeda dan id ganda", () => {
    const galat = periksa(
      [
        { berkas: "a2-cabai.toml", unit: unit() },
        { berkas: "lain.toml", unit: unit() },
      ],
      repo,
    ).join("\n");
    expect(galat).toContain("nama berkas harus a2-cabai.toml");
    expect(galat).toContain("id a2-cabai-v1 sudah dipakai");
  });

  it("menolak id unit atau anak yang hilang", () => {
    const opsi = {
      jadwal,
      idLama: [...idMilik(unit()), "a2-cabai-v2", "a1-dbd"],
    };
    expect(
      periksa([{ berkas: "a2-cabai.toml", unit: unit() }], repo, opsi),
    ).toEqual([
      expect.stringContaining("a2-cabai-v2"),
      expect.stringContaining("a1-dbd"),
    ]);
  });
});

it("membaca jadwal yang bukan YAML baku", () => {
  const teks = `# catatan
- ep: cabai
  tayang: 2027-02-13
  catatan: Shorts belum final -> mui final cabai; deskripsi: data BPS
- ep: "tka"
  tayang: 2027-05-08
`;
  expect([...bacaJadwal(teks)]).toEqual([
    ["cabai", "2027-02-13"],
    ["tka", "2027-05-08"],
  ]);
});

import { describe, expect, it } from "vitest";
import { createReader } from "../src/reader.js";
import { directPrerequisites, findPrerequisiteCycle } from "../src/graph.js";
import { type Repo, validateUnits } from "../src/validate.js";
import { ownedIds, type Unit } from "../src/types.js";

const readUnit = createReader(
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

/** Unit sah dari contoh CABAI; `ubah` menimpa sebagian field. */
function buildUnit(ubah: Partial<Unit> = {}): Unit {
  const { unit: u, galat } = readUnit(CABAI);
  if (!u) throw new Error(galat.join("; "));
  return { ...u, ...ubah };
}

const repo: Repo = {
  hasFolder: (j) =>
    ["kanal/episodes/cabai", "belajar/materi/Mg03-M1"].includes(j),
  read: (j) =>
    j.endsWith("cabai.py") ? "class ShortsCabai(CabaiVO):\n" : undefined,
};
/** Periksa beberapa unit dengan nama berkas yang benar. */
const validateAll = (...u: Unit[]) =>
  validateUnits(
    u.map((x) => ({ berkas: `${x.id}.toml`, unit: x })),
    repo,
  );

describe("struktur", () => {
  it("menerima contoh yang sah dan mengubah tanggal menjadi ISO", () => {
    expect(readUnit(CABAI).galat).toEqual([]);
    expect(buildUnit().tayang).toBe("2027-02-13");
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
    [
      "catatan lebih dari satu baris",
      CABAI.replace("\n[[video]]", 'catatan = "a\\nb"\n\n[[video]]'),
      "catatan",
    ],
  ])("menolak %s", (_, teks, petunjuk) => {
    const { unit: u, galat } = readUnit(teks);
    expect(u).toBeUndefined();
    expect(galat.join("\n")).toContain(petunjuk);
  });
});

describe("aturan antarberkas", () => {
  it("meloloskan episode dan Shorts-nya", () => {
    const shorts = buildUnit({
      id: "a2-cabai-shorts",
      bentuk: "shorts",
      terkait: ["a2-cabai"],
      video: [{ id: "a2-cabai-shorts-v1", nama: "cabai/ShortsCabai" }],
    });
    delete shorts.tayang;
    expect(validateAll(buildUnit(), shorts)).toEqual([]);
    shorts.video = [{ id: "a2-cabai-shorts-v1", nama: "cabai/ShortsLain" }];
    expect(validateAll(buildUnit(), shorts).join()).toContain("kelas Shorts");
  });

  it("meloloskan materi belajar dengan latihan", () => {
    const m1 = buildUnit({
      id: "f1-mg03-m1",
      pilar: "belajar",
      bentuk: "m1",
      sumber: "belajar/materi/Mg03-M1",
      video: [],
      latihan: [
        { id: "f1-mg03-m1-l1-01", level: "L1", review: true, fixture: false },
      ],
    });
    expect(validateAll(m1)).toEqual([]);
    m1.latihan = [
      { id: "f1-mg03-l1-01", level: "L1", review: true, fixture: false },
    ];
    expect(validateAll(m1).join()).toContain("id latihan");
  });

  it("mewajibkan rujukan buku pada materi yang dikirim", () => {
    const m1 = buildUnit({
      id: "p1-m1",
      pilar: "belajar",
      bentuk: "m1",
      sumber: "belajar/materi/P1-M1",
      video: [],
      kirim: "2027-01-04",
      rujukan: [{ jenis: "data", judul: "PIHPS Nasional", penulis: "BI" }],
    });
    expect(validateAll(m1).join()).toContain("wajib punya rujukan");
    m1.rujukan?.push({
      jenis: "buku",
      judul: "Book of Proof",
      penulis: "Richard Hammack",
      tahun: 2018,
    });
    expect(validateAll(m1)).toEqual([]);
  });

  it.each<[string, string, string]>([
    ["jenis tidak dikenal", 'jenis = "video"\njudul = "X"', "jenis"],
    [
      "buku tanpa penulis",
      'jenis = "buku"\njudul = "X"\ntahun = 2019',
      "penulis",
    ],
    ["karakter LaTeX", 'jenis = "data"\njudul = "50% \\\\input"', "judul"],
    ["field asing", 'jenis = "data"\njudul = "X"\nisbn = "1"', "isbn"],
  ])("menolak rujukan dengan %s", (_, isi, petunjuk) => {
    const { galat } = readUnit(`${CABAI}\n[[rujukan]]\n${isi}\n`);
    expect(galat.join("\n")).toContain(petunjuk);
  });

  it("memeriksa folder materi hanya setelah belajar/ ada", () => {
    const m1 = buildUnit({
      id: "p1-m1",
      pilar: "belajar",
      bentuk: "m1",
      sumber: "belajar/materi/P1-M1",
      video: [],
    });
    expect(validateAll(m1)).toEqual([]);
    const pindah: Repo = { ...repo, hasFolder: (j) => j === "belajar" };
    const galat = validateUnits([{ berkas: "p1-m1.toml", unit: m1 }], pindah);
    expect(galat.join()).toContain("folder sumber");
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
    ["posting sebelum tayang", { posting: "2027-02-12" }, "sesudah tayang"],
    ["tenggat lewat tayang", { tenggat: "2027-02-14" }, "melewati"],
  ])("menolak %s", (_, ubah, petunjuk) => {
    expect(validateAll(buildUnit(ubah)).join("\n")).toContain(petunjuk);
  });

  it("menolak nama berkas yang berbeda dan id ganda", () => {
    const galat = validateUnits(
      [
        { berkas: "a2-cabai.toml", unit: buildUnit() },
        { berkas: "lain.toml", unit: buildUnit() },
      ],
      repo,
    ).join("\n");
    expect(galat).toContain("nama berkas harus a2-cabai.toml");
    expect(galat).toContain("id a2-cabai-v1 sudah dipakai");
  });

  it("menolak id unit atau anak yang hilang", () => {
    const idLama = [...ownedIds(buildUnit()), "a2-cabai-v2", "a1-dbd"];
    expect(
      validateUnits(
        [{ berkas: "a2-cabai.toml", unit: buildUnit() }],
        repo,
        idLama,
      ),
    ).toEqual([
      expect.stringContaining("a2-cabai-v2"),
      expect.stringContaining("a1-dbd"),
    ]);
  });
});

describe("graf prasyarat", () => {
  /** Unit dengan id dan prasyarat saja; aturan lain tidak diuji di sini. */
  const node = (id: string, ...prasyarat: string[]) =>
    buildUnit({ id, prasyarat });

  it("menerima graf tanpa siklus, apa pun urutan berkasnya", () => {
    expect(
      findPrerequisiteCycle([
        node("k3-c", "k1-a", "k2-b"),
        node("k2-b", "k1-a"),
        node("k1-a"),
      ]),
    ).toBeUndefined();
  });

  it("menunjukkan siklusnya saja, bukan unit yang bergantung padanya", () => {
    expect(
      findPrerequisiteCycle([
        node("k4-d", "k3-c"),
        node("k1-a", "k3-c"),
        node("k2-b", "k1-a"),
        node("k3-c", "k2-b"),
      ]),
    ).toEqual(["k3-c", "k1-a", "k2-b", "k3-c"]);
  });

  it("menyisakan prasyarat langsung saja", () => {
    const langsung = directPrerequisites([
      node("k1-a"),
      node("k2-b", "k1-a"),
      node("k3-c", "k1-a", "k2-b"),
      node("k4-d", "k1-a", "k3-c"),
      node("k5-e", "k2-b", "k1-a"),
    ]);
    expect([...langsung.values()]).toEqual([
      [],
      ["k1-a"],
      ["k2-b"],
      ["k3-c"],
      ["k2-b"],
    ]);
  });

  it("menerima tautan video YouTube saja", () => {
    const video = (tautan: string) =>
      readUnit(`${CABAI}tautan = "${tautan}"\n`).galat;
    expect(video("https://youtu.be/abcdefghi_-")).toEqual([]);
    expect(video("https://contoh.id/abcdefghi_-")).not.toEqual([]);
  });

  it("dilaporkan validateUnits", () => {
    expect(
      validateAll(node("k1-a", "k2-b"), node("k2-b", "k1-a")).join(),
    ).toContain("prasyarat melingkar");
  });
});

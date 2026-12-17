import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";

// <kind>.v<N>.schema.json; kind = segmen huruf kecil dipisah titik.
const NAMA_SKEMA =
  /^([a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+)\.v([1-9][0-9]*)\.schema\.json$/;

/** Tidak ada skema untuk kind dan versi tersebut. */
export class UnknownKindError extends Error {
  // Terlihat di log, jadi nilainya tidak ikut diganti.
  override name = "KindTidakDikenal";
}

/** Payload tidak lolos skema; tidak akan sembuh dengan retry. */
export class InvalidPayloadError extends Error {
  // Terlihat di log, jadi nilainya tidak ikut diganti.
  override name = "PayloadTidakSah";
}

/** Skema payload terkompilasi, dikunci oleh kind dan versi. */
export class Contracts {
  private constructor(private readonly skema: Map<string, ValidateFunction>) {}

  /** Muat dan kompilasi semua skema di satu folder. */
  static fromFolder(folder: string): Contracts {
    const ajv = new Ajv2020({ strict: true });
    const skema = new Map<string, ValidateFunction>();
    const berkas = readdirSync(folder).filter((n) =>
      n.endsWith(".schema.json"),
    );
    if (berkas.length === 0) throw new Error(`tidak ada skema di ${folder}`);
    for (const nama of berkas) {
      const cocok = NAMA_SKEMA.exec(nama);
      if (!cocok) {
        throw new Error(`${nama} tidak sesuai pola <kind>.v<N>.schema.json`);
      }
      const isi = JSON.parse(readFileSync(join(folder, nama), "utf8"));
      // Skema rusak gagal di sini, saat proses mulai.
      skema.set(`${cocok[1]} v${cocok[2]}`, ajv.compile(isi));
    }
    return new Contracts(skema);
  }

  /** LAB_CONTRACTS_DIR bila diset (image Docker); selain itu cari ke atas dari cwd. */
  static fromDefault(): Contracts {
    const env = process.env.LAB_CONTRACTS_DIR;
    if (env) return Contracts.fromFolder(env);
    for (let d = resolve("."); ; d = dirname(d)) {
      const calon = join(d, "contracts", "jobs");
      if (existsSync(calon)) return Contracts.fromFolder(calon);
      if (d === dirname(d)) break;
    }
    throw new Error("contracts/jobs tidak ditemukan; set LAB_CONTRACTS_DIR");
  }

  /** Benar bila `kind` punya skema, versi berapa pun. */
  hasKind(kind: string): boolean {
    return [...this.skema.keys()].some((k) => k.startsWith(`${kind} v`));
  }

  /** Lempar UnknownKindError atau InvalidPayloadError bila payload tidak memenuhi kontrak. */
  validate(kind: string, versi: number, payload: unknown): void {
    const check = this.skema.get(`${kind} v${versi}`);
    if (!check) throw new UnknownKindError(`${kind} v${versi}`);
    if (!check(payload)) {
      const g = check.errors?.[0];
      throw new InvalidPayloadError(
        `payload${g?.instancePath ?? ""}: ${g?.message ?? "tidak sah"}`,
      );
    }
  }
}

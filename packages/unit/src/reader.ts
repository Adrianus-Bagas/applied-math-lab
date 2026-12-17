import { readFileSync } from "node:fs";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import { parse, TomlDate } from "smol-toml";
import type { Unit } from "./types.js";

export interface ReadResult {
  unit?: Unit;
  galat: string[];
}

/** Tanggal TOML menjadi teks ISO, supaya bisa diperiksa JSON Schema. */
function datesToIso(nilai: unknown): unknown {
  if (nilai instanceof TomlDate) return nilai.toISOString();
  if (Array.isArray(nilai)) return nilai.map(datesToIso);
  if (nilai !== null && typeof nilai === "object") {
    return Object.fromEntries(
      Object.entries(nilai).map(([k, v]) => [k, datesToIso(v)]),
    );
  }
  return nilai;
}

/** Kompilasi skema sekali; mengembalikan pembaca teks TOML → unit atau daftar galat. */
export function createReader(
  berkasSkema: string | URL,
): (teks: string) => ReadResult {
  const skema = JSON.parse(readFileSync(berkasSkema, "utf8")) as object;
  const validate: ValidateFunction<Unit> = new Ajv2020({
    allErrors: true,
    strictRequired: false,
  }).compile<Unit>(skema);

  return (teks) => {
    let data: unknown;
    try {
      data = datesToIso(parse(teks));
    } catch (galat) {
      return {
        galat: [
          `TOML tidak terbaca: ${(galat as Error).message.split("\n")[0]}`,
        ],
      };
    }
    if (validate(data)) return { unit: data, galat: [] };
    return {
      galat: (validate.errors ?? [])
        .filter((e) => e.keyword !== "if")
        .map((e) => {
          const letak =
            e.instancePath.slice(1).replaceAll("/", ".") || "berkas";
          const rinci =
            e.keyword === "additionalProperties"
              ? `: ${String(e.params["additionalProperty"])}`
              : e.keyword === "enum"
                ? `: ${(e.params["allowedValues"] as string[]).join(", ")}`
                : "";
          return `${letak} ${e.message ?? "tidak sah"}${rinci}`;
        }),
    };
  };
}

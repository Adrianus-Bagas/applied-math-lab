import { readFileSync } from "node:fs";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import { parse, TomlDate } from "smol-toml";
import type { Unit } from "./tipe.js";

export interface HasilBaca {
  unit?: Unit;
  galat: string[];
}

/** Tanggal TOML menjadi teks ISO, supaya bisa diperiksa JSON Schema. */
function tanpaTanggal(nilai: unknown): unknown {
  if (nilai instanceof TomlDate) return nilai.toISOString();
  if (Array.isArray(nilai)) return nilai.map(tanpaTanggal);
  if (nilai !== null && typeof nilai === "object") {
    return Object.fromEntries(
      Object.entries(nilai).map(([k, v]) => [k, tanpaTanggal(v)]),
    );
  }
  return nilai;
}

export function buatPembaca(
  berkasSkema: string | URL,
): (teks: string) => HasilBaca {
  const skema = JSON.parse(readFileSync(berkasSkema, "utf8")) as object;
  const sah: ValidateFunction<Unit> = new Ajv2020({
    allErrors: true,
    strictRequired: false,
  }).compile<Unit>(skema);

  return (teks) => {
    let data: unknown;
    try {
      data = tanpaTanggal(parse(teks));
    } catch (galat) {
      return {
        galat: [
          `TOML tidak terbaca: ${(galat as Error).message.split("\n")[0]}`,
        ],
      };
    }
    if (sah(data)) return { unit: data, galat: [] };
    return {
      galat: (sah.errors ?? [])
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

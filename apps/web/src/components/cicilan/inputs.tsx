import { Field, inputClass } from "../ui";

/** Baca angka yang diketik gaya Indonesia: "6.000.000" → 6000000, "2,5" → 2.5; kosong → NaN. */
export function parseNumber(text: string): number {
  const t = text.trim();
  if (t === "") return NaN;
  // Titik hanya sebagai pemisah ribuan bila diikuti tepat tiga angka (6.000.000).
  const tanpaRibuan = /^\d{1,3}(\.\d{3})+(,\d*)?$/.test(t)
    ? t.replace(/\./g, "")
    : t;
  return Number(tanpaRibuan.replace(",", "."));
}

/** Rupiah ringkas untuk label sumbu: 1.500.000 → "1,5 jt", 120.000 → "120 rb". */
export function rpShort(x: number): string {
  if (x >= 1e6)
    return `${(x / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`;
  if (x >= 1e3)
    return `${(x / 1e3).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`;
  return x.toLocaleString("id-ID");
}

/** Kotak isian angka (teks, supaya koma desimal dan titik ribuan bisa diketik). */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  suffix?: string;
  invalid?: boolean;
}) {
  return (
    <Field label={label}>
      <span className="flex items-center gap-1">
        <input
          className={`${inputClass} w-full min-w-0 ${invalid ? "border-red-500" : ""}`}
          inputMode="decimal"
          value={value}
          aria-invalid={invalid}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix && <span className="text-sm opacity-70">{suffix}</span>}
      </span>
    </Field>
  );
}

/** Batas masukan yang dianggap wajar untuk halaman ini. */
export const LIMITS = {
  principal: [1, 1e12],
  periods: [1, 360],
  /** Persen per periode. */
  rate: [0, 100],
} as const;

/** Benar bila `x` angka di [lo, hi] (dan bulat bila `integer`). */
export function inRange(
  x: number,
  [lo, hi]: readonly [number, number],
  integer = false,
): boolean {
  return (
    Number.isFinite(x) &&
    x >= lo &&
    x <= hi &&
    (!integer || Number.isInteger(x))
  );
}

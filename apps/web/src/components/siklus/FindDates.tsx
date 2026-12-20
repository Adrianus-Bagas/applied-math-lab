"use client";

import { useMemo, useState } from "react";

import {
  findDays,
  fromJulianDay,
  PASARAN_NAMES,
  toJulianDay,
  WEEKDAY_NAMES,
  WUKU_NAMES,
  wetonOfJulianDay,
} from "@lab/matematika";

import { formatDate, parseIsoDate } from "../../lib/civil-date";
import { Field, Formula, inputClass, Section } from "../ui";

/** Batas baris hasil yang ditampilkan. */
const LIMIT = 200;

/** Ubah nilai select ("" = semua) menjadi indeks atau undefined. */
function optional(value: string): number | undefined {
  return value === "" ? undefined : Number(value);
}

/** Select dengan pilihan "semua" di depan. */
function AnySelect({
  label,
  names,
  value,
  onChange,
}: {
  label: string;
  names: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">semua</option>
        {names.map((nama, i) => (
          <option key={i} value={i}>
            {nama}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Bagian (d): cari semua tanggal dengan weton/wuku tertentu, lewat Teorema Sisa Cina. */
export default function FindDates() {
  const [weekday, setWeekday] = useState("6");
  const [pasaran, setPasaran] = useState("4");
  const [wuku, setWuku] = useState("");
  const [from, setFrom] = useState("2027-01-01");
  const [to, setTo] = useState("2027-12-31");

  const hasil = useMemo(() => {
    const a = parseIsoDate(from);
    const b = parseIsoDate(to);
    if (!a || !b) return { error: "Isi kedua tanggal." };
    try {
      const ja = toJulianDay(a);
      const jb = toJulianDay(b);
      if (ja > jb)
        return { error: "Tanggal awal harus sebelum tanggal akhir." };
      return findDays(
        ja,
        jb,
        {
          weekday: optional(weekday),
          pasaran: optional(pasaran),
          wuku: optional(wuku),
        },
        LIMIT,
      );
    } catch {
      return {
        error: "Pilih tanggal antara 1 Januari 1600 dan 31 Desember 2400.",
      };
    }
  }, [weekday, pasaran, wuku, from, to]);

  return (
    <Section
      id="cari"
      title="4. Cari tanggal"
      intro={
        <p>
          Cara para ahli mencocokkan tanggal prasasti. Setiap syarat adalah satu
          persamaan sisa: hari memberi sisa pembagian oleh 7, pasaran oleh 5,
          wuku oleh 210. Teorema Sisa Cina menggabungkannya menjadi satu
          persamaan, jadi tanggal yang cocok bisa langsung dilompati, tanpa
          memeriksa hari demi hari.
        </p>
      }
    >
      <div className="flex flex-wrap items-end gap-3">
        <AnySelect
          label="Hari"
          names={WEEKDAY_NAMES}
          value={weekday}
          onChange={setWeekday}
        />
        <AnySelect
          label="Pasaran"
          names={PASARAN_NAMES}
          value={pasaran}
          onChange={setPasaran}
        />
        <AnySelect
          label="Wuku"
          names={WUKU_NAMES}
          value={wuku}
          onChange={setWuku}
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Dari">
          <input
            type="date"
            className={inputClass}
            value={from}
            min="1600-01-01"
            max="2400-12-31"
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Sampai">
          <input
            type="date"
            className={inputClass}
            value={to}
            min="1600-01-01"
            max="2400-12-31"
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </div>

      {"error" in hasil ? (
        <p className="text-sm text-red-600">{hasil.error}</p>
      ) : hasil.days.length === 0 ? (
        <p className="text-sm">Tidak ada tanggal yang cocok di rentang ini.</p>
      ) : (
        <>
          {hasil.period !== undefined && hasil.period > 1 && (
            <Formula>
              pola berulang tiap {hasil.period} hari
              {wuku !== "" &&
                weekday === "" &&
                " (tujuh hari berturut-turut per wuku)"}
            </Formula>
          )}
          <p className="text-sm opacity-70">
            {hasil.truncated
              ? `${LIMIT} tanggal pertama:`
              : `${hasil.days.length} tanggal:`}
          </p>
          <ol className="flex flex-col gap-0.5 font-mono text-sm">
            {hasil.days.map((jdn) => {
              const w = wetonOfJulianDay(jdn);
              return (
                <li key={jdn}>
                  {formatDate(fromJulianDay(jdn))} · {WEEKDAY_NAMES[w.weekday]}{" "}
                  {PASARAN_NAMES[w.pasaran]} · wuku {WUKU_NAMES[w.wuku]}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Section>
  );
}

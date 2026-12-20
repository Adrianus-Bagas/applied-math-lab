"use client";

import { useState } from "react";

import {
  PASARAN_NAMES,
  toJulianDay,
  WEEKDAY_NAMES,
  WUKU_NAMES,
  wetonOfJulianDay,
} from "@lab/matematika";

import { parseIsoDate } from "../../lib/civil-date";
import { Field, Formula, inputClass, Section } from "../ui";

/** Hitung JDN dari nilai input tanggal; pesan galat bila tanggal tidak sah atau di luar rentang. */
function readJulianDay(value: string): { jdn: number } | { error: string } {
  const date = parseIsoDate(value);
  if (!date) return { error: "Isi tanggal lengkap." };
  try {
    return { jdn: toJulianDay(date) };
  } catch {
    return {
      error: "Pilih tanggal antara 1 Januari 1600 dan 31 Desember 2400.",
    };
  }
}

/** Bagian (a): weton dan wuku sebuah tanggal Masehi, beserta sisa pembagiannya. */
export default function DateWeton() {
  const [value, setValue] = useState("2027-02-27");
  const hasil = readJulianDay(value);
  const w = "jdn" in hasil ? wetonOfJulianDay(hasil.jdn) : null;

  return (
    <Section
      id="weton"
      title="1. Weton sebuah tanggal"
      intro={
        <p>
          Setiap tanggal diubah menjadi nomor hari berurutan (Julian Day Number,
          JDN). Hari, pasaran, dan wuku cukup dibaca dari sisa pembagian nomor
          itu oleh 7, 5, dan 210.
        </p>
      }
    >
      <Field label="Tanggal Masehi">
        <input
          type="date"
          className={inputClass}
          value={value}
          min="1600-01-01"
          max="2400-12-31"
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
      {"error" in hasil && (
        <p className="text-sm text-red-600">{hasil.error}</p>
      )}
      {w && (
        <>
          <p className="text-2xl font-semibold">
            {WEEKDAY_NAMES[w.weekday]} {PASARAN_NAMES[w.pasaran]}
            <span className="ml-2 text-base font-normal opacity-70">
              wuku {WUKU_NAMES[w.wuku]}
            </span>
          </p>
          <div className="flex flex-col gap-1">
            <Formula>JDN = {w.jdn.toLocaleString("id-ID")}</Formula>
            <Formula>
              (JDN + 1) mod 7 = {w.weekday} → {WEEKDAY_NAMES[w.weekday]}
            </Formula>
            <Formula>
              JDN mod 5 = {w.pasaran} → {PASARAN_NAMES[w.pasaran]}
            </Formula>
            <Formula>
              (JDN + 64) mod 210 = {w.pawukonDay} → wuku ke-{w.wuku + 1}
              (⌊{w.pawukonDay} ÷ 7⌋ + 1), {WUKU_NAMES[w.wuku]}
            </Formula>
          </div>
          <p className="text-xs opacity-60">
            Urutan: Minggu = 0 … Sabtu = 6; Legi = 0, Pahing, Pon, Wage, Kliwon
            = 4. Angka 1 dan 64 adalah geseran yang ditetapkan dari satu tanggal
            jangkar: 13 Januari 2027, Galungan, Rabu Kliwon wuku Dungulan.
          </p>
        </>
      )}
    </Section>
  );
}

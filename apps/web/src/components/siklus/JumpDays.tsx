"use client";

import { useState } from "react";

import { mod, PASARAN_NAMES, WEEKDAY_NAMES } from "@lab/matematika";

import { buttonClass, Field, Formula, inputClass, Section } from "../ui";

/** Batas besar lompatan supaya tetap terbaca. */
const MAX_JUMP = 1_000_000;

/** Bagian (c): lompat n hari dari sebuah weton, cukup lewat sisa pembagian oleh 7 dan 5. */
export default function JumpDays() {
  const [weekday, setWeekday] = useState(5); // Jumat
  const [pasaran, setPasaran] = useState(0); // Legi
  const [text, setText] = useState("");
  const [revealed, setRevealed] = useState(false);

  const n = Number(text);
  const sah =
    text.trim() !== "" && Number.isSafeInteger(n) && Math.abs(n) <= MAX_JUMP;
  const r7 = sah ? mod(n, 7) : 0;
  const r5 = sah ? mod(n, 5) : 0;
  const hari = mod(weekday + r7, 7);
  const pas = mod(pasaran + r5, 5);

  /** Ubah masukan dan sembunyikan lagi jawabannya (U10 D3). */
  const change = (f: () => void) => {
    f();
    setRevealed(false);
  };

  return (
    <Section
      id="lompat"
      title="3. Lompat n hari"
      intro={
        <p>
          Tidak perlu menghitung satu per satu. Roda 7 kembali ke tempat yang
          sama setiap 7 hari, jadi yang penting hanya sisa pembagian n oleh 7.
          Begitu juga roda 5. Coba tebak dulu wetonnya, baru tampilkan.
        </p>
      }
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Hari awal">
          <select
            className={inputClass}
            value={weekday}
            onChange={(e) => change(() => setWeekday(Number(e.target.value)))}
          >
            {WEEKDAY_NAMES.map((nama, i) => (
              <option key={i} value={i}>
                {nama}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Pasaran awal">
          <select
            className={inputClass}
            value={pasaran}
            onChange={(e) => change(() => setPasaran(Number(e.target.value)))}
          >
            {PASARAN_NAMES.map((nama, i) => (
              <option key={i} value={i}>
                {nama}
              </option>
            ))}
          </select>
        </Field>
        <Field label="n hari (boleh negatif)">
          <input
            inputMode="numeric"
            className={`${inputClass} w-32`}
            placeholder="mis. 50"
            value={text}
            onChange={(e) => change(() => setText(e.target.value))}
          />
        </Field>
      </div>
      {text.trim() !== "" && !sah && (
        <p className="text-sm text-red-600">
          Isi bilangan bulat antara −1.000.000 dan 1.000.000.
        </p>
      )}
      {sah && (
        <>
          <div className="flex flex-col gap-1">
            <Formula>
              {n} mod 7 = {r7} → hari maju {r7} langkah
            </Formula>
            <Formula>
              {n} mod 5 = {r5} → pasaran maju {r5} langkah
            </Formula>
          </div>
          {revealed ? (
            <p className="text-2xl font-semibold" aria-live="polite">
              {WEEKDAY_NAMES[hari]} {PASARAN_NAMES[pas]}
            </p>
          ) : (
            <button
              className={`${buttonClass} self-start`}
              onClick={() => setRevealed(true)}
            >
              Tampilkan weton
            </button>
          )}
        </>
      )}
    </Section>
  );
}

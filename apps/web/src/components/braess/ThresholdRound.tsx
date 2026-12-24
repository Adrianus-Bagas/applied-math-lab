"use client";

import { type FormEvent, useState } from "react";

import {
  equilibriumTime,
  shortcutEffect,
  type ShortcutEffect,
} from "@lab/matematika";

import { fmt } from "../format";
import { buttonClass, Field, Formula, inputClass, Section } from "../ui";
import { NETWORK } from "./setup";

const MIN = 1000;
const MAX = 8000;
const STEP = 100;

/** Petunjuk setelah satu percobaan. */
const HINT: Record<ShortcutEffect, string> = {
  helps: "masih membantu, batasnya di atas ini",
  hurts: "sudah merugikan, batasnya di bawah ini",
  same: "tepat di batas!",
};

/** Babak 3: cari jumlah mobil di batas membantu/merugikan; skor = banyak percobaan. */
export default function ThresholdRound() {
  const [text, setText] = useState("");
  const [tries, setTries] = useState<number[]>([]);

  const cars = Number(text);
  const valid = text !== "" && cars >= MIN && cars <= MAX && cars % STEP === 0;
  const last = tries[tries.length - 1];
  const found = last !== undefined && shortcutEffect(NETWORK, last) === "same";

  /** Catat satu percobaan. */
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || found) return;
    setTries([...tries, cars]);
    setText("");
  }

  return (
    <Section
      id="batas"
      title="3. Cari batasnya"
      intro={
        <p>
          Di suatu jumlah mobil, jalan pintas berubah dari membantu menjadi
          merugikan. Cari angkanya, antara {fmt(MIN)} dan {fmt(MAX)}, kelipatan{" "}
          {STEP}. Skormu banyaknya percobaan, makin sedikit makin baik.
        </p>
      }
    >
      {!found && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <Field label="Jumlah mobil">
            <input
              type="number"
              inputMode="numeric"
              min={MIN}
              max={MAX}
              step={STEP}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={`${inputClass} w-32`}
            />
          </Field>
          <button type="submit" className={buttonClass} disabled={!valid}>
            Coba
          </button>
        </form>
      )}

      {tries.length > 0 && (
        <ol
          className="flex list-decimal flex-col gap-1 pl-6 text-sm"
          aria-live="polite"
        >
          {tries.map((n, i) => (
            <li key={i}>
              {fmt(n)} mobil: {fmt(equilibriumTime(NETWORK, n, false), 1)} →{" "}
              {fmt(equilibriumTime(NETWORK, n, true), 1)} menit,{" "}
              {HINT[shortcutEffect(NETWORK, n)]}
            </li>
          ))}
        </ol>
      )}

      {found && (
        <>
          <Formula>ketemu dalam {tries.length} percobaan</Formula>
          <p className="text-sm">
            Cara yang pasti cepat: selalu coba angka di tengah sisa rentang.
            Tiap percobaan membuang separuh kemungkinan, jadi {fmt(71)} pilihan
            habis dalam paling banyak 7 percobaan. Ini metode <b>bagi dua</b>.
          </p>
          <p className="text-sm">
            Tanpa menebak pun bisa. Dengan T mobil, waktunya T/200 + 45 menit
            tanpa jalan pintas dan 2T/100 menit bila semua melewatinya. Samakan
            keduanya:
          </p>
          <Formula>2T/100 = T/200 + 45 → T = 3.000</Formula>
          <button
            className={`${buttonClass} self-start`}
            onClick={() => setTries([])}
          >
            Ulangi
          </button>
        </>
      )}
    </Section>
  );
}

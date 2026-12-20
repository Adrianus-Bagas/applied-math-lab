"use client";

import { useEffect, useMemo, useState } from "react";

import { cycleGrid, PASARAN_NAMES, WEEKDAY_NAMES } from "@lab/matematika";

import { buttonClass, Field, Formula, inputClass, Section } from "../ui";

/** Pilihan panjang roda. */
const SIZES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Label kolom/baris: nama hari dan pasaran untuk roda 7 × 5 (hari 0 = Sabtu Kliwon), selain itu angka. */
function labels(a: number, b: number): { cols: string[]; rows: string[] } {
  if (a === 7 && b === 5)
    return {
      cols: [...Array(7).keys()].map((i) =>
        WEEKDAY_NAMES[(6 + i) % 7]!.slice(0, 3),
      ),
      rows: [...Array(5).keys()].map((j) => PASARAN_NAMES[(4 + j) % 5]!),
    };
  return {
    cols: [...Array(a).keys()].map(String),
    rows: [...Array(b).keys()].map(String),
  };
}

/** Bagian (b): dua roda berputar bersama, tabel a × b terisi hari demi hari. */
export default function TwoWheels() {
  const [a, setA] = useState(7);
  const [b, setB] = useState(5);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const grid = useMemo(() => cycleGrid(a, b), [a, b]);
  const { cols, rows } = labels(a, b);
  const last = grid.period - 1;

  // Berputar hanya sampai hari terakhir sebelum kedua roda kembali bersamaan.
  const running = playing && t < last;

  // Putar otomatis: maju satu hari tiap 350 ms.
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setT((x) => x + 1), 350);
    return () => clearTimeout(id);
  }, [running, t]);

  /** Ganti panjang roda dan mulai lagi dari hari 0. */
  const resize = (na: number, nb: number) => {
    setA(na);
    setB(nb);
    setT(0);
    setPlaying(false);
  };

  const terisi = Math.min(t + 1, grid.period);
  const selesai = t >= last;

  return (
    <Section
      id="roda"
      title="2. Dua roda"
      intro={
        <p>
          Roda pertama punya <i>a</i> gigi (kolom), roda kedua <i>b</i> gigi
          (baris). Setiap hari keduanya maju satu gigi dan kita isi satu kotak.
          Coba 7 dan 5, lalu 4 dan 6. Kapan semua kotak terisi?
        </p>
      }
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Roda a">
          <select
            className={inputClass}
            value={a}
            onChange={(e) => resize(Number(e.target.value), b)}
          >
            {SIZES.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </Field>
        <Field label="Roda b">
          <select
            className={inputClass}
            value={b}
            onChange={(e) => resize(a, Number(e.target.value))}
          >
            {SIZES.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </Field>
        <button
          className={buttonClass}
          onClick={() => {
            if (selesai) {
              setT(0);
              setPlaying(true);
            } else setPlaying(!running);
          }}
        >
          {running ? "Jeda" : selesai ? "Ulangi" : "Putar"}
        </button>
        <button
          className={buttonClass}
          disabled={selesai}
          onClick={() => setT(last)}
        >
          Ke akhir
        </button>
      </div>

      <Field label={`Hari ke-${t} (dari 0 sampai ${last})`}>
        <input
          type="range"
          min={0}
          max={last}
          value={t}
          onChange={(e) => {
            setPlaying(false);
            setT(Number(e.target.value));
          }}
        />
      </Field>

      <div className="overflow-x-auto">
        <table className="border-collapse font-mono text-xs">
          <thead>
            <tr>
              <th />
              {cols.map((c, i) => (
                <th key={i} className="px-1 pb-1 font-normal opacity-60">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, row) => (
              <tr key={row}>
                <th className="pr-2 text-right font-normal opacity-60">{r}</th>
                {cols.map((_, col) => {
                  const hari = grid.day[row * a + col]!;
                  const isi = hari >= 0 && hari <= t;
                  const kini = hari === t;
                  return (
                    <td
                      key={col}
                      className={[
                        "h-8 w-8 border border-foreground/15 text-center",
                        kini
                          ? "bg-amber-400 text-black"
                          : isi
                            ? "bg-sky-500/30"
                            : "",
                      ].join(" ")}
                    >
                      {isi ? hari : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          hari {t}: {t} mod {a} = {t % a}, {t} mod {b} = {t % b}
        </Formula>
        <Formula>
          fpb({a}, {b}) = {grid.gcd}, kpk({a}, {b}) = {a}·{b} / {grid.gcd} ={" "}
          {grid.period}
        </Formula>
        <Formula>
          terisi {terisi} dari {a * b} kotak
        </Formula>
      </div>
      {selesai && (
        <p className="text-sm">
          {grid.gcd === 1
            ? `${a} dan ${b} relatif prima (fpb = 1), jadi semua ${a * b} kotak terisi tepat sekali sebelum hari ${grid.period} kembali ke kotak pertama.`
            : `${a} dan ${b} sama-sama habis dibagi ${grid.gcd}. Kedua roda sudah kembali bersamaan pada hari ${grid.period}, jadi hanya ${grid.period} dari ${a * b} kotak yang pernah terisi. Kotak kosong adalah pasangan yang tidak pernah muncul.`}
        </p>
      )}
    </Section>
  );
}

"use client";

import { useState } from "react";

import {
  annuityPayment,
  bisection,
  equivalentEffectiveRate,
  flatPayment,
  newton,
  annuityPaymentDerivative,
} from "@lab/matematika";

import { fmt, pct, rp } from "../format";
import { buttonClass, Field, Formula, inputClass, Section } from "../ui";
import { inRange, LIMITS, NumberField, parseNumber } from "./inputs";

/** Pilihan ketelitian: lebar selang (bagi dua) atau langkah terakhir (Newton), dalam poin persen. */
const TOLERANCES = [0.01, 0.001, 0.0001];
/** Batas iterasi supaya tabel tidak terlalu panjang. */
const MAX_ITERATIONS = 60;
/** Pinjaman yang dipakai untuk menulis cicilan dalam rupiah (hasil r tidak bergantung padanya). */
const PRINCIPAL = 6_000_000;

/** Bagian (b): cari bunga efektif yang setara dengan bunga flat, dengan bagi dua dan Newton. */
export default function EquivalentRate() {
  const [flat, setFlat] = useState("2");
  const [periods, setPeriods] = useState("12");
  const [lo, setLo] = useState("3");
  const [hi, setHi] = useState("4");
  const [tolerance, setTolerance] = useState(0.001);

  const f = parseNumber(flat);
  const n = parseNumber(periods);
  const a = parseNumber(lo);
  const b = parseNumber(hi);
  const okF = inRange(f, LIMITS.rate);
  const okN = inRange(n, LIMITS.periods, true);
  const okA = inRange(a, LIMITS.rate);
  const okB = inRange(b, LIMITS.rate) && b > a;
  const valid = okF && okN && okA && okB;

  const options = { tolerance: tolerance / 100, maxIterations: MAX_ITERATIONS };
  const target = valid ? flatPayment(PRINCIPAL, f / 100, n) : NaN;
  const g = (r: number) => annuityPayment(PRINCIPAL, r, n) - target;

  // Bagi dua di selang pilihan pengguna; galat bila selang tidak mengapit akar.
  let bis: ReturnType<typeof bisection> | undefined;
  let bracketError = false;
  if (valid) {
    try {
      bis = bisection(g, a / 100, b / 100, options);
    } catch {
      bracketError = true;
    }
  }
  const nwt = valid
    ? newton(
        g,
        (r) => annuityPaymentDerivative(PRINCIPAL, Math.max(r, 0), n),
        f / 100,
        options,
      )
    : undefined;
  const root = valid
    ? equivalentEffectiveRate(PRINCIPAL, f / 100, n, {
        tolerance: 1e-12,
        maxIterations: 200,
      }).newton.root
    : NaN;

  return (
    <Section
      id="setara"
      title="2. Flat sama dengan efektif berapa?"
      intro={
        <p>
          Cari bunga efektif yang cicilan anuitasnya sama dengan cicilan flat.
          Persamaannya tidak bisa diselesaikan dengan memindahkan ruas, jadi
          kita menebak lalu memperbaiki. <b>Bagi dua</b>: mulai dari selang yang
          mengapit jawaban, ambil tengahnya, buang separuh yang salah.{" "}
          <b>Newton</b>: perbaiki tebakan memakai kemiringan kurva cicilan.
        </p>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField
          label="Bunga flat per bulan"
          value={flat}
          suffix="%"
          invalid={!okF}
          onChange={setFlat}
        />
        <NumberField
          label="Lama cicilan"
          value={periods}
          suffix="bulan"
          invalid={!okN}
          onChange={setPeriods}
        />
        <Field label="Ketelitian">
          <select
            className={inputClass}
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
          >
            {TOLERANCES.map((t) => (
              <option key={t} value={t}>
                {t.toLocaleString("id-ID")} poin %
              </option>
            ))}
          </select>
        </Field>
        <NumberField
          label="Selang awal: bawah"
          value={lo}
          suffix="%"
          invalid={!okA}
          onChange={setLo}
        />
        <NumberField
          label="atas"
          value={hi}
          suffix="%"
          invalid={!okB}
          onChange={setHi}
        />
        {okF && okN && (
          <button
            className={`${buttonClass} self-end`}
            onClick={() => {
              // [f, f + 1/n] selalu mengapit akar (lihat equivalentEffectiveRate).
              setLo(fmt(f, 4));
              setHi(fmt(f + 100 / n, 4));
            }}
          >
            Selang otomatis
          </button>
        )}
      </div>

      {!valid && (
        <p className="text-sm text-red-600">
          Periksa isian: bunga 0–100%, lama 1–360 bulan, dan selang bawah lebih
          kecil dari atas.
        </p>
      )}

      {valid && (
        <>
          <Formula>
            cicilan flat {fmt(f, 2)}% untuk {rp(PRINCIPAL)}, {n} bulan ={" "}
            {rp(target)} · cari r dengan A(r) = {rp(target)}
          </Formula>

          <h3 className="font-semibold">Bagi dua</h3>
          {bracketError ? (
            <p className="text-sm text-red-600">
              Selang {fmt(a, 2)}% – {fmt(b, 2)}% tidak mengapit jawaban: kedua
              ujungnya sama-sama terlalu {g(a / 100) > 0 ? "besar" : "kecil"}.
              Coba selang lain atau tekan &quot;Selang otomatis&quot;.
            </p>
          ) : (
            bis && (
              <div className="max-h-80 overflow-auto">
                <table className="w-full border-collapse text-right font-mono text-xs">
                  <thead className="sticky top-0 bg-background">
                    <tr className="opacity-70">
                      <th className="px-1 py-1 font-normal">#</th>
                      <th className="px-1 font-normal">selang</th>
                      <th className="px-1 font-normal">tengah</th>
                      <th className="px-1 font-normal">cicilan</th>
                      <th className="px-1 font-normal">arah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bis.steps.map((s, k) => (
                      <tr key={k} className="border-t border-foreground/10">
                        <td className="px-1 py-0.5">{k + 1}</td>
                        <td className="px-1">
                          {pct(s.a, 4)} – {pct(s.b, 4)}
                        </td>
                        <td className="px-1">{pct(s.mid, 4)}</td>
                        <td className="px-1">{rp(s.fMid + target)}</td>
                        <td
                          className={`px-1 ${s.fMid > 0 ? "text-red-600" : "text-emerald-600"}`}
                        >
                          {s.fMid > 0 ? "terlalu besar" : "terlalu kecil"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          <h3 className="font-semibold">
            Newton (mulai dari r = {fmt(f, 2)}%)
          </h3>
          {nwt && (
            <div className="max-h-80 overflow-auto">
              <table className="w-full border-collapse text-right font-mono text-xs">
                <thead className="sticky top-0 bg-background">
                  <tr className="opacity-70">
                    <th className="px-1 py-1 font-normal">#</th>
                    <th className="px-1 font-normal">r</th>
                    <th className="px-1 font-normal">cicilan A(r)</th>
                    <th className="px-1 font-normal">r baru</th>
                  </tr>
                </thead>
                <tbody>
                  {nwt.steps.map((s, k) => (
                    <tr key={k} className="border-t border-foreground/10">
                      <td className="px-1 py-0.5">{k + 1}</td>
                      <td className="px-1">{pct(s.x, 6)}</td>
                      <td className="px-1">{rp(s.fx + target)}</td>
                      <td className="px-1">{pct(s.next, 6)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-1" aria-live="polite">
            <Formula>
              bagi dua: {bis ? `${bis.steps.length} iterasi` : "—"} · Newton:{" "}
              {nwt ? `${nwt.steps.length} iterasi` : "—"} (ketelitian{" "}
              {tolerance.toLocaleString("id-ID")} poin persen)
            </Formula>
            <Formula>
              flat {fmt(f, 2)}% ≈ efektif {pct(root, 2)} per bulan
              {f > 0 && ` (≈ ${fmt(root / (f / 100), 2)} × bunga flat)`}
            </Formula>
          </div>
          <p className="text-sm">
            Lebar selang bagi dua menjadi separuhnya setiap iterasi, jadi
            jawabannya pasti ditemukan, tetapi pelan. Newton biasanya hanya
            butuh beberapa iterasi karena banyak digit benarnya kira-kira
            berlipat dua setiap langkah. Hasilnya tidak bergantung pada besar
            pinjaman.
          </p>
        </>
      )}
    </Section>
  );
}

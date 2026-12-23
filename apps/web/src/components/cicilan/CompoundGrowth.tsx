"use client";

import { useState } from "react";

import {
  compoundBalance,
  doublingTime,
  ruleOf72,
  simpleInterestBalance,
} from "@lab/matematika";

import { fmt, rp } from "../format";
import { Formula, Section } from "../ui";
import { inRange, LIMITS, NumberField, parseNumber, rpShort } from "./inputs";
import LineChart from "../LineChart";

/** Bagian (c): utang dengan bunga sederhana (garis) dan majemuk (eksponensial), plus aturan 72. */
export default function CompoundGrowth() {
  const [principal, setPrincipal] = useState("1.000.000");
  const [rate, setRate] = useState("3");
  const [periods, setPeriods] = useState("24");

  const P = parseNumber(principal);
  const r = parseNumber(rate);
  const n = parseNumber(periods);
  const okP = inRange(P, LIMITS.principal);
  const okR = inRange(r, [0.01, 100]);
  const okN = inRange(n, LIMITS.periods, true);
  const valid = okP && okR && okN;

  const months = valid ? Array.from({ length: n + 1 }, (_, k) => k) : [];
  const exact = valid ? doublingTime(r / 100) : NaN;
  const rule = valid ? ruleOf72(r / 100) : NaN;

  return (
    <Section
      id="majemuk"
      title="3. Bunga sederhana vs majemuk"
      intro={
        <p>
          <b>Sederhana</b>: bunga selalu dari pinjaman awal, utang naik seperti
          garis lurus. <b>Majemuk</b>: bunga ditambahkan ke utang lalu ikut
          dikenai bunga, jadi setiap periode utang dikali (1 + r). Aturan 72
          menaksir kapan utang menjadi dua kali lipat.
        </p>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <NumberField
          label="Pinjaman (Rp)"
          value={principal}
          invalid={!okP}
          onChange={setPrincipal}
        />
        <NumberField
          label="Bunga per periode"
          value={rate}
          suffix="%"
          invalid={!okR}
          onChange={setRate}
        />
        <NumberField
          label="Lama"
          value={periods}
          suffix="periode"
          invalid={!okN}
          onChange={setPeriods}
        />
      </div>

      {!valid && (
        <p className="text-sm text-red-600">
          Periksa isian: bunga 0,01–100% per periode, lama 1–360 periode.
        </p>
      )}

      {valid && (
        <>
          <LineChart
            label="Utang dengan bunga sederhana dan majemuk"
            xMax={n}
            xLabel="periode"
            yFormat={rpShort}
            guides={
              compoundBalance(P, r / 100, n) >= 2 * P
                ? [{ y: 2 * P, label: "2 × pinjaman" }]
                : []
            }
            series={[
              {
                label: "sederhana: P(1 + r·n)",
                color: "#0ea5e9",
                points: months.map((k) => [
                  k,
                  simpleInterestBalance(P, r / 100, k),
                ]),
              },
              {
                label: "majemuk: P(1 + r)ⁿ",
                color: "#f59e0b",
                points: months.map((k) => [k, compoundBalance(P, r / 100, k)]),
              },
            ]}
          />
          <div className="flex flex-col gap-1" aria-live="polite">
            <Formula>
              setelah {n} periode: sederhana{" "}
              {rp(simpleInterestBalance(P, r / 100, n))} · majemuk{" "}
              {rp(compoundBalance(P, r / 100, n))}
            </Formula>
            <Formula>
              aturan 72: 72 / {fmt(r, 2)} ≈ {fmt(rule, 1)} periode · tepat: ln 2
              / ln(1 + {fmt(r / 100, 4)}) = {fmt(exact, 2)} periode (selisih{" "}
              {fmt((Math.abs(rule - exact) / exact) * 100, 1)}%)
            </Formula>
          </div>
          <p className="text-sm">
            Aturan 72 berasal dari ln 2 ≈ 0,693 dan ln(1 + r) ≈ r untuk r kecil.
            Angka 72 dipilih karena mudah dibagi dan paling tepat untuk bunga
            sekitar 8%. Coba bunga 1% dan 30%: makin jauh dari 8%, makin besar
            selisihnya.
          </p>
        </>
      )}
    </Section>
  );
}

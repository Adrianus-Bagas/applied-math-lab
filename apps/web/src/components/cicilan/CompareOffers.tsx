"use client";

import { useState } from "react";

import {
  loanSummary,
  type InterestKind,
  type LoanSummary,
} from "@lab/matematika";

import { fmt, pct, rp } from "../format";
import { buttonClass, Field, Formula, inputClass, Section } from "../ui";
import { inRange, LIMITS, NumberField, parseNumber, rpShort } from "./inputs";
import LineChart from "../LineChart";

/** Satu tawaran yang diketik pengguna: jenis bunga dan bunga per bulan (teks persen). */
interface Offer {
  kind: InterestKind;
  rate: string;
}

/** Warna tiap tawaran (sama di kartu dan grafik). */
const COLORS = ["#f59e0b", "#0ea5e9"];

/** Bagian (a): dua tawaran cicilan untuk pinjaman dan tenor yang sama. */
export default function CompareOffers() {
  const [principal, setPrincipal] = useState("6.000.000");
  const [periods, setPeriods] = useState("12");
  const [offers, setOffers] = useState<Offer[]>([
    { kind: "flat", rate: "2" },
    { kind: "efektif", rate: "3" },
  ]);
  const [revealed, setRevealed] = useState(false);

  const P = parseNumber(principal);
  const n = parseNumber(periods);
  const rates = offers.map((o) => parseNumber(o.rate));
  const okP = inRange(P, LIMITS.principal);
  const okN = inRange(n, LIMITS.periods, true);
  const okR = rates.map((r) => inRange(r, LIMITS.rate));
  const valid = okP && okN && okR.every(Boolean);
  const results: LoanSummary[] = valid
    ? offers.map((o, i) => loanSummary(o.kind, P, rates[i]! / 100, n))
    : [];

  /** Ubah satu tawaran; kesimpulan disembunyikan lagi supaya dihitung ulang dengan sengaja. */
  const setOffer = (i: number, patch: Partial<Offer>) => {
    setOffers(offers.map((o, j) => (j === i ? { ...o, ...patch } : o)));
    setRevealed(false);
  };

  return (
    <Section
      id="bandingkan"
      title="1. Bandingkan dua tawaran"
      intro={
        <p>
          <b>Flat</b>: bunga selalu dihitung dari pinjaman awal. <b>Efektif</b>:
          bunga dihitung dari sisa utang, dengan cicilan tetap (anuitas). Isi
          pinjaman, lama cicilan, dan dua tawaran, lalu lihat total yang dibayar
          dan bunga setiap bulan.
        </p>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <NumberField
          label="Pinjaman (Rp)"
          value={principal}
          invalid={!okP}
          onChange={(t) => {
            setPrincipal(t);
            setRevealed(false);
          }}
        />
        <NumberField
          label="Lama cicilan"
          value={periods}
          suffix="bulan"
          invalid={!okN}
          onChange={(t) => {
            setPeriods(t);
            setRevealed(false);
          }}
        />
        {offers.map((o, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Field label={`Tawaran ${i + 1}`}>
              <select
                className={inputClass}
                style={{ borderColor: COLORS[i] }}
                value={o.kind}
                onChange={(e) =>
                  setOffer(i, { kind: e.target.value as InterestKind })
                }
              >
                <option value="flat">flat</option>
                <option value="efektif">efektif</option>
              </select>
            </Field>
            <NumberField
              label="Bunga per bulan"
              value={o.rate}
              suffix="%"
              invalid={!okR[i]}
              onChange={(t) => setOffer(i, { rate: t })}
            />
          </div>
        ))}
      </div>

      {!valid && (
        <p className="text-sm text-red-600">
          Periksa isian: pinjaman Rp1 – Rp1 triliun, lama 1–360 bulan (bilangan
          bulat), bunga 0–100% per bulan.
        </p>
      )}

      {valid && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {results.map((s, i) => {
              const last = s.schedule[s.schedule.length - 1]!;
              return (
                <div
                  key={i}
                  className="flex flex-col gap-1 rounded-lg border-2 p-3 text-sm"
                  style={{ borderColor: COLORS[i] }}
                >
                  <p className="font-semibold">
                    Tawaran {i + 1}: {offers[i]!.kind} {fmt(rates[i]!, 2)}%
                  </p>
                  <p>
                    cicilan <b className="font-mono">{rp(s.payment)}</b> / bulan
                  </p>
                  <p>
                    total dibayar <b className="font-mono">{rp(s.total)}</b>
                  </p>
                  <p>
                    total bunga{" "}
                    <span className="font-mono">{rp(s.totalInterest)}</span>
                  </p>
                  <p className="opacity-70">
                    bulan ke-{n}: bunga {rp(last.interest)} dari sisa utang{" "}
                    {rp(last.balanceStart)}
                    {last.balanceStart > 0 &&
                      ` (${pct(last.interest / last.balanceStart, 1)})`}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2">
            <button
              className={`${buttonClass} self-start`}
              onClick={() => setRevealed(true)}
            >
              Bandingkan
            </button>
            {revealed && <Verdict results={results} />}
          </div>

          <LineChart
            label="Bunga yang dibayar setiap bulan untuk kedua tawaran"
            xMax={n}
            xLabel="bulan ke-"
            yFormat={rpShort}
            series={results.map((s, i) => ({
              label: `bunga per bulan, tawaran ${i + 1}`,
              color: COLORS[i]!,
              dots: n <= 36,
              points: s.schedule.map((row) => [row.period, row.interest]),
            }))}
          />

          {results.map((s, i) => (
            <details key={i} className="text-sm">
              <summary className="cursor-pointer">
                Jadwal tawaran {i + 1} ({offers[i]!.kind})
              </summary>
              <div className="mt-2 max-h-80 overflow-auto">
                <table className="w-full border-collapse text-right font-mono text-xs">
                  <thead className="sticky top-0 bg-background">
                    <tr className="opacity-70">
                      <th className="px-1 py-1 font-normal">bln</th>
                      <th className="px-1 font-normal">sisa awal</th>
                      <th className="px-1 font-normal">bunga</th>
                      <th className="px-1 font-normal">pokok</th>
                      <th className="px-1 font-normal">cicilan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.schedule.map((row) => (
                      <tr
                        key={row.period}
                        className="border-t border-foreground/10"
                      >
                        <td className="px-1 py-0.5">{row.period}</td>
                        <td className="px-1">{rp(row.balanceStart)}</td>
                        <td className="px-1">{rp(row.interest)}</td>
                        <td className="px-1">{rp(row.principalPart)}</td>
                        <td className="px-1">{rp(row.payment)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
          <Formula>
            efektif: cicilan A = P·r / (1 − (1 + r)⁻ⁿ) · flat: cicilan = P/n +
            P·f
          </Formula>
        </>
      )}
    </Section>
  );
}

/** Kesimpulan: tawaran mana yang total bayarnya lebih kecil, dan selisihnya. */
function Verdict({ results }: { results: readonly LoanSummary[] }) {
  const [a, b] = results.map((s) => s.total) as [number, number];
  const diff = Math.abs(a - b);
  if (Math.round(diff) === 0)
    return (
      <p className="text-sm">Total yang dibayar sama (selisih di bawah Rp1).</p>
    );
  const cheaper = a < b ? 1 : 2;
  return (
    <p className="text-sm" aria-live="polite">
      <b>Tawaran {cheaper} lebih murah</b>: total bayarnya {rp(diff)} lebih
      kecil. Yang menentukan bukan angka bunganya saja, tetapi dari mana bunga
      itu dihitung.
    </p>
  );
}

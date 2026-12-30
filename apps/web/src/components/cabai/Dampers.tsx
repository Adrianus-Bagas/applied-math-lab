import { useMemo, useState } from "react";

import {
  type CobwebDampers,
  driedShareNeeded,
  groupsNeeded,
  informedShareNeeded,
  settledSince,
  simulateCobweb,
  swingRatio,
  type SwingTrend,
  swingTrend,
} from "@lab/matematika";

import { fmt, pct } from "../format";
import LineChart from "../LineChart";
import Slider from "../Slider";
import { buttonClass, Formula, radioClass, Section } from "../ui";
import {
  COLOR,
  type Knobs,
  NORMAL,
  SEASONS,
  toMarket,
  toSetup,
  TREND_LABEL,
} from "./setup";

/** Harga disebut tenang bila dalam ±10% dari harga normal. */
const TOLERANCE = 0.1;
/** Musim pertama di tahun ketiga; rentang harganya masuk tabel. */
const LAST_YEAR = SEASONS - 3;

type ScenarioId = "none" | "informed" | "groups" | "dried";

/** Kekuatan ketiga peredam. */
interface Strength {
  informed: number;
  groups: number;
  dried: number;
}

/** Tampilan tiap skenario; urutannya dipakai di tebakan, grafik, dan tabel. */
const SCENARIOS: {
  id: ScenarioId;
  color: string;
  label: (s: Strength) => string;
  dampers: (s: Strength) => CobwebDampers;
}[] = [
  {
    id: "none",
    color: COLOR.neutral,
    label: () => "Tanpa peredam",
    dampers: () => ({}),
  },
  {
    id: "informed",
    color: "#0284c7",
    label: (s) => `Informasi untuk ${pct(s.informed, 0)} petani`,
    dampers: (s) => ({ informedShare: s.informed }),
  },
  {
    id: "groups",
    color: "#7c3aed",
    label: (s) => `Bergiliran, ${s.groups} kelompok`,
    dampers: (s) => ({ groups: s.groups }),
  },
  {
    id: "dried",
    color: "#d97706",
    label: (s) => `${pct(s.dried, 0)} kelebihan dikeringkan`,
    dampers: (s) => ({ driedShare: s.dried }),
  },
];

/** Arah ayunan sebagai akhir rumus: "→ mereda". */
function arrow(trend: SwingTrend): string {
  return `→ ${TREND_LABEL[trend]}`;
}

/** Bagian 3: tebak dulu, lalu bandingkan tiga cara meredam ayunan. */
export default function Dampers({
  knobs,
  onReset,
}: {
  knobs: Knobs;
  onReset: () => void;
}) {
  const [guess, setGuess] = useState<ScenarioId | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [strength, setStrength] = useState<Strength>({
    informed: 0.3,
    groups: 2,
    dried: 0.3,
  });
  const set = (key: keyof Strength) => (value: number) =>
    setStrength({ ...strength, [key]: value });

  const ratio = swingRatio(toMarket(knobs));
  const informedRatio = ratio * (1 - strength.informed);
  const driedRatio = ratio ** 2 * (1 - strength.dried);

  const results = useMemo(
    () =>
      SCENARIOS.map((scenario) => {
        const run = simulateCobweb(
          toMarket(knobs),
          toSetup(knobs),
          scenario.dampers(strength),
        );
        const prices = run.map((s) => s.price);
        const lastYear = prices.slice(LAST_YEAR);
        return {
          ...scenario,
          label: scenario.label(strength),
          prices,
          low: Math.min(...lastYear),
          high: Math.max(...lastYear),
          settled: settledSince(prices, NORMAL.price, TOLERANCE),
        };
      }),
    [knobs, strength],
  );

  return (
    <Section
      id="peredam"
      title="3. Redam ayunannya"
      intro={
        <div className="flex flex-col gap-2">
          <p>Tiga cara meredam ayunan bisa dicoba di model ini:</p>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            <li>
              <b>Informasi:</b> sebagian petani tahu berapa banyak cabai yang
              sedang ditanam, jadi mereka berpegang pada harga normal, bukan
              harga terakhir.
            </li>
            <li>
              <b>Tanam bergiliran:</b> petani dibagi menjadi beberapa kelompok,
              dan tiap musim hanya satu kelompok yang mengubah rencana tanamnya.
            </li>
            <li>
              <b>Pengeringan:</b> sebagian kelebihan panen dikeringkan, jadi
              tidak ikut membanjiri pasar cabai segar.
            </li>
          </ul>
          <p>
            Mengirim cabai dari daerah yang sedang panen ke daerah yang
            kekurangan juga membantu, tetapi tidak bisa dicoba di sini karena
            model ini hanya punya satu pasar.
          </p>
        </div>
      }
    >
      <Formula>
        b·d dari bagian 2 = {fmt(ratio, 2)} {arrow(swingTrend(ratio))}
        {ratio < 1 && " sendiri, tidak ada yang perlu diredam"}
      </Formula>
      {ratio < 1 && (
        <button className={`${buttonClass} self-start`} onClick={onReset}>
          Pakai contoh melebar
        </button>
      )}

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-2">
          Tebak dulu: mana yang paling cepat menenangkan harga?
        </legend>
        {results
          .filter((r) => r.id !== "none")
          .map((r) => (
            <label key={r.id} className="flex items-center gap-2 py-1">
              <input
                type="radio"
                className={radioClass}
                name="tebakan-peredam"
                checked={guess === r.id}
                disabled={revealed}
                onChange={() => setGuess(r.id)}
              />
              {r.label}
            </label>
          ))}
      </fieldset>
      {!revealed && (
        <button
          className={`${buttonClass} self-start`}
          disabled={guess === null}
          onClick={() => setRevealed(true)}
        >
          Jalankan simulasi
        </button>
      )}

      {revealed && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Slider
              label={`Petani yang punya informasi (φ) = ${pct(strength.informed, 0)}`}
              min={0}
              max={0.9}
              step={0.05}
              value={strength.informed}
              onChange={set("informed")}
            />
            <Slider
              label={`Kelompok yang bergiliran (n) = ${strength.groups}`}
              min={2}
              max={4}
              step={1}
              value={strength.groups}
              onChange={set("groups")}
            />
            <Slider
              label={`Kelebihan panen yang dikeringkan (σ) = ${pct(strength.dried, 0)}`}
              min={0}
              max={0.9}
              step={0.05}
              value={strength.dried}
              onChange={set("dried")}
            />
          </div>

          <LineChart
            label="Harga cabai tiap musim untuk empat skenario"
            xMax={SEASONS}
            xLabel="musim setelah hujan"
            yFormat={(y) => `${fmt(y)} rb`}
            series={results.map((r) => ({
              label: r.label,
              color: r.color,
              dashed: r.id === "none",
              points: r.prices.map((p, t) => [t, p]),
            }))}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="pb-2 text-left opacity-70">
                Harga di tahun ketiga (musim {LAST_YEAR}–{SEASONS}, ribu rupiah
                per kg). Tenang berarti selalu dalam ±{pct(TOLERANCE, 0)} dari
                harga normal.
              </caption>
              <thead className="opacity-70">
                <tr>
                  <th className="py-1 pr-2 font-normal">Skenario</th>
                  <th className="py-1 pr-2 text-right font-normal">Harga</th>
                  <th className="py-1 text-right font-normal">Tenang sejak</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id} className="border-t border-foreground/10">
                    <td className="py-1.5 pr-2">
                      {r.label}
                      {r.id === guess && " (tebakanmu)"}
                    </td>
                    <td className="py-1.5 pr-2 text-right font-mono whitespace-nowrap">
                      {fmt(r.low)}–{fmt(r.high)}
                    </td>
                    <td className="py-1.5 text-right whitespace-nowrap">
                      {r.settled === null ? "belum" : `musim ${r.settled}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-1" aria-live="polite">
            <Formula>
              informasi: b·d·(1 − φ) = {fmt(ratio, 2)} ×{" "}
              {fmt(1 - strength.informed, 2)} = {fmt(informedRatio, 2)}{" "}
              {arrow(swingTrend(informedRatio))}
            </Formula>
            <Formula>
              bergiliran: b·d = {fmt(ratio, 2)}, batasnya n = {strength.groups}{" "}
              {arrow(swingTrend(ratio, strength.groups))}
            </Formula>
            <Formula>
              pengeringan: (b·d)²·(1 − σ) = {fmt(ratio ** 2, 2)} ×{" "}
              {fmt(1 - strength.dried, 2)} = {fmt(driedRatio, 2)}{" "}
              {arrow(swingTrend(driedRatio))}
            </Formula>
            {ratio > 1 && (
              <Formula>
                supaya mereda: φ &gt; {pct(informedShareNeeded(ratio), 1)}, atau
                n ≥ {groupsNeeded(ratio)}, atau σ &gt;{" "}
                {pct(driedShareNeeded(ratio), 1)}
              </Formula>
            )}
          </div>
          <p className="text-sm">
            Informasi memperkecil pengalinya di setiap musim. Tanam bergiliran
            membuat panen mengikuti rata-rata beberapa harga terakhir, sehingga
            harga tinggi dan harga rendah saling menutup; batas meredanya naik
            dari 1 menjadi sebanyak kelompoknya. Pengeringan hanya bekerja saat
            panen melimpah, sedangkan saat panen sedikit pengalinya tetap b·d.
            Karena itu porsinya harus lebih besar.
          </p>
          <p className="text-sm">
            Urutannya bergantung pada angka yang dipilih, jadi ini bukan
            peringkat kebijakan. Di dunia nyata, misalnya, cabai kering bisa
            dijual lagi saat panen sedikit, dan itu tidak dihitung di sini.
          </p>
        </>
      )}
    </Section>
  );
}

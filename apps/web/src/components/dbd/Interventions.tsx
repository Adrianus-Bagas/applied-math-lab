import { useMemo, useState } from "react";

import {
  type DengueControl,
  type DengueRun,
  type DengueSetup,
  foggingRecoveryTime,
  outbreakPeak,
  reproductionNumber,
  simulateDengue,
} from "@lab/matematika";

import { fmt, pct } from "../format";
import LineChart from "../LineChart";
import Slider from "../Slider";
import { buttonClass, Formula, radioClass, Section } from "../ui";
import { type Knobs, toParams } from "./params";

const YEAR = 365;
/** Kota khayalan: 100 ribu orang, 10 orang sakit, diikuti tiga tahun. */
const SETUP: DengueSetup = {
  population: 100_000,
  initialInfectious: 10,
  humanIncubationDays: 5,
  days: 3 * YEAR,
};
/** Panjang grafik nyamuk setelah tindakan dimulai (hari). */
const MOSQUITO_WINDOW = 60;

type ScenarioId = "none" | "once" | "weekly" | "psn";

/** Pilihan tebakan; hanya tindakan, tanpa skenario pembanding. */
const GUESSES: { id: ScenarioId; label: string }[] = [
  { id: "once", label: "Fogging sekali" },
  { id: "weekly", label: "Fogging 4 kali, tiap minggu" },
  { id: "psn", label: "PSN terus-menerus" },
];

interface Scenario {
  id: ScenarioId;
  label: string;
  color: string;
  run: DengueRun;
}

/** Jalankan keempat skenario dengan kenop dan kekuatan tindakan yang sama. */
function runScenarios(
  knobs: Knobs,
  start: number,
  killed: number,
  reduction: number,
): Scenario[] {
  const params = toParams(knobs);
  const list: [ScenarioId, string, string, DengueControl][] = [
    ["none", "Tanpa tindakan", "#94a3b8", {}],
    [
      "once",
      "Fogging sekali",
      "#f59e0b",
      { fogging: { days: [start], killed } },
    ],
    [
      "weekly",
      "Fogging 4× mingguan",
      "#ef4444",
      { fogging: { days: [0, 7, 14, 21].map((d) => start + d), killed } },
    ],
    ["psn", "PSN terus", "#0ea5e9", { sourceReduction: { start, reduction } }],
  ];
  return list.map(([id, label, color, control]) => ({
    id,
    label,
    color,
    run: simulateDengue(params, SETUP, control),
  }));
}

/** Ambil titik (hari, nilai) dari `from` sampai `to` (tidak termasuk), tiap `step` hari. */
function points(
  values: Float64Array,
  from: number,
  to: number,
  step: number,
): [number, number][] {
  const result: [number, number][] = [];
  for (let t = from; t < Math.min(to, values.length); t += step)
    result.push([t - from, values[t]!]);
  return result;
}

/** Bagian (c): tebak dulu, lalu bandingkan fogging dan PSN. */
export default function Interventions({
  knobs,
  onReset,
}: {
  knobs: Knobs;
  onReset: () => void;
}) {
  const [guess, setGuess] = useState<ScenarioId | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [start, setStart] = useState(60);
  const [killed, setKilled] = useState(0.8);
  const [reduction, setReduction] = useState(0.4);

  const r = reproductionNumber(toParams(knobs));
  const scenarios = useMemo(
    () => (revealed ? runScenarios(knobs, start, killed, reduction) : []),
    [revealed, knobs, start, killed, reduction],
  );
  const share = (run: DengueRun, days: number) =>
    run.cumulative[days - 1]! / SETUP.population;

  return (
    <Section
      id="tindakan"
      title="3. Fogging atau PSN?"
      intro={
        <p>
          Kota khayalan berisi {fmt(SETUP.population)} orang, dengan{" "}
          {SETUP.initialInfectious} orang sakit di hari pertama. <b>Fogging</b>{" "}
          membunuh nyamuk dewasa saat itu juga, tetapi di model ini tidak
          mengenai jentik. <b>PSN</b> (pemberantasan sarang nyamuk: menguras,
          menutup, mendaur ulang) mengurangi nyamuk baru selama terus
          dijalankan.
        </p>
      }
    >
      <Formula>
        R dari bagian 1 = {fmt(r, 2)}
        {r <= 1 && " → wabah padam sendiri, tidak ada yang perlu dibandingkan"}
      </Formula>
      {r <= 1 && (
        <button className={`${buttonClass} self-start`} onClick={onReset}>
          Kembali ke contoh musim hujan
        </button>
      )}

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-2">
          Tebak dulu: fogging membunuh {pct(killed, 0)} nyamuk, PSN mengurangi{" "}
          {pct(reduction, 0)} nyamuk baru. Setelah tiga tahun, mana yang paling
          sedikit orang tertularnya?
        </legend>
        {GUESSES.map((g) => (
          <label key={g.id} className="flex items-center gap-2 py-1">
            <input
              type="radio"
              className={radioClass}
              name="tebakan"
              checked={guess === g.id}
              disabled={revealed}
              onChange={() => setGuess(g.id)}
            />
            {g.label}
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
              label={`Tindakan mulai hari ke-${start}`}
              min={0}
              max={240}
              step={10}
              value={start}
              onChange={setStart}
            />
            <Slider
              label={`Nyamuk mati tiap fogging = ${pct(killed, 0)}`}
              min={0.1}
              max={0.95}
              step={0.05}
              value={killed}
              onChange={setKilled}
            />
            <Slider
              label={`Nyamuk baru berkurang (PSN) = ${pct(reduction, 0)}`}
              min={0}
              max={0.9}
              step={0.05}
              value={reduction}
              onChange={setReduction}
            />
          </div>

          <LineChart
            label="Orang yang sedang menular selama tiga tahun"
            xMax={SETUP.days}
            xLabel="hari"
            yFormat={(y) => fmt(y)}
            series={scenarios.map((s) => ({
              label: s.label,
              color: s.color,
              dashed: s.id === "none",
              points: points(s.run.infectious, 0, SETUP.days, 5),
            }))}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="pb-2 text-left opacity-70">
                Persen penduduk yang pernah tertular
              </caption>
              <thead className="opacity-70">
                <tr>
                  <th className="py-1 pr-2 font-normal">Skenario</th>
                  <th className="py-1 pr-2 font-normal">Puncak</th>
                  <th className="py-1 pr-2 text-right font-normal">1 tahun</th>
                  <th className="py-1 text-right font-normal">3 tahun</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map((s) => (
                  <tr key={s.id} className="border-t border-foreground/10">
                    <td className="py-1.5 pr-2">
                      {s.label}
                      {s.id === guess && " (tebakanmu)"}
                    </td>
                    <td className="py-1.5 pr-2">
                      hari {outbreakPeak(s.run).day}
                    </td>
                    <td className="py-1.5 pr-2 text-right font-mono">
                      {pct(share(s.run, YEAR), 1)}
                    </td>
                    <td className="py-1.5 text-right font-mono">
                      {pct(share(s.run, SETUP.days), 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-sm">
            Kenapa begitu? Lihat jumlah nyamuknya sejak tindakan dimulai:
          </p>
          <LineChart
            label="Jumlah nyamuk dewasa setelah tindakan dimulai"
            xMax={MOSQUITO_WINDOW}
            xLabel="hari sejak tindakan dimulai"
            yFormat={(y) => pct(y, 0)}
            series={scenarios.map((s) => ({
              label: s.label,
              color: s.color,
              dashed: s.id === "none",
              points: points(
                s.run.mosquitoes,
                start,
                start + MOSQUITO_WINDOW + 1,
                1,
              ).map(([t, v]) => [t, v / (knobs.mosquitoes * SETUP.population)]),
            }))}
          />
          <div className="flex flex-col gap-1" aria-live="polite">
            <Formula>
              t hari setelah fogging: nyamuk = semula · (1 − {fmt(killed, 2)} ·{" "}
              {fmt(knobs.survival, 3)}ᵗ)
            </Formula>
            <Formula>
              pulih ke 95% dalam ±
              {fmt(
                Math.ceil(foggingRecoveryTime(knobs.survival, killed, 0.95)),
              )}{" "}
              hari
            </Formula>
            <Formula>
              R selama PSN: {fmt(r, 2)} · (1 − {fmt(reduction, 2)}) ={" "}
              {fmt(r * (1 - reduction), 2)}
            </Formula>
          </div>
          <p className="text-sm">
            Fogging menekan jumlah nyamuk dengan cepat, tetapi nyamuk baru terus
            menetas dan R kembali seperti semula. Yang didapat adalah waktu:
            bandingkan kolom 1 tahun dan 3 tahun. PSN bekerja lebih pelan,
            tetapi menurunkan R selama dijalankan. Kalau PSN berhenti, R juga
            kembali. Di musim yang pendek, waktu yang dibeli fogging bisa
            berarti; model ini tidak memuat pergantian musim.
          </p>
        </>
      )}
    </Section>
  );
}

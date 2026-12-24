import { useState } from "react";

import { caseRounds, reproductionNumber, totalCases } from "@lab/matematika";

import { fmt } from "../format";
import LineChart from "../LineChart";
import Slider from "../Slider";
import { buttonClass, Formula, Section } from "../ui";
import { type Knobs, toParams } from "./params";

/** Kasus awal, sama dengan episode A1. */
const INITIAL = 100;

/** Bagian (b): kasus baru tiap putaran sebagai barisan geometri dengan rasio R. */
export default function CaseRounds({ knobs }: { knobs: Knobs }) {
  const [r, setR] = useState(0.6);
  const [rounds, setRounds] = useState(5);

  const fromKnobs = reproductionNumber(toParams(knobs));
  const cases = caseRounds(INITIAL, r, rounds);
  const total = totalCases(INITIAL, r);

  return (
    <Section
      id="putaran"
      title="2. Putaran kasus"
      intro={
        <p>
          Mulai dari {INITIAL} kasus. Satu putaran = satu kali rantai orang →
          nyamuk → orang, jadi kasus baru selalu dikali R. Ini barisan geometri.
        </p>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider
          label={`R = ${fmt(r, 2)}`}
          min={0.1}
          max={3}
          step={0.05}
          value={r}
          onChange={setR}
        />
        <Slider
          label={`Banyak putaran = ${rounds}`}
          min={1}
          max={10}
          step={1}
          value={rounds}
          onChange={setRounds}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} onClick={() => setR(0.6)}>
          R = 0,6
        </button>
        <button className={buttonClass} onClick={() => setR(2.4)}>
          R = 2,4
        </button>
        <button className={buttonClass} onClick={() => setR(fromKnobs)}>
          Pakai R bagian 1 ({fmt(fromKnobs, 2)})
        </button>
      </div>

      <LineChart
        label="Kasus baru tiap putaran penularan"
        xMax={rounds}
        xLabel="putaran"
        yFormat={(y) => fmt(y)}
        series={[
          {
            label: `kasus baru = ${INITIAL} · Rᵏ`,
            color: "#ef4444",
            dots: true,
            points: cases.map((c, k) => [k, c]),
          },
        ]}
      />

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          putaran ke-{rounds}: {INITIAL} · {fmt(r, 2)}^{rounds} ≈{" "}
          {fmt(cases[rounds]!)} kasus baru
        </Formula>
        <Formula>
          {Number.isFinite(total)
            ? `total semua putaran: ${INITIAL}/(1 − ${fmt(r, 2)}) ≈ ${fmt(total)} kasus, lalu berhenti`
            : "total semua putaran: tidak terbatas, karena rasio R ≥ 1"}
        </Formula>
      </div>
      <p className="text-sm">
        Di dunia nyata kasus tidak naik tanpa batas: orang yang sembuh menjadi
        kebal terhadap jenis virus yang sama, sehingga makin sedikit yang bisa
        tertular. Bagian 3 memasukkan hal itu.
      </p>
    </Section>
  );
}

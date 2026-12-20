"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  carCount,
  createRandom,
  randomRoad,
  roadRow,
  stepNaSch,
  toKmPerHour,
  toVehiclesPerHour,
  toVehiclesPerKm,
  type RandomSource,
  type Road,
} from "@lab/matematika";

import { buttonClass, Field, Formula, inputClass, Section } from "../ui";
import { fmt } from "../format";
import SpaceTimeCanvas from "./SpaceTimeCanvas";

/** Panjang jalan (sel) dan banyak baris yang terlihat, seperti episode A6. */
export const ROAD_LENGTH = 100;
const VISIBLE_ROWS = 90;

/** Parameter yang dipilih pengguna; dipakai juga oleh diagram fundamental. */
export interface TrafficParams {
  density: number;
  brakeProbability: number;
  vmax: number;
  seed: number;
}

/** Simulasi yang sedang berjalan: jalan, sumber acak, dan baris yang terlihat. */
interface Run {
  road: Road;
  random: RandomSource;
}

/** Mulai simulasi baru dari mobil diam di sel acak, lalu isi layar dengan `VISIBLE_ROWS` langkah. */
function startRun(p: TrafficParams): { run: Run; rows: Int8Array[] } {
  const random = createRandom(p.seed);
  const road = randomRoad(
    {
      length: ROAD_LENGTH,
      vmax: p.vmax,
      brakeProbability: p.brakeProbability,
    },
    p.density,
    random,
  );
  const rows = [roadRow(road)];
  while (rows.length < VISIBLE_ROWS) {
    stepNaSch(road, random);
    rows.push(roadRow(road));
  }
  return { run: { road, random }, rows };
}

/** Rata-rata atas baris yang terlihat: kecepatan per mobil dan arus per langkah. */
function summarize(rows: readonly Int8Array[]) {
  let sum = 0;
  let cars = 0;
  for (const row of rows)
    for (const v of row)
      if (v >= 0) {
        sum += v;
        cars++;
      }
  const last = rows[rows.length - 1]!;
  return {
    meanSpeed: cars === 0 ? 0 : sum / cars,
    flow: sum / (rows.length * ROAD_LENGTH),
    stopped: last.filter((v) => v === 0).length,
  };
}

/** Bagian (a): diagram ruang–waktu yang bisa diputar, dengan penggeser ρ, p, dan vmax. */
export default function SpaceTime({
  params,
  onChange,
}: {
  params: TrafficParams;
  onChange: (p: TrafficParams) => void;
}) {
  // Komponen dipasang ulang (key) setiap parameter berubah, jadi simulasi dibuat sekali di sini.
  const [initial] = useState(() => startRun(params));
  const runRef = useRef<Run>(initial.run);
  const [rows, setRows] = useState<Int8Array[]>(initial.rows);
  const [steps, setSteps] = useState(initial.rows.length - 1);
  const [playing, setPlaying] = useState(false);

  /** Maju satu langkah dan geser layar satu baris ke atas. */
  const advance = useCallback(() => {
    const run = runRef.current;
    stepNaSch(run.road, run.random);
    const row = roadRow(run.road);
    setRows((prev) => [...prev.slice(1 - VISIBLE_ROWS), row]);
    setSteps((s) => s + 1);
  }, []);

  // Putar otomatis: satu langkah tiap 80 ms.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(advance, 80);
    return () => clearInterval(id);
  }, [playing, advance]);

  const set = (patch: Partial<TrafficParams>) =>
    onChange({ ...params, ...patch });
  const n = carCount(params.density, ROAD_LENGTH);
  const s = summarize(rows);

  return (
    <Section
      id="ruang-waktu"
      title="1. Diagram ruang–waktu"
      intro={
        <p>
          Jalan melingkar 100 kotak. Setiap baris adalah keadaan jalan pada satu
          langkah waktu, dan baris berikutnya diletakkan di bawahnya. Mulailah
          dengan kepadatan kecil, lalu naikkan. Kapan pita merah (mobil
          berhenti) mulai muncul, dan ke arah mana pita itu bergeser?
        </p>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label={`Kepadatan ρ = ${fmt(params.density, 2)} (${n} mobil)`}>
          <input
            type="range"
            min={0.02}
            max={0.8}
            step={0.01}
            value={params.density}
            onChange={(e) => set({ density: Number(e.target.value) })}
          />
        </Field>
        <Field
          label={`Peluang rem acak p = ${fmt(params.brakeProbability, 2)}`}
        >
          <input
            type="range"
            min={0}
            max={0.8}
            step={0.05}
            value={params.brakeProbability}
            onChange={(e) => set({ brakeProbability: Number(e.target.value) })}
          />
        </Field>
        <Field label="Kecepatan maksimum vmax">
          <select
            className={inputClass}
            value={params.vmax}
            onChange={(e) => set({ vmax: Number(e.target.value) })}
          >
            {[1, 2, 3, 4, 5, 6, 7].map((v) => (
              <option key={v} value={v}>
                {v} kotak/langkah (±{fmt(toKmPerHour(v))} km/jam)
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button className={buttonClass} onClick={() => setPlaying(!playing)}>
          {playing ? "Jeda" : "Putar"}
        </button>
        <button className={buttonClass} disabled={playing} onClick={advance}>
          Satu langkah
        </button>
        <button
          className={buttonClass}
          onClick={() => {
            setPlaying(false);
            set({ seed: params.seed + 1 });
          }}
        >
          Acak ulang
        </button>
        <span className="text-xs opacity-60">
          seed {params.seed} · langkah ke-{steps}
        </span>
      </div>

      <SpaceTimeCanvas
        rows={rows}
        length={ROAD_LENGTH}
        height={VISIBLE_ROWS}
        vmax={params.vmax}
        label={`Diagram ruang–waktu, kepadatan ${fmt(params.density, 2)}, peluang rem ${fmt(params.brakeProbability, 2)}`}
      />

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          ρ = {n}/{ROAD_LENGTH} = {fmt(params.density, 2)} mobil/kotak ≈{" "}
          {fmt(toVehiclesPerKm(params.density))} mobil/km
        </Formula>
        <Formula>
          rata-rata {VISIBLE_ROWS} langkah terakhir: v̄ = {fmt(s.meanSpeed, 2)}{" "}
          kotak/langkah ≈ {fmt(toKmPerHour(s.meanSpeed))} km/jam
        </Formula>
        <Formula>
          arus J = ρ · v̄ = {fmt(s.flow, 3)} mobil/langkah ≈{" "}
          {fmt(toVehiclesPerHour(s.flow))} mobil/jam
        </Formula>
        <Formula>berhenti sekarang: {s.stopped} mobil</Formula>
      </div>
      <p className="text-xs opacity-60">
        Simulasi dimulai dari mobil diam di kotak acak. Seed yang sama selalu
        memberi pola yang sama; &quot;Acak ulang&quot; memakai seed berikutnya.
      </p>
    </Section>
  );
}

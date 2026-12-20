"use client";

import { useState } from "react";

import { criticalDensity, simulateNaSch, uniformRoad } from "@lab/matematika";

import { buttonClass, Field, Formula, Section } from "../ui";
import { fmt } from "../format";
import SpaceTimeCanvas from "./SpaceTimeCanvas";

/** Jalan, kecepatan maksimum, dan lama simulasi percobaan pemicu (p = 0: tanpa rem acak). */
const LENGTH = 100;
const VMAX = 5;
const STEPS = 120;
/** Langkah saat satu mobil dipaksa berhenti. */
const TRIGGER_STEP = 10;

/** Jalankan percobaan: jalan serata mungkin, satu mobil berhenti di langkah `TRIGGER_STEP`. */
function runTrigger(density: number): Int8Array[] {
  const road = uniformRoad(
    { length: LENGTH, vmax: VMAX, brakeProbability: 0 },
    density,
  );
  return simulateNaSch(road, STEPS, undefined, {
    step: TRIGGER_STEP,
    car: 0,
  });
}

/** Bagian (c): mobil tersebar rata dan melaju lancar, lalu satu mobil berhenti sekali. */
export default function SingleTrigger() {
  const [density, setDensity] = useState(0.12);
  const rhoC = criticalDensity(VMAX);

  // Seluruh percobaan deterministik (p = 0) dan murah (12 rb pembaruan mobil), jadi dihitung
  // ulang tiap render; satu-satunya state adalah kepadatan.
  const rows = runTrigger(density);
  const stoppedAtEnd = rows[STEPS - 1]!.filter((v) => v === 0).length;
  const n = Math.round(density * LENGTH);

  return (
    <Section
      id="pemicu"
      title="3. Satu pemicu"
      intro={
        <p>
          Mirip percobaan di Jepang: mobil berjarak sama dan melaju lancar,
          tanpa rem acak. Pada langkah ke-{TRIGGER_STEP} (tanda kuning di kiri),
          satu mobil berhenti sekali, lalu jalan lagi. Apakah gangguan kecil itu
          hilang, atau tumbuh menjadi macet? Coba kepadatan di bawah dan di atas{" "}
          {fmt(rhoC, 2)}.
        </p>
      }
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label={`Kepadatan ρ = ${fmt(density, 2)} (${n} mobil)`}>
          <input
            type="range"
            min={0.05}
            max={0.5}
            step={0.01}
            value={density}
            onChange={(e) => setDensity(Number(e.target.value))}
          />
        </Field>
        <button className={buttonClass} onClick={() => setDensity(0.12)}>
          ρ = 0,12
        </button>
        <button className={buttonClass} onClick={() => setDensity(0.25)}>
          ρ = 0,25
        </button>
      </div>

      <SpaceTimeCanvas
        rows={rows}
        length={LENGTH}
        height={STEPS}
        vmax={VMAX}
        marker={TRIGGER_STEP}
        label={`Percobaan pemicu, kepadatan ${fmt(density, 2)}`}
      />

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          kepadatan kritis ρc = 1/(vmax + 1) = 1/6 ≈ {fmt(rhoC, 3)} · pilihan: ρ
          = {fmt(density, 2)} {density < rhoC ? "<" : ">"} ρc
        </Formula>
        <Formula>
          setelah {STEPS} langkah: {stoppedAtEnd} mobil masih berhenti
        </Formula>
      </div>
      <p className="text-sm">
        {stoppedAtEnd === 0
          ? "Gangguannya hilang: di jalan yang longgar, mobil di belakang punya cukup ruang untuk menyusul kembali tanpa harus berhenti."
          : "Gangguannya bertahan. Ikuti pita merah: ia bergeser ke kiri, satu kotak setiap langkah (±27 km/jam), padahal semua mobil bergerak ke kanan. Setiap mobil masuk ke pita dari belakang, berhenti sebentar, lalu keluar dari depan."}{" "}
        Di jalan pendek batasnya tidak setajam ρc: sedikit di atas 1/6, gangguan
        masih bisa hilang.
      </p>
    </Section>
  );
}

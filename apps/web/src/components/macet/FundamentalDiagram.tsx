"use client";

import { useMemo } from "react";

import {
  criticalDensity,
  deterministicFlow,
  fundamentalDiagram,
  toKmPerHour,
  toVehiclesPerHour,
  toVehiclesPerKm,
  type FlowPoint,
} from "@lab/matematika";

import { Formula, Section } from "../ui";
import { fmt } from "../format";
import type { TrafficParams } from "./SpaceTime";

/** Ukuran simulasi untuk kurva (U13 D10): jalan 400 kotak, 300 langkah pemanasan + 300 ukur. */
const LENGTH = 400;
const WARMUP = 300;
const STEPS = 300;
/** 30 kepadatan 1/31 … 30/31, ditambah ujung 0 dan 1 (arus 0). */
const DENSITIES = Array.from({ length: 30 }, (_, i) => (i + 1) / 31);

/** Ukuran gambar SVG dan batas tepi untuk sumbu; lebar 360 supaya tulisannya terbaca di layar HP. */
const W = 360;
const H = 270;
const M = { left: 34, right: 44, top: 38, bottom: 40 };
const X = (rho: number) => M.left + rho * (W - M.left - M.right);
const Y = (j: number) => H - M.bottom - j * (H - M.top - M.bottom);

/** Ubah daftar titik menjadi atribut `points` polyline SVG. */
function path(points: readonly FlowPoint[]): string {
  return points.map((p) => `${X(p.density)},${Y(p.flow)}`).join(" ");
}

/** Bagian (b): arus terhadap kepadatan, hasil simulasi untuk p dan vmax saat ini + teori p = 0. */
export default function FundamentalDiagram({
  params,
}: {
  params: TrafficParams;
}) {
  const { vmax, brakeProbability: p, density } = params;
  const model = useMemo(
    () => ({ length: LENGTH, vmax, brakeProbability: p }),
    [vmax, p],
  );

  // Kurva dihitung ulang hanya bila p atau vmax berubah (±0,2 dtk).
  const curve = useMemo(
    () => [
      { density: 0, flow: 0 },
      ...fundamentalDiagram(model, {
        densities: DENSITIES,
        warmup: WARMUP,
        steps: STEPS,
        seed: 1,
      }),
      { density: 1, flow: 0 },
    ],
    [model],
  );

  // Titik untuk kepadatan yang dipilih di bagian 1.
  const here = useMemo(
    () =>
      fundamentalDiagram(model, {
        densities: [density],
        warmup: WARMUP,
        steps: STEPS,
        seed: 1,
      })[0]!,
    [model, density],
  );

  const rhoC = criticalDensity(vmax);
  const theory: FlowPoint[] = [
    { density: 0, flow: 0 },
    { density: rhoC, flow: deterministicFlow(rhoC, vmax) },
    { density: 1, flow: 0 },
  ];
  const peak = curve.reduce((a, b) => (b.flow > a.flow ? b : a));
  const meanSpeed = here.density === 0 ? 0 : here.flow / here.density;
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];

  return (
    <Section
      id="diagram-fundamental"
      title="2. Arus dan kepadatan"
      intro={
        <p>
          Arus adalah banyaknya mobil yang melewati satu titik per satuan waktu:{" "}
          <b>arus = kepadatan × kecepatan</b>. Untuk setiap kepadatan, jalan
          disimulasikan cukup lama lalu arusnya dirata-rata. Saat jalan sepi,
          menambah mobil menambah arus. Lewat kepadatan kritis, arus justru
          turun.
        </p>
      }
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto w-full max-w-md text-foreground"
        role="img"
        aria-label={`Diagram fundamental: arus puncak sekitar ${fmt(peak.flow, 2)} pada kepadatan ${fmt(peak.density, 2)}`}
      >
        {/* sumbu dan garis bantu */}
        {ticks.map((t) => (
          <g key={t} className="fill-current text-[11px]" opacity={0.6}>
            <line
              x1={X(t)}
              x2={X(t)}
              y1={Y(0)}
              y2={Y(1)}
              stroke="currentColor"
              strokeOpacity={0.1}
            />
            <line
              x1={X(0)}
              x2={X(1)}
              y1={Y(t)}
              y2={Y(t)}
              stroke="currentColor"
              strokeOpacity={0.1}
            />
            <text x={X(t)} y={Y(0) + 16} textAnchor="middle">
              {fmt(t, 1)}
            </text>
            <text x={X(t)} y={Y(1) - 8} textAnchor="middle">
              {fmt(toVehiclesPerKm(t))}
            </text>
            <text x={X(0) - 8} y={Y(t) + 4} textAnchor="end">
              {fmt(t, 1)}
            </text>
            <text x={X(1) + 8} y={Y(t) + 4}>
              {fmt(toVehiclesPerHour(t))}
            </text>
          </g>
        ))}
        <g className="fill-current text-[11px]" opacity={0.75}>
          <text x={(X(0) + X(1)) / 2} y={H - 6} textAnchor="middle">
            kepadatan ρ (mobil/kotak)
          </text>
          <text x={(X(0) + X(1)) / 2} y={12} textAnchor="middle">
            mobil/km
          </text>
          <text x={4} y={Y(1) - 22}>
            arus J (mobil/langkah)
          </text>
          <text x={W - 4} y={Y(1) - 22} textAnchor="end">
            mobil/jam
          </text>
        </g>

        {/* teori p = 0 */}
        <polyline
          points={path(theory)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="5 4"
          strokeWidth={1.5}
        />
        <text
          x={X(rhoC) + 6}
          y={Y(theory[1]!.flow) - 6}
          className="fill-current text-[11px]"
          opacity={0.6}
        >
          teori p = 0
        </text>

        {/* simulasi */}
        <polyline
          points={path(curve)}
          fill="none"
          stroke="#0ea5e9"
          strokeWidth={2.5}
        />
        {curve.map((pt, i) => (
          <circle
            key={i}
            cx={X(pt.density)}
            cy={Y(pt.flow)}
            r={2.5}
            fill="#0ea5e9"
          />
        ))}

        {/* kepadatan pilihan */}
        <line
          x1={X(here.density)}
          x2={X(here.density)}
          y1={Y(0)}
          y2={Y(here.flow)}
          stroke="#f59e0b"
          strokeDasharray="3 3"
        />
        <circle cx={X(here.density)} cy={Y(here.flow)} r={5} fill="#f59e0b" />
      </svg>

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          titik jingga (ρ = {fmt(here.density, 2)}): v̄ = {fmt(meanSpeed, 2)}{" "}
          kotak/langkah, J = ρ · v̄ = {fmt(here.flow, 3)}
        </Formula>
        <Formula>
          dalam satuan jalan: {fmt(toVehiclesPerKm(here.density))} mobil/km ×{" "}
          {fmt(toKmPerHour(meanSpeed))} km/jam ≈{" "}
          {fmt(toVehiclesPerHour(here.flow))} mobil/jam
        </Formula>
        <Formula>
          puncak simulasi: J ≈ {fmt(peak.flow, 2)} di ρ ≈ {fmt(peak.density, 2)}{" "}
          · teori p = 0: ρc = 1/(vmax + 1) = {fmt(rhoC, 3)}, J ={" "}
          {fmt(deterministicFlow(rhoC, vmax), 3)}
        </Formula>
      </div>
      <p className="text-sm">
        Garis putus-putus adalah rumus untuk pengemudi tanpa rem acak (p = 0): J
        = min(ρ · vmax, 1 − ρ). Di kiri semua mobil melaju secepat mungkin; di
        kanan setiap mobil hanya bisa maju sebanyak kotak kosong di depannya.
        Naikkan p di bagian 1 dan perhatikan puncaknya turun dan bergeser ke
        kiri: pengemudi yang sesekali ragu membuat jalan &quot;penuh&quot; lebih
        cepat.
      </p>
    </Section>
  );
}

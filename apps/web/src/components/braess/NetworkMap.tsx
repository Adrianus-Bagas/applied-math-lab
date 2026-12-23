import type { PerRoute } from "@lab/matematika";

import { fmt } from "../format";
import { NETWORK } from "./setup";

const S = { x: 30, y: 90 };
const A = { x: 180, y: 30 };
const B = { x: 180, y: 150 };
const E = { x: 330, y: 90 };

type Point = typeof S;

/** Satu ruas jalan; ruas yang lebih ramai digambar lebih tebal. */
function Road({
  from,
  to,
  cars,
  busy,
}: {
  from: Point;
  to: Point;
  cars: number;
  busy: boolean;
}) {
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={to.x}
      y2={to.y}
      stroke={busy ? "#ef4444" : "currentColor"}
      strokeOpacity={busy ? 0.8 : 0.35}
      strokeWidth={2 + Math.min(10, cars / 400)}
    />
  );
}

/** Peta jaringan S–A–B–E beserta banyak mobil di tiap ruas (bila `flow` diberikan). */
export default function NetworkMap({
  flow,
  open,
}: {
  flow?: PerRoute;
  open: boolean;
}) {
  const { viaA, viaB, shortcut } = flow ?? { viaA: 0, viaB: 0, shortcut: 0 };
  const count = (cars: number) => (flow ? `${fmt(cars)} mobil` : "");
  const busyTime = `mobil ÷ ${NETWORK.carsPerMinute} menit`;
  const fixedTime = `${NETWORK.fixedMinutes} menit`;
  const labels = [
    { x: 92, y: 36, time: busyTime, cars: viaA + shortcut },
    { x: 268, y: 36, time: fixedTime, cars: viaA },
    { x: 80, y: 168, time: fixedTime, cars: viaB },
    { x: 280, y: 168, time: busyTime, cars: viaB + shortcut },
  ];
  return (
    <svg
      viewBox="0 0 360 185"
      className="w-full text-foreground"
      role="img"
      aria-label={`Peta: dari S ke E lewat A atau B${open ? ", dengan jalan pintas A ke B" : ""}`}
    >
      <Road from={S} to={A} cars={viaA + shortcut} busy />
      <Road from={A} to={E} cars={viaA} busy={false} />
      <Road from={S} to={B} cars={viaB} busy={false} />
      <Road from={B} to={E} cars={viaB + shortcut} busy />
      {open && <Road from={A} to={B} cars={shortcut} busy={false} />}
      <g className="fill-current text-[11px]" textAnchor="middle">
        {labels.map((l) => (
          <g key={`${l.x}-${l.y}`}>
            <text x={l.x} y={l.y - 12}>
              {l.time}
            </text>
            <text x={l.x} y={l.y + (l.y > 90 ? 2 : -24)} opacity={0.6}>
              {count(l.cars)}
            </text>
          </g>
        ))}
        {open && (
          <g textAnchor="start">
            <text x={A.x + 10} y={88}>
              0 menit
            </text>
            <text x={A.x + 10} y={102} opacity={0.6}>
              {count(shortcut)}
            </text>
          </g>
        )}
      </g>
      {Object.entries({ S, A, B, E }).map(([name, p]) => (
        <g key={name}>
          <circle
            cx={p.x}
            cy={p.y}
            r={13}
            className="fill-background"
            stroke="currentColor"
          />
          <text
            x={p.x}
            y={p.y + 4}
            textAnchor="middle"
            className="fill-current text-[12px] font-semibold"
          >
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

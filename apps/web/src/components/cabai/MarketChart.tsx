import type { MarketPoint } from "@lab/matematika";

import { fmt } from "../format";
import { Swatch } from "../ui";

/** Rentang kedua sumbu dan angka yang ditulis di sumbunya. */
export interface MarketFrame {
  quantity: readonly [number, number];
  price: readonly [number, number];
  quantityTicks: readonly number[];
  priceTicks: readonly number[];
}

/** Garis di grafik; yang punya `label` masuk legenda. */
export interface MarketLine {
  label?: string;
  color: string;
  points: readonly MarketPoint[];
  dashed?: boolean;
  width?: number;
}

/** Titik di grafik. */
export interface MarketDot {
  color: string;
  at: MarketPoint;
  radius?: number;
}

/** Ukuran gambar dan tepi untuk sumbu; lebar 360 supaya tulisannya terbaca di layar HP. */
const W = 360;
const H = 288;
const M = { left: 34, right: 12, top: 22, bottom: 36 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

/** Bulatkan koordinat ke 2 desimal, supaya HTML statis sama persis dengan hitungan browser. */
const round = (x: number) => Math.round(x * 100) / 100;

/** Grafik penawaran–permintaan: jumlah di sumbu mendatar, harga di sumbu tegak. */
export default function MarketChart({
  frame,
  lines,
  dots,
  label,
}: {
  frame: MarketFrame;
  lines: readonly MarketLine[];
  dots: readonly MarketDot[];
  label: string;
}) {
  const [q0, q1] = frame.quantity;
  const [p0, p1] = frame.price;
  const X = (q: number) => round(((q - q0) / (q1 - q0)) * PLOT_W);
  const Y = (p: number) => round(((p1 - p) / (p1 - p0)) * PLOT_H);

  return (
    <figure className="mx-auto flex w-full max-w-md flex-col gap-1">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full text-foreground"
        role="img"
        aria-label={label}
      >
        <g className="fill-current text-[11px]" opacity={0.65}>
          <text x={4} y={12}>
            harga (ribu Rp/kg)
          </text>
          <text x={M.left + PLOT_W} y={H - 4} textAnchor="end">
            panen (ton)
          </text>
          {frame.priceTicks.map((p) => (
            <g key={`p${p}`}>
              <line
                x1={M.left}
                x2={M.left + PLOT_W}
                y1={M.top + Y(p)}
                y2={M.top + Y(p)}
                stroke="currentColor"
                strokeOpacity={0.12}
              />
              <text x={M.left - 6} y={M.top + Y(p) + 4} textAnchor="end">
                {fmt(p)}
              </text>
            </g>
          ))}
          {frame.quantityTicks.map((q) => (
            <text
              key={`q${q}`}
              x={M.left + X(q)}
              y={M.top + PLOT_H + 15}
              textAnchor="middle"
            >
              {fmt(q)}
            </text>
          ))}
        </g>
        {/* svg bersarang memotong garis yang keluar dari bingkai */}
        <svg
          x={M.left}
          y={M.top}
          width={PLOT_W}
          height={PLOT_H}
          overflow="hidden"
        >
          {lines.map((l, i) => (
            <polyline
              key={i}
              points={l.points
                .map((p) => `${X(p.quantity)},${Y(p.price)}`)
                .join(" ")}
              fill="none"
              stroke={l.color}
              strokeWidth={l.width ?? 2.5}
              strokeLinejoin="round"
              strokeDasharray={l.dashed ? "5 4" : undefined}
            />
          ))}
        </svg>
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={M.left + X(d.at.quantity)}
            cy={M.top + Y(d.at.price)}
            r={d.radius ?? 5}
            fill={d.color}
            strokeWidth={2}
            className="stroke-background"
          />
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-80">
        {lines
          .filter((l) => l.label)
          .map((l) => (
            <span key={l.label}>
              <Swatch color={l.color} dashed={l.dashed} />
              {l.label}
            </span>
          ))}
      </figcaption>
    </figure>
  );
}

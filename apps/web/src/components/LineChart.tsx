import { Swatch } from "./ui";

/** Satu deret grafik: titik (x, y), warna, dan label legenda. */
export interface Series {
  label: string;
  color: string;
  points: readonly (readonly [number, number])[];
  dashed?: boolean;
  /** Tampilkan titik di setiap data (untuk deret pendek). */
  dots?: boolean;
}

/** Ukuran gambar dan tepi untuk sumbu; yang ringkas membuat tulisannya terbaca di layar HP. */
const REGULAR = {
  W: 600,
  H: 300,
  M: { left: 78, right: 16, top: 16, bottom: 40 },
};
const COMPACT = {
  W: 360,
  H: 220,
  M: { left: 44, right: 12, top: 12, bottom: 38 },
};

/** Lima nilai sumbu yang "bulat": kelipatan 1, 2, atau 5 × 10ᵏ dari 0 sampai ≥ max. */
function niceTicks(max: number): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  const ticks: number[] = [];
  for (let t = 0; t < max + step * 0.999; t += step) ticks.push(t);
  return ticks;
}

/**
 * Grafik garis SVG sederhana tanpa pustaka: sumbu x dari 0 sampai `xMax`, sumbu y dari 0 sampai
 * kelipatan bulat di atas nilai terbesar. `yFormat` menulis label sumbu y.
 */
export default function LineChart({
  series,
  xMax,
  xLabel,
  yFormat,
  label,
  guides = [],
  yMax: yAtLeast = 0,
  compact = false,
}: {
  series: readonly Series[];
  xMax: number;
  xLabel: string;
  yFormat: (y: number) => string;
  label: string;
  /** Garis bantu mendatar (mis. "2 × pinjaman"). */
  guides?: readonly { y: number; label: string }[];
  /** Nilai yang harus muat di sumbu y, supaya sumbunya tetap saat data bertambah. */
  yMax?: number;
  /** Gambar ringkas dengan tulisan lebih besar, untuk label sumbu y yang pendek. */
  compact?: boolean;
}) {
  const { W, H, M } = compact ? COMPACT : REGULAR;
  const yMaxData = Math.max(
    yAtLeast,
    ...series.flatMap((s) => s.points.map((p) => p[1])),
    ...guides.map((g) => g.y),
  );
  const yTicks = niceTicks(yMaxData);
  const yMax = yTicks[yTicks.length - 1]!;
  const xTicks = niceTicks(xMax).filter((t) => t <= xMax);
  const X = (x: number) => M.left + (x / xMax) * (W - M.left - M.right);
  const Y = (y: number) => H - M.bottom - (y / yMax) * (H - M.top - M.bottom);

  return (
    <figure
      className={`flex flex-col gap-1 ${compact ? "mx-auto w-full max-w-md" : ""}`}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full text-foreground"
        role="img"
        aria-label={label}
      >
        <g className="fill-current text-[11px]" opacity={0.6}>
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line
                x1={X(0)}
                x2={X(xMax)}
                y1={Y(t)}
                y2={Y(t)}
                stroke="currentColor"
                strokeOpacity={0.1}
              />
              <text x={X(0) - 8} y={Y(t) + 4} textAnchor="end">
                {yFormat(t)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={`x${t}`} x={X(t)} y={Y(0) + 16} textAnchor="middle">
              {t}
            </text>
          ))}
          <text x={(X(0) + X(xMax)) / 2} y={H - 4} textAnchor="middle">
            {xLabel}
          </text>
        </g>
        {guides.map((g) => (
          <g key={g.label}>
            <line
              x1={X(0)}
              x2={X(xMax)}
              y1={Y(g.y)}
              y2={Y(g.y)}
              stroke="currentColor"
              strokeOpacity={0.45}
              strokeDasharray="5 4"
            />
            <text
              x={X(xMax) - 4}
              y={Y(g.y) - 6}
              textAnchor="end"
              className="fill-current text-[11px]"
              opacity={0.7}
            >
              {g.label}
            </text>
          </g>
        ))}
        {series.map((s) => (
          <g key={s.label}>
            <polyline
              points={s.points.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth={2.5}
              strokeDasharray={s.dashed ? "6 4" : undefined}
            />
            {s.dots &&
              s.points.map(([x, y], i) => (
                <circle key={i} cx={X(x)} cy={Y(y)} r={3} fill={s.color} />
              ))}
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-80">
        {series.map((s) => (
          <span key={s.label}>
            <Swatch color={s.color} dashed={s.dashed} />
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

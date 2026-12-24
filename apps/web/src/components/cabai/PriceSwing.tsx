import { useState } from "react";

import {
  type CobwebMarket,
  type CobwebSeason,
  type MarketPoint,
  simulateCobweb,
  swingRatio,
  type SwingTrend,
  swingTrend,
} from "@lab/matematika";

import { fmt, rp } from "../format";
import LineChart from "../LineChart";
import Slider from "../Slider";
import ThresholdBar from "../ThresholdBar";
import { buttonClass, Formula, Section } from "../ui";
import MarketChart, { type MarketFrame } from "./MarketChart";
import {
  CALMING,
  COLOR,
  FLOOR_PRICE,
  GROWING,
  KNOB_RANGE,
  type Knobs,
  NORMAL,
  rupiah,
  SEASONS,
  toMarket,
  toSetup,
  TREND_LABEL,
} from "./setup";

/** Nilai b·d terbesar di garis ambang; di atasnya penanda berhenti di ujung kanan. */
const RATIO_MAX = 2.6;

/**
 * Bingkai grafik dari yang paling dekat. Rentang kedua sumbunya selalu berbanding 100 ton : Rp80
 * ribu, jadi kecuraman garis tetap bisa dibandingkan saat bingkainya berganti.
 */
const FRAMES: readonly MarketFrame[] = [
  {
    quantity: [87.5, 112.5],
    price: [30, 50],
    quantityTicks: [90, 95, 100, 105, 110],
    priceTicks: [30, 35, 40, 45, 50],
  },
  {
    quantity: [75, 125],
    price: [20, 60],
    quantityTicks: [80, 90, 100, 110, 120],
    priceTicks: [20, 30, 40, 50, 60],
  },
  {
    quantity: [50, 150],
    price: [0, 80],
    quantityTicks: [50, 75, 100, 125, 150],
    priceTicks: [0, 20, 40, 60, 80],
  },
  {
    quantity: [50, 225],
    price: [0, 140],
    quantityTicks: [50, 100, 150, 200],
    priceTicks: [0, 40, 80, 120],
  },
];

/** Bingkai terdekat yang memuat semua titik. */
function frameFor(points: readonly MarketPoint[]): MarketFrame {
  const inside = (x: number, [lo, hi]: readonly [number, number]) =>
    x >= lo && x <= hi;
  return (
    FRAMES.find((f) =>
      points.every(
        (p) => inside(p.quantity, f.quantity) && inside(p.price, f.price),
      ),
    ) ?? FRAMES[FRAMES.length - 1]!
  );
}

/** Titik-titik jaring: mendatar ke panen berikutnya, lalu tegak ke harga barunya. */
function webPoints(run: readonly CobwebSeason[]): MarketPoint[] {
  return run.flatMap(({ harvest: quantity, price }, t) =>
    t === 0
      ? [{ quantity, price }]
      : [
          { quantity, price: run[t - 1]!.price },
          { quantity, price },
        ],
  );
}

/** Kedua garis pasar dari ujung ke ujung bingkai. */
function marketLines(market: CobwebMarket, frame: MarketFrame) {
  return {
    demand: frame.quantity.map((quantity) => ({
      quantity,
      price: market.demandIntercept - market.demandSlope * quantity,
    })),
    supply: frame.price.map((price) => ({
      quantity: market.baseSupply + market.supplyResponse * price,
      price,
    })),
  };
}

/** Simpangan bertanda dengan satu desimal: "+11,5" atau "−14,5". */
function signed(x: number): string {
  return `${x < 0 ? "−" : "+"}${fmt(Math.abs(x), 1)}`;
}

/** Penjelasan nasib ayunan. */
const TREND_TEXT: Record<SwingTrend, string> = {
  calms:
    "Di bawah 1, simpangannya mengecil tiap musim dan harga makin mendekati normal.",
  steady:
    "Tepat di 1, ayunannya tidak mengecil dan tidak membesar: harga bolak-balik di dua angka yang sama.",
  grows:
    "Di atas 1, simpangannya membesar tiap musim sampai harga jatuh ke ongkos petik. Di titik itu sebagian cabai tidak dipetik, jadi ayunannya berhenti membesar, tetapi tidak pernah tenang.",
};

/** Bagian 2: panen mengikuti harga musim lalu, dan jaringnya mengerut atau melebar. */
export default function PriceSwing({
  knobs,
  onChange,
}: {
  knobs: Knobs;
  onChange: (knobs: Knobs) => void;
}) {
  const [season, setSeason] = useState(0);

  const market = toMarket(knobs);
  const { demandIntercept: a, baseSupply: c } = market;
  const { slope: b, response: d } = knobs;
  const ratio = swingRatio(market);
  const trend = swingTrend(ratio);

  const run = simulateCobweb(market, toSetup(knobs));
  const shown = run.slice(0, season + 1);
  const now = run[season]!;
  const before = run[season - 1];
  // Bingkai dan sumbu mengikuti seluruh simulasi, jadi tidak berganti saat musim maju.
  const frame = frameFor(webPoints(run));
  const { demand, supply } = marketLines(market, frame);
  const highest = Math.max(...run.map((s) => s.price));

  return (
    <Section
      id="jaring"
      title="2. Jaring laba-laba"
      intro={
        <p>
          Petani menanam dengan berpegang pada harga saat ini, padahal cabainya
          baru dipanen sekitar tiga bulan kemudian. Jadi panen musim ini
          mengikuti harga musim lalu: <b>Qₜ = c + d · Pₜ₋₁</b>. Mulai dari harga
          saat hujan ({rupiah(run[0]!.price)}/kg), majukan musimnya satu per
          satu dan ikuti garis jingganya.
        </p>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider
          label={`Kepekaan petani (d) = ${fmt(d, 2)}: harga naik Rp1.000, panen berikutnya bertambah ${fmt(d, 2)} ton`}
          {...KNOB_RANGE}
          value={d}
          onChange={(response) => onChange({ ...knobs, response })}
        />
        <Slider
          label={`Kecuraman permintaan (b) = ${fmt(b, 2)}: kurang 1 ton, harga naik ${rp(1000 * b)}`}
          {...KNOB_RANGE}
          value={b}
          onChange={(slope) => onChange({ ...knobs, slope })}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          className={buttonClass}
          onClick={() => onChange({ ...knobs, ...CALMING })}
        >
          Contoh mereda
        </button>
        <button
          className={buttonClass}
          onClick={() => onChange({ ...knobs, ...GROWING })}
        >
          Contoh melebar
        </button>
      </div>

      <ThresholdBar
        value={ratio}
        max={RATIO_MAX}
        threshold="b·d = 1"
        below="mereda"
        above="melebar"
        label={`b·d = ${fmt(ratio, 2)}, ambang mereda b·d = 1`}
      />
      <Formula>
        b·d = {fmt(b, 2)} × {fmt(d, 2)} = <b>{fmt(ratio, 2)}</b> →{" "}
        {TREND_LABEL[trend]}
      </Formula>

      <MarketChart
        label={`Jaring laba-laba sampai musim ke-${season}: harga ${rupiah(now.price)} per kg`}
        frame={frame}
        lines={[
          { label: "permintaan", color: COLOR.demand, points: demand },
          {
            label: "penawaran (panen musim depan)",
            color: COLOR.supply,
            points: supply,
          },
          ...(frame.price[0] < FLOOR_PRICE
            ? [
                {
                  label: "ongkos petik",
                  color: COLOR.neutral,
                  dashed: true,
                  width: 1.5,
                  points: frame.quantity.map((quantity) => ({
                    quantity,
                    price: FLOOR_PRICE,
                  })),
                },
              ]
            : []),
          {
            label: "jaring laba-laba",
            color: COLOR.price,
            points: webPoints(shown),
          },
        ]}
        dots={[
          { color: COLOR.neutral, at: NORMAL },
          // Titik kecil = musim hujan, titik besar = musim yang sedang dilihat.
          {
            color: COLOR.price,
            at: { quantity: run[0]!.harvest, price: run[0]!.price },
            radius: 3.5,
          },
          {
            color: COLOR.price,
            at: { quantity: now.harvest, price: now.price },
          },
        ]}
      />

      <div className="flex flex-wrap gap-3">
        <button
          className={buttonClass}
          disabled={season === SEASONS}
          onClick={() => setSeason(season + 1)}
        >
          Musim berikutnya
        </button>
        <button
          className={buttonClass}
          disabled={season === SEASONS}
          onClick={() => setSeason(SEASONS)}
        >
          Sampai musim {SEASONS}
        </button>
        <button
          className={buttonClass}
          disabled={season === 0}
          onClick={() => setSeason(0)}
        >
          Ulang
        </button>
      </div>

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          <b>
            musim {season}
            {season === 0 && " (hujan)"}: {rupiah(now.price)}/kg
          </b>
        </Formula>
        {before ? (
          <>
            <Formula>
              panen = c + d × harga lalu = {fmt(c, 1)} + {fmt(d, 2)} ×{" "}
              {fmt(before.price, 2)} = {fmt(now.harvest, 2)} ton
            </Formula>
            <Formula>
              harga = a − b × panen = {fmt(a, 1)} − {fmt(b, 2)} ×{" "}
              {fmt(now.harvest, 2)} = {fmt(a - b * now.harvest, 2)} ribu
            </Formula>
            {now.unpicked > 0 && (
              <Formula>
                di bawah ongkos petik {rupiah(FLOOR_PRICE)}/kg →{" "}
                {fmt(now.unpicked, 1)} ton tidak dipetik
              </Formula>
            )}
            <Formula>
              simpangan dari normal: {signed(before.price - NORMAL.price)} →{" "}
              {signed(now.price - NORMAL.price)} ribu
            </Formula>
          </>
        ) : (
          <Formula>
            panen {fmt(now.harvest)} ton, simpangan dari normal{" "}
            {signed(now.price - NORMAL.price)} ribu
          </Formula>
        )}
      </div>

      <LineChart
        label="Harga cabai tiap musim"
        xMax={SEASONS}
        xLabel="musim setelah hujan"
        yMax={highest}
        compact
        yFormat={(y) => `${fmt(y)} rb`}
        series={[
          {
            label: "harga per kg",
            color: COLOR.price,
            dots: true,
            points: shown.map((s, t) => [t, s.price]),
          },
          {
            label: "harga normal",
            color: COLOR.neutral,
            dashed: true,
            points: [
              [0, NORMAL.price],
              [SEASONS, NORMAL.price],
            ],
          },
        ]}
      />

      <p className="text-sm">
        Dari mana b·d? Harga Rp1.000 di atas normal menambah panen berikutnya{" "}
        {fmt(d, 2)} ton. Tambahan itu menekan harga sampai {fmt(d, 2)} ×{" "}
        {rp(1000 * b)} = {rp(1000 * ratio)} di bawah normal. Jadi simpangannya
        dikali −b·d setiap musim: barisan geometri dengan rasio negatif.{" "}
        {TREND_TEXT[trend]}
      </p>
      <p className="text-sm">
        Cara lain membacanya: bila harga naik Rp1.000, petani menambah{" "}
        {fmt(d, 2)} ton, sedangkan pembeli mengurangi 1/b = {fmt(1 / b, 2)} ton.
        Jaringnya melebar kalau petani lebih peka daripada pembeli.
      </p>
      <p className="text-sm">
        Perhatikan bahwa b muncul dua kali. Permintaan yang curam membuat
        lonjakan di bagian 1 lebih tinggi, dan juga membuat jaringnya cenderung
        melebar.
      </p>
    </Section>
  );
}

import {
  type CobwebMarket,
  demandElasticity,
  marketThrough,
  type MarketPoint,
  simulateCobweb,
} from "@lab/matematika";

import { fmt, pct, rp } from "../format";
import Slider from "../Slider";
import { Formula, Section } from "../ui";
import MarketChart, { type MarketFrame } from "./MarketChart";
import {
  COLOR,
  KNOB_RANGE,
  type Knobs,
  NORMAL,
  rupiah,
  toMarket,
  toSetup,
} from "./setup";

/** Permintaan landai untuk pembanding, seperti garis landai di episode A2. */
const GENTLE_SLOPE = 0.3;

/** Kedua sumbu mulai dari nol, supaya besar kecilnya perubahan terlihat wajar. */
const FRAME: MarketFrame = {
  quantity: [0, 125],
  price: [0, 100],
  quantityTicks: [0, 25, 50, 75, 100, 125],
  priceTicks: [0, 20, 40, 60, 80, 100],
};

/** Garis permintaan P = a − b·Q dari ujung ke ujung bingkai. */
function demandLine(market: CobwebMarket): MarketPoint[] {
  return FRAME.quantity.map((quantity) => ({
    quantity,
    price: market.demandIntercept - market.demandSlope * quantity,
  }));
}

/** Garis tegak: panen yang sudah tetap untuk musim ini. */
function harvestLine(quantity: number): MarketPoint[] {
  return FRAME.price.map((price) => ({ quantity, price }));
}

/** Bagian 1: hujan mengurangi panen, dan kecuraman permintaan menentukan lonjakan harganya. */
export default function PriceSpike({
  knobs,
  onChange,
}: {
  knobs: Knobs;
  onChange: (knobs: Knobs) => void;
}) {
  const market = toMarket(knobs);
  const gentle = marketThrough(NORMAL, GENTLE_SLOPE, knobs.response);
  const [rain] = simulateCobweb(market, toSetup(knobs));
  const [gentleRain] = simulateCobweb(gentle, toSetup(knobs));
  const { price, harvest } = rain!;
  const rise = knobs.slope * knobs.shortage;
  const elasticity = demandElasticity(market);

  return (
    <Section
      id="lonjakan"
      title="1. Kurang sedikit, naik banyak"
      intro={
        <p>
          Biasanya pasar ini menerima {fmt(NORMAL.quantity)} ton cabai per musim
          dengan harga {rupiah(NORMAL.price)}/kg. Lalu hujan memotong panen.
          Cabai baru tidak bisa ditanam dan dipanen saat itu juga, jadi harga
          naik sampai pembeli mengurangi belanjanya. Seberapa tinggi? Coba geser
          dua angka ini.
        </p>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider
          label={`Panen berkurang karena hujan = ${fmt(knobs.shortage)} ton`}
          min={1}
          max={30}
          step={1}
          value={knobs.shortage}
          onChange={(shortage) => onChange({ ...knobs, shortage })}
        />
        <Slider
          label={`Kecuraman permintaan (b) = ${fmt(knobs.slope, 2)}: kurang 1 ton, harga naik ${rp(1000 * knobs.slope)}`}
          {...KNOB_RANGE}
          value={knobs.slope}
          onChange={(slope) => onChange({ ...knobs, slope })}
        />
      </div>

      <MarketChart
        label={`Panen turun dari ${fmt(NORMAL.quantity)} ke ${fmt(harvest)} ton, harga naik dari ${rupiah(NORMAL.price)} ke ${rupiah(price)} per kg`}
        frame={FRAME}
        lines={[
          {
            label: `permintaan landai (b = ${fmt(GENTLE_SLOPE, 1)})`,
            color: COLOR.neutral,
            dashed: true,
            points: demandLine(gentle),
          },
          {
            label: `permintaan (b = ${fmt(knobs.slope, 2)})`,
            color: COLOR.demand,
            points: demandLine(market),
          },
          {
            label: "panen normal",
            color: COLOR.supply,
            dashed: true,
            width: 1.5,
            points: harvestLine(NORMAL.quantity),
          },
          {
            label: "panen saat hujan",
            color: COLOR.supply,
            points: harvestLine(harvest),
          },
          // Garis bantu dari sumbu harga ke titik normal dan titik lonjakan.
          ...[
            { quantity: NORMAL.quantity, price: NORMAL.price },
            { quantity: harvest, price },
          ].map((point) => ({
            color: COLOR.price,
            dashed: true,
            width: 1.5,
            points: [{ quantity: 0, price: point.price }, point],
          })),
        ]}
        dots={[
          { color: COLOR.neutral, at: NORMAL },
          { color: COLOR.price, at: { quantity: harvest, price } },
        ]}
      />

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          harga naik = b × kekurangan = {fmt(knobs.slope, 2)} ×{" "}
          {fmt(knobs.shortage)} = {fmt(rise, 2)} ribu
        </Formula>
        <Formula>
          harga saat hujan = <b>{rupiah(price)}/kg</b>
        </Formula>
        <Formula>
          panen turun {pct(knobs.shortage / NORMAL.quantity, 0)} → harga naik{" "}
          {fmt((100 * rise) / NORMAL.price, 1)}%
        </Formula>
        <Formula>
          elastisitas = persen panen ÷ persen harga = {fmt(elasticity, 2)} →{" "}
          {elasticity < 1 ? "tidak lentur (di bawah 1)" : "lentur"}
        </Formula>
      </div>
      <p className="text-sm">
        Kalau pembeli mudah mengurangi belanja (garis landai), kekurangan yang
        sama menaikkan harga {rupiah(gentleRain!.price - NORMAL.price)} saja.
      </p>
      <p className="text-sm">
        Garis penawaran biasanya miring: makin mahal, makin banyak yang dijual.
        Di sini garisnya tegak karena panen musim ini sudah ditentukan saat
        menanam, jadi lonjakannya cukup dihitung dengan b × kekurangan. Garis
        yang miring muncul di bagian 2, untuk panen musim depan.
      </p>
    </Section>
  );
}

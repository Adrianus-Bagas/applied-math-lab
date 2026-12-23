import {
  incubationSurvival,
  remainingLifespan,
  reproductionNumber,
} from "@lab/matematika";

import { fmt, pct } from "../format";
import { buttonClass, Formula, Section } from "../ui";
import { DRY, type Knobs, toParams, WET } from "./params";
import Slider from "./Slider";

/** Nilai R terbesar di garis ambang; di atasnya penanda berhenti di ujung kanan. */
const R_MAX = 4;

/** Garis bilangan R dengan ambang 1 dan penanda R saat ini. */
function ThresholdBar({ r }: { r: number }) {
  const at = `${(Math.min(r, R_MAX) / R_MAX) * 100}%`;
  const threshold = `${100 / R_MAX}%`;
  return (
    <div
      role="img"
      aria-label={`R = ${fmt(r, 2)}, ambang wabah R = 1`}
      className="flex flex-col gap-1"
    >
      <div className="relative h-4 overflow-hidden rounded-full bg-red-500/30">
        <div
          className="absolute inset-y-0 left-0 bg-sky-500/40"
          style={{ width: threshold }}
        />
        <div
          className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-foreground"
          style={{ left: at }}
        />
      </div>
      <div className="relative h-4 text-xs opacity-70">
        <span className="absolute left-0">padam</span>
        <span className="absolute -translate-x-1/2" style={{ left: threshold }}>
          R = 1
        </span>
        <span className="absolute right-0">tumbuh</span>
      </div>
    </div>
  );
}

/** Bagian (a): geser tiap faktor dan lihat R melewati ambang 1. */
export default function ReproductionKnobs({
  knobs,
  onChange,
}: {
  knobs: Knobs;
  onChange: (knobs: Knobs) => void;
}) {
  const r = reproductionNumber(toParams(knobs));
  const set = (key: keyof Knobs) => (value: number) =>
    onChange({ ...knobs, [key]: value });

  return (
    <Section
      id="kenop"
      title="1. Kenop R"
      intro={
        <p>
          R adalah rata-rata berapa orang yang tertular dari satu orang sakit,
          lewat nyamuk. Karena R adalah perkalian, setiap kenop ikut mengalikan
          hasilnya. Geser satu kenop dan biarkan yang lain tetap: kenop mana
          yang paling cepat membawa R ke bawah 1?
        </p>
      }
    >
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} onClick={() => onChange(DRY)}>
          Contoh kemarau
        </button>
        <button className={buttonClass} onClick={() => onChange(WET)}>
          Contoh musim hujan
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Slider
          label={`Nyamuk per orang (m) = ${fmt(knobs.mosquitoes, 1)}`}
          min={0.1}
          max={5}
          step={0.1}
          value={knobs.mosquitoes}
          onChange={set("mosquitoes")}
        />
        <Slider
          label={`Gigitan per nyamuk per hari (a) = ${fmt(knobs.bites, 2)}`}
          min={0.05}
          max={1}
          step={0.05}
          value={knobs.bites}
          onChange={set("bites")}
        />
        <Slider
          label={`Peluang nyamuk hidup per hari (p) = ${pct(knobs.survival, 1)}`}
          min={0.7}
          max={0.95}
          step={0.005}
          value={knobs.survival}
          onChange={set("survival")}
        />
        <Slider
          label={`Masa tunggu virus di nyamuk (n) = ${knobs.incubation} hari`}
          min={5}
          max={15}
          step={1}
          value={knobs.incubation}
          onChange={set("incubation")}
        />
        <Slider
          label={`Peluang tular tiap gigitan (b = c) = ${pct(knobs.transmission, 0)}`}
          min={0.1}
          max={1}
          step={0.05}
          value={knobs.transmission}
          onChange={set("transmission")}
        />
        <Slider
          label={`Lama orang menularkan (D) = ${knobs.infectious} hari`}
          min={2}
          max={8}
          step={1}
          value={knobs.infectious}
          onChange={set("infectious")}
        />
      </div>

      <ThresholdBar r={r} />

      <div className="flex flex-col gap-1" aria-live="polite">
        <Formula>
          selamat melewati masa tunggu: pⁿ = {fmt(knobs.survival, 3)}^
          {knobs.incubation} ={" "}
          {pct(incubationSurvival(knobs.survival, knobs.incubation), 1)}
        </Formula>
        <Formula>
          sisa umur sesudahnya: 1 + p + p² + … = 1/(1 − p) ={" "}
          {fmt(remainingLifespan(knobs.survival), 1)} hari
        </Formula>
        <Formula>
          R = m · a² · b·c · pⁿ/(1 − p) · D = <b>{fmt(r, 2)}</b> →{" "}
          {r > 1 ? "wabah tumbuh" : "wabah padam"}
        </Formula>
      </div>
      <p className="text-sm">
        Kenop p bekerja dua kali: nyamuk yang lebih tahan hidup lebih mungkin
        melewati masa tunggu, dan setelah itu menggigit lebih lama. Kenop
        gigitan juga muncul dua kali, karena nyamuk harus menggigit sekali untuk
        tertular dan sekali lagi untuk menularkan.
      </p>
    </Section>
  );
}

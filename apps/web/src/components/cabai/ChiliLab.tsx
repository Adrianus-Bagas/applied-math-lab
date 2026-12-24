"use client";

import { useState } from "react";

import Dampers from "./Dampers";
import PriceSpike from "./PriceSpike";
import PriceSwing from "./PriceSwing";
import { GROWING, type Knobs } from "./setup";

/** Ketiga bagian berbagi kenop: harga saat hujan di bagian 1 menjadi awal bagian 2 dan 3. */
export default function ChiliLab() {
  const [knobs, setKnobs] = useState<Knobs>({ shortage: 10, ...GROWING });
  return (
    <>
      <PriceSpike knobs={knobs} onChange={setKnobs} />
      <PriceSwing knobs={knobs} onChange={setKnobs} />
      <Dampers
        knobs={knobs}
        onReset={() => setKnobs({ ...knobs, ...GROWING })}
      />
    </>
  );
}

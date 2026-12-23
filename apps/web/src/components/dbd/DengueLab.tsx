"use client";

import { useState } from "react";

import CaseRounds from "./CaseRounds";
import Interventions from "./Interventions";
import ReproductionKnobs from "./ReproductionKnobs";
import { type Knobs, WET } from "./params";

/** Ketiga bagian berbagi kenop: R dari bagian 1 dipakai di bagian 2 dan 3. */
export default function DengueLab() {
  const [knobs, setKnobs] = useState<Knobs>(WET);
  return (
    <>
      <ReproductionKnobs knobs={knobs} onChange={setKnobs} />
      <CaseRounds knobs={knobs} />
      <Interventions knobs={knobs} onReset={() => setKnobs(WET)} />
    </>
  );
}

"use client";

import { useState } from "react";

import FundamentalDiagram from "./FundamentalDiagram";
import SpaceTime, { type TrafficParams } from "./SpaceTime";

/**
 * Bagian (a) dan (b) berbagi parameter: kepadatan yang dipilih di diagram ruang–waktu ditandai
 * di diagram fundamental, dan kurvanya dihitung untuk p dan vmax yang sama.
 */
export default function TrafficLab() {
  const [params, setParams] = useState<TrafficParams>({
    density: 0.35,
    brakeProbability: 0.25,
    vmax: 5,
    seed: 1,
  });
  return (
    <>
      <SpaceTime
        key={JSON.stringify(params)}
        params={params}
        onChange={setParams}
      />
      <FundamentalDiagram params={params} />
    </>
  );
}

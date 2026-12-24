"use client";

import { useState } from "react";

import {
  availableRoutes,
  type BraessRoute,
  equilibriumTime,
  playCommute,
} from "@lab/matematika";

import { fmt } from "../format";
import LineChart from "../LineChart";
import { buttonClass, Formula, Section } from "../ui";
import NetworkMap from "./NetworkMap";
import {
  CARS,
  COMMUTE,
  MORNINGS,
  NETWORK,
  ROUTE_COLOR,
  ROUTE_LABEL,
} from "./setup";

/** Babak 1: pemain memilih rute tiap pagi; skor = total menit. */
export default function DriverRound() {
  const [choices, setChoices] = useState<BraessRoute[]>([]);

  const mornings = playCommute(COMMUTE, choices);
  const last = mornings[mornings.length - 1];
  const done = mornings.length === MORNINGS;
  const open = Math.min(mornings.length, MORNINGS - 1) >= COMMUTE.opensOn;
  const total = mornings.reduce((s, m) => s + m.minutes, 0);
  const best = mornings.reduce((s, m) => s + m.fastest, 0);
  const alwaysShortcut = choices
    .slice(COMMUTE.opensOn)
    .every((c) => c === "shortcut");

  return (
    <Section
      id="pengemudi"
      title="1. Jadi pengemudi"
      intro={
        <p>
          Kamu satu dari {fmt(CARS)} pengemudi yang tiap pagi berangkat dari S
          ke E. Pilih rute, lihat waktunya, lalu pilih lagi besok. Pengemudi
          lain juga begitu: sebagian pindah ke rute yang kemarin lebih cepat.
          Skormu total menit selama {MORNINGS} pagi, makin kecil makin baik.
        </p>
      }
    >
      <NetworkMap flow={last?.flow} open={open} />

      {!done && (
        <>
          <p className="text-sm font-medium">
            Pagi ke-{mornings.length + 1} dari {MORNINGS}
            {mornings.length === COMMUTE.opensOn &&
              ": jalan pintas A → B baru dibuka!"}
          </p>
          <div className="flex flex-wrap gap-3">
            {availableRoutes(open).map((route) => (
              <button
                key={route}
                className={buttonClass}
                onClick={() => setChoices([...choices, route])}
              >
                {ROUTE_LABEL[route]}
              </button>
            ))}
          </div>
        </>
      )}

      {last && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <Formula>
            pagi ke-{mornings.length}: {ROUTE_LABEL[last.choice].toLowerCase()},{" "}
            {fmt(last.minutes, 1)} menit
          </Formula>
          <ul className="text-sm">
            {availableRoutes(last.open).map((route) => (
              <li key={route}>
                {ROUTE_LABEL[route]}: {fmt(last.times[route], 1)} menit
              </li>
            ))}
          </ul>
          <p className="text-sm">Total sejauh ini: {fmt(total, 1)} menit.</p>
        </div>
      )}

      {done && (
        <>
          <LineChart
            label="Waktu tempuh kamu tiap pagi"
            xMax={MORNINGS}
            xLabel="pagi ke-"
            yFormat={(y) => fmt(y)}
            series={[
              {
                label: "waktu tempuhmu (menit)",
                color: ROUTE_COLOR.shortcut,
                dots: true,
                points: mornings.map((m, i) => [i + 1, m.minutes]),
              },
            ]}
            guides={[
              {
                y: equilibriumTime(NETWORK, CARS, false),
                label: "setimbang tanpa jalan pintas",
              },
            ]}
          />
          <Formula>
            skor {fmt(total, 1)} menit; paling kecil yang mungkin {fmt(best, 1)}{" "}
            menit
          </Formula>
          <p className="text-sm">
            {alwaysShortcut
              ? "Sejak jalan pintas dibuka, pilihanmu selalu yang tercepat, tetapi perjalananmu makin lama."
              : "Sejak dibuka, jalan pintas selalu rute tercepat, tetapi waktunya makin lama tiap pagi."}{" "}
            Kalau semua terus begini, waktunya menuju{" "}
            {fmt(equilibriumTime(NETWORK, CARS, true))} menit, padahal tanpa
            jalan pintas cukup {fmt(equilibriumTime(NETWORK, CARS, false))}{" "}
            menit. Tidak ada yang mau pindah sendirian, karena rute lain lebih
            lama lagi. Keadaan ini disebut <b>keseimbangan Nash</b>, dan
            kejadiannya disebut <b>paradoks Braess</b>.
          </p>
          <button
            className={`${buttonClass} self-start`}
            onClick={() => setChoices([])}
          >
            Main lagi
          </button>
        </>
      )}
    </Section>
  );
}

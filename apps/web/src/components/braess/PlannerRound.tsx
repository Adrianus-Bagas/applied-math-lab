"use client";

import { useState } from "react";

import {
  equilibriumFlow,
  equilibriumTime,
  shortcutEffect,
  type ShortcutEffect,
} from "@lab/matematika";

import { fmt } from "../format";
import { buttonClass, Formula, Section } from "../ui";
import NetworkMap from "./NetworkMap";
import { EFFECT_LABEL, NETWORK } from "./setup";

/** Jumlah mobil yang ditebak: membantu, merugikan, tidak berpengaruh. */
const QUESTIONS = [2000, 6000, 10_000];
const EFFECTS: ShortcutEffect[] = ["helps", "hurts", "same"];

/** Alasan singkat di balik tiap akibat. */
const REASON: Record<ShortcutEffect, string> = {
  helps:
    "Mobilnya sedikit, jadi ruas padat masih lancar walau semua orang memakai keduanya.",
  hurts:
    "Jalan pintas menarik mobil ke kedua ruas padat, sampai keduanya sama lambatnya dengan ruas tetap.",
  same: "Kedua ruas padat sudah lebih lambat daripada ruas tetap, jadi jalan pintas tidak dipakai siapa pun.",
};

/** Babak 2: tebak akibat jalan pintas untuk tiga jumlah mobil; skor = tebakan benar. */
export default function PlannerRound() {
  const [guesses, setGuesses] = useState<ShortcutEffect[]>([]);
  const correct = guesses.filter(
    (g, i) => g === shortcutEffect(NETWORK, QUESTIONS[i]!),
  ).length;
  const done = guesses.length === QUESTIONS.length;

  return (
    <Section
      id="perencana"
      title="2. Jadi perencana kota"
      intro={
        <p>
          Jaringannya sama, jumlah mobilnya berbeda. Tebak dulu: setelah jalan
          pintas dibuka dan arus setimbang lagi, perjalanan semua orang jadi
          bagaimana?
        </p>
      }
    >
      {QUESTIONS.slice(0, guesses.length + 1).map((cars, i) => {
        const guess = guesses[i];
        const effect = shortcutEffect(NETWORK, cars);
        return (
          <div key={cars} className="flex flex-col gap-3">
            <p className="text-sm font-medium">
              Kota {i + 1}: {fmt(cars)} mobil
            </p>
            {guess === undefined ? (
              <div className="flex flex-wrap gap-3">
                {EFFECTS.map((e) => (
                  <button
                    key={e}
                    className={buttonClass}
                    onClick={() => setGuesses([...guesses, e])}
                  >
                    {EFFECT_LABEL[e]}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-2" aria-live="polite">
                <p className="text-sm">
                  <b>{guess === effect ? "Benar." : "Belum tepat."}</b>{" "}
                  Tebakanmu: {EFFECT_LABEL[guess].toLowerCase()}. Hasilnya:{" "}
                  {EFFECT_LABEL[effect].toLowerCase()}.
                </p>
                <NetworkMap flow={equilibriumFlow(NETWORK, cars, true)} open />
                <Formula>
                  {fmt(equilibriumTime(NETWORK, cars, false))} menit →{" "}
                  {fmt(equilibriumTime(NETWORK, cars, true))} menit
                </Formula>
                <p className="text-sm">{REASON[effect]}</p>
              </div>
            )}
          </div>
        );
      })}

      {done && (
        <>
          <Formula>
            tebakan benar: {correct} dari {QUESTIONS.length}
          </Formula>
          <button
            className={`${buttonClass} self-start`}
            onClick={() => setGuesses([])}
          >
            Ulangi
          </button>
        </>
      )}
    </Section>
  );
}

"use client";

import { useState } from "react";

import { type Grade, latestGrades, record } from "../../lib/study-log";
import { useStudyLog } from "../../lib/use-study-log";

const GRADES: { value: Grade; label: string }[] = [
  { value: "b", label: "Benar" },
  { value: "s", label: "Sebagian" },
  { value: "x", label: "Salah" },
  { value: "-", label: "Lewati" },
  { value: "?", label: "Kunci mencurigakan" },
];

/** Tombol nilai satu soal. Hanya tampil di perangkat yang sudah memasang kode pribadi. */
export function GradeButtons({
  unit,
  exercise,
}: {
  unit: string;
  exercise: string;
}) {
  const { code, entries } = useStudyLog();
  const [isFailed, setIsFailed] = useState(false);
  if (!code) return null;
  const current = latestGrades(entries, unit).get(exercise);

  /** Simpan nilai; menekan nilai yang sama tidak mencatat apa pun. */
  const choose = (nilai: Grade) => {
    if (nilai === current) return;
    try {
      record({ unit, jenis: "nilai", latihan: exercise, nilai });
      setIsFailed(false);
    } catch {
      setIsFailed(true);
    }
  };

  return (
    <div className="pb-4">
      <div
        role="group"
        aria-label={`Nilai soal ${Number(exercise.slice(-2))}`}
        className="flex flex-wrap gap-2"
      >
        {GRADES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === current}
            onClick={() => choose(value)}
            className="min-h-11 rounded-full border border-foreground/30 px-4 text-sm aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          >
            {label}
          </button>
        ))}
      </div>
      {isFailed && (
        <p
          role="alert"
          className="mt-2 text-sm font-medium text-red-700 dark:text-red-400"
        >
          Nilainya tidak tersimpan: penyimpanan browser penuh atau diblokir.
        </p>
      )}
    </div>
  );
}

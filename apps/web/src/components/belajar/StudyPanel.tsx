"use client";

import { computeScore, type Exercise } from "@lab/unit/score";
import { useState } from "react";

import {
  latestGrades,
  MAX_NOTE,
  record,
  unitNotes,
} from "../../lib/study-log";
import { useStudyLog } from "../../lib/use-study-log";
import { SyncLine } from "./SyncLine";

const VERDICTS = {
  lanjut: "Siap lanjut ke modul berikutnya.",
  remedial:
    "Di bawah 70%, jadi modul berikutnya akan diberi soal pengingat dari sini.",
  "kurang-data":
    "Terlalu banyak soal yang belum dikerjakan untuk menyimpulkan pemahamanmu.",
};

/** Kotak catatan satu modul beserta catatan yang sudah dikirim. */
function Notes({ unit }: { unit: string }) {
  const { entries } = useStudyLog();
  const [text, setText] = useState("");
  const [isFailed, setIsFailed] = useState(false);
  const notes = unitNotes(entries, unit);

  /** Simpan catatan; isian baru dikosongkan setelah benar-benar tersimpan di perangkat. */
  const save = () => {
    try {
      record({ unit, jenis: "catatan", teks: text.trim() });
      setText("");
      setIsFailed(false);
    } catch {
      setIsFailed(true);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="study-note" className="font-medium">
        Catatan
      </label>
      <p id="study-note-hint" className="text-sm opacity-80">
        Tulis yang membingungkan atau terasa salah, beserta nomor soalnya.
        Claude membacanya.
      </p>
      <textarea
        id="study-note"
        aria-describedby="study-note-hint"
        rows={4}
        maxLength={MAX_NOTE}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="w-full rounded-lg border border-foreground/30 bg-background px-3 py-2 text-base"
      />
      <button
        type="button"
        disabled={!text.trim()}
        onClick={save}
        className="min-h-11 self-start rounded-lg border border-foreground/30 px-4 font-medium hover:bg-foreground/5 disabled:opacity-50"
      >
        Simpan catatan
      </button>
      {isFailed && (
        <p
          role="alert"
          className="text-sm font-medium text-red-700 dark:text-red-400"
        >
          Catatannya tidak tersimpan: penyimpanan browser penuh atau diblokir.
        </p>
      )}
      {notes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {notes.map((n) => (
            <li
              key={n.id}
              className="rounded-lg bg-foreground/5 px-3 py-2 text-sm"
            >
              <span className="block opacity-70">
                {new Date(n.waktu).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
              <span className="break-words whitespace-pre-wrap">{n.teks}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Rekap nilai dan kotak catatan di akhir latihan. Tidak tampil bagi pengunjung biasa. */
export function StudyPanel({
  unit,
  exercises,
}: {
  unit: string;
  exercises: Exercise[];
}) {
  const { code, entries } = useStudyLog();
  if (!code) return null;
  const grades = latestGrades(entries, unit);
  const graded = exercises.filter((x) => grades.has(x.id)).length;
  const { pembilang, penyebut, putusan } = computeScore(exercises, grades);

  return (
    <section
      aria-labelledby="study-panel"
      className="mt-4 flex flex-col gap-4 rounded-xl border border-foreground/15 p-4"
    >
      <h3 id="study-panel" className="text-lg font-semibold tracking-tight">
        Nilai dan catatanmu
      </h3>
      <div>
        <p>
          {graded} dari {exercises.length} soal dinilai
          {penyebut > 0 && `, skor ${Math.round((100 * pembilang) / penyebut)}%`}
          .
        </p>
        {graded === exercises.length && (
          <p className="text-sm opacity-80">{VERDICTS[putusan]}</p>
        )}
      </div>
      <Notes unit={unit} />
      <SyncLine />
    </section>
  );
}

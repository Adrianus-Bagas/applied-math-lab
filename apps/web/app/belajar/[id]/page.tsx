import "katex/dist/katex.min.css";
import "./lesson.css";

import { REFERENCE_NOTE, type Rujukan, type Unit } from "@lab/unit";
import type { Metadata } from "next";
import Link from "next/link";

import { GradeButtons } from "@/src/components/belajar/GradeButtons";
import { StudyPanel } from "@/src/components/belajar/StudyPanel";
import {
  hasLesson,
  loadLesson,
  prerequisitesOf,
  studyUnits,
} from "@/src/lib/lessons";
import { formatDate, weekName } from "@/src/lib/study-week";

/** Hanya id dari `generateStaticParams`; situs statis tidak bisa membuat halaman lain. */
export const dynamicParams = false;

/** Satu halaman per unit Belajar aktif yang modulnya sudah ditulis. */
export function generateStaticParams() {
  return studyUnits()
    .filter(hasLesson)
    .map(({ id }) => ({ id }));
}

/** Judul tab dari unit. */
export async function generateMetadata({
  params,
}: PageProps<"/belajar/[id]">): Promise<Metadata> {
  const { id } = await params;
  const unit = studyUnits().find((u) => u.id === id)!;
  return {
    title: `${unit.judul} · Belajar matematika terapan`,
    description: `${weekName(id)}, modul ${unit.bentuk === "m1" ? "teori" : "kasus"}.`,
  };
}

/** HTML dari `packages/lesson`: teksnya sudah di-escape di sana dan modul tidak bisa memuat HTML mentah. */
function Html({ html, className }: { html: string; className?: string }) {
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/** Potongan sebaris yang mungkin memuat rumus. */
function InlineHtml({ html }: { html: string }) {
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Satu baris Rujukan, dengan bagian yang dipakai modul. */
function Reference({ r }: { r: Rujukan }) {
  const rinci = [
    r.edisi && `edisi ${r.edisi}`,
    r.penerbit,
    r.tahun,
    r.bagian,
    r.catatan,
  ].filter(Boolean);
  return (
    <li>
      {r.penulis && `${r.penulis}, `}
      {r.tautan?.startsWith("https://") ? (
        <a href={r.tautan}>
          <cite>{r.judul}</cite>
        </a>
      ) : (
        <cite>{r.judul}</cite>
      )}
      {rinci.length > 0 && `, ${rinci.join(", ")}`}.
    </li>
  );
}

/** Tautan ke modul sebelum atau sesudahnya. */
function Neighbor({ unit, label }: { unit?: Unit; label: string }) {
  if (!unit) return <span />;
  return (
    <Link
      href={`/belajar/${unit.id}`}
      prefetch={false}
      className="flex flex-1 flex-col rounded-xl border border-foreground/15 px-4 py-3 hover:bg-foreground/5"
    >
      <span className="text-sm opacity-70">{label}</span>
      <span className="font-medium">{unit.judul}</span>
    </Link>
  );
}

/** Halaman satu modul: isi penuh, latihan dengan jawaban tertutup, dan Rujukan. */
export default async function LessonPage({
  params,
}: PageProps<"/belajar/[id]">) {
  const { id } = await params;
  const units = studyUnits();
  const unit = units.find((u) => u.id === id)!;
  const lesson = loadLesson(unit);
  const prasyarat = prerequisitesOf(unit, units);
  const berhalaman = units.filter(hasLesson);
  const posisi = berhalaman.indexOf(unit);
  const video = (unit.video ?? []).filter((v) => v.tautan);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-3">
        <p className="text-sm opacity-70">
          <Link href="/belajar" className="underline underline-offset-2">
            Belajar
          </Link>
          {" · "}
          {weekName(id)}
          {" · "}
          {unit.bentuk === "m1" ? "Teori" : "Kasus"}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          <InlineHtml html={lesson.titleHtml} />
        </h1>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {unit.kirim && (
            <>
              <dt className="opacity-70">Jadwal</dt>
              <dd>{formatDate(unit.kirim)}</dd>
            </>
          )}
          <dt className="opacity-70">Estimasi</dt>
          <dd>
            <InlineHtml html={lesson.estimateHtml} />
          </dd>
          {prasyarat.length > 0 && (
            <>
              <dt className="opacity-70">Prasyarat</dt>
              <dd>
                <ul>
                  {prasyarat.map((p) => (
                    <li key={p.id}>
                      {hasLesson(p) ? (
                        <Link
                          href={`/belajar/${p.id}`}
                          prefetch={false}
                          className="underline underline-offset-2"
                        >
                          {p.judul}
                        </Link>
                      ) : (
                        p.judul
                      )}
                    </li>
                  ))}
                </ul>
              </dd>
            </>
          )}
          <dt className="opacity-70">Dipakai di</dt>
          <dd>
            <InlineHtml html={lesson.usedInHtml} />
          </dd>
        </dl>
      </header>

      <details className="rounded-xl border border-foreground/15 px-4 py-3">
        <summary className="cursor-pointer font-medium">Daftar isi</summary>
        <ol className="mt-2 flex flex-col gap-1">
          {lesson.sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="hover:underline">
                {s.number}. <InlineHtml html={s.titleHtml} />
              </a>
            </li>
          ))}
          <li>
            <a href="#latihan" className="hover:underline">
              Latihan bertingkat
            </a>
          </li>
          <li>
            <a href="#rujukan" className="hover:underline">
              Rujukan
            </a>
          </li>
        </ol>
      </details>

      <p className="text-sm opacity-80">
        <strong>Catat</strong>: salin ke buku catatan setelah paham.{" "}
        <strong>Baca</strong>: cukup dibaca untuk intuisi.{" "}
        <strong>Kerjakan</strong>: berhenti, kerjakan di kertas, baru buka
        jawabannya.
      </p>

      {video.map((v) => (
        <iframe
          key={v.id}
          title={`Video: ${unit.judul}`}
          src={`https://www.youtube-nocookie.com/embed/${v.tautan!.split("/").at(-1)}`}
          className="aspect-video w-full rounded-xl"
          loading="lazy"
          allowFullScreen
        />
      ))}

      <Html html={lesson.bodyHtml} className="lesson" />

      <section
        id="latihan"
        className="flex scroll-mt-4 flex-col gap-2 border-t border-foreground/15 pt-6"
      >
        <h2 className="text-2xl font-semibold tracking-tight">
          Latihan bertingkat
        </h2>
        <p className="text-sm opacity-80">
          Kerjakan di kertas tanpa melihat modul. L1 boleh dilewati bila semua
          Kerjakan tadi benar. Buka jawaban setelah selesai, atau bila macet
          lebih dari dua kali estimasi waktunya.
        </p>
        {lesson.exercises.map(({ id: exercise, html }, i) =>
          exercise ? (
            <div key={exercise} className="lesson-exercise-item">
              <Html html={html} className="lesson" />
              <GradeButtons unit={id} exercise={exercise} />
            </div>
          ) : (
            <Html key={i} html={html} className="lesson" />
          ),
        )}
        <StudyPanel
          unit={id}
          exercises={(unit.latihan ?? []).map(({ id, level, review }) => ({
            id,
            level,
            review,
          }))}
        />
      </section>

      <section
        id="rujukan"
        className="flex scroll-mt-4 flex-col gap-2 border-t border-foreground/15 pt-6"
      >
        <h2 className="text-2xl font-semibold tracking-tight">Rujukan</h2>
        <p className="text-sm opacity-80">{REFERENCE_NOTE}</p>
        <ul className="lesson-references">
          {(unit.rujukan ?? []).map((r) => (
            <Reference key={`${r.judul} ${r.bagian}`} r={r} />
          ))}
        </ul>
      </section>

      <nav
        aria-label="Modul lain"
        className="flex flex-col gap-3 sm:flex-row sm:justify-between"
      >
        <Neighbor unit={berhalaman[posisi - 1]} label="← Sebelumnya" />
        <Neighbor unit={berhalaman[posisi + 1]} label="Berikutnya →" />
      </nav>
    </main>
  );
}

"use client";

import { useEffect, useRef } from "react";

/** Warna latar jalan (sel kosong), sama dengan episode A6. */
const EMPTY: [number, number, number] = [0x1e, 0x29, 0x3b];
/** Mobil berhenti (v = 0). */
const STOPPED: [number, number, number] = [0xef, 0x44, 0x44];
/** Mobil paling lambat yang masih bergerak (v = 1) dan paling cepat (v = vmax). */
const SLOW: [number, number, number] = [0x1d, 0x4e, 0xd8];
const FAST: [number, number, number] = [0x7d, 0xd3, 0xfc];

/** Warna sel: kosong, berhenti, atau biru yang makin terang untuk mobil makin cepat. */
function cellColor(v: number, vmax: number): [number, number, number] {
  if (v < 0) return EMPTY;
  if (v === 0) return STOPPED;
  const s = vmax === 1 ? 1 : (v - 1) / (vmax - 1);
  return [0, 1, 2].map((k) =>
    Math.round(SLOW[k]! + s * (FAST[k]! - SLOW[k]!)),
  ) as [number, number, number];
}

/**
 * Diagram ruang–waktu: satu baris = keadaan jalan di satu langkah, waktu bertambah ke bawah,
 * mobil bergerak ke kanan. Satu sel = satu piksel kanvas, lalu diperbesar dengan CSS tanpa
 * penghalusan, jadi kotak-kotaknya tetap tajam.
 */
export default function SpaceTimeCanvas({
  rows,
  length,
  height,
  vmax,
  marker,
  label,
}: {
  /** Baris dari lama ke baru; −1 = kosong, ≥ 0 = kecepatan mobil. */
  rows: readonly Int8Array[];
  length: number;
  /** Banyak baris kanvas; baris yang belum ada dibiarkan kosong di bawah. */
  height: number;
  vmax: number;
  /** Baris yang diberi tanda di tepi kiri (mis. langkah pemicu). */
  marker?: number;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  // Gambar ulang seluruh kanvas setiap baris berubah (100 × 120 piksel: murah).
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(length, height);
    for (let y = 0; y < height; y++) {
      const row = rows[y];
      for (let x = 0; x < length; x++) {
        const [r, g, b] = row ? cellColor(row[x]!, vmax) : EMPTY;
        const i = 4 * (y * length + x);
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = row ? 255 : 120;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (marker !== undefined && marker < height) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(0, marker, 1, 1);
    }
  }, [rows, length, height, vmax, marker]);

  return (
    <figure className="flex flex-col gap-1">
      <div className="flex justify-between text-xs opacity-60">
        <span>waktu ↓</span>
        <span>arah mobil →</span>
      </div>
      <canvas
        ref={ref}
        width={length}
        height={height}
        role="img"
        aria-label={label}
        className="w-full rounded-md"
        style={{ imageRendering: "pixelated" }}
      />
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-70">
        <span>
          <span
            className="mr-1 inline-block h-2.5 w-2.5 align-middle"
            style={{ background: "#ef4444" }}
          />
          berhenti
        </span>
        <span>
          <span
            className="mr-1 inline-block h-2.5 w-2.5 align-middle"
            style={{ background: "#1d4ed8" }}
          />
          lambat
        </span>
        <span>
          <span
            className="mr-1 inline-block h-2.5 w-2.5 align-middle"
            style={{ background: "#7dd3fc" }}
          />
          cepat
        </span>
        <span>
          <span
            className="mr-1 inline-block h-2.5 w-2.5 align-middle"
            style={{ background: "#1e293b" }}
          />
          kosong
        </span>
      </figcaption>
    </figure>
  );
}

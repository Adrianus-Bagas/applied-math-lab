/** Garis bilangan 0 sampai `max` dengan ambang 1 dan penanda nilai saat ini. */
export default function ThresholdBar({
  value,
  max,
  threshold,
  below,
  above,
  label,
}: {
  value: number;
  /** Nilai terbesar di garis; di atasnya penanda berhenti di ujung kanan. */
  max: number;
  /** Tulisan di ambang, mis. "R = 1". */
  threshold: string;
  /** Arti nilai di bawah dan di atas 1. */
  below: string;
  above: string;
  label: string;
}) {
  const at = `${(Math.min(value, max) / max) * 100}%`;
  const one = `${100 / max}%`;
  return (
    <div role="img" aria-label={label} className="flex flex-col gap-1">
      <div className="relative h-4 overflow-hidden rounded-full bg-red-500/30">
        <div
          className="absolute inset-y-0 left-0 bg-sky-500/40"
          style={{ width: one }}
        />
        <div
          className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-foreground"
          style={{ left: at }}
        />
      </div>
      <div className="relative h-4 text-xs opacity-70">
        <span className="absolute left-0">{below}</span>
        <span className="absolute -translate-x-1/2" style={{ left: one }}>
          {threshold}
        </span>
        <span className="absolute right-0">{above}</span>
      </div>
    </div>
  );
}

interface Props {
  fraction: number; // 1 = full, 0 = empty
  color: string; // CSS color
  label: string; // big digits
  caption?: string;
  size?: number;
}

export const formatClock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
};

/** Huge circular countdown, readable from 2 metres. */
export function RingClock({ fraction, color, label, caption }: Props) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative aspect-square h-full max-h-full [container-type:size]">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, fraction)))} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-black leading-none tabular-nums" style={{ fontSize: label.length > 3 ? '22cqh' : '34cqh', color }}>{label}</span>
        {caption && <span className="max-w-[80%] text-center text-[clamp(12px,8cqh,20px)] leading-tight font-semibold text-muted">{caption}</span>}
      </div>
    </div>
  );
}

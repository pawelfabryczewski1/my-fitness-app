import { MARK_DOT, MARK_POINTS, MARK_SMALL, WORD_UPPER } from './brand';

/** The "Beat Up" mark. Line = theme text colour (currentColor), dot = theme accent. */
export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  const small = size <= 32;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" className={className} aria-hidden>
      <polyline points={MARK_POINTS} stroke="currentColor" strokeWidth={small ? MARK_SMALL.stroke : 6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={small ? MARK_SMALL.r : MARK_DOT.r} fill="var(--color-accent)" />
    </svg>
  );
}

/** Mark + "LEVELAPP" (APP in accent), one line. Height = mark size. */
export function LogoLockup({ height = 32, className = '' }: { height?: number; className?: string }) {
  const s = (height * 0.5) / WORD_UPPER.capHeight; // letters are half the mark's height
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} role="img" aria-label="LevelApp">
      <LogoMark size={height} />
      <svg viewBox={`-1 ${-WORD_UPPER.capHeight - 1} ${WORD_UPPER.width + 2} ${WORD_UPPER.capHeight + 2}`} height={height * 0.5} width={WORD_UPPER.width * s} aria-hidden>
        <path d={WORD_UPPER.level} fill="currentColor" />
        <path d={WORD_UPPER.app} fill="var(--color-accent)" />
      </svg>
    </span>
  );
}

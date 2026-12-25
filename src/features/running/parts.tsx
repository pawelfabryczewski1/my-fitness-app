import { useEffect, useState } from 'react';
import { averages, distanceIn, DOUBT_KMH, effortOf, formatKm, formatLength, formatPace, formatSpeed, formatTime, kmText, parseKm, runResult, speedAndPace } from '../../domain/running/pace';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';

const tr = t.running;
const field = 'h-14 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-center text-2xl font-bold text-text tabular-nums';
const caption = 'mb-1 block text-sm font-semibold text-muted';

/** The speed line of an exercise, with the distance when the time is known. Undefined for everything that is not at a fixed speed. */
export const speedLine = (ex: Pick<Exercise, 'speedKmh'> | undefined, sec?: number | null): string | undefined =>
  ex?.speedKmh ? [speedAndPace(ex.speedKmh), sec ? formatKm(distanceIn(ex.speedKmh, sec)) : ''].filter(Boolean).join(' · ').replace(/ (?=km|min)/g, '\u00a0') : undefined;

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0 rounded-2xl bg-surface p-3">
    <dt className="text-sm text-muted">{label}</dt>
    <dd className="text-lg leading-tight font-bold tabular-nums">{value}</dd>
  </div>
);

/** On the page of an exercise at a fixed speed: effort and how far you get. */
export function SpeedFacts({ ex }: { ex: Exercise }) {
  if (!ex.speedKmh) return null;
  const sec = ex.defaultDurationSec;
  return (
    <section className="mt-5">
      <dl className="grid grid-cols-2 gap-2">
        <Fact label={tr.effortTitle} value={tr.effort[effortOf(ex.speedKmh)]} />
        {!!sec && <Fact label={tr.expectedTitle} value={tr.expected(formatKm(distanceIn(ex.speedKmh, sec)), formatLength(sec))} />}
      </dl>
      <p className="mt-2 text-sm text-muted">{tr.effortNote}</p>
    </section>
  );
}

export interface RunEntry { distanceM?: number; ms: number; /** Something typed is not a distance or a time. */ invalid: boolean; km: string }
const split = (ms: number) => { const s = Math.round(ms / 1000); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]; };

/** Distance and time of a run, with the averages worked out while you type. */
export function RunFields({ distanceM, km, ms, onChange, autoFocus }: { distanceM?: number; km?: string; ms: number; onChange: (e: RunEntry) => void; autoFocus?: boolean }) {
  const [text, setText] = useState(km ?? kmText(distanceM));
  const [parts, setParts] = useState(() => split(ms).map((n, i) => (i === 0 ? String(n) : String(n).padStart(2, '0'))));
  // Untouched, the time keeps its exact value.
  const [touched, setTouched] = useState(false);
  const d = parseKm(text);
  const nums = parts.map((p) => Number(p || 0));
  const badTime = nums[1] > 59 || nums[2] > 59 || nums.every((n) => n === 0);
  const now = touched ? (nums[0] * 3600 + nums[1] * 60 + nums[2]) * 1000 : ms;
  const r = !d.error && !badTime ? runResult(d.distanceM, now) : undefined;
  const invalid = !!d.error || badTime;
  useEffect(() => { onChange({ distanceM: d.distanceM, ms: now, invalid, km: text }); }, [d.distanceM, now, invalid, text]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div>
        <label className={caption} htmlFor="run-km">{tr.distanceLabel}</label>
        <input id="run-km" type="text" inputMode="decimal" autoComplete="off" autoFocus={autoFocus} placeholder="0" value={text} onChange={(e) => setText(e.target.value)}
          aria-invalid={!!d.error} aria-describedby="run-km-hint" className={`${field} ${d.error ? '!border-danger' : ''}`} />
        <p id="run-km-hint" role={d.error ? 'alert' : undefined} className={`mt-1 text-sm ${d.error ? 'font-semibold text-danger' : 'text-muted'}`}>{d.error ? tr.distanceError : tr.distanceHint}</p>
      </div>
      <fieldset>
        <legend className={caption}>{tr.timeLabel}</legend>
        <div className="flex items-end gap-2">
          {[tr.hours, tr.minutes, tr.seconds].map((name, i) => (
            <label key={name} className="min-w-0 flex-1 text-center text-sm text-muted">
              <input type="text" inputMode="numeric" autoComplete="off" value={parts[i]} aria-invalid={badTime} onFocus={(e) => e.target.select()}
                onChange={(e) => { setTouched(true); setParts(parts.map((p, k) => (k === i ? e.target.value.replace(/\D/g, '').slice(0, 2) : p))); }}
                className={`${field} ${badTime ? '!border-danger' : ''}`} />
              {name}
            </label>
          ))}
        </div>
        <p role={badTime ? 'alert' : undefined} className={`mt-1 text-sm ${badTime ? 'font-semibold text-danger' : 'text-muted'}`}>{badTime ? tr.timeError : tr.timeHint}</p>
      </fieldset>
      <div aria-live="polite">
        {r ? (
          <>
            <Averages kmh={r.kmh} paceSec={r.paceSec} />
            {r.kmh > DOUBT_KMH && <p className="mt-2 font-semibold text-ready">{tr.fast}</p>}
          </>
        ) : <p className="rounded-2xl bg-surface-2 p-3 text-[15px] text-muted">{tr.needDistance}</p>}
      </div>
    </div>
  );
}

export const Averages = ({ kmh, paceSec }: { kmh: number; paceSec: number }) => (
  <dl className="grid grid-cols-2 gap-2">
    {[[tr.avgSpeed, formatSpeed(kmh)], [tr.avgPace, formatPace(paceSec)]].map(([label, value]) => (
      <div key={label} className="rounded-2xl bg-surface-2 p-3 text-center"><dt className="text-sm text-muted">{label}</dt><dd className="text-xl font-black tabular-nums">{value}</dd></div>
    ))}
  </dl>
);

/** "5 km · 27:30 · 10.9 km/h · 5:30 min/km", or only the time while there is no distance. */
export function runLine(distanceM: number | undefined, ms: number | undefined): string {
  const r = runResult(distanceM, ms);
  return [r && formatKm(r.distanceM), ms ? formatTime(ms / 1000) : '', r && averages(r)].filter(Boolean).join(' · ');
}

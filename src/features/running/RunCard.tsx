import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatTime } from '../../domain/running/pace';
import { elapsed, readRun } from '../../domain/running/stopwatch';
import { t } from '../../i18n/en';

const tr = t.running;

function useRun() {
  const [run] = useState(readRun);
  const [now, setNow] = useState(() => Date.now());
  const ticking = run?.since !== undefined;
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [ticking]);
  return run && { run, title: run.finishedAt ? tr.unfinishedDone : ticking ? tr.unfinished : tr.unfinishedPaused, time: formatTime(Math.floor(elapsed(run, now) / 1000)) };
}

/** The way back to a Free Run that is still going, paused or not saved yet. Nothing otherwise. */
export function RunCard({ className = '' }: { className?: string }) {
  const r = useRun();
  if (!r) return null;
  return (
    <section className={`rounded-3xl border-2 border-accent bg-surface p-4 text-text ${className}`}>
      <h2 className="text-sm font-bold tracking-wide text-accent uppercase">{r.title}</h2>
      <p className="text-xl font-bold">{tr.title} <span className="tabular-nums">{r.time}</span></p>
      {r.run.finishedAt && <p className="text-[15px] text-muted">{tr.unfinishedDoneText}</p>}
      <Link to="/run" className="mt-3 flex min-h-14 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-on-accent">{tr.openRun}</Link>
    </section>
  );
}

/** The same in one slim bar, under the picture styles of Today. */
export function RunBar() {
  const r = useRun();
  if (!r) return null;
  return (
    <Link to="/run" className="mx-4 my-2 flex min-h-14 shrink-0 items-center gap-3 rounded-2xl border-2 border-accent bg-surface px-4 font-semibold text-text">
      <span className="min-w-0 flex-1 truncate">{r.title}</span><span className="font-bold tabular-nums">{r.time}</span><span aria-hidden>›</span>
    </Link>
  );
}

import { useEffect, useState } from 'react';
import { sounds, unlockAudio } from '../../../cues/audio';
import { useWakeLock } from '../../../cues/useWakeLock';
import { vibrate } from '../../../cues/vibration';
import { useSettings } from '../../../data/hooks';
import type { TestDef } from '../../../domain/journey/engine/types';
import { t } from '../../../i18n/en';
import { Sheet } from '../../../ui/Sheet';

const x = t.guided.guide;
const COUNTDOWN = 5;
const WARM_UP = 120;
type Stage = { kind: 'warmup'; from: number } | { kind: 'ready' } | { kind: 'countdown' | 'running'; from: number };
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** Leads through one test: warm up, do it, stop. Timed tests are measured by the app; for the rest you enter what you counted. */
export function GuidedTest({ test, onClose, onDone }: { test: TestDef; onClose: () => void; /** The measured value, or nothing when you measure it yourself. */ onDone: (value?: number) => void }) {
  const timed = test.kind === 'time';
  const sound = useSettings()?.sound;
  const [stage, setStage] = useState<Stage>({ kind: 'warmup', from: Date.now() });
  const [now, setNow] = useState(Date.now());
  useWakeLock(true);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 100); return () => clearInterval(id); }, []);
  const sec = 'from' in stage ? Math.max(0, (now - stage.from) / 1000) : 0;
  const go = stage.kind === 'countdown' && sec >= COUNTDOWN;
  useEffect(() => {
    if (!go) return;
    // From the planned moment, not from this render.
    setStage((s) => (s.kind === 'countdown' ? { kind: 'running', from: s.from + COUNTDOWN * 1000 } : s));
    if (sound) sounds.go();
    vibrate(200);
  }, [go, sound]);
  const start = () => { unlockAudio(); setStage(timed ? { kind: 'countdown', from: Date.now() } : { kind: 'running', from: Date.now() }); setNow(Date.now()); };
  const stop = () => {
    if (!timed || stage.kind !== 'running') { onDone(); return; }
    const s = (Date.now() - stage.from) / 1000;
    onDone(Math.round((test.unit.startsWith('min') ? s / 60 : s) * 10) / 10);
  };
  const step = stage.kind === 'warmup' ? 1 : 2;
  const big = 'min-h-16 w-full rounded-2xl text-xl font-bold';
  return (
    <Sheet title={test.name} onClose={onClose}>
      <div className="space-y-4 pb-4 text-center">
        <p className="text-sm font-semibold text-muted">{x.step(step, 3)}</p>
        {stage.kind === 'warmup' && (
          <>
            <h3 className="text-2xl font-black">{x.warmup}</h3>
            <p className="text-muted">{x.warmupText}</p>
            <p className="text-6xl font-black tabular-nums" role="timer">{clock(Math.max(0, WARM_UP - sec))}</p>
            <button onClick={() => setStage({ kind: 'ready' })} className={`${big} bg-accent text-on-accent`}>{x.warm}</button>
          </>
        )}
        {stage.kind === 'ready' && (
          <>
            <p className="whitespace-pre-line rounded-2xl bg-surface-2 p-4 text-left text-lg">{test.how}</p>
            <p className="text-sm text-muted">{timed ? x.timed(COUNTDOWN) : x.own}</p>
            <button onClick={start} className={`${big} bg-done text-on-done`}>{x.start}</button>
          </>
        )}
        {stage.kind === 'countdown' && <p className="py-6 text-8xl font-black tabular-nums text-ready" role="timer" aria-live="assertive">{Math.max(1, Math.ceil(COUNTDOWN - sec))}</p>}
        {stage.kind === 'running' && (
          <>
            {timed ? <p className="py-4 text-7xl font-black tabular-nums" role="timer">{sec < 60 ? sec.toFixed(1) : clock(sec)}</p> : <p className="whitespace-pre-line rounded-2xl bg-surface-2 p-4 text-left text-lg">{test.how}</p>}
            <button onClick={stop} className="min-h-24 w-full rounded-2xl bg-accent text-3xl font-black text-on-accent">{timed ? x.stop : x.finished}</button>
          </>
        )}
      </div>
    </Sheet>
  );
}

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { RigFigure } from '../animation/rig/RigFigure';
import { BUILTIN_MEDIA_BASE } from '../data/mediaBase';
import { leftMs, planNow, spentMs, type TvExercise, type TvScene } from '../domain/tv/protocol';
import { tvScreenEn as w } from '../i18n/tvScreen.en';
import { overNetwork } from '../tv/link/transport';
import { qrPath } from './qr';

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
};
/** Only files of this site and of its media store: a message can't make the TV load anything else. */
const own = (url: string | undefined) => {
  try {
    const at = url && new URL(url, location.href);
    return at && [location.origin, new URL(BUILTIN_MEDIA_BASE, location.href).origin].includes(at.origin) ? url : undefined;
  } catch { return undefined; }
};

// ---------- before a workout ----------
export function Pairing({ title, text, code, online = true, onNewCode }: { title: string; text?: string; code?: string; online?: boolean; onNewCode?: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  // The remote's arrow keys need something to start from.
  useEffect(() => { first.current?.focus(); }, []);
  const full = () => void document.documentElement.requestFullscreen?.().catch(() => undefined);
  const keys = (
    <div className="keys">
      {document.fullscreenEnabled && <button ref={first} onClick={full}>{w.fullScreen}</button>}
      <button ref={document.fullscreenEnabled ? undefined : first}>{w.sound}</button>
      {onNewCode && <button onClick={onNewCode}>{w.newCode}</button>}
    </div>
  );
  if (code && overNetwork) {
    // The app is one level above this page, on levelapp.uk and in a subfolder alike.
    const qr = qrPath(new URL(`../?tv=${code}`, location.href).href);
    return (
      <main className="scan">
        <p className="brand">{w.brand}</p>
        <section>
          <div>
            <h1>{title}</h1>
            <p className="lead">{w.scan}</p>
            <p className="or">{w.type}</p>
            <p className="code" aria-label={[...code].join(' ')}>{code.slice(0, 3)}<i />{code.slice(3)}</p>
            {!online && <p className="warn">{w.noNetwork}</p>}
          </div>
          <div className="qr">
            <svg viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} role="img" aria-label={w.qrLabel} shapeRendering="crispEdges"><path d={qr.d} /></svg>
            <p>{w.safari}</p>
          </div>
        </section>
        <footer>{keys}<p>{w.duringWorkout}</p></footer>
      </main>
    );
  }
  return (
    <main className="pair">
      <p className="brand">{w.brand}</p>
      <h1>{title}</h1>
      {text && <p className="lead">{text}</p>}
      {code && (
        <>
          <p className="lead">{w.typeOnly}</p>
          <p className="code" aria-label={[...code].join(' ')}>{code.slice(0, 3)}<i />{code.slice(3)}</p>
          <p className="warn">{w.localOnly}</p>
        </>
      )}
      {keys}
    </main>
  );
}

// ---------- the TV's remote ----------
export type Armed = 'next' | 'previous' | undefined;
/** Three buttons, for a remote with arrows and for one that moves a pointer. They show after any key and go away again. */
export function Remote({ still, armed, onToggle, onStep }: { still: boolean; armed: Armed; onToggle: () => void; onStep: (s: 'next' | 'previous') => void }) {
  return (
    <div className="remote" role="group" aria-label={w.keysTitle}>
      {armed && <p role="status">{w.again[armed]}</p>}
      <div>
        <button className={armed === 'previous' ? 'on' : ''} onClick={() => onStep('previous')}>◀ {w.previousStep}</button>
        <button className={armed ? '' : 'on'} onClick={onToggle}>{still ? w.goOn : w.pause}</button>
        <button className={armed === 'next' ? 'on' : ''} onClick={() => onStep('next')}>{w.nextStep} ▶</button>
      </div>
    </div>
  );
}

// ---------- the exercise ----------
/** The demo video, else the picture, else the drawing. A file that can't be played falls back by itself. */
function Demo({ ex, still }: { ex: TvExercise; still: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const video = ex.media.kind === 'video' ? own(ex.media.video) : undefined;
  const picture = ex.media.kind !== 'drawing' ? own(ex.media.picture) : undefined;
  const fail = (u: string) => setFailed((f) => [...f, u]);
  const el = useRef<HTMLVideoElement>(null);
  const showVideo = video && !failed.includes(video);
  useEffect(() => {
    if (!showVideo || !el.current) return;
    if (still) el.current.pause();
    else void el.current.play()?.catch(() => undefined);
  }, [still, showVideo, video]);
  if (showVideo) return <video ref={el} key={video} src={video} muted loop playsInline autoPlay={!still} onError={() => fail(video)} />;
  if (picture && !failed.includes(picture)) return <img src={picture} alt="" onError={() => fail(picture)} />;
  return <RigFigure rig={ex.media.rig} label={ex.name} playing={!still} className="rig" />;
}

function Thumb({ src }: { src?: string }) {
  const [bad, setBad] = useState(false);
  const url = own(src);
  return url && !bad ? <img className="thumb" src={url} alt="" onError={() => setBad(true)} /> : null;
}

const Facts = ({ ex, target = true }: { ex: TvExercise; target?: boolean }) => {
  const set = ex.set && (ex.set.minute ? w.minute : w.set)(ex.set.n, ex.set.of);
  const list = [set, ex.side && (ex.side === 'left' ? w.left : w.right), target ? ex.target : undefined].filter(Boolean);
  return list.length ? <p className="facts">{list.join(' · ')}</p> : null;
};

const Steps = ({ ex, n = 3 }: { ex: TvExercise; n?: number }) => (ex.steps.length ? <ol className="steps">{ex.steps.slice(0, n).map((s) => <li key={s}>{s}</li>)}</ol> : null);

// ---------- layouts ----------
const COLORS: Record<string, string> = { work: 'var(--color-accent)', getReady: 'var(--color-ready)', sideSwitch: 'var(--color-ready)' };

function Progress({ scene, now, children }: { scene: TvScene; now?: number; children?: ReactNode }) {
  const p = planNow(scene, now ?? scene.timer?.startedAt ?? 0);
  return (
    <footer>
      <div className="line">
        <span>{scene.exercise && w.exercise(scene.exercise.n, scene.exercise.of)}{scene.done ? ` · ${w.finished(scene.done.exercises)}` : ''}</span>
        {children}
        <span>{w.remaining(Math.round(p.left / 60000))}</span>
      </div>
      <div className="bar" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.done * 100)}><div style={{ width: `${p.done * 100}%` }} /></div>
    </footer>
  );
}

export function Workout({ scene, now }: { scene: TvScene; now?: number }) {
  const { ex, display, kind = 'work', held, paused, timer, amrap } = scene;
  const left = now === undefined ? undefined : leftMs(timer, now);
  const work = kind === 'work' || kind === 'sideSwitch';
  /** The countdown after the last exercise: a rest with nothing after it. */
  const closing = kind === 'rest' && !ex && !amrap && !scene.upcoming?.length;
  const label = held ? w.held : paused ? w.paused : closing ? w.closing : w.kinds[kind];
  const still = !!paused && !held;
  const next = scene.upcoming?.[0];
  // Repetitions are the thing to read, so they take the place of the countdown.
  const big = scene.reps !== undefined ? <p className="big">{scene.reps}<small>{w.reps}</small></p>
    : display.timer && timer?.endsAt !== undefined && !held ? <p className="big" role="timer">{left === undefined ? '–' : clock(left)}</p> : null;
  return (
    <main className={`run ${work ? 'work' : 'rest'} demo-${display.demo}`} style={{ '--phase': held ? 'var(--color-done)' : COLORS[kind] ?? 'var(--color-rest)' } as CSSProperties}>
      <header><strong>{label}</strong><span>{display.remote && <small>{paused || held ? w.hint.stopped : w.hint.run}</small>}{scene.title}</span></header>
      {work ? (
        <section className="cols">
          {amrap ? <ol className="amrap">{amrap.list.map((x, i) => <li key={i}>{x}</li>)}</ol> : <div className="demo">{ex && <Demo key={ex.id} ex={ex} still={still} />}</div>}
          <div className="side">
            {ex && <>{ex.muscles.length > 0 && <p className="muscles">{ex.muscles.join(' · ')}</p>}<h1>{ex.name}</h1><Facts ex={ex} target={scene.reps === undefined} /></>}
            {amrap && <p className="facts">{w.rounds(amrap.rounds)}</p>}
            {big}
            {scene.reps !== undefined && display.timer && now !== undefined && <p className="spent">{clock(Math.max(1, spentMs(timer, now)))}{spentMs(timer, now) <= 60000 ? ' s' : ''}</p>}
            {display.steps && ex && <Steps ex={ex} />}
          </div>
        </section>
      ) : (
        <section className="cols">
          <div className="count">
            {big}
            {held ? <p className="tip">{w.heldBody}</p> : display.steps && !closing && kind !== 'getReady' && <p className="tip">{w.recovery}</p>}
            {scene.upcoming && scene.upcoming.length > 0 && (
              <div className="then"><h2>{w.then}</h2><ul>{scene.upcoming.map((u, i) => <li key={i}><Thumb key={u.picture} src={u.picture} /><span><b>{u.name}</b>{u.detail && <small>{u.detail}</small>}</span></li>)}</ul></div>
            )}
          </div>
          <div className="preview">
            {closing ? <h1>{w.closingText}</h1> : <h2>{scene.first ? w.first : w.next}</h2>}
            {amrap ? <ol className="amrap">{amrap.list.map((x, i) => <li key={i}>{x}</li>)}</ol> : ex && <><div className="demo"><Demo key={ex.id} ex={ex} still={still} /></div><h1>{ex.name}</h1><Facts ex={ex} />{display.steps && kind === 'getReady' && <Steps ex={ex} n={2} />}</>}
          </div>
        </section>
      )}
      {(display.progress || (work && next)) && (display.progress
        ? <Progress scene={scene} now={now}>{work && next && <span className="up">{w.next}: <b>{next.name}</b></span>}</Progress>
        : <footer><div className="line"><span className="up">{w.next}: <b>{next!.name}</b></span></div></footer>)}
    </main>
  );
}

export function Ready({ scene }: { scene: TvScene }) {
  const { ex } = scene;
  return (
    <main className="run rest demo-medium" style={{ '--phase': 'var(--color-ready)' } as CSSProperties}>
      <header><strong>{w.connectedTitle}</strong><span>{w.brand}</span></header>
      <section className="cols">
        <div className="count hello"><h1>{scene.title}</h1>{scene.minutes !== undefined && scene.exercise && <p className="facts">{w.about(scene.minutes, scene.exercise.of)}</p>}<p className="tip">{w.readyBody}</p></div>
        <div className="preview">{ex && <><h2>{w.first}</h2><div className="demo"><Demo key={ex.id} ex={ex} still={false} /></div><h1>{ex.name}</h1><Facts ex={ex} /></>}</div>
      </section>
    </main>
  );
}

export function Finished({ scene }: { scene: TvScene }) {
  const min = Math.floor((scene.activeMs ?? 0) / 60000);
  const sec = String(Math.floor((scene.activeMs ?? 0) / 1000) % 60).padStart(2, '0');
  const d = scene.done;
  return (
    <main className="pair finished">
      <p className="brand">{scene.title}</p>
      <h1>{scene.complete ? w.complete : w.ended}</h1>
      <dl>
        <div><dt>{w.time}</dt><dd>{min}:{sec}</dd></div>
        {d && <div><dt>{w.exercises}</dt><dd>{d.exercises}/{d.of}</dd></div>}
        {d && <div><dt>{w.sets}</dt><dd>{d.sets}/{d.setsOf}</dd></div>}
      </dl>
      <p className="lead">{w.save}</p>
    </main>
  );
}

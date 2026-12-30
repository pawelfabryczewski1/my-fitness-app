import { useEffect, useMemo, useRef, useState } from 'react';
import { audioStatus, sounds, unlockAudio } from '../cues/audio';
import { useWakeLock } from '../cues/useWakeLock';
import { cleanCode, isCode, leftMs, newCode } from '../domain/tv/protocol';
import { tvScreenEn as w } from '../i18n/tvScreen.en';
import { createReceiver, type TvState } from '../tv/link/receiver';
import { appRooms, overNetwork } from '../tv/link/transport';
import { Finished, Pairing, Ready, Remote, Workout } from './screens';
import { useRemote } from './useRemote';

const KEY = 'tv-code';
const random = (n: number) => crypto.getRandomValues(new Uint32Array(n));
const soundOn = () => audioStatus().context === 'running';

/** The code stays the same on this TV, so the phone finds it again next time. */
function firstCode(): string {
  const given = cleanCode(new URLSearchParams(location.search).get('code') ?? '');
  try {
    const kept = localStorage.getItem(KEY);
    const code = isCode(given) ? given : isCode(kept) ? kept : newCode(random);
    localStorage.setItem(KEY, code);
    return code;
  } catch {
    return isCode(given) ? given : newCode(random);
  }
}

export function TvApp() {
  const [code, setCode] = useState(firstCode);
  const [state, setState] = useState<TvState>({ status: 'waiting', online: false });
  const [audible, setAudible] = useState(false);
  /** Joining takes a moment: only a lasting problem is worth a warning. */
  const [offline, setOffline] = useState(false);
  const [, redraw] = useState(0);
  const link = useRef<ReturnType<typeof createReceiver>>(undefined);
  const id = useMemo(() => random(1)[0].toString(36), []);

  useEffect(() => {
    const r = createReceiver(appRooms, code, id, setState, soundOn);
    link.current = r;
    const leave = () => r.leave();
    const wake = () => { if (document.visibilityState === 'visible') r.wake(); };
    window.addEventListener('pagehide', leave);
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
      r.close();
    };
  }, [code, id]);

  // A key on the remote or a click: browsers allow sound and full screen only then.
  useEffect(() => {
    const press = () => {
      unlockAudio();
      setTimeout(() => { setAudible(soundOn()); link.current?.refresh(); }, 200);
    };
    window.addEventListener('keydown', press);
    window.addEventListener('click', press);
    return () => { window.removeEventListener('keydown', press); window.removeEventListener('click', press); };
  }, []);

  const { scene, status } = state;
  useEffect(() => {
    const id = setTimeout(() => setOffline(!state.online && overNetwork), state.online ? 0 : 6000);
    return () => clearTimeout(id);
  }, [state.online, code]);
  const running = scene?.mode === 'run';
  useWakeLock(status !== 'waiting');

  // Not while the phone is away: a button that does nothing is worse than none.
  const canAsk = running && status === 'on' && !!scene?.display.remote;
  const needsSound = status === 'on' && !!scene?.sound && !audible;
  const remote = useRemote({ scene, active: canAsk, soundFirst: needsSound, ask: (what) => link.current?.ask(what) });

  const now = link.current?.phoneNow();
  // Draws often enough for the seconds to change on time; what is drawn always comes from the phone's clock.
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => redraw((n) => n + 1), 100);
    return () => clearInterval(iv);
  }, [running]);

  useBeeps(state, now);

  let body;
  if (status === 'outdated') body = <Pairing title={w.outdated} />;
  else if (!scene || scene.mode === 'idle') {
    body = scene && status !== 'waiting' ? <Pairing title={w.connectedTitle} text={w.connectedBody} />
      : <Pairing title={w.pairTitle} code={code} online={!offline} onNewCode={() => { const c = newCode(random); try { localStorage.setItem(KEY, c); } catch { /* not kept */ } setState({ status: 'waiting', online: false }); setCode(c); }} />;
  } else if (scene.mode === 'ready') body = <Ready scene={scene} />;
  else if (scene.mode === 'finished') body = <Finished scene={scene} />;
  // Before the first answer the phone's time is unknown, so no countdown is guessed.
  else body = <Workout scene={scene} now={now} />;

  return (
    <div className="tv">
      {body}
      {status === 'lost' && running && <p className="notice" role="status">{w.lost}</p>}
      {canAsk && remote.shown && <Remote still={!!scene.paused || !!scene.held} armed={remote.armed} onToggle={remote.toggle} onStep={remote.step} />}
      {canAsk && remote.silent && <p className="notice" role="status">{w.noAnswer}</p>}
      {needsSound && !remote.silent && <p className="notice quiet">{w.soundHint}</p>}
    </div>
  );
}

/** The beeps on the TV, from the same clock as the numbers it shows. */
function useBeeps({ scene, status }: TvState, now: number | undefined) {
  const last = useRef('');
  const before = useRef<string>(undefined);
  const phase = scene?.mode === 'run' ? `${scene.kind}:${scene.plan?.before}:${scene.ex?.id}` : scene?.mode;
  useEffect(() => {
    const was = before.current;
    before.current = phase;
    if (!scene?.sound || was === undefined || was === phase) return;
    if (scene.mode === 'finished') sounds.finish();
    else if (scene.mode !== 'run') return;
    else if (scene.kind === 'work') sounds.go();
    else if (scene.kind === 'sideSwitch') sounds.switchSides();
    else if (!scene.first) sounds.rest();
  }, [phase, scene]);

  const left = scene?.mode === 'run' && status === 'on' && !scene.paused && now !== undefined ? leftMs(scene.timer, now) : undefined;
  const sec = left ? Math.ceil(left / 1000) : 0;
  useEffect(() => {
    const key = `${phase}:${sec}`;
    if (!scene || sec < 1 || sec > scene.beeps || last.current === key) return;
    last.current = key;
    sounds.countdown();
  }, [sec, phase, scene]);
}

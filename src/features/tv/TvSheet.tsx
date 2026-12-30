import { useState, type ReactNode } from 'react';
import { settingsRepo } from '../../data/repositories';
import { isPc } from '../../app/pc';
import { t } from '../../i18n/en';
import { canAirPlay, isAppleDevice, tvPlayer, useTv } from '../../tv/airplay';
import { Sheet } from '../../ui/Sheet';
import { useTvLink } from '../../tv/link/phone';
import { ShareViaAirPlay } from './ShareViaAirPlay';
import { TvScreenSheet } from './TvScreenSheet';

function Way({ title, body, note, action, onClick, strong }: { title: string; body: string; note?: string; action: string; onClick?: () => void; strong?: boolean }) {
  return (
    <section className="mb-3 rounded-2xl bg-surface-2 p-4">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 text-muted">{body}</p>
      {note && <p className="mt-2 font-semibold text-ready">{note}</p>}
      {onClick && <button onClick={onClick} className={`mt-3 min-h-12 w-full rounded-xl px-4 font-bold ${strong ? 'bg-accent text-on-accent' : 'border border-line bg-surface'}`}>{action}</button>}
    </section>
  );
}

/** The ways to a TV, the state of the connection, and what to do when no TV is found. */
export function TvSheet({ workout, inWorkout, firstTime, onClose }: { workout: boolean; inWorkout: boolean; firstTime: boolean; onClose: () => void }) {
  const { status, found, canStream, bigScreen, tried } = useTv();
  const link = useTvLink((s) => s.status);
  const linked = link === 'on' || link === 'lost';
  const [guide, setGuide] = useState(false);
  // Nothing to choose: go straight to the one that is in use, or the only one there is.
  const [screen, setScreen] = useState(workout && (linked || isPc() || !isAppleDevice()));
  const on = status === 'on';
  const keep = (way: 'stream' | 'mirror' | 'screen') => void settingsRepo.update({ tv: { introSeen: true, way } });
  const pick = () => { if (tvPlayer.pick()) { keep('stream'); onClose(); } };
  const big = () => { useTv.setState({ bigScreen: !bigScreen }); onClose(); };

  if (screen) return <TvScreenSheet onClose={onClose} onOther={isPc() && isAppleDevice() ? () => setScreen(false) : undefined} />;
  if (guide) return <ShareViaAirPlay onClose={onClose} />;
  const problem = !canAirPlay() ? t.tv.noAirPlay : !canStream ? t.tv.noVideo : found === 'no' ? t.tv.none : undefined;
  const hint = !problem && tried ? t.tv.soundOnly : undefined;
  let stream: ReactNode;
  if (on) stream = <Way title={t.tv.onTitle} body={canStream ? t.tv.onBody : t.tv.onCard} action={t.tv.change} onClick={pick} strong />;
  else stream = <Way title={t.tv.streamTitle} body={t.tv.streamBody} note={problem ?? hint} action={found === 'no' ? t.tv.lookAgain : t.tv.streamAction}
    onClick={canAirPlay() && canStream ? pick : undefined} strong={!problem} />;
  return (
    <Sheet title={t.tv.title} onClose={onClose}>
      {firstTime && !on && <p className="-mt-1 mb-3 text-muted">{t.tv.intro}</p>}
      {workout && !on && <Way title={t.tvLink.title} body={t.tvLink.way} action={t.tvLink.wayAction} onClick={() => { keep('screen'); setScreen(true); }} strong />}
      {stream}
      {!on && <Way title={t.tv.mirrorTitle} body={t.tv.mirrorBody} action={t.tv.mirrorAction} onClick={() => { keep('mirror'); setGuide(true); }} strong={!!problem} />}
      {inWorkout && !on && <Way title={bigScreen ? t.tv.bigOff : t.tv.bigOn} body={t.tv.bigHelp} action={bigScreen ? t.tv.bigOff : t.tv.bigOpen} onClick={big} />}
      <button onClick={onClose} className="mb-3 min-h-12 w-full rounded-xl font-semibold text-accent">{t.tv.close}</button>
    </Sheet>
  );
}

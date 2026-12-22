import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSettings } from '../../data/hooks';
import { settingsRepo } from '../../data/repositories';
import { t } from '../../i18n/en';
import { canAirPlay, isAppleDevice, tvPlayer, useTv } from '../../tv/airplay';
import { Icon } from '../../ui/Icon';
import { TvSheet } from './TvSheet';

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * The first tap explains the two ways to use a TV. After that, someone who sends videos gets
 * iPhone's own list of TVs straight away. Hidden where AirPlay doesn't exist.
 */
export function AirPlayButton({ inWorkout = false }: { inWorkout?: boolean }) {
  const [open, setOpen] = useState(false);
  const { status, found, canStream } = useTv();
  const tv = useSettings()?.tv;
  useEffect(() => (canAirPlay() ? tvPlayer.watch() : undefined), []);
  if (!isAppleDevice()) return null;
  const on = status === 'on';
  const tap = () => {
    if (!on && tv?.way === 'stream' && canStream && found !== 'no' && tvPlayer.pick()) return;
    setOpen(true);
    if (!tv?.introSeen) void settingsRepo.update({ tv: { ...tv, introSeen: true } });
  };
  return (
    <>
      <button type="button" onClick={(e) => { stop(e); tap(); }} onPointerDown={stop} aria-label={on ? t.tv.buttonOn : t.tv.button}
        className={`flex size-12 shrink-0 items-center justify-center rounded-full ${on ? 'bg-accent text-on-accent' : ''}`}>
        <Icon name="airplay" />
      </button>
      {/* In the body: a blurred header would otherwise trap the sheet. Taps in it must not reach the page behind. */}
      {open && createPortal(
        <div onClick={stop} onPointerDown={stop} onPointerMove={stop} onPointerUp={stop}><TvSheet inWorkout={inWorkout} firstTime={!tv?.way} onClose={() => setOpen(false)} /></div>, document.body)}
    </>
  );
}

/** "On TV" beside the workout's progress for as long as the TV is connected. */
export function TvOn() {
  return useTv((s) => s.status) === 'on' ? <span className="shrink-0 font-semibold text-accent">{t.tv.on}</span> : null;
}

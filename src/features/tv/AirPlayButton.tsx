import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSettings } from '../../data/hooks';
import { settingsRepo } from '../../data/repositories';
import { t } from '../../i18n/en';
import { canAirPlay, isAppleDevice, tvPlayer, useTv } from '../../tv/airplay';
import { Icon } from '../../ui/Icon';
import { useTvLink } from '../../tv/link/phone';
import { TvSheet } from './TvSheet';

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * The first tap explains the two ways to use a TV. After that, someone who sends videos gets
 * iPhone's own list of TVs straight away. Without AirPlay it is there only for a workout, which can
 * use the separate TV screen on any device.
 */
export function AirPlayButton({ inWorkout = false, workout = inWorkout }: { inWorkout?: boolean; workout?: boolean }) {
  const [open, setOpen] = useState(false);
  const { status, found, canStream, tried } = useTv();
  const tv = useSettings()?.tv;
  useEffect(() => (canAirPlay() ? tvPlayer.watch() : undefined), []);
  const screen = useTvLink((s) => s.status === 'on');
  if (!isAppleDevice() && !workout) return null;
  const on = status === 'on' || screen;
  const tap = () => {
    // After a try that brought no video, the sheet with its hint comes first.
    if (!on && !tried && tv?.way === 'stream' && canStream && found !== 'no' && tvPlayer.pick()) return;
    setOpen(true);
    if (!tv?.introSeen) void settingsRepo.update({ tv: { ...tv, introSeen: true } });
  };
  return (
    <>
      <button aria-pressed={!!on} type="button" onClick={(e) => { stop(e); tap(); }} onPointerDown={stop} aria-label={on ? t.tv.buttonOn : isAppleDevice() ? t.tv.button : t.tv.buttonPlain}
        className={`flex size-12 shrink-0 items-center justify-center rounded-full ${on ? 'bg-accent text-on-accent' : ''}`}>
        <Icon name="airplay" />
      </button>
      {/* In the body: a blurred header would otherwise trap the sheet. Taps in it must not reach the page behind. */}
      {open && createPortal(
        <div onClick={stop} onPointerDown={stop} onPointerMove={stop} onPointerUp={stop}><TvSheet workout={workout} inWorkout={inWorkout} firstTime={!tv?.way} onClose={() => setOpen(false)} /></div>, document.body)}
    </>
  );
}

/** "On TV" beside the workout's progress for as long as the TV is connected. */
export function TvOn() {
  const video = useTv((s) => s.status === 'on');
  const screen = useTvLink((s) => s.status === 'on');
  return video || screen ? <span className="shrink-0 font-semibold text-accent">{t.tv.on}</span> : null;
}

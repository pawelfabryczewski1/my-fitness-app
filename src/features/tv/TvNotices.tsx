import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { useTv } from '../../tv/airplay';
import { useTvLink } from '../../tv/link/phone';

/** Mounted once in App: says when a TV connects, and when it goes away by itself. */
export function TvNotices() {
  const status = useTv((s) => s.status);
  const show = useToast((s) => s.show);
  const link = useTvLink((s) => s.status);
  const inWorkout = useLocation().pathname.endsWith('/play');
  const where = useRef(inWorkout);
  useEffect(() => { where.current = inWorkout; }, [inWorkout]);
  useEffect(() => {
    if (status === 'on') show(t.tv.connected);
    if (status === 'lost') show(where.current ? t.tv.lost : t.tv.lostOutside);
  }, [status, show]);
  useEffect(() => {
    // Connecting is asked for and shown in the header; a message would cover the remote's buttons.
    if (link === 'lost') show(t.tvLink.lostShort);
  }, [link, show]);
  return null;
}

import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePermissions } from '../../access/session';
import { isUnread, visibleUpdates } from '../../domain/guides/updates';
import type { AppAnnouncement } from './releases';
import { env, guidesFor, updateContext } from './content';
import type { AppGuide } from './guides';
import { startGuide } from './start';
import { useGuides, type Source } from './store';

export function useStartGuide() {
  const navigate = useNavigate();
  const path = useLocation().pathname;
  return (guide: AppGuide, source: Source, o?: { switching?: boolean }) => startGuide(guide, source, navigate, path, o);
}

export function useMyGuides(): AppGuide[] {
  const perms = usePermissions();
  return useMemo(() => guidesFor((p) => perms.has(p)), [perms]);
}

/** Release notes this person can see, and which of them are unread. */
export function useUpdates() {
  const perms = usePermissions();
  const memory = useGuides((s) => s.updates);
  const badges = useGuides((s) => s.prefs.badges);
  return useMemo(() => {
    const c = updateContext((p) => perms.has(p));
    const list = visibleUpdates(env.content.announcements, c) as AppAnnouncement[];
    const unread = list.filter((n) => isUnread(n, memory, c));
    /** What the dots and counts may show: nothing when badges are off. */
    return { list, unread, marked: badges ? unread.length : 0, releases: env.content.releases };
  }, [perms, memory, badges]);
}

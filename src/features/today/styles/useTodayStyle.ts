import { useEffect } from 'react';
import { useSettings } from '../../../data/hooks';
import { todayStyleOf } from '../../../domain/today/today';
import type { TodayStyle } from '../../../domain/types';

const KEY = 'today-style';

/** The chosen style. Remembered outside the database too, so the first frame already has the right one. */
export function useTodayStyle(): TodayStyle {
  const settings = useSettings();
  const style = settings && todayStyleOf(settings.todayStyle);
  useEffect(() => {
    if (style) try { localStorage.setItem(KEY, style); } catch { /* private mode */ }
  }, [style]);
  if (style) return style;
  try { return todayStyleOf(localStorage.getItem(KEY)); } catch { return 'standard'; }
}

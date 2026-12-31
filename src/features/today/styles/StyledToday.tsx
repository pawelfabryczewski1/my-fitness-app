import { equipmentFor } from '../../../domain/exercise/equipment';
import { useEffect, useMemo } from 'react';
import { useEquipment } from '../../../data/hooks';
import type { TodayStyle } from '../../../domain/types';
import { Loading } from '../../../ui/Loading';
import type { CalendarData } from '../../calendar/calendarUI';
import { useCalendarData } from '../../calendar/calendarUI';
import { todayQuest } from '../../challenges/TodayQuest';
import { useQuests } from '../../challenges/useQuests';
import { RunBar } from '../../running/RunCard';
import { useUnsaved } from '../../player/useUnsaved';
import { Cover } from './Cover';
import { Deck } from './Deck';
import { FIGURES } from './figures';
import { Heartbeat } from './Heartbeat';
import { Poster } from './Poster';
import { todayView } from './view';

type Styled = Exclude<TodayStyle, 'standard'>;
const PAGES = { cover: Cover, poster: Poster, heartbeat: Heartbeat, deck: Deck };

/** Today in one of the picture styles; the same data as the Standard page. */
export function StyledToday({ style }: { style: Styled }) {
  const data = useCalendarData();
  const equipment = useEquipment();
  useEffect(() => {
    if (style === 'heartbeat') return;
    // Fetches the other people as well, so tomorrow's page is complete without a connection.
    const timer = window.setTimeout(() => { for (const f of Object.values(FIGURES)) new Image().src = f.src; }, 2500);
    return () => window.clearTimeout(timer);
  }, [style]);
  const available = useMemo(() => equipmentFor(equipment ?? [], data?.settings), [equipment, data?.settings]);
  return data && equipment ? <Page style={style} data={data} available={available} /> : <Loading />;
}

function Page({ style, data, available }: { style: Styled; data: CalendarData; available: Set<string> }) {
  const { unsaved, drop } = useUnsaved(data);
  const quests = useQuests(data);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `unsaved` is a new object each time; its parts say when it changed
  const v = useMemo(() => todayView(data, unsaved, available, todayQuest(quests)), [data, available, quests, unsaved?.to, unsaved?.finished]);
  const Style = PAGES[style];
  return <div className="flex h-full flex-col"><div className="min-h-0 flex-1"><Style v={v} onDrop={drop} /></div><RunBar /></div>;
}

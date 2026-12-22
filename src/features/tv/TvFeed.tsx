import { useEffect, useRef } from 'react';
import { useExerciseVisuals } from '../../data/exerciseMedia';
import { streamUrl, tvPlayer } from '../../tv/airplay';

/** Invisible: tells the TV which exercise is on screen and whether it is playing. */
export function TvFeed({ exerciseId, playing }: { exerciseId: string | undefined; playing: boolean }) {
  const visuals = useExerciseVisuals(exerciseId);
  const url = visuals ? streamUrl(visuals, location.href) : undefined;
  const feed = useRef<ReturnType<typeof tvPlayer.show>>(undefined);
  useEffect(() => {
    // Still loading: the TV keeps the picture it has.
    if (url === undefined) return;
    if (feed.current) feed.current.update({ url, playing });
    else feed.current = tvPlayer.show({ url, playing });
  }, [url, playing]);
  useEffect(() => () => { feed.current?.remove(); feed.current = undefined; }, []);
  return null;
}

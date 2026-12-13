import { createContext, useContext, useMemo } from 'react';
import { lastPerformanceMap, type LastPerformance } from '../domain/history/stats';
import { useSessions } from './hooks';

export function useLastPerformanceMap(): Map<string, LastPerformance> {
  const sessions = useSessions();
  return useMemo(() => lastPerformanceMap(sessions ?? []), [sessions]);
}

export const LastPerformanceContext = createContext<Map<string, LastPerformance>>(new Map());
export const useLastPerformance = (exerciseId: string | undefined) => {
  const map = useContext(LastPerformanceContext);
  return exerciseId ? map.get(exerciseId) : undefined;
};

import type { TodayStyle } from '../types';

export const TODAY_STYLES: TodayStyle[] = ['standard', 'cover', 'poster', 'heartbeat', 'deck'];
/** The style to draw; anything unknown (an older or newer backup) is Standard. */
export const todayStyleOf = (s: unknown): TodayStyle => TODAY_STYLES.find((x) => x === s) ?? 'standard';

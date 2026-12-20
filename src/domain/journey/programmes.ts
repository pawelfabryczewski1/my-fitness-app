import type { Journey } from '../types';
import type { Programme } from './programme';
import { GOAL_KICK_PROGRAMME } from '../templates/goalKick';

/** Levelled programmes by key (Journey.programmeKey). */
export const PROGRAMMES: Record<string, Programme> = { [GOAL_KICK_PROGRAMME.key]: GOAL_KICK_PROGRAMME };
export const programmeOf = (j: Pick<Journey, 'programmeKey'> | undefined): Programme | undefined => (j?.programmeKey ? PROGRAMMES[j.programmeKey] : undefined);

// What guides may refer to: areas, screens and controls. Content can only name what is registered here.
import { TAB_PERMISSION, type Permission } from '../../access/permissions';
import { db } from '../../data/db';
import { definitions } from '../../data/guidedRepo';
import { READY_MADE } from '../../domain/quests/readyMade';
import type { Area } from '../../domain/guides/types';
import { t } from '../../i18n/en';
import type { TargetKey } from '../../i18n/guides.en';

export type AreaKey = keyof typeof t.guides.areas;

interface Screen {
  /** One fixed address. Screens about one thing (a workout, a challenge) have none and are reached by opening it. */
  path?: string;
  match: RegExp;
  /** Is the thing at this address still there? Asked before going back to it. */
  exists?: (id: string) => Promise<boolean>;
}
const fixed = (path: string): Screen => ({ path, match: new RegExp(`^${path}/?$`) });
const alive = async (row: Promise<{ deletedAt?: number } | undefined>) => { const r = await row; return !!r && !r.deletedAt; };

export const SCREENS = {
  today: fixed('/today'),
  workouts: fixed('/workouts'),
  workout: { match: /^\/circuits\/([^/]+)\/?$/, exists: (id) => alive(db.circuits.get(id)) },
  library: fixed('/library'),
  exercise: { match: /^\/library\/(?!new\/?$)([^/]+)\/?$/, exists: (id) => alive(db.exercises.get(id)) },
  muscles: fixed('/muscles'),
  journeys: fixed('/journeys'),
  journey: { match: /^\/journeys\/(?!new\/?$)(?:guided\/)?([^/]+)\/?$/, exists: async (id) => (await alive(db.journeys.get(id))) || (await definitions()).some((d) => d.id === id && d.publication === 'published') },
  challenges: fixed('/challenges'),
  challenge: { match: /^\/challenges\/(?!new\/?$)([^/]+)\/?$/, exists: async (id) => READY_MADE.some((d) => d.id === id) || (await alive(db.quests.get(id))) || (await alive(db.questDefs.get(id))) },
  calendar: fixed('/calendar'),
  history: fixed('/history'),
  session: { match: /^\/history\/([^/]+)\/?$/, exists: (id) => alive(db.sessions.get(id)) },
  stats: fixed('/stats'),
  balance: fixed('/balance'),
  coach: fixed('/coach'),
  guides: fixed('/settings/guides'),
} satisfies Record<string, Screen>;
export type ScreenKey = keyof typeof SCREENS;
export const screen = (key: string): Screen => (SCREENS as Record<string, Screen>)[key];
export const onScreen = (key: string, path: string) => screen(key).match.test(path);
export const idOn = (key: string, path: string) => screen(key).match.exec(path)?.[1];

const area = (key: AreaKey, route: ScreenKey, suggest = true): Area<AreaKey, ScreenKey> => ({ key, route, suggest, needs: TAB_PERMISSION[(SCREENS[route] as Screen).path ?? ''] ?? null });
/** In the order of the tabs. Challenges and quests share a screen, but are two things to learn. */
export const AREAS = [
  area('today', 'today'), area('workouts', 'workouts'), area('library', 'library'), area('muscles', 'muscles'),
  area('journeys', 'journeys'), area('challenges', 'challenges'), area('quests', 'challenges'), area('calendar', 'calendar'), area('history', 'history'),
  area('stats', 'stats'), area('balance', 'balance'), area('coach', 'coach'), area('settings', 'guides', false),
];
export const areaName = (key: string) => t.guides.areas[key as AreaKey] ?? key;
export const mayOpen = (key: string, can: (p: Permission) => boolean) => { const a = AREAS.find((x) => x.key === key); return !!a && (!a.needs || can(a.needs)); };
export const areasOn = (path: string) => AREAS.filter((a) => a.suggest && onScreen(a.route, path)).map((a) => a.key as string);

/** Controls a guide may point at. The names are what a screen reader hears. */
export const TARGETS = t.guides.targets;
/**
 * The only controls a tour may press, or let you press while it is open. Each just opens a view: none of them saves,
 * joins, starts or claims anything. Think twice before adding one.
 */
export const SAFE: ReadonlySet<TargetKey> = new Set<TargetKey>([
  'workouts.item', 'workouts.show-all', 'exercise.info', 'library.item', 'journeys.offer', 'journeys.item', 'history.item', 'coach.tab-plan',
  'quests.tab-active', 'quests.tab-available', 'quests.tab-completed', 'quests.challenge-offer', 'quests.challenge-mine', 'quests.quest-offer', 'quests.quest-mine',
]);

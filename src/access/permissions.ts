// Client side of role-based access: which permission each screen and action needs, and the same
// assignment rules the database enforces (so the UI only offers what will be allowed).
// The database is the authority; this file only decides what to show.
import { PERMISSIONS, type Permission } from '../../supabase/functions/_shared/access.ts';

export { PERMISSIONS, type Permission };
export type { AccountStatus, PasswordRule } from '../../supabase/functions/_shared/access.ts';
export { passwordProblems, isEmail } from '../../supabase/functions/_shared/access.ts';

export interface Role { id: string; name: string; description: string; rank: number; is_system: boolean }

/** Permissions that make a role administrative (never given by self-registration or as default). */
export const ADMIN_PERMISSIONS: Permission[] = ['users.view', 'users.create', 'users.edit', 'users.delete', 'users.change_role', 'users.suspend',
  'system.settings', 'system.security', 'system.roles', 'system.permissions', 'system.audit'];

/** Built-in roles' default permissions (mirror of the migration; used for the local app and tests). */
export const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  super_admin: [...PERMISSIONS],
  admin: ['users.view', 'users.create', 'users.edit', 'users.delete', 'users.change_role', 'users.suspend',
    'exercises.view', 'exercises.create', 'exercises.edit', 'exercises.delete', 'exercises.upload_media',
    'workouts.view', 'workouts.create', 'workouts.edit', 'workouts.delete',
    'journeys.view', 'journeys.create', 'journeys.edit', 'journeys.publish', 'journeys.delete',
    'media.upload_images', 'media.upload_videos', 'media.replace', 'media.delete',
    'training.personal', 'reports.user_analytics', 'reports.training', 'system.audit'],
  coach: ['exercises.view', 'exercises.create', 'exercises.edit', 'exercises.upload_media',
    'workouts.view', 'workouts.create', 'workouts.edit', 'workouts.delete',
    'journeys.view', 'journeys.create', 'journeys.edit', 'journeys.publish',
    'media.upload_images', 'media.upload_videos', 'media.replace', 'training.personal'],
  user: ['exercises.view', 'workouts.view', 'journeys.view', 'training.personal'],
  viewer: ['exercises.view', 'workouts.view', 'journeys.view'],
};

/**
 * Without accounts (no server configured) the phone's owner can do everything they could before:
 * train and keep their own data, and with Admin mode on, edit built-in content on this device.
 */
export function localPermissions(adminMode: boolean): Set<Permission> {
  const p = new Set<Permission>(DEFAULT_ROLE_PERMISSIONS.user);
  if (adminMode) for (const k of DEFAULT_ROLE_PERMISSIONS.coach) p.add(k);
  return p;
}

/** Main screens (first = home) and the permission each needs. Settings is always shown (it holds the account). */
export const TAB_PERMISSION: Record<string, Permission | null> = {
  '/today': 'training.personal',
  '/workouts': 'workouts.view',
  '/calendar': 'training.personal',
  '/journeys': 'journeys.view',
  '/challenges': 'training.personal',
  '/coach': 'training.personal',
  '/library': 'exercises.view',
  '/muscles': 'exercises.view',
  '/history': 'training.personal',
  '/stats': 'training.personal',
  '/balance': 'training.personal',
  '/settings': null,
};

/** Route patterns that need a permission (checked in order; the first match wins). */
export const ROUTE_PERMISSIONS: [RegExp, Permission | Permission[]][] = [
  [/^\/admin\/media/, ['exercises.upload_media', 'media.upload_images', 'media.upload_videos']],
  [/^\/admin\/explainers\//, 'exercises.edit'],
  [/^\/admin\/users\/[^/]+/, 'users.view'],
  [/^\/admin\/users/, 'users.view'],
  [/^\/admin\/invitations/, 'users.view'],
  [/^\/admin\/roles/, ['system.roles', 'users.change_role', 'users.view']],
  [/^\/admin\/audit/, 'system.audit'],
  [/^\/admin\/settings/, ['system.settings', 'system.security']],
  [/^\/admin\/journeys/, 'journeys.edit'],
  [/^\/circuits\/[^/]+\/play/, 'training.personal'],
  [/^\/circuits\//, 'workouts.view'],
  [/^\/journeys\/(new|[^/]+\/edit)/, 'training.personal'],
  [/^\/journeys/, 'journeys.view'],
  [/^\/challenges/, 'training.personal'],
  [/^\/library\/(new|[^/]+\/edit|[^/]+\/explainer)/, 'training.personal'],
  [/^\/(library|muscles)/, 'exercises.view'],
  [/^\/workouts/, 'workouts.view'],
  [/^\/(today|run|calendar|coach|history|stats|balance)/, 'training.personal'],
];

export function routeAllowed(path: string, can: (p: Permission) => boolean): boolean {
  for (const [re, need] of ROUTE_PERMISSIONS) {
    if (re.test(path)) return Array.isArray(need) ? need.some(can) : can(need);
  }
  return true;
}

/** The first main screen this user may open, for redirects. */
export function homePath(can: (p: Permission) => boolean): string {
  for (const [path, need] of Object.entries(TAB_PERMISSION)) if (!need || can(need)) return path === '/settings' ? '/settings' : path;
  return '/settings';
}

/** Administration sections and what opens each. */
export const ADMIN_SECTIONS: { path: string; need: Permission[] }[] = [
  { path: '/admin/users', need: ['users.view'] },
  { path: '/admin/roles', need: ['system.roles', 'users.change_role'] },
  { path: '/admin/invitations', need: ['users.view'] },
  { path: '/admin/audit', need: ['system.audit'] },
  { path: '/admin/settings', need: ['system.settings', 'system.security'] },
];
export const hasAdminAccess = (can: (p: Permission) => boolean) => ADMIN_SECTIONS.some((s) => s.need.some(can));

/** Same rule as the database's _can_assign: Super Admin any; others a lower rank and a subset of their own permissions. */
export function canAssignRole(myRole: Role, myPerms: Set<string>, role: Role, rolePerms: string[]): boolean {
  if (myRole.id === 'super_admin') return true;
  if (role.rank >= myRole.rank) return false;
  return rolePerms.every((p) => myPerms.has(p));
}

/** Same rule as the database's _can_manage: not yourself; lower rank unless you are Super Admin. */
export function canManageUser(me: { id: string; role: Role }, target: { id: string; role: Role }): boolean {
  if (me.id === target.id) return false;
  return me.role.id === 'super_admin' || target.role.rank < me.role.rank;
}

/** Permissions grouped by module, for the role editor. */
export function groupPermissions<T extends { key: string; module: string; sort: number }>(list: T[]): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const p of [...list].sort((a, b) => a.sort - b.sort)) m.set(p.module, [...(m.get(p.module) ?? []), p]);
  return [...m.entries()];
}

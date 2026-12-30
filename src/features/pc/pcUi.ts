import { create } from 'zustand';

/** Windows that any PC screen can open. */
export const pcUi = create<{ shortcuts: boolean }>()(() => ({ shortcuts: false }));

/** Before which exercise a drop lands: the first one whose middle is below the pointer. */
export const dropIndex = (middles: number[], y: number) => { const i = middles.findIndex((m) => y < m); return i < 0 ? middles.length : i; };

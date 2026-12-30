import { create } from 'zustand';

/** Windows that any PC screen can open. */
export const pcUi = create<{ shortcuts: boolean }>()(() => ({ shortcuts: false }));

import { createContext } from 'react';

/** On a PC, sections that fold away on a phone become a list with the chosen section beside it. */
export const PanesContext = createContext<{ active: string; show: (id: string) => void; host: HTMLElement | null } | null>(null);

import type { TargetKey } from '../i18n/guides.en';

/**
 * Names a control for guided tours: `<button {...tour('workout.start')}>`. The key says what the control is, never
 * where it stands or what it is called, so guides keep working when the layout or the words change.
 */
export const tour = (key: TargetKey) => ({ 'data-tour': key });
/** Highlights the whole card when the control itself is only the name on it. */
export const tourBox = { 'data-tour-box': '' };

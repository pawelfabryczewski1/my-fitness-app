// Runs before any screen is built (first import of main.tsx). A phone or tablet keeps every word as it is.
import { isPc } from '../app/pc';
import { t } from './en';
import { wordsForPc } from './pcWords';

if (isPc()) {
  wordsForPc(t);
  t.tvLink.audioPhone = 'Computer';
  t.settings.storageNotPersisted = t.pc.notPersisted;
}

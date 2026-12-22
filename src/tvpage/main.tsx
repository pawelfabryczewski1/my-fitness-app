import { createRoot } from 'react-dom/client';
import './tv.css';
import { TvApp } from './TvApp';

/** One rem is 1/54 of the picture's height, so 1080 lines give 20 px and every TV shows the same layout. */
function size() {
  const { innerWidth: w, innerHeight: h } = window;
  document.documentElement.style.fontSize = `${Math.max(9, w > h ? Math.min(h, (w * 9) / 16) / 54 : w / 36)}px`;
}
size();
window.addEventListener('resize', size);
createRoot(document.getElementById('root')!).render(<TvApp />);

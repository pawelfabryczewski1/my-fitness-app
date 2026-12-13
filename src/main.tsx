import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import { App } from './app/App';
import { db } from './data/db';
import { ensureSeeded } from './data/seed/seedDb';

registerSW({ immediate: true });

async function start() {
  await ensureSeeded(db);
  // Ask the browser to keep our data; installed iPhone home-screen apps are exempt from Safari's clean-up.
  navigator.storage?.persist?.().catch(() => undefined);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
start();

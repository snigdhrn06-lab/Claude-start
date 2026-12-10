import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/onest/index.css';
import '@fontsource-variable/geist-mono/index.css';
import '@fontsource/instrument-serif/400-italic.css';
import './styles/base.css';
import './ui/app.css';
import './lib/settings';
import { initMonitoring } from './lib/monitoring';
import { router } from './app/router';
import { Grain } from './components/Grain';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Grain />
  </StrictMode>,
);

initMonitoring();

// Offline support in production builds only (the dev server serves modules that should not be cached).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/theme.css';
import { initPwaInstallListener } from './utils/pwaInstall';
import { initAutoUpdate } from './utils/appUpdate';
import { captureVisitOrigin } from './utils/visitOrigin';

// Before the app renders, because it removes ?join from the address
captureVisitOrigin();
initPwaInstallListener();
initAutoUpdate();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

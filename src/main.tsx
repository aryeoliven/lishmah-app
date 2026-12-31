import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/theme.css';
import { initPwaInstallListener } from './utils/pwaInstall';
import { initAutoUpdate } from './utils/appUpdate';
import { captureReminderOpening } from './utils/push';
import { captureVisitOrigin } from './utils/visitOrigin';
import { loadMountain } from './mountain/loadMountain';
import { preloadOpening } from './mountain/opening';
import { preloadStaticIllustrations } from './utils/preloadAssets';
import { setGuest } from './utils/guest';
import { initTexts } from './services/textService';

// Before the app renders, because it removes ?join from the address
captureVisitOrigin();
captureReminderOpening();
initPwaInstallListener();
// Saved text edits apply before the first render, so old wording never flashes
initTexts();
initAutoUpdate();
// TEST ONLY, not for main: straight to the mountain, without the onboarding
setGuest(true);

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

// The mountain starts on its way as soon as the app opens. Everything that can wait gives it the
// network first: the other illustrations, and the service worker, which stores the files again.
preloadOpening();
void loadMountain()
  .catch(() => undefined)
  .then(() => {
    preloadStaticIllustrations();
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  });

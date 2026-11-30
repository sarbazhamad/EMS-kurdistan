import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.PROD) {
  registerSW({immediate: true});
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  // Evict any stale service workers and dev caches from earlier sessions
  navigator.serviceWorker
    .getRegistrations()
    .then(async (registrations) => {
      if (registrations.length > 0) {
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        }
      }
    })
    .catch(() => {
      // Ignore cleanup errors in restricted browser contexts
    });
}

createRoot(document.getElementById('root')!).render(<App />);

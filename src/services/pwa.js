// Enregistrement du service worker (PWA web uniquement).
// Sur mobile natif, cette fonction ne fait rien.

import { Platform } from 'react-native';

export const registerServiceWorker = () => {
  if (Platform.OS !== 'web') return;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;

  const register = () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // La PWA reste utilisable en ligne même si le service worker échoue.
    });
  };

  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
};

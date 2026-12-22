// Service worker de l'application Gestion de Stock.
// Met en cache la coque de l'application (HTML, JS, polices, images) pour
// permettre l'ouverture hors-ligne. Les appels Supabase (autre origine) ne
// sont jamais interceptés ni mis en cache ici : les données hors-ligne sont
// gérées par l'application (cache AsyncStorage).

const CACHE_NAME = 'gestion-stock-shell-v2';

const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png',
];

// Pré-cache la coque ainsi que les scripts/styles référencés par index.html
// (noms hachés par Expo) pour que l'app fonctionne hors-ligne dès la 1re visite.
const precache = async (cache) => {
  await Promise.allSettled(APP_SHELL.map((url) => cache.add(url)));
  try {
    const response = await fetch('/index.html', { cache: 'reload' });
    if (!response.ok) return;
    const html = await response.text();
    const assets = new Set();
    const regex = /(?:src|href)=["']([^"']+)["']/g;
    let match;
    while ((match = regex.exec(html)) !== null) {
      const value = match[1];
      if (value.startsWith('/') && !APP_SHELL.includes(value)) assets.add(value);
    }
    await Promise.allSettled([...assets].map((url) => cache.add(url)));
  } catch {
    // Le pré-cache des scripts est un bonus : l'app reste utilisable en ligne.
  }
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => precache(cache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Ressources externes (Supabase, etc.) : réseau direct, jamais de cache SW.
  if (url.origin !== self.location.origin) return;

  // Navigation : réseau d'abord, puis coque en cache si hors-ligne.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = (await caches.match('/index.html')) || (await caches.match('/'));
          return cached || Response.error();
        })
    );
    return;
  }

  // Fichiers statiques : cache d'abord, revalidation en arrière-plan.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok && (response.type === 'basic' || response.type === 'default')) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});

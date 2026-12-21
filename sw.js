// Service Worker: macht Spedipro9x installierbar und offline spielbar.
// Online wird immer die neueste Version geladen, offline die zuletzt gespeicherte.
const CACHE = 'spedipro9x-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/win9x.css',
  './js/main.js',
  './js/wm.js',
  './js/mainmenu.js',
  './js/game.js',
  './js/saves.js',
  './js/settings.js',
  './js/sound.js',
  './js/install.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});

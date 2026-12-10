// Service worker d'Élan : l'appli entière est mise en cache à l'installation
// et fonctionne ensuite sans réseau. VERSION et ASSETS sont réécrits par
// `npm run sw` (tools/build-sw.js) : ne pas les modifier à la main.
const VERSION = '9911598e8d';
const ASSETS = [
  './',
  './css/app.css',
  './fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  './fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  './fonts/big-shoulders-display-latin-700-normal.woff2',
  './fonts/big-shoulders-display-latin-800-normal.woff2',
  './fonts/big-shoulders-display-latin-900-normal.woff2',
  './icons/apple-touch-icon.png',
  './icons/favicon-48.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './index.html',
  './js/coach/coach3d.js',
  './js/coach/form.js',
  './js/coach/pose.js',
  './js/data/exercises.js',
  './js/engine/generator.js',
  './js/engine/metrics.js',
  './js/main.js',
  './js/player/audio.js',
  './js/player/runner.js',
  './js/state/current.js',
  './js/state/store.js',
  './js/ui/charts.js',
  './js/ui/dom.js',
  './js/ui/thumbs.js',
  './js/views/composer.js',
  './js/views/exercise.js',
  './js/views/fitness-test.js',
  './js/views/home.js',
  './js/views/library.js',
  './js/views/method.js',
  './js/views/onboarding.js',
  './js/views/parts.js',
  './js/views/player.js',
  './js/views/preview.js',
  './js/views/profile.js',
  './js/views/progress.js',
  './js/views/summary.js',
  './manifest.webmanifest',
  './vendor/three.module.min.js',
];

const CACHE = 'elan-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((a) => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('elan-') && k !== CACHE).map((k) => caches.delete(k)))));
});

// la page demande d'activer la nouvelle version (voir js/main.js)
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // navigation : toujours l'index (routes en #/…)
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./index.html').then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});

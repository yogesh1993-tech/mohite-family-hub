/* Service worker: lets the app shell open offline. Network-first so updates you push to GitHub show up
   right away; falls back to the cached copy with no connection. It never caches Google API calls or your data. */
const CACHE = 'mohite-hub-v3';
const SHELL = [
  './', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'assets/icon.svg',
  'js/config.js', 'js/util.js', 'js/idb.js', 'js/store.js', 'js/security.js', 'js/drive.js', 'js/ui.js', 'js/charts.js', 'js/files.js', 'js/sample.js',
  'js/views/home.js', 'js/views/family.js', 'js/views/docs.js', 'js/views/health.js', 'js/views/kids.js', 'js/views/tree.js',
  'js/views/finance.js', 'js/views/legacy.js', 'js/views/events.js', 'js/views/settings.js', 'js/app.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Google APIs etc. go straight to the network
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((m) => m || caches.match('index.html')))
  );
});

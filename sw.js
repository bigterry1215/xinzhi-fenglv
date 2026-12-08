/* 心之風旅：離線快取。改版時把 VERSION 加一，手機就會抓新檔。 */
const VERSION = 'xfl-v0.5.7';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/config.js', 'js/content.js', 'js/chapters.js', 'js/errands.js', 'js/art.js', 'js/api.js', 'js/sound.js', 'js/admin.js', 'js/app.js',
  'assets/map.webp', 'assets/icons/icon-192.png', 'assets/bg/title.webp', 'assets/bg/scene.webp',
  'assets/creatures/dragon-idle.webp', 'assets/creatures/dragon-calm.webp',
  'assets/creatures/giant-idle.webp', 'assets/creatures/giant-calm.webp',
  'assets/creatures/ghost-idle.webp', 'assets/creatures/ghost-calm.webp'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.includes('script.google')) return; /* 後台資料不快取 */
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});

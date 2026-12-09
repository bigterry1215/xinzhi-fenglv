/* 心之風旅：離線快取。改版時把 VERSION 加一，手機就會抓新檔。 */
const VERSION = 'xfl-v0.8.2';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/config.js', 'js/content.js', 'js/chapters.js', 'js/errands.js', 'js/art.js', 'js/api.js', 'js/sound.js', 'js/admin.js', 'js/app.js',
  'assets/map.webp', 'assets/icons/icon-192.png', 'assets/bg/title.webp', 'assets/bg/scene.webp', 'assets/bg/world.webp', 'assets/bg/fire.webp', 'assets/bg/moss.webp', 'assets/bg/mist.webp', 'assets/bg/vine.webp', 'assets/bg/cross.webp', 'assets/bg/meadow.webp', 'assets/av/kid/b-fix.webp', 'assets/av/kid/b-shirt.webp', 'assets/av/kid/b-skin.webp', 'assets/av/kid/h0-fix.webp', 'assets/av/kid/h0-hair.webp', 'assets/av/kid/h0-skin.webp', 'assets/av/kid/h1-fix.webp', 'assets/av/kid/h1-hair.webp', 'assets/av/kid/h1-skin.webp', 'assets/av/kid/h2-fix.webp', 'assets/av/kid/h2-hair.webp', 'assets/av/kid/h2-skin.webp', 'assets/av/kid/h3-fix.webp', 'assets/av/kid/h3-hair.webp', 'assets/av/kid/h3-skin.webp', 'assets/av/kid/h4-fix.webp', 'assets/av/kid/h4-hair.webp', 'assets/av/kid/h4-skin.webp', 'assets/av/guide/b-fix.webp', 'assets/av/guide/b-shirt.webp', 'assets/av/guide/b-skin.webp', 'assets/av/guide/h0-fix.webp', 'assets/av/guide/h0-hair.webp', 'assets/av/guide/h0-skin.webp', 'assets/av/guide/h1-fix.webp', 'assets/av/guide/h1-hair.webp', 'assets/av/guide/h1-skin.webp', 'assets/av/guide/h2-fix.webp', 'assets/av/guide/h2-hair.webp', 'assets/av/guide/h2-skin.webp', 'assets/av/guide/h3-fix.webp', 'assets/av/guide/h3-hair.webp', 'assets/av/guide/h3-skin.webp', 'assets/av/guide/h4-fix.webp', 'assets/av/guide/h4-hair.webp', 'assets/av/guide/h4-skin.webp', 'assets/mood/happy.webp', 'assets/mood/angry.webp', 'assets/mood/sad.webp', 'assets/mood/scared.webp', 'assets/mood/surprised.webp', 'assets/mood/calm.webp', 'assets/wisp.webp', 'assets/mill-tower.webp', 'assets/mill/sail-cloth.webp', 'assets/mill/sail-frame.webp', 'assets/fx/flame.webp', 'assets/fx/balloon-pink.webp', 'assets/fx/balloon-orange.webp', 'assets/fx/rock.webp', 'assets/fx/cactus.webp', 'assets/fx/fog.webp', 'assets/fx/knot.webp', 'assets/fx/foot.webp', 'assets/fx/tear.webp', 'assets/fx/hands.webp', 'assets/fx/signpost.webp', 'assets/ic/cloud.webp', 'assets/ic/flame.webp', 'assets/ic/leaf.webp', 'assets/ic/knot.webp', 'assets/ic/compass.webp', 'assets/ic/scroll.webp', 'assets/ic/bag.webp', 'assets/ic/passport.webp', 'assets/acc/boots-1.webp', 'assets/acc/owlboots-1.webp', 'assets/ic/house.webp', 'assets/ic/mail.webp', 'assets/ic/village.webp',
  'assets/creatures/dragon-idle.webp', 'assets/creatures/dragon-mid.webp', 'assets/creatures/dragon-calm.webp', 'assets/creatures/giant-mid.webp', 'assets/creatures/ghost-mid.webp', 'assets/creatures/vine-mid.webp', 'assets/creatures/keeper-mid.webp', 'assets/creatures/dragon-head.webp', 'assets/creatures/giant-head.webp', 'assets/creatures/ghost-head.webp', 'assets/creatures/vine-head.webp', 'assets/creatures/keeper-head.webp',
  'assets/creatures/giant-idle.webp', 'assets/creatures/giant-calm.webp',
  'assets/creatures/ghost-idle.webp', 'assets/creatures/ghost-calm.webp'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.includes('script.google')) return; /* 後台資料不快取 */
  const put = r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); } return r; };
  /* 網頁、程式、樣式、設定先抓網路（改版馬上生效），離線才用快取；圖片音效先用快取 */
  const code = e.request.mode === 'navigate' || /\.(html|js|css|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/');
  if (code) { e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(put).catch(() => caches.match(e.request))); return; }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(put)));
});

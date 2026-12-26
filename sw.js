/* 心之風旅：離線包（v1.2.0 起第一次打開就把全部程式、圖片、音樂存進手機，約 11 MB）
   - 改程式：把 VERSION 加一。程式快取會換新，圖片音樂不用重抓（省家長流量）。
   - 換掉同名的圖片或音樂、或刪檔：把 MEDIA_VER 也加一，手機才會重抓全部圖片音樂。
   - 新增圖片音樂：加進下面 MEDIA 清單就好，手機只會補抓新的那幾個。 */
const VERSION = 'xfl-v1.2.11';
const MEDIA_VER = 'xfl-media-2';
const CODE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'js/config.js', 'js/content.js', 'js/chapters.js', 'js/errands.js', 'js/art.js',
  'js/api.js', 'js/sound.js', 'js/admin.js', 'js/wind.js', 'js/app.js'
];
const MEDIA = [
  'assets/acc/bag.webp', 'assets/acc/boots-1.webp', 'assets/acc/boots-worn-guide.webp', 'assets/acc/boots-worn-kid.webp', 'assets/acc/boots.webp',
  'assets/acc/bracelet.webp', 'assets/acc/cloudcape-worn.webp', 'assets/acc/cloudcape.webp', 'assets/acc/glasses-worn.webp',
  'assets/acc/glasses.webp', 'assets/acc/hat.webp', 'assets/acc/knot.webp', 'assets/acc/lantern.webp', 'assets/acc/leafcrown.webp',
  'assets/acc/owlboots-1.webp', 'assets/acc/owlboots-worn-guide.webp', 'assets/acc/owlboots-worn-kid.webp', 'assets/acc/owlboots.webp',
  'assets/acc/pouch.webp', 'assets/acc/scarf.webp', 'assets/acc/star.webp', 'assets/acc/windpal.webp', 'assets/av/guide/b-fix.webp',
  'assets/av/guide/b-shirt.webp', 'assets/av/guide/b-skin.webp', 'assets/av/guide/h0-fix.webp', 'assets/av/guide/h0-hair.webp',
  'assets/av/guide/h0-hb.webp', 'assets/av/guide/h0-sb.webp', 'assets/av/guide/h0-skin.webp', 'assets/av/guide/h1-fix.webp',
  'assets/av/guide/h1-hair.webp', 'assets/av/guide/h1-hb.webp', 'assets/av/guide/h1-sb.webp', 'assets/av/guide/h1-skin.webp',
  'assets/av/guide/h2-fix.webp', 'assets/av/guide/h2-hair.webp', 'assets/av/guide/h2-hb.webp', 'assets/av/guide/h2-sb.webp',
  'assets/av/guide/h2-skin.webp', 'assets/av/guide/h3-fix.webp', 'assets/av/guide/h3-hair.webp', 'assets/av/guide/h3-hb.webp',
  'assets/av/guide/h3-sb.webp', 'assets/av/guide/h3-skin.webp', 'assets/av/guide/h4-fix.webp', 'assets/av/guide/h4-hair.webp',
  'assets/av/guide/h4-hb.webp', 'assets/av/guide/h4-sb.webp', 'assets/av/guide/h4-skin.webp', 'assets/av/kid/b-fix.webp',
  'assets/av/kid/b-shirt.webp', 'assets/av/kid/b-skin.webp', 'assets/av/kid/h0-fix.webp', 'assets/av/kid/h0-hair.webp', 'assets/av/kid/h0-hb.webp',
  'assets/av/kid/h0-sb.webp', 'assets/av/kid/h0-skin.webp', 'assets/av/kid/h1-fix.webp', 'assets/av/kid/h1-hair.webp', 'assets/av/kid/h1-hb.webp',
  'assets/av/kid/h1-sb.webp', 'assets/av/kid/h1-skin.webp', 'assets/av/kid/h2-fix.webp', 'assets/av/kid/h2-hair.webp', 'assets/av/kid/h2-hb.webp',
  'assets/av/kid/h2-sb.webp', 'assets/av/kid/h2-skin.webp', 'assets/av/kid/h3-fix.webp', 'assets/av/kid/h3-hair.webp', 'assets/av/kid/h3-hb.webp',
  'assets/av/kid/h3-sb.webp', 'assets/av/kid/h3-skin.webp', 'assets/av/kid/h4-fix.webp', 'assets/av/kid/h4-hair.webp', 'assets/av/kid/h4-hb.webp',
  'assets/av/kid/h4-sb.webp', 'assets/av/kid/h4-skin.webp', 'assets/bg/cross.webp', 'assets/bg/fire.webp', 'assets/bg/meadow.webp',
  'assets/bg/mist.webp', 'assets/bg/moss.webp', 'assets/bg/scene.webp', 'assets/bg/title.webp', 'assets/bg/vine.webp', 'assets/bg/live/cross-mask.webp', 'assets/bg/live/cross-sky.webp', 'assets/bg/live/fire-mask.webp', 'assets/bg/live/meadow-mask.webp', 'assets/bg/live/meadow-sky.webp', 'assets/bg/live/mist-mask.webp', 'assets/bg/live/mist-sky.webp', 'assets/bg/live/moss-mask.webp', 'assets/bg/live/moss-sky.webp', 'assets/bg/live/title-mask.webp', 'assets/bg/live/title-sky.webp', 'assets/bg/live/vine-mask.webp', 'assets/bg/map/base.webp', 'assets/bg/map/mist.webp', 'assets/bg/map/fire.webp', 'assets/bg/map/moss.webp', 'assets/bg/map/vine.webp', 'assets/bg/map/gate.webp', 'assets/bg/map/village.webp', 'assets/bg/map/tuft1.webp', 'assets/bg/map/tuft2.webp',
  'assets/creatures/amb/dragon-flame.webp', 'assets/creatures/amb/dragon-smoke.webp', 'assets/creatures/amb/giant-bird.webp',
  'assets/creatures/amb/giant-blink.webp', 'assets/creatures/amb/giant-calm-nobird.webp', 'assets/creatures/amb/vine-bloom.webp',
  'assets/creatures/dragon-calm.webp', 'assets/creatures/dragon-face-angry.webp', 'assets/creatures/dragon-face-calm.webp',
  'assets/creatures/dragon-face-mid.webp', 'assets/creatures/dragon-head.webp', 'assets/creatures/dragon-idle.webp',
  'assets/creatures/dragon-mid.webp', 'assets/creatures/ghost-calm.webp', 'assets/creatures/ghost-head.webp', 'assets/creatures/ghost-idle.webp',
  'assets/creatures/ghost-mid.webp', 'assets/creatures/giant-calm.webp', 'assets/creatures/giant-head.webp', 'assets/creatures/giant-idle.webp',
  'assets/creatures/giant-mid.webp', 'assets/creatures/keeper-calm.webp', 'assets/creatures/keeper-fly.webp', 'assets/creatures/keeper-head.webp',
  'assets/creatures/keeper-idle.webp', 'assets/creatures/keeper-mid.webp', 'assets/creatures/pose/dragon.webp', 'assets/creatures/pose/ghost.webp',
  'assets/creatures/pose/giant.webp', 'assets/creatures/pose/vine.webp', 'assets/creatures/vine-calm.webp', 'assets/creatures/vine-head.webp',
  'assets/creatures/vine-idle.webp', 'assets/creatures/vine-mid.webp', 'assets/fonts/title.woff2', 'assets/fx/balloon-orange.webp', 'assets/fx/balloon-pink.webp',
  'assets/fx/cactus.webp', 'assets/fx/emo-heart.webp', 'assets/fx/emo-note.webp', 'assets/fx/emo-notes.webp', 'assets/fx/flame.webp',
  'assets/fx/fog.webp', 'assets/fx/grass-cross.webp', 'assets/fx/grass-fire.webp', 'assets/fx/grass-meadow.webp', 'assets/fx/grass-mist.webp', 'assets/fx/grass-moss.webp', 'assets/fx/grass-vine.webp', 'assets/fx/foot.webp', 'assets/fx/hands.webp', 'assets/fx/knot.webp', 'assets/fx/rock.webp', 'assets/fx/signpost.webp',
  'assets/fx/tear.webp', 'assets/ic/bag.webp', 'assets/ic/cloud.webp', 'assets/ic/compass.webp', 'assets/ic/flame.webp', 'assets/ic/house.webp',
  'assets/ic/knot.webp', 'assets/ic/lantern.webp', 'assets/ic/leaf.webp', 'assets/ic/mail.webp', 'assets/ic/passport.webp', 'assets/ic/pin.webp',
  'assets/ic/scroll.webp', 'assets/ic/star.webp', 'assets/ic/village.webp', 'assets/icons/apple-touch-icon.png', 'assets/icons/icon-192.png',
  'assets/icons/icon-512.png', 'assets/map.webp', 'assets/mill-tower.webp', 'assets/mill/sail-cloth.webp', 'assets/mill/sail-frame.webp',
  'assets/mood/angry.webp', 'assets/mood/calm.webp', 'assets/mood/happy.webp', 'assets/mood/sad.webp', 'assets/mood/scared.webp',
  'assets/mood/surprised.webp', 'assets/wisp.webp', 'assets/audio/bgm/calm.mp3', 'assets/audio/bgm/cross.mp3', 'assets/audio/bgm/fire.mp3',
  'assets/audio/bgm/mist.mp3', 'assets/audio/bgm/moss.mp3', 'assets/audio/bgm/story.mp3', 'assets/audio/bgm/tense.mp3', 'assets/audio/bgm/title.mp3',
  'assets/audio/bgm/village.mp3', 'assets/audio/bgm/vine.mp3', 'assets/audio/jingles/fanfare-short.mp3', 'assets/audio/jingles/fanfare.mp3',
  'assets/audio/sfx/chime.mp3', 'assets/audio/sfx/correct.mp3', 'assets/audio/sfx/hello.mp3', 'assets/audio/sfx/open.mp3',
  'assets/audio/sfx/pop.mp3', 'assets/audio/sfx/soft.mp3', 'assets/audio/sfx/stamp.mp3', 'assets/audio/sfx/star.mp3', 'assets/audio/sfx/tap.mp3'
];
const IS_AUDIO = u => /\.mp3$/.test(u);
/* 舊版快取裡的圖片沒有改過，可以直接搬過來；音樂 v1.2.0 重新壓縮過，要重抓 */
async function fillMedia(onStep) {
  const c = await caches.open(MEDIA_VER);
  const have = new Set((await c.keys()).map(r => new URL(r.url).pathname.replace(/^.*?\/assets\//, 'assets/')));
  const miss = MEDIA.filter(u => !have.has(u));
  let done = MEDIA.length - miss.length, fail = 0;
  const step = () => onStep && onStep(done, MEDIA.length, fail);
  step();
  const one = async u => {
    try {
      const old = !IS_AUDIO(u) && await caches.match(u, { ignoreSearch: true });
      if (old && old.ok) await c.put(u, old.clone()); else await c.add(new Request(u, { cache: 'reload' }));
      done++;
    } catch (e) { fail++; }
    step();
  };
  for (let i = 0; i < miss.length; i += 6) await Promise.all(miss.slice(i, i + 6).map(one)); /* 一次抓 6 個，不塞爆慢速網路 */
  return { done, total: MEDIA.length, fail };
}
const tell = msg => self.clients.matchAll({ includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage(msg)));
let filling = null;
const fill = () => filling || (filling = fillMedia((done, total, fail) => tell({ t: 'pack', done, total, fail })).finally(() => { filling = null; }));

self.addEventListener('install', e => {
  /* 程式一定要裝好；圖片音樂先盡量抓，抓不完的等打開遊戲時再補（見 message 'fill'） */
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CODE.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => Promise.race([fill(), new Promise(r => setTimeout(r, 60000))])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== MEDIA_VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data && e.data.t === 'fill') e.waitUntil(fill()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.includes('script.google')) return; /* 後台資料不快取 */
  const put = (name, r) => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(name).then(c => c.put(e.request, cp)); } return r; };
  /* 網頁、程式、樣式、設定先抓網路（改版馬上生效），離線才用快取；圖片音效先用快取 */
  const code = e.request.mode === 'navigate' || /\.(html|js|css|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/');
  if (code) { e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => put(VERSION, r)).catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match('index.html')))); return; }
  const mine = u.origin === location.origin;
  e.respondWith(caches.match(e.request, { ignoreSearch: mine }).then(hit => hit || fetch(e.request).then(r => put(mine ? MEDIA_VER : VERSION, r))));
});

/* 心之風旅：主程式 */
{
const C = window.CONTENT, A = window.ART, ls = API.ls;
const app = document.getElementById('app');
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Z = id => C.ZONES.find(z => z.id === id) || { name: '', color: '#B9A88C', icon: 'leaf' };
const LOC = id => C.LOCATIONS.find(l => l.id === id);
/* 一個領地 3 個地點：章節劇本依心風獸找，再套上這個地點自己的任務（STORY.SPOTS） */
const chCache = {};
function CH(l) {
  if (!l) return null; if (chCache[l.id] !== undefined) return chCache[l.id];
  const cr = Z(l.zone) && Z(l.zone).creature;
  const base = Object.values(STORY.CHAPTERS).find(c => c.creature === cr);
  if (!base) return (chCache[l.id] = null);
  const sp = (STORY.SPOTS || {})[l.id] || {};
  const c = JSON.parse(JSON.stringify(base)); let ti = 0;
  if (sp.need) c.need = sp.need;
  c.stages.forEach(stg => { stg.steps = stg.steps.map(st => {
    if (st.type === 'landmark' && sp.mark) return Object.assign(st, sp.mark);
    if (st.type === 'selfie' && sp[st.id]) return Object.assign(st, sp[st.id]);
    if (st.type === 'trial' || st.type === 'hunt') { const o = sp['t' + (++ti)]; return o ? Object.assign({}, st, o.type ? {} : { type: 'trial' }, o) : st; }
    return st;
  }); });
  return (chCache[l.id] = slim(c));
}
/* 10 分鐘版：家長在現場沒有太多耐心，只留「找到牠 → 1 個有星星的挑戰 → 一起安撫 → 嚮導說一句話 → 蓋章」。
   錄音、合照、暖身、回顧問題都拿掉；難度放在挑戰的 3 顆星。 */
function slim(c) {
  let trial = false;
  const KEEP = { appear: 1, landmark: 1, cohold: 1, mood: 1, stamp: 1 };
  c.stages.forEach(stg => { stg.steps = stg.steps.filter(st => {
    if (st.type === 'trial' && !trial) { trial = true; st.calm = 3; return true; }
    /* v0.8.3 加回一個反思：嚮導對孩子說「我今天看到你……」（約 1 分鐘） */
    if (st.type === 'record' && st.id === 'guideWords') return true;
    return !!KEEP[st.type];
  }); });
  const s0 = c.stages.find(stg => stg.steps.some(st => st.type === 'landmark'));
  if (s0) s0.steps.push({ type: 'play', role: 'kid', game: c.creature, calm: 2 });
  /* v0.8 據點出牌：安撫前可以出一張技能卡（背包裡沒有卡就自動跳過） */
  const s1 = c.stages.find(stg => stg.steps.some(st => st.type === 'cohold'));
  if (s1) s1.steps.splice(s1.steps.findIndex(st => st.type === 'cohold'), 0, { type: 'skill', role: 'both' });
  c.stages = c.stages.filter(stg => stg.steps.length);
  const ren = { 現身: '找到牠', 任務: '挑戰', 安撫: '安撫', 回顧: '完成' };
  c.stages.forEach(stg => { stg.name = ren[stg.name] || stg.name; });
  c.minutes = 10;
  return c;
}
const zoneSpots = zone => C.LOCATIONS.filter(l => l.zone === zone && l.active);
const CARD = id => C.COMMUNITY_CARDS.find(c => c.id === id);
const MOOD = id => C.MOODS.find(m => m.id === id);
const zIcon = z => A.zoneIcon[Z(z).icon] || '';
const pick = a => a[Math.floor(Math.random() * a.length)];
const when = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.round(m / 60) + ' 小時前' : Math.round(m / 1440) + ' 天前'; };

/* ---------- 狀態 ---------- */
const blank = () => ({ tutorialDone: true, stamps: [], foot: [], unlocked: {}, tasks: {}, cards: [], lock: { fails: 0, until: 0 } });
let S = ls.get('state', null) || { session: null, team: null, avatar: null, progress: blank() };
let saveT;
/* 名字（v0.8）：心風獸初次登場時自己說出名字（火龍小焰），之後都用小名（小焰）稱呼。
   還沒見過面時叫原本的名字（生氣火龍），留在 cr.base；cr.name 是現在的名字，每次存檔、開機都重新對一次。 */
const metNamed = k => { const c = C.CREATURES[k], p = S && S.progress; return !!(c && p && (((p.met || {})[k]) || siteDone(c.zone))); };
function meetBeast(k) { if (!k || ((P().met || {})[k])) return; P().met = Object.assign(P().met || {}, { [k]: Date.now() }); save(false); }
function beastNames() {
  Object.keys(C.CREATURES).forEach(k => { const c = C.CREATURES[k];
    if (!c.base) c.base = c.name;
    c.name = c.nick && metNamed(k) ? c.nick : c.base;
  });
}
const oldNames = t => { let s = String(t || ''); Object.values(C.CREATURES).forEach(c => { if (c.base && c.name !== c.base) s = s.split(c.base).join(c.name); }); return s; };
function save(push = true) {
  normKids();
  try { beastNames(); } catch (e) {}
  if (S.progress && typeof titleBeasts === 'function') try { titleBeasts(); titleMill(); } catch (e) {}
  if (P()) P().ts = Date.now();
  ls.set('state', S);
  if (push && S.session && S.session.token !== 'guest') { clearTimeout(saveT); saveT = setTimeout(() => S.session && API.call('save', { progress: noMedia(S.progress), avatar: noMedia(S.avatar) }).then(r => { if (r && r.paper) { S.paper = r.paper; ls.set('state', S); } }).catch(() => {}), 800); }
}
const P = () => S.progress;
/* ---------- 接著玩（v1.2.8） ----------
   HERE 記得「現在玩到哪一段」（序章、據點章節、委託、結尾），MARK 記得「讀到第幾句」。
   關螢幕、切到別的 app、手機把遊戲收掉以後再打開，直接回到同一句，不用從頭來。細節存在 P().story／run／erun／end。 */
const HERE_KEEP = 12 * 3600e3;
let MARK = null;
function here(k, d) { if (k) ls.set('here', Object.assign({ k, at: Date.now() }, d)); else { ls.del('here'); ls.del('mark'); } }
const draftKey = id => { const h = ls.get('here', null); return h ? [h.k, h.loc, h.i, id].join(':') : ''; };
/* 上傳到後台前拿掉照片、錄音（data: 開頭的字串）：試算表一格最多 5 萬字，照片只留在這支手機。 */
const noMedia = o => o == null ? o : JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'string' && v.startsWith('data:') ? null : v));
/* 重新登入同一隊時，把這支手機上原本的照片接回去 */
function restoreMedia(n, o) {
  if (!n || !o || typeof n !== 'object' || typeof o !== 'object') return;
  if (Array.isArray(n)) {
    if (!Array.isArray(o)) return;
    n.forEach((x, i) => { const y = x && typeof x === 'object' && x.at ? o.find(z => z && z.at === x.at && z.id === x.id) : o[i]; restoreMedia(x, y); });
    return;
  }
  Object.keys(n).forEach(k => { if (n[k] === null && typeof o[k] === 'string' && o[k].startsWith('data:')) n[k] = o[k]; else restoreMedia(n[k], o[k]); });
}
const stampCount = () => P().stamps.length;

/* ---------- 共用 ---------- */
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
function overlay(html) { const d = document.createElement('div'); d.className = 'overlay'; d.innerHTML = `<div class="card">${html}</div>`; document.body.appendChild(d); try { paginate(d); } catch (e) {} return d; }
function sparks(el, n = 18) {
  const w = document.createElement('div'); w.className = 'sparks';
  for (let i = 0; i < n; i++) { const s = document.createElement('i'); const a = Math.random() * 6.28, r = 80 + Math.random() * 120; s.style.cssText = `left:50%;top:45%;--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r - 40}px;animation-delay:${Math.random() * .4}s`; w.appendChild(s); }
  el.appendChild(w); setTimeout(() => w.remove(), 2400);
  SND.sfx('star');
}
/* 拿到獎勵的慶祝：歡樂音樂、彩帶、卡片彈出來、背後的光芒 */
function celebrate(card) {
  SND.sfx('fanfare'); navigator.vibrate && navigator.vibrate([40, 40, 90]);
  const c = document.createElement('div'); c.className = 'confetti';
  const cols = ['#F26B3A', '#FFD166', '#86A367', '#8FB0C4', '#B8643E', '#4F6D8A', '#F28C8C'];
  for (let i = 0; i < 70; i++) { const q = document.createElement('i'); q.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * .7}s;animation-duration:${2.2 + Math.random() * 1.6}s;--r:${Math.random() * 900 - 450}deg;--dx:${Math.random() * 120 - 60}px;${i % 3 ? '' : 'border-radius:50%;'}`; c.appendChild(q); }
  document.body.appendChild(c); setTimeout(() => c.parentNode && c.parentNode.removeChild(c), 4600);
  if (card && card.parentNode) { card.classList.add('joy'); const r = document.createElement('div'); r.className = 'rays'; card.parentNode.insertBefore(r, card); }
}
const LOCKED = { mail: ['walk', '完成第一章後開放'], pass: ['pass', '完成第一章後開放'], village: ['village', '完成第一封委託後開放'] };
/* v1.2.14 下方選單以風之家為主：五個按鈕，風之家放正中間、最大。風車村改從風之家畫面右上角進去（home 的 hw-vill） */
const navBar = cur => `<nav class="nav">${[['go', '地圖', 'go'], ['mail', '風信箱', 'mail'], ['home', '風之家', 'house'], ['bag', '背包', 'bag'], ['pass', '護照', 'pass']].map(([ic, t, r]) => LOCKED[r] && !feat(LOCKED[r][0])
  ? `<button data-lock="${LOCKED[r][1]}" class="locked" aria-label="${t}（${LOCKED[r][1]}）">${A.nav[ic]}${t}<span class="lk">🔒</span></button>`
  : `<button data-go="${r}" class="${r === 'house' ? 'nav-home ' : ''}${cur === r ? 'on' : ''}" aria-label="${t}">${A.nav[ic]}${t}</button>`).join('')}</nav>`;
/* 分頁（一屏原則）：清單太長時，一次只放幾個，用「上一頁／下一頁」翻。key 記住每份清單翻到哪一頁 */
const PG = {};
function paged(key, list, per) {
  const n = Math.max(1, Math.ceil(list.length / per)); let i = Math.min(PG[key] || 0, n - 1); PG[key] = i;
  return { items: list.slice(i * per, i * per + per), bar: n > 1 ? `<div class="pager"><button class="btn soft" data-pg="${key}" data-d="-1" ${i ? '' : 'disabled'} aria-label="上一頁">‹</button><span>${i + 1} / ${n}</span><button class="btn soft" data-pg="${key}" data-d="1" ${i < n - 1 ? '' : 'disabled'} aria-label="下一頁">›</button></div>` : '' };
}
function bindPager(redraw) { $$('[data-pg]').forEach(b => b.onclick = () => { PG[b.dataset.pg] = (PG[b.dataset.pg] || 0) + +b.dataset.d; SND.sfx && SND.sfx('page'); redraw(); }); }
/* v0.7 場景背景：據點、劇情、安撫心風獸用該領地的背景；信件任務用草地家常背景；其他畫面是紙張 */
let BG = '';
const BG_OK = new Set(['fire', 'moss', 'mist', 'vine', 'cross', 'meadow', 'home', 'title']);   /* 已經畫好的背景（其他還在畫，先用紙張） */
/* v1.2.5 領地的顏色：心風獸還沒平靜過，領地偏灰；平靜過就是彩色。章節進行中另外算（見 runChapter） */
let GREY = 0;
function setBg(k) { BG = k || ''; GREY = C.ZONES.some(z => z.id === BG) && !siteDone(BG) ? .85 : 0; }
/* 對象感：親子在左邊，心風獸在右邊並轉頭面向他們。FACE_R 是原圖朝右的圖，放右邊時要左右翻轉 */
const FACE_R = /dragon-(idle|calm)|giant-calm/;
function beastTalk(src, alt = '', cls = '', imgCls = '') {
  const fam = S.avatar ? `<div class="talk-fam">${KIDS().slice(0, 2).map(k => A.person(k, 'kid')).join('')}</div>` : '';
  return `<div class="talk">${fam}<div class="beast ${cls}"${cls.includes('calm') ? ' id="bx"' : ''}><img src="${src}" alt="${esc(alt)}" class="${imgCls}${FACE_R.test(src) ? ' face-l' : ''}"></div></div>`;
}
/* ---------- 長段落分句（v0.8，第 8 點） ----------
   一段話太長時，先只顯示前面一兩句，按「下一句」才看到下一句；這段讀完之前，畫面上的主要按鈕先藏起來。
   切在句號、驚嘆號、問號、刪節號和換行之後，太短的句子會跟下一句併在一起。 */
const PG_MAX = 24, PG_MIN = 32;   /* v1.2.4 一次只放一句 */
const PG_SEL = '.bubble, .story-text, .wisp-bubble, .taskcard .gd, .clue p, .line';

const visText = h => h.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, '.');
const visLen = h => h.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, '.').length;
function splitSentences(html) {
  const parts = html.replace(/([。！？!?]」?|……」?|<br\s*\/?>)/g, '$1\u0001').split('\u0001').map(x => x.replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/g, '')).filter(x => visLen(x));
  const out = [];
  parts.forEach(x => { const last = out[out.length - 1]; if (last != null && visLen(last) + visLen(x) <= PG_MAX) out[out.length - 1] = last + x; else out.push(x); });
  return out;
}
function paginate(root) {
  root.querySelectorAll(PG_SEL).forEach(el => {
    if (el.dataset.pg || el.closest('.pg-off') || visLen(el.innerHTML) < PG_MIN || el.querySelector('a, button, input, img, svg')) return;
    const chunks = splitSentences(el.innerHTML); if (chunks.length < 2) return;
    el.dataset.pg = '1';
    const box = el.closest('.overlay > .card') || root, gate = [...box.querySelectorAll('.btn:not(.ghost):not(.soft), label.btn')].filter(b => !el.contains(b));
    box.dataset.pgWait = +(box.dataset.pgWait || 0) + 1; gate.forEach(b => b.classList.add('pg-wait'));
    const mk = visText(el.innerHTML).slice(0, 60);
    let i = MARK && MARK.t === mk ? Math.min(MARK.i, chunks.length - 1) : 0; if (i) MARK = null;
    const nav = document.createElement('div'); nav.className = 'pg-nav';
    const paint = () => {
      el.innerHTML = chunks[i];
      nav.innerHTML = `<span class="pg-dots">${chunks.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>${i < chunks.length - 1 ? '<button type="button" class="pg-next">下一句 ▸</button>' : ''}`;
      const b = nav.querySelector('.pg-next'); if (b) b.onclick = e => { e.stopPropagation(); i++; ls.set('mark', { t: mk, i }); SND.sfx('page'); paint(); fitSoon(); };
      if (i === chunks.length - 1 && !nav.dataset.done) { nav.dataset.done = 1; if (i > 0) { nav.hidden = true; if (main && !main.querySelector('.pg-dock:not([hidden])')) main.classList.remove('has-pg'); } box.dataset.pgWait = +box.dataset.pgWait - 1; if (+box.dataset.pgWait <= 0) box.querySelectorAll('.pg-wait').forEach(x => x.classList.remove('pg-wait')); }
    };
    /* 「下一句」放在畫面最下面（主要按鈕的位置），讀完才換回主要按鈕 */
    const card = el.closest('.overlay > .card'), main = root.querySelector('main.screen');
    if (card) card.appendChild(nav);
    else if (main) { nav.classList.add('pg-dock'); main.appendChild(nav); main.classList.add('has-pg'); }
    else root.appendChild(nav);
    /* 每一句的框都一樣高，換句子時下面的圖和按鈕不會跟著跳動 */
    if (el.offsetParent !== null) { let mh = 0; chunks.forEach(c => { el.innerHTML = c + '<button type="button" class="say">🔈</button>'; mh = Math.max(mh, el.offsetHeight); }); el.style.minHeight = mh + 'px'; el.style.boxSizing = 'border-box'; }
    paint();
  });
}
let onBack = null;   /* 這個畫面從背景回來時要做的事（例如麥克風斷了） */
function show(html, opt = {}) {
  if (shotStop) shotStop(); delete app.dataset.shot; onBack = null;
  window.scrollTo(0, 0); SND.hush();
  /* v0.8.5：換畫面就把「還沒讀完的句子」計數歸零。之前畫面讀到一半就重畫（例如先點星星），計數會留下來，主要按鈕就永遠不出現 */
  delete app.dataset.pgWait; voiceStop();
  app.dataset.bg = BG_OK.has(opt.bg || BG) ? (opt.bg || BG) : '';
  app.innerHTML = `${API.mode === 'local' || facGuest() ? `<div class="demo-flag">${ls.get('strictSim', false) ? '試玩模式・正在模擬正式家庭' : P() && P().cleared ? '全通關示範・只存在這支手機' : '試玩模式・資料只存在這支手機'}</div>` : ''}<main class="screen ${opt.nav ? '' : 'full'} ${opt.cls || ''}"><div class="fit">${html}</div></main>${opt.nav ? navBar(opt.nav) : ''}`;
  delete app.dataset.reveal; app.dataset.grey = app.dataset.bg && app.dataset.bg === BG && GREY > .3 ? '1' : '';
  WIND.scene(app, app.dataset.bg, app.dataset.bg === BG ? GREY : 0);
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  app.querySelectorAll('[data-lock]').forEach(b => b.onclick = () => toast('🔒 ' + b.dataset.lock));
  placeScene();
  paginate(app);
  /* 寫到一半的筆記放回來 */
  app.querySelectorAll('.note-paper textarea').forEach(t => { const d = ls.get('draft', null); if (d && d.k && d.k === draftKey(t.id) && !t.value) setTimeout(() => voiceSet(t, d.v), 0); });
  fitSoon();
}
/* v1.2.3 上下平衡：內容不要全擠在上半部。中間的空地讓心風獸（或旅隊）站著，按鈕留在下方拇指好按的地方。
   高度會自動填滿剩下的空間；空間太小（矮手機、說明展開時）就先不畫，見 fit()。 */
const sceneHTML = (img, key = '') => `<div class="stand" aria-hidden="true"><div class="stand-in sc-${key}"><img src="${img}" alt=""></div></div>`;
const famScene = () => S.avatar ? `<div class="stand fam" aria-hidden="true"><div class="stand-in">${KIDS().slice(0, 2).map(k => A.person(k, 'kid')).join('')}${A.person(S.avatar.guide, 'guide')}</div></div>` : '';
/* 章節和委託進行中的畫面：自己有大圖的（氣球、數一數、摸摸頭、蓋章）就把大圖放中間，其他的請心風獸站在中間 */
function placeScene() {
  const b = $('.ch-body'), im = $('.scene-src'); if (!b || !im) return;
  /* 「聊一聊」放在主要按鈕旁邊 */
  const tk = b.querySelector(':scope > .chat-b'), main = [b.querySelector(':scope > #go'), b.querySelector(':scope > #n') || b.querySelector(':scope > label.btn')].filter(Boolean);
  if (tk && main.length) { const row = document.createElement('div'); row.className = 'b-row'; main[0].before(row); row.append(tk, ...main); }
  if (b.querySelector('.balloon-wrap, .stamp-panel, .cohold, .tap-big, .face-pair, .beast, .note-paper, .selfie-box')) return b.classList.add('mid');
  const at = [...b.children].find(x => x.matches('.moods, .choices, .sizes, .skill3, .skill-how, .hunt, .goals, .snail-track, .rec-wrap, .b-row, .btn, label.btn'));
  const { src, key, role } = im.dataset;
  const kids = !S.avatar || role === 'guide' ? [] : role === 'both' ? KIDS().slice(0, 2) : [KIDS()[CUR == null ? 0 : CUR] || KIDS()[0]].filter(Boolean);
  const fam = S.avatar ? (role === 'kid' ? '' : A.person(S.avatar.guide, 'guide')) + kids.map(k => A.person(k, 'kid')).join('') : '';
  const t = document.createElement('template');
  t.innerHTML = `<div class="stand trio n${kids.length}" aria-hidden="true"><div class="tr-in">${fam}<div class="tr-b sc-${key}"><img src="${src}" alt=""></div></div></div>`;
  b.insertBefore(t.content, at || null);
}
/* 一屏原則：每個畫面都不用往下捲。版面先設計成放得下；萬一手機比較矮（或字比較多），
   整個畫面等比例縮小一點（最多縮到 72%）。還是放不下才讓畫面自己捲動，當作最後的保險。 */
const FIT_MIN = .72;
function fitBox(box, inner, availH) {
  inner.style.zoom = '';
  const need = inner.getBoundingClientRect().height;
  if (need <= availH + 1) return 1;
  let z = Math.max(FIT_MIN, Math.floor(availH / need * 100) / 100);
  inner.style.zoom = z;
  /* 用 vh 定高度的圖不會跟著縮，多試幾次 */
  for (let k = 0; k < 4 && z > FIT_MIN; k++) { const h = inner.getBoundingClientRect().height; if (h <= availH + 1) break; z = Math.max(FIT_MIN, Math.floor(z * availH / h * 100) / 100 - .01); inner.style.zoom = z; }
  return z;
}
function fit() {
  if (app.getAnimations && app.getAnimations().length) return;   /* 開場鏡頭還在拉遠，量到的大小不準，等結束再排 */
  const m = app.querySelector('main.screen'), f = m && m.querySelector(':scope > .fit');
  if (f) {
    m.classList.remove('scroll');
    const cs = getComputedStyle(m), avail = m.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    fitBox(m, f, avail);
    if (f.getBoundingClientRect().height > avail + 2) m.classList.add('scroll');
    const sc = f.querySelector('.stand'); if (sc) { const off = sc.clientHeight < 84; sc.classList.toggle('off', off); m.classList.toggle('has-stand', !off); }
  }
  document.querySelectorAll('.overlay > .card').forEach(c => {
    c.style.zoom = ''; const avail = innerHeight - 40, need = c.getBoundingClientRect().height;
    if (need > avail + 1) c.style.zoom = Math.max(FIT_MIN, Math.floor(avail / need * 100) / 100);
  });
}
let fitRaf = 0;
function fitSoon() { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fit); }
window.addEventListener('resize', fitSoon);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
document.addEventListener('load', e => { if (e.target.tagName === 'IMG') fitSoon(); }, true);
document.addEventListener('toggle', fitSoon, true);
const $ = s => app.querySelector(s);
const $$ = s => app.querySelectorAll(s);
const STAMP_SUF = ['取水口展示館', '（梅嶺段）', '造紙工坊', '生態農場', '水霧公園', '河濱公園', '圖書館', '動物園', '大沙坑', '親子館', '公園', '老街', '車站'];
function stampHTML(st, cls = '') {
  const z = Z(st.zone);
  const paper = (S.paper || []).includes(String(st.id)) ? '<span class="sticker-tag" style="position:absolute;bottom:-6px">已貼貼紙</span>' : '';
  const label = st.type === 'foot' ? (st.name || '委託章') : st.type === 'event' ? '活動章' : (st.name || '');
  const ic = st.type === 'foot' ? FOOT : zIcon(st.zone);
  const stars = st.type === 'site' && st.stars ? `<span class="stamp-stars">${'★'.repeat(st.stars)}</span>` : '';
  /* v0.8.5 長地名平均拆成兩行、字小一點，不會只剩一個字掉到第三行或掉出圓章 */
  const ch = [...label], n = ch.length, len = n > 8 ? ' xlong' : n > 6 ? ' long' : '';
  const suf = STAMP_SUF.find(x => label.endsWith(x) && n - x.length >= 2 && n - x.length <= 5);
  const cut = suf ? n - suf.length : Math.ceil(n / 2);
  const txt = n > 4 ? `${esc(ch.slice(0, cut).join(''))}<br>${esc(ch.slice(cut).join(''))}` : esc(label);
  return `<div class="stamp ${cls}${len}" style="--c:${z.color}">${ic}<span>${txt}</span>${stars}${paper}</div>`;
}
function back(to = 'go') { return `<button class="btn ghost back" data-go="${to}">← 返回</button>`; }

/* ---------- 家長須知（v0.8.3）----------
   去過的家長勾選廁所、停車、嬰兒車等；回報先進後台「設施回報」分頁，社工勾「社工確認」後才顯示給大家。 */
let facCache = null;
const facGuest = () => !!(S.session && S.session.token === 'guest');   /* 試玩隊不連後台，回報只留在這支手機 */
API.isGuest = facGuest;
async function facInfo() { if (facCache) return facCache; if (facGuest()) { const all = ls.get('facReports', {}) || {}, o = {}; Object.keys(all).forEach(k => { if (all[k].ok && !all[k].no) o[k] = all[k]; }); return (facCache = o); } try { facCache = (await API.call('facInfo')).info || {}; } catch (e) { facCache = {}; } return facCache; }
async function facSheet(l, been) {
  const row = (k, v) => v ? `<div class="info-row"><small>${k}</small><span>${esc(v)}</span></div>` : '';
  const o = overlay(`<h3>${esc(l.name)}</h3>${row('地址', l.address || l.town)}${row('費用', l.fee)}${row('時間', l.hours)}${row('特色和提醒', l.note)}
    <h4 class="info-h">廁所、停車、嬰兒車</h4><div id="fi"><p class="hint">讀取中…</p></div><div id="fb"></div><button class="btn ghost" id="fx">關閉</button>`);
  o.querySelector('#fx').onclick = () => o.remove();
  const info = (await facInfo())[l.id], mine = (ls.get('facReports', {}) || {})[l.id];
  const rowsHTML = d => C.FACILITY.map(([k, name]) => d[k] ? `<div class="fac-row"><span>${name}</span><b>${esc(d[k])}</b></div>` : '').join('') + (d.note ? `<p class="hint">${esc(d.note)}</p>` : '');
  o.querySelector('#fi').innerHTML = info ? rowsHTML(info) + '<p class="hint">去過的家長提供、社工確認過。現場可能有變動。</p>'
    : `<p class="hint">還沒有家長回報這裡的資訊。${mine ? '你們的回報已經送出，社工確認後就會顯示。' : ''}</p>`;
  const fb = o.querySelector('#fb');
  if (!been) { fb.innerHTML = '<p class="hint">到過這裡（解鎖以後）就可以幫忙回報。</p>'; fitSoon(); return; }
  fb.innerHTML = `<button class="btn soft" id="fr">${mine ? '再回報一次' : '我們去過，幫忙回報'}</button>`;
  o.querySelector('#fr').onclick = () => {
    const pick = {};
    fb.innerHTML = `<p class="hint">知道的才點，不確定可以跳過。</p>${C.FACILITY.map(([k, name, opts]) => `<div class="fac-q"><b>${name}</b><div class="fac-opts">${opts.map(v => `<button type="button" data-k="${k}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>`).join('')}
      <input id="fn" maxlength="60" placeholder="想補充的（例如：廁所在二樓）">${voiceBtn('fn')}<button class="btn" id="fs" disabled>送出</button>`;
    fb.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; pick[k] = pick[k] === b.dataset.v ? undefined : b.dataset.v; fb.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.toggle('on', pick[k] === x.dataset.v)); fb.querySelector('#fs').disabled = !Object.values(pick).some(Boolean); });
    fb.querySelector('#fs').onclick = async () => {
      const items = {}; Object.keys(pick).forEach(k => { if (pick[k]) items[k] = pick[k]; });
      fb.querySelector('#fs').disabled = true;
      try { if (!facGuest()) await API.call('facReport', { locationId: l.id, items, note: fb.querySelector('#fn').value.trim() }); const all = ls.get('facReports', {}); all[l.id] = Object.assign({ at: Date.now() }, items, { note: fb.querySelector('#fn').value.trim() }); ls.set('facReports', all); facCache = null; o.remove(); toast('謝謝！社工確認後就會顯示給大家'); }
      catch (e) { toast('沒有送出：' + e.message); fb.querySelector('#fs').disabled = false; }
    };
    fitSoon();
  };
  fitSoon();
}

/* ---------- 路由 ---------- */
const routes = { home, house: home, go: goMap, mail: () => walk(), pass: passport, village, bag: () => backpack() };
function go(r) {
  here(null);
  CUR = null; BG = ''; delete document.body.dataset.who; SND.bgm('village');
  if (LOCKED[r] && !feat(LOCKED[r][0])) r = 'home';
  /* 風車村不在下方選單裡：記住從哪一頁進來，按「返回」就回到那裡 */
  if (r === 'village') { const h = location.hash.slice(1); if (h !== 'village') village.from = routes[h] ? h : 'house'; }
  if (location.hash !== '#' + r) history.replaceState(null, '', '#' + r);
  (routes[r] || home)();
  if (r === 'pass') announce();
}
window.addEventListener('hashchange', () => { const r = location.hash.slice(1); if (routes[r] && S.session && S.progress.tutorialDone) routes[r](); });

/* 清掉這支手機上的試玩資料，回到開場主視覺 */
function wipe() { S = { session: null, team: null, avatar: null, progress: blank() }; ls.del('state'); ls.del('session'); ls.del('titleBeasts'); ls.del('titleMill'); location.hash = ''; welcome(); }
function boot() {
  try { beastNames(); } catch (e) {}
  normKids();
  if (!entered) return welcome();
  if (!S.session) return login();
  /* 舊版試玩留下的資料（還沒有序章）：從開場重新開始，才看得到吹風車、故事和創角 */
  if (S.session.token === 'guest' && !P().introDone && !P().stamps.length && !P().story) return wipe();
  if (!S.avatar || !S.avatar.guide || !S.avatar.guide.title || (!P().introDone && !P().stamps.length && ['duo', 'card'].includes((P().story || {}).k))) return onboarding(boot);
  if (!P().introDone && !P().stamps.length) return introRest(() => { P().prologueDone = true; save(); go('home'); });
  const r = location.hash.slice(1); (routes[r] || home)();
}

/* ---------- 歡迎、建隊、登入 ---------- */
/* 開場主畫面：每次打開遊戲都先到這裡。心風獸不說話、不能點，留一點神秘感，讓親子先猜猜發生了什麼事 */
let entered = false;
function welcome() {
  here(null);
  SND.bgm('title');
  const cr = C.CREATURES, tb = titleBeasts();
  /* 主畫面只有風車在轉；心風獸的位置先留著，解鎖（見過）以後才出現在自己的位置上 */
  const on = k => !!tb[k];
  const im = k => tb[k] === 'calm' ? cr[k].calm : tb[k] === 'mid' ? (cr[k].mid || cr[k].idle) : cr[k].idle, cl = k => tb[k] === 'calm' ? ' calmed' : '';
  /* v1.2.6 開場的風車跟風之家同一套：亮幾格、轉多快都一樣；還沒完成據點就是空的扇架、停著 */
  const blades = titleMill();
  show(`<div class="kv kv2">
    <h1 class="kv-title">心之風旅</h1>
    <div class="kv-stage2" aria-hidden="true">
      <i class="gust g1"></i><i class="gust g2"></i><i class="gust g3"></i>
      ${on('ghost') ? `<div class="kb kb-ghost${cl('ghost')}"><img src="${im('ghost')}" alt=""></div>` : ''}
      <div class="kv-mill2">${A.windmill(blades)}</div>
      ${on('keeper') ? (tb.keeper === 'calm'
        /* v0.9.9 平靜的咕咕在天空飛（張開翅膀的圖）；還在緊張的咕咕停在風車屋頂、冒汗 */
        ? `<div class="kb kb-keeper fly"><img src="assets/creatures/keeper-fly.webp" alt=""></div>`
        : `<div class="kb kb-keeper"><img src="${im('keeper')}" alt=""><i class="sweat"></i></div>`) : ''}
      ${on('dragon') ? `<div class="kb kb-dragon${cl('dragon')}"><img src="${im('dragon')}" alt=""><i class="puff p1"></i><i class="puff p2"></i><i class="puff p3"></i></div>` : ''}
      ${on('dragon') && on('vine') && !(tb.dragon === 'calm' && tb.vine === 'calm') ? '<i class="kb-crack"></i>' : ''}
      ${on('vine') ? `<div class="kb kb-vine${cl('vine')}"><img src="${im('vine')}" alt=""><i class="tear"></i></div>` : ''}
      ${on('giant') ? `<div class="kb kb-giant${cl('giant')}"><span class="dots"><i></i><i></i><i></i></span><img src="${im('giant')}" alt=""></div><i class="kb-rock"></i>` : ''}
    </div>
    <button class="btn kv-enter" id="enter">點擊進入遊戲</button>
  </div>`, { bg: 'title', cls: 'fullbg' });
  const lit = blades.reduce((a, b) => a + b.on.filter(Boolean).length, 0), rot = $('.kv-mill2 .wm-rot');
  rot.style.animationDuration = millSec(lit) + 's'; rot.style.animationPlayState = lit ? 'running' : 'paused';
  $('#enter').onclick = () => login();
  /* v0.9.2 試玩入口藏起來：登入頁不再有「直接試玩」，社工示範和測試改成長按標題 3 秒進入 */
  const t = $('.kv-title'); let lp = 0;
  const up = () => clearTimeout(lp);
  t.onpointerdown = () => { up(); lp = setTimeout(cheatPad, 3000); };
  t.onpointerup = t.onpointerleave = t.onpointercancel = up;
  t.oncontextmenu = e => e.preventDefault();
}
/* 剪影：除了序章認識的火龍，其他心風獸在親子第一次進入牠的據點任務前，都只顯示剪影 */
/* 這支手機見過／安撫過哪些心風獸：開場主畫面跟著解鎖（登出也保留） */
function titleBeasts() {
  const rec = ls.get('titleBeasts', {}), p = S && S.progress;
  if (p) Object.keys(C.CREATURES).forEach(k => { const c = C.CREATURES[k];
    if (friendDone(c.zone)) rec[k] = 'calm';
    else if ((p.stamps || []).some(x => x.type === 'site' && x.zone === c.zone)) { if (rec[k] !== 'calm') rec[k] = 'mid'; }
    else if (!rec[k] && ((p.revealed || {})[k] || (k === 'dragon' && (p.introDone || (p.met || {}).dragon)))) rec[k] = 'seen'; });
  ls.set('titleBeasts', rec); return rec;
}
/* 登出以後，開場的風車也要維持上次的樣子，所以記在這支手機 */
function titleMill() {
  if (S && S.session && S.progress) ls.set('titleMill', bladeData());
  return ls.get('titleMill', null) || ZONE_ORDER.map(z => ({ color: Z(z).color, on: [false, false, false] }));
}
function beastSeen(k) {
  const c = C.CREATURES[k]; if (!c || k === 'dragon') return true;
  const p = S && S.progress; if (!p) return false;
  return !!((p.revealed || {})[k]) || (p.stamps || []).some(x => x.type === 'site' && x.zone === c.zone);
}
function revealBeast(k) { if (!k || beastSeen(k)) return; P().revealed = Object.assign(P().revealed || {}, { [k]: Date.now() }); save(false); }
function silhouettes(root) {
  const hide = new Set(); Object.keys(C.CREATURES).forEach(k => { if (!beastSeen(k)) { const c = C.CREATURES[k]; [c.idle, c.mid, c.calm].forEach(u => u && hide.add(u)); } });
  (root || document).querySelectorAll('img').forEach(im => { const on = im.hasAttribute('data-sil') || (hide.has(im.getAttribute('src')) && !im.closest('.kv-stage2')); im.classList.toggle('sil', on); if (on) im.alt = '還沒見過的心風獸'; });
}
new MutationObserver(() => { silhouettes(); fitSoon(); }).observe(document.body, { childList: true, subtree: true });

/* v1.2.12 長按標題 3 秒：先按對秘笈（左右左右上下AB）才打開試玩選單，只告訴社工；畫面上故意不寫任何說明。
   只是好玩的小鎖，程式碼看得到答案；裡面只有這支手機的試玩資料，不要拿來保護家庭資料 */
const CHEAT = 'LRLRUDAB';
function cheatPad() {
  navigator.vibrate && navigator.vibrate(40);
  let seq = '';
  const o = overlay(`<div class="center stack"><div class="cheat-dots" role="status" aria-label="已按 0 下">${'<i></i>'.repeat(CHEAT.length)}</div>
    <div class="cheat-pad">${[['U', '上', 0], ['L', '左', -90], ['R', '右', 90], ['D', '下', 180]].map(([k, t, r]) => `<button type="button" class="btn soft" data-k="${k}" aria-label="${t}"><svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${r}deg)"><path d="M12 20V5M5 12l7-7 7 7"/></svg></button>`).join('')}${['B', 'A'].map(k => `<button type="button" class="btn ab" data-k="${k}">${k}</button>`).join('')}</div>
    <button class="btn ghost" id="ch-no">取消</button></div>`);
  const box = o.querySelector('.cheat-dots');
  const draw = () => { [...box.children].forEach((d, i) => d.classList.toggle('on', i < seq.length)); box.setAttribute('aria-label', `已按 ${seq.length} 下`); };
  o.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    if (seq.length >= CHEAT.length) return;
    seq += b.dataset.k; SND.sfx('soft'); draw(); box.classList.remove('no');
    if (seq.length < CHEAT.length) return;
    if (seq === CHEAT) { SND.sfx('chime'); setTimeout(() => { if (o.isConnected) { o.remove(); demoMenu(); } }, 350); }
    else setTimeout(() => { seq = ''; draw(); box.classList.add('no'); }, 350);
  });
  o.querySelector('#ch-no').onclick = () => o.remove();
}
/* v0.9.5 試玩選單（長按標題 3 秒、輸入秘笈後）：選「全據點通關」或「從頭開始」。兩種都是試玩隊，資料只存在這支手機，不會送到後台 */
function demoMenu() {
  const o = overlay(`<div class="center stack"><h2>試玩模式</h2><p class="hint">資料只存在這支手機。</p>
    <button class="btn" id="dm-all">全據點通關</button><p class="hint" style="margin:0 0 8px">所有據點和委託都完成了，五隻心風獸都是好朋友，直接看全部內容。</p>
    <button class="btn soft" id="dm-new">從頭開始</button><p class="hint" style="margin:0 0 8px">從吹風車、序章和創角開始，一步一步玩。</p>
    <label class="remember"><input type="checkbox" id="dm-sim" ${ls.get('strictSim', false) ? 'checked' : ''}> 跟正式家庭一樣，不能跳過</label>
    <button class="btn ghost" id="dm-no">取消</button></div>`);
  o.querySelector('#dm-sim').onchange = e => ls.set('strictSim', e.target.checked);
  o.querySelector('#dm-all').onclick = () => { o.remove(); toast('進入全據點通關模式'); startCleared(); };
  o.querySelector('#dm-new').onclick = () => { o.remove(); toast('進入試玩模式，從頭開始'); startDemo(true); };
  o.querySelector('#dm-no').onclick = () => o.remove();
}
const guestS = (avatar, progress) => ({ session: { token: 'guest', teamName: '試玩隊' }, team: { code: '試玩', name: '試玩隊', kid: '' }, avatar: avatar || null, progress });
function startDemo(fresh) {
  entered = true;
  if (!fresh && S.session && S.session.token === 'guest' && (P().introDone || P().stamps.length)) return boot();
  if (fresh) { ls.del('titleBeasts'); ls.del('titleMill'); }
  S = guestS(null, Object.assign(blank(), { tutorialDone: true, unlocked: { L04: Date.now() } }));
  save(false);
  onboarding(() => go('home'));
}
/* 全據點通關：每個據點都蓋好章（3 顆星）、委託都做過、五隻心風獸都是好朋友、禮物和配飾都拿到了 */
function clearedProgress() {
  const t0 = Date.now() - 30 * 864e5, day = 864e5, all = {};
  const p = Object.assign(blank(), { tutorialDone: true, introDone: true, prologueDone: true, cleared: true,
    seen: FEATURES.map(f => f.id), met: {}, revealed: {}, friends: {}, accGot: {}, gifts: [], errands: [], moves: ['balloon'] });
  let k = 0;
  ZONE_ORDER.forEach(z => {
    const cr = Z(z).creature, c = C.CREATURES[cr];
    p.met[cr] = p.revealed[cr] = t0;
    C.LOCATIONS.filter(l => l.zone === z && l.active !== false).sort((a, b) => !!b.lead - !!a.lead).forEach(l => {
      const at = t0 + (k++) * day;
      all[l.id] = at; p.tasks[l.id] = [{ mood: 'calm', at }, { at }, { at }];
      p.stamps.push({ type: 'site', id: l.id, zone: z, name: l.name, stars: 3, at });
      p.cards.unshift({ id: l.id, zone: z, title: l.name, mood: 'calm', text: '全據點通關示範：這裡會放親子在據點寫下的回憶。', creature: c ? c.name : '', at });
      const ch = STORY.CHAPTERS[l.id]; if (ch && ch.gift) p.gifts.push(ch.gift.id);
    });
    p.friends[z] = p.accGot[z] = t0 + k * day;
  });
  p.unlocked = all;
  STORY.ERRANDS.forEach((e, i) => {
    const at = t0 + i * day + 3600e3;
    p.errands.push({ id: e.id, zone: e.zone, creature: e.creature, title: e.title, mood: 'happy', note: '', at });
    p.stamps.push({ type: 'foot', id: 'E' + at, zone: e.zone, name: e.title, at });
  });
  p.skills = {}; Object.keys(C.SKILLS).forEach(id => { p.skills[id] = { lv: 2, uses: C.SKILL_UP || 0, at: t0 }; });
  return p;
}
function startCleared() {
  entered = true;
  /* 已經是試玩隊、角色也做好了：沿用角色，不用再創一次 */
  const av = S.session && S.session.token === 'guest' && S.avatar && S.avatar.guide && S.avatar.guide.title ? S.avatar : null;
  S = guestS(av, clearedProgress());
  save(false);
  /* 五個領地的禮物配飾都送到了：小旅人一起戴上 */
  const wearAll = () => { const w = {}; Object.keys(C.AVATAR.accItems).forEach(id => { const it = C.AVATAR.accItems[id]; if (it.zone) w[it.slot] = id; });
    KIDS().forEach(k => { k.wear = Object.assign({}, A.wearOf(k), w); k.acc = undefined; }); save(false); };
  if (av) { wearAll(); return go('home'); }
  createCharacters(() => { wearAll(); go('home'); });
}

function register() {
  /* v1.2.4 一頁只問一件事：先取名字，再設密碼 */
  let name = '', lost = '';
  const askName = err => {
    show(`${back()}<div class="q1"><h2>我們的旅隊叫什麼？</h2><form id="f"><input id="tn" maxlength="12" autocomplete="off" aria-label="旅隊名稱" placeholder="一起想一個" value="${esc(name)}"><p class="err" id="er">${esc(err || '')}</p><button class="btn">下一步</button></form></div>`, { cls: 'bal' });
    $('[data-go]').onclick = login;
    $('#f').onsubmit = e => { e.preventDefault(); name = $('#tn').value.trim(); if (!name) return $('#er').textContent = '請幫旅隊取個名字。'; askPin(); };
  };
  const askPin = () => {
    show(`${back()}<div class="q1"><h2>設 4 個數字的密碼</h2><form id="f" novalidate><input id="pn" class="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" aria-label="4 位數密碼"><p class="err" id="er"></p><button class="btn">建立旅隊</button></form></div>`, { cls: 'bal' });
    $('[data-go]').onclick = () => askName();
    $('#f').onsubmit = make;
  };
  const make = async e => {
    e.preventDefault();
    const pin = $('#pn').value.trim();
    if (!/^\d{4}$/.test(pin)) return $('#er').textContent = '密碼要是 4 個數字。';
    const b = $('#f .btn'); b.disabled = true; b.textContent = '建立中…';
    try {
      let r;
      /* 上一次送出後斷線（例如關螢幕），其實可能已經建好了：名字被用掉時，用同一組密碼登入看看 */
      try { r = await API.call('register', { teamName: name, kidName: '', pin }); }
      catch (e1) { if (e1.net) lost = name; if (e1.net || lost !== name) throw e1; try { r = await API.call('login', { teamName: name, pin }); } catch (e2) { throw e1; } }
      S = { session: { token: r.token, teamName: r.team.name }, team: r.team, avatar: null, progress: blank() };
      ls.set('session', S.session); ls.set('lastTeam', r.team.name); save(false); entered = true;
      const o = overlay(`<div class="center stack"><h2>拍照記下來</h2>
        <p class="hint">旅隊名稱</p><p class="hand" style="font-size:34px;margin:0">${esc(r.team.name)}</p>
        <p class="hint">密碼</p><p class="hand" style="font-size:40px;letter-spacing:.3em;margin:0">${esc(pin)}</p>
        <button class="btn">我記好了</button></div>`);
      o.querySelector('.btn').onclick = () => { o.remove(); boot(); };
    } catch (err) { if (/名|隊/.test(err.message) && !/密碼/.test(err.message)) return askName(err.message); $('#er').textContent = err.message; b.disabled = false; b.textContent = '建立旅隊'; }
  };
  askName();
}

function login() {
  const saved = ls.get('lastTeam', ''), savedPin = saved && ls.get('savedPin', null);
  const pin0 = savedPin && savedPin.team === saved ? atob(savedPin.p) : '';
  show(`${back()}<h2>進入旅隊</h2>
  <form id="f"><label for="tn">旅隊名稱</label><input id="tn" required maxlength="12" autocomplete="username" placeholder="例如：小星星隊" value="${esc(saved)}">
  <label for="pn">4 位數密碼</label><input id="pn" class="pin" type="password" inputmode="numeric" maxlength="4" required autocomplete="current-password" value="${esc(pin0)}">
  <label class="remember"><input type="checkbox" id="rm" ${saved || !ls.get('forgetTeam', false) ? 'checked' : ''}> 記住旅隊名稱</label>
  <label class="remember"><input type="checkbox" id="rp" ${pin0 ? 'checked' : ''}> 記住密碼</label>
  <p class="hint" id="rpw" style="margin:2px 0 0" ${pin0 ? '' : 'hidden'}>借別人手機前，記得取消。</p>
  <p class="err" id="er" style="margin:4px 0"></p><button class="btn">進入遊戲</button></form>
  <button class="btn ghost" id="fg" style="min-height:40px">忘記密碼？</button>
  <div class="login-more">
    <div class="row"><button class="btn soft" id="b-new">建立新旅隊</button></div></div>`);
  $('[data-go]').onclick = welcome; $('#fg').onclick = recover; $('#b-new').onclick = register;
  if (saved && !pin0) setTimeout(() => $('#pn') && $('#pn').focus(), 50);
  $('#rp').onchange = () => { if ($('#rp').checked) $('#rm').checked = true; $('#rpw').hidden = !$('#rp').checked; };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const name = $('#tn').value.trim(), b = $('#f .btn'); b.disabled = true;
    try {
      const r = await API.call('login', { teamName: name, pin: $('#pn').value });
      if ($('#rm').checked) { ls.set('lastTeam', r.team.name); ls.del('forgetTeam'); } else { ls.del('lastTeam'); ls.set('forgetTeam', true); }
      if ($('#rp').checked && $('#rm').checked) ls.set('savedPin', { team: r.team.name, p: btoa($('#pn').value) }); else ls.del('savedPin');
      const st0 = ls.get('stash', null), old = [S, st0].find(x => x && x.team && x.team.code === r.team.code);
      S = { session: { token: r.token, teamName: r.team.name }, team: r.team, avatar: r.avatar || null, progress: Object.assign(blank(), r.progress || {}), paper: r.paper || [] };
      try { if (old && old.team && old.team.code === r.team.code) {
        /* 手機裡的進度比後台新（最後幾步還沒傳上去、或沒有網路）：用手機裡的，不會倒退 */
        const p0 = old.progress || {}, p1 = S.progress;
        if (p0.ts && p0.ts > (p1.ts || 0)) { restoreMedia(p0, p1); S.progress = Object.assign(blank(), p0); S.avatar = old.avatar || S.avatar; setTimeout(save, 0); }
        else { restoreMedia(p1, p0); ['run', 'erun'].forEach(k => { if (!p1[k] && !p1.ts && p0[k] && !(p1.stamps || []).some(s => s.id === p0[k].loc)) p1[k] = p0[k]; }); }
      } } catch (x) {}
      ls.del('stash');
      ls.set('session', S.session); const ts = S.progress.ts; save(false); if (ts) { P().ts = ts; ls.set('state', S); } entered = true; boot();
    } catch (err) { $('#er').textContent = err.message; b.disabled = false; }
  };
}

/* 社工登入（v0.9.2 起放在風之家 ⚙️ 設定裡，原本登入頁下方的小字拿掉了）。要管理密碼才進得去，家長進不來 */
function openStaff() {
  if (!window.XFL_ADMIN) return toast('社工管理還沒載入，請重新整理');
  const app = document.getElementById('app');
  const d = document.createElement('div'); d.className = 'staff-layer'; d.innerHTML = '<main class="screen" id="staffm"></main>';
  document.body.appendChild(d); app.hidden = true;
  XFL_ADMIN.open(d.querySelector('main'), () => { d.remove(); app.hidden = false; boot(); });
}

/* 社工公告：回到風之家時，有新的公告就跳出來一次（14 天內、還沒看過的最新一則） */
let noticeChecked = false;
function staffNotice() {
  if (noticeChecked || !S.session) return; noticeChecked = true;
  API.call('feed').then(f => {
    const p = (f.posts || []).find(x => (x.staff || x.kind === 'note') && !x.demo && x.at > Date.now() - 14 * 864e5);
    if (!p || ls.get('seenNotice', '') === p.id) return;
    /* 正在看別的視窗或不在風之家：下次回到風之家再跳 */
    if (document.querySelector('.overlay') || !document.querySelector('#gear')) { noticeChecked = false; return; }
    ls.set('seenNotice', p.id); SND.sfx('chime');
    const o = overlay(`<div class="stack"><div class="role-ribbon guide">社工老師的公告</div><p style="font-size:19px;white-space:pre-wrap">${esc(p.text)}</p><p class="hint" style="margin:0">${esc(p.team || '社工')}・${when(p.at)}・之後在「風車村」也看得到</p><button class="btn" id="ok">知道了</button></div>`);
    o.querySelector('#ok').onclick = () => o.remove();
  }).catch(() => { noticeChecked = false; });
}

function recover() {
  show(`${back()}<h2>忘記密碼</h2>
  <div class="card center stack"><p style="font-size:20px">請找社工老師幫你重設密碼 🙂</p>
  <p class="hint">告訴社工老師你們的旅隊名稱，老師會給你一組新的 4 位數密碼。重設後，舊手機會自動登出。</p></div>
  <button class="btn" id="ok">回到登入</button>`);
  $('[data-go]').onclick = login; $('#ok').onclick = login;
}

/* ---------- 稱呼：讓畫面叫對名字 ---------- */
/* 兄弟姊妹模式：一個旅隊 1 到 3 位小旅人。avatar.kids 是全部；avatar.kid 永遠指向第一位（舊資料、後台相容） */
let CUR = null; /* 章節裡現在輪到哪一位小旅人 */
const kidsOf = av => !av ? [] : (av.kids && av.kids.length ? av.kids : (av.kid ? [av.kid] : []));
const KIDS = () => kidsOf(S.avatar);
const joinNames = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join('、') + '和' + a[a.length - 1];
const kidsName = () => joinNames(KIDS().map(k => k.name).filter(Boolean)) || (S.team && S.team.kid) || '小旅人';
const kidName = () => { const ks = KIDS(); return ks.length > 1 && CUR != null ? ks[CUR % ks.length].name : kidsName(); };
const kidsSVG = () => KIDS().map(k => A.person(k, 'kid')).join('');
const manyCls = () => KIDS().length > 1 ? ' many' : '';
/* 換下一位小旅人：每次把手機交給孩子就輪一次，跨章節也接著輪，不比較誰比較厲害 */
function takeTurn() { const ks = KIDS(); if (ks.length < 2) return null; const t = P().turn || 0; CUR = t % ks.length; P().turn = t + 1; save(false); return ks[CUR]; }
function normKids(av) {
  av = av || S.avatar;
  if (av && av.kids && av.kids.length) av.kid = av.kids[0];
  /* v0.5.3：舊存檔只有一個配飾編號（acc），換成分部位的 wear；acc 設成 undefined，存檔時就不會留下 */
  if (av) [av.guide, av.kid, ...(av.kids || [])].forEach(p => { if (p && !p.wear) { p.wear = A.wearOf(p); p.acc = undefined; } });
  return av;
}
const guideName = () => (S.avatar && S.avatar.guide && S.avatar.guide.title) || '大人';
const nm = html => (KIDS().length > 1 && CUR == null ? html.replace(/嚮導和小旅人/g, esc(joinNames([guideName(), ...KIDS().map(k => k.name)]))) : html).replace(/小旅人/g, esc(kidName())).replace(/嚮導/g, esc(guideName()));

/* ---------- 第一次進來：故事介紹 → 創角 → 出發 ---------- */
function onboarding(next) {
  const pages = STORY.PROLOGUE, st = P().story || {};
  const fin = () => { P().prologueDone = true; save(); next(); };
  const s = {
    blow: x => { inStory('blow', x); blowMill(() => s.pro({}), !!x.done, () => inStory('blow', { done: 1 })); },
    pro: x => storyPages(pages.slice(0, -1), { first: true, i: x.i, on: i => inStory('pro', { i }) }, () => s.make({})),
    make: x => { inStory('make', { d: x.d }); createCharacters(() => s.duo(), x.d, d => inStory('make', { d })); },
    duo: () => storyPages(pages.slice(-1), { duo: true, on: () => inStory('duo') }, () => s.card()),
    card: () => { inStory('card'); travelerCard(() => introRest(fin, {})); }
  };
  const k = !S.avatar && ['duo', 'card'].includes(st.k) ? 'make' : st.k;
  (s[k] || s.blow)(st);
}
/* 序章每走一步就存檔：k 是第幾段，x 是那一段裡的位置 */
function inStory(k, x) { P().story = Object.assign({}, x, { k }); save(); here('intro'); }
/* 創角之後的序章：火星、氣球呼吸、認識小焰（中途離開，下次從同一段接著玩） */
function introRest(fin, from) {
  const st = from || P().story || {};
  const s = {
    spark: x => { inStory('spark', x); sparkEvent(() => s.breath({}), x, y => inStory('spark', y)); },
    breath: x => { inStory('breath', x); balloonBreath(() => s.cliff({}), x, y => inStory('breath', y)); },
    cliff: x => { inStory('cliff', x); introCliff(fin, x, y => inStory('cliff', y)); }
  };
  (s[st.k] || s.spark)(s[st.k] ? st : {});
}

function storyPages(pages, opt, done) {
  let i = Math.min(opt.i || 0, pages.length - 1); const cr = C.CREATURES;
  const art0 = sc => sc === 'beasts'
    ? `<div class="pro-beasts five">${['dragon', 'giant', 'ghost', 'vine', 'keeper'].map(k => `<img src="${cr[k].idle}" alt="還沒見過的心風獸" class="sil" data-sil>`).join('')}</div>`
    : sc === 'duo' && S.avatar ? `<div class="duo-static${manyCls()}">${kidsSVG()}${A.person(S.avatar.guide, 'guide')}</div>` : '';
  const draw = () => {
    if (opt.on) opt.on(i);
    const p = pages[i];
    const art = sc => p.img ? `<div class="pro-beasts one"><img src="${p.img}" alt=""></div>` : art0(sc);
    SND.bgm('story'); if (i) SND.sfx('page');
    const text = opt.duo ? p.text.replace('小旅人和嚮導', `${kidsName()}和${guideName()}`) : p.text;
    const last = i === pages.length - 1;
    const btn = opt.duo ? '我們出發！' : last && opt.first ? '換我們上場' : last && opt.endBtn ? opt.endBtn : '下一頁';
    show(`<div class="pro ${p.scene}"><div class="scene pro-scene ${p.scene === 'village' || p.scene === 'duo' ? '' : 'grey'}"><div class="sun"></div><div class="layer far">${A.layers.far}</div><div class="layer mid">${A.layers.mid}</div><div class="layer near ${p.scene === 'village' ? '' : 'still'}">${A.layers.near}</div><div class="pro-mill">${A.windmill(ZONE_ORDER.map(z => ({ color: Z(z).color, n: p.scene === 'village' ? 3 : 0 })))}</div>${art(p.scene)}</div>
      <div class="pro-box">
      <p class="story-text hand" data-auto>${esc(text)}</p>
      ${pages.length > 1 ? `<div class="dots">${pages.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}
      <button class="btn" id="n">${esc(btn)}</button>${opt.first && i === 0 && !strict() ? '<button class="btn ghost" id="sk">跳過故事，直接創角</button>' : ''}${opt.endBtn && !last ? '<button class="btn ghost" id="sk">先' + esc(opt.endBtn) + '</button>' : ''}</div></div>`, { cls: 'profull' });
    $('#n').onclick = () => { if (++i < pages.length) draw(); else done(); };
    const sk = $('#sk'); if (sk) sk.onclick = done;
  };
  draw();
}

/* 依稱謂、性別、年齡給一個起始外型（之後都能改） */
function suggestLook(who, p) {
  const PA = C.AVATAR;
  if (who === 'guide') {
    const old = /阿嬤|阿公|外婆|外公/.test(p.title) || /^[67]/.test(p.age || '');
    const fem = p.gender === '女' || /媽媽|阿嬤|外婆|阿姨|姑姑|姊姊/.test(p.title);
    return { skin: PA.skin[1], hair: fem ? (old ? 3 : 4) : 0, hc: old ? PA.hairColor[2] : PA.hairColor[0], wear: old ? { face: 'glasses' } : {}, outfit: fem ? PA.outfit[4] : PA.outfit[5] };
  }
  const g = p.gender;
  return { skin: PA.skin[0], hair: g === '女' ? 1 : g === '男' ? 0 : 2, hc: PA.hairColor[0], wear: g === '女' ? { head: 'star' } : { head: 'hat' }, outfit: PA.outfit[0] };
}

function createCharacters(done, d, keep = () => {}) {
  const P0 = C.PROFILE, prev = S.avatar || {};
  const g = Object.assign({ title: '', other: '', gender: '', age: '' }, prev.guide || {});
  const prevKids = kidsOf(prev);
  const ks = prevKids.length ? prevKids.map(x => Object.assign({ name: '', gender: '', age: 5 }, x)) : [{ name: (S.team && S.team.kid) || '', gender: '', age: 5 }];
  let cur = 0;
  if (g.title && !P0.titles.includes(g.title)) { g.other = g.title; g.title = '其他'; }
  /* v1.2.4 一頁只問一件事，點了就到下一題。qs 是目前要問的題目，q 是第幾題 */
  let q = 0;
  if (d && d.ks && d.ks.length) { Object.assign(g, d.g); ks.splice(0, ks.length, ...d.ks); cur = Math.min(d.cur || 0, ks.length - 1); q = Math.min(d.q || 0, 6); }
  const chips = (list, val) => `<div class="opts big">${list.map(v => `<button type="button" class="${String(val) === String(v) ? 'on' : ''}" data-v="${esc(String(v))}">${esc(String(v))}</button>`).join('')}</div>`;
  const kidLabel = () => ks[cur].name || '小旅人';
  const qs = () => [
    { h: '孩子平常叫你什麼？', note: '社工老師看得到', chips: P0.titles, get: () => g.title, set: v => { g.title = v; }, other: true },
    { h: '你的性別', chips: P0.genders, get: () => g.gender, set: v => { g.gender = v; } },
    { h: '你的年齡', chips: P0.adultAges, get: () => g.age, set: v => { g.age = v; } },
    { h: ks.length > 1 ? `第 ${cur + 1} 位小旅人叫什麼？` : '小旅人叫什麼？', input: '例如：小米', max: 8, get: () => ks[cur].name, set: v => { ks[cur].name = v; }, err: '請幫小旅人取個名字。' },
    { h: `${kidLabel()}的性別`, chips: P0.genders, get: () => ks[cur].gender, set: v => { ks[cur].gender = v; } },
    { h: `${kidLabel()}幾歲？`, age: true, get: () => ks[cur].age },
    { h: '還有別的小旅人嗎？', more: true }
  ];
  const s1 = () => {
    keep({ g, ks, cur, q });
    const list = qs(), it = list[q], next = () => { q++; s1(); };
    const isOther = it.other && g.title === '其他';
    const body = it.chips ? chips(it.chips, it.get()) + (isOther ? `<input id="oti" maxlength="6" placeholder="例如：乾媽、奶奶" value="${esc(g.other)}" style="margin-top:12px">` : '')
      : it.input ? `<input id="kn" maxlength="${it.max}" autocomplete="off" placeholder="${it.input}" value="${esc(it.get())}">`
      : it.age ? `<div class="age-step big"><button type="button" id="am" aria-label="少一歲">－</button><b id="av">${it.get()}</b><span>歲</span><button type="button" id="ap" aria-label="多一歲">＋</button></div>`
      : `<div class="kid-list">${ks.map((k, i) => `<div><b class="hand">${esc(k.name)}</b><span>${k.age} 歲</span>${ks.length > 1 ? `<button type="button" data-del="${i}" aria-label="拿掉${esc(k.name)}">✕</button>` : ''}</div>`).join('')}</div>${ks.length < 3 ? '<button type="button" class="btn soft" id="add">＋ 再加一位</button>' : ''}`;
    show(`${q ? '<button class="btn ghost back" id="b">← 上一步</button>' : ''}<div class="q1"><div class="ch-dots">${list.map((_, k) => `<i class="${k < q ? 'd' : k === q ? 'o' : ''}"></i>`).join('')}</div><h2>${esc(it.h)}</h2>${it.note ? `<p class="hint center" style="margin:0">${it.note}</p>` : ''}${body}<p class="err" id="er"></p>${!it.chips || isOther || it.get() ? `<button class="btn" id="n">${it.more ? '沒有了，去打扮' : '下一步'}</button>` : ''}</div>`, { cls: 'bal' });
    $$('[data-v]').forEach(b => b.onclick = () => { it.set(b.dataset.v); it.other && g.title === '其他' ? s1() : next(); });
    const [lo, hi] = P0.kidAge, k = ks[cur];
    if (it.age) { $('#am').onclick = () => { k.age = Math.max(lo, k.age - 1); $('#av').textContent = k.age; }; $('#ap').onclick = () => { k.age = Math.min(hi, k.age + 1); $('#av').textContent = k.age; }; }
    const bk = $('#b'); if (bk) bk.onclick = () => { if (q === 3 && cur) { if (!ks[cur].name) ks.splice(cur, 1); cur = ks.length - 1; q = 6; } else q--; s1(); };
    const add = $('#add'); if (add) add.onclick = () => { ks.push({ name: '', gender: '', age: 5 }); cur = ks.length - 1; q = 3; s1(); };
    $$('[data-del]').forEach(b => b.onclick = () => { ks.splice(+b.dataset.del, 1); cur = Math.min(cur, ks.length - 1); s1(); });
    const n = $('#n'); if (n) n.onclick = () => {
      if (isOther) { g.other = $('#oti').value.trim(); if (!g.other) return $('#er').textContent = '請寫下孩子怎麼叫你。'; }
      if (it.input) { const v = $('#kn').value.trim(); if (!v) return $('#er').textContent = it.err; it.set(v); }
      if (!it.more) return next();
      /* 中途按上一步離開、還沒填完的小旅人，先回去補 */
      const bad = ks.findIndex(x => !x.name || !x.gender);
      if (bad >= 0) { cur = bad; q = ks[bad].name ? 4 : 3; return s1(); }
      s3();
    };
  };
  const s3 = () => {
    const gTitle = g.title === '其他' ? g.other : g.title;
    const keepLook = (who, p) => prev[who] && prev[who].skin && prev[who].gender === p.gender ? prev[who] : suggestLook(who, p);
    const av = {
      guide: Object.assign({}, keepLook('guide', { ...g, title: gTitle }), { title: gTitle, gender: g.gender, age: g.age }),
      kids: ks.map((k, i) => Object.assign({}, prevKids[i] && prevKids[i].skin && prevKids[i].gender === k.gender ? prevKids[i] : suggestLook('kid', k), { name: k.name, gender: k.gender, age: k.age }))
    };
    av.kid = av.kids[0];
    dress(av);
  };
  const dress = av => {
    avatarEditor(true, av, () => {
      S.avatar = av;
      if (S.team) S.team.kid = joinNames(av.kids.map(x => x.name));
      save(); done();
    }, s1, () => keep({ g, ks, cur, q, av }));
  };
  d && d.av && d.av.guide ? dress(d.av) : s1();
}

function travelerCard(next) {
  const a = S.avatar;
  const o = overlay(`<div class="center stack"><h2>旅人證發好了！</h2>
    <div class="idcard"><div class="id-head">心之風旅　旅人證</div>
      ${KIDS().map(k => `<div class="id-row"><div class="id-pic">${A.person(k, 'kid')}</div><div><b class="hand">${esc(k.name)}</b><small>小旅人・${esc(String(k.age))} 歲</small></div></div>`).join('')}
      <div class="id-row"><div class="id-pic">${A.person(a.guide, 'guide')}</div><div><b class="hand">${esc(a.guide.title)}</b><small>嚮導・${esc(a.guide.age)}</small></div></div>
      <div class="id-foot">${esc((S.team && S.team.name) || '')}　出發日 ${new Date().toLocaleDateString('zh-TW')}</div></div>
    ${iBtn('社工老師看得到稱謂、性別和年齡，用來了解參加的家庭，看不到孩子說的話和錄音。|之後在「家」可以換裝。')}
    <button class="btn">出發</button></div>`);
  o.querySelector('.btn').onclick = () => { o.remove(); next(); };
}

/* ---------- 創角 ---------- */
function avatarEditor(first, given, onDone, onBack, onDraw) {
  const av = normKids(given || (S.avatar ? JSON.parse(JSON.stringify(S.avatar)) : { kid: suggestLook('kid', {}), guide: suggestLook('guide', { title: '' }) }));
  const kl = kidsOf(av);
  let who = 'k0', cat = 'hair';
  /* 一屏原則：五種裝扮分成小分頁，一次只看一種；配飾再分部位小分頁，每個部位戴一件，可以同時戴好幾個部位 */
  const CATS = [['hair', '髮型'], ['hc', '髮色'], ['skin', '膚色'], ['outfit', '衣服'], ['acc', '配飾']];
  const SLOTS = C.AVATAR.accSlots, ITEMS = C.AVATAR.accItems;
  let slot = SLOTS[0][0];
  /* solo 配飾（小風球）全隊只能一個人戴：誰戴著，其他人的按鈕就顯示「已被誰配戴」，要先從那個人身上拿下來 */
  const MEM = () => [...kl.map(k => [k, k.name || '小旅人']), [av.guide, (av.guide && av.guide.title) || '嚮導']];
  const holder = (id, a) => { const m = MEM().find(([p]) => p && p !== a && p.wear && p.wear[ITEMS[id].slot] === id); return m && m[1]; };
  Object.keys(ITEMS).filter(id => ITEMS[id].solo).forEach(id => { let seen = false;   /* 舊存檔可能好幾個人都戴著：留第一個 */
    MEM().forEach(([p]) => { if (p && p.wear && p.wear[ITEMS[id].slot] === id) { if (seen) p.wear = Object.assign({}, p.wear, { [ITEMS[id].slot]: undefined }); seen = true; } }); });
  const draw = () => {
    if (onDraw) onDraw();
    const a = who === 'guide' ? av.guide : kl[+who.slice(1)];
    const OPT = {
      skin: () => `<div class="opts">${C.AVATAR.skin.map(c => `<button class="sw ${a.skin === c ? 'on' : ''}" data-k="skin" data-v="${c}" style="background:${c}" aria-label="膚色"></button>`).join('')}</div>`,
      hair: () => `<div class="opts">${C.AVATAR.hair.map((h, i) => `<button class="${a.hair === i ? 'on' : ''}" data-k="hair" data-v="${i}">${esc(h)}</button>`).join('')}</div>`,
      hc: () => `<div class="opts">${C.AVATAR.hairColor.map(c => `<button class="sw ${(a.hc || C.AVATAR.hairColor[0]) === c ? 'on' : ''}" data-k="hc" data-v="${c}" style="background:${c}" aria-label="髮色"></button>`).join('')}</div>`,
      acc: () => { const wr = a.wear || (a.wear = {});
        return `<div class="acc-slots">${SLOTS.map(([k, t]) => `<button data-slot="${k}" class="${slot === k ? 'on' : ''}">${t}${wr[k] ? '<i></i>' : ''}</button>`).join('')}</div>
        <div class="opts"><button class="${!wr[slot] ? 'on' : ''}" data-acc="">不戴</button>${Object.keys(ITEMS).filter(id => ITEMS[id].slot === slot).map(id => accUnlocked(id) ? (ITEMS[id].solo && holder(id, a) ? `<button class="acc-opt locked-opt" data-taken="${esc(holder(id, a))}"><img src="assets/acc/${id}.webp" alt="">已被${esc(holder(id, a))}配戴</button>` : `<button class="acc-opt ${wr[slot] === id ? 'on' : ''}" data-acc="${id}"><img src="assets/acc/${id}.webp" alt="">${esc(ITEMS[id].name)}</button>`) : `<button class="acc-opt locked-opt" data-need="${esc(Z(ITEMS[id].zone).name)}"><img src="assets/acc/${id}.webp" alt="" class="sil">🔒 ${esc(ITEMS[id].name)}</button>`).join('')}</div>`; },
      outfit: () => `<div class="opts">${C.AVATAR.outfit.map(c => `<button class="sw ${a.outfit === c ? 'on' : ''}" data-k="outfit" data-v="${c}" style="background:${c}" aria-label="衣服顏色"></button>`).join('')}</div>`
    };
    show(`${first ? (given ? '<div class="steps"><i class="on"></i><i class="on"></i><i class="on"></i></div>' : '') : back('house')}<h2>${first ? '打扮我們的角色' : '換裝'}</h2>
    <div class="preview${kl.length > 1 ? ' many' : ''}">${kl.map(k => A.person(k, 'kid')).join('')}${A.person(av.guide, 'guide')}</div>
    <div class="seg">${kl.map((k, i) => `<button data-w="k${i}" class="${who === 'k' + i ? 'on' : ''}">${esc(k.name || '小旅人')}</button>`).join('')}<button data-w="guide" class="${who === 'guide' ? 'on' : ''}">${esc((av.guide && av.guide.title) || '嚮導')}</button></div>
    <div class="av-cats">${CATS.map(([k, t]) => `<button data-cat="${k}" class="${cat === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="av-opts">${OPT[cat]()}</div>
    <div style="margin-top:12px" class="stack"><button class="btn" id="ok">${given ? '完成' : '完成'}</button>${onBack ? '<button class="btn ghost" id="bk">上一步</button>' : ''}</div>`);
    const bk = $('#bk'); if (bk) bk.onclick = onBack;
    $$('[data-w]').forEach(b => b.onclick = () => { who = b.dataset.w; draw(); });
    $$('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; draw(); });
    $$('[data-need]').forEach(b => b.onclick = () => toast(`修好${b.dataset.need}的葉片就能戴`));
    $$('[data-taken]').forEach(b => b.onclick = () => toast(`小風球只能跟著一個人，要先讓${b.dataset.taken}拿下來`));
    $$('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; a[k] = k === 'hair' ? +b.dataset.v : b.dataset.v; draw(); });
    $$('[data-slot]').forEach(b => b.onclick = () => { slot = b.dataset.slot; draw(); });
    $$('[data-acc]').forEach(b => b.onclick = () => { a.wear = Object.assign({}, a.wear, { [slot]: b.dataset.acc || undefined }); draw(); });
    $('#ok').onclick = () => { if (onDone) return onDone(); S.avatar = normKids(Object.assign(S.avatar || {}, av)); save(); first ? boot() : go('house'); };
  };
  draw();
}

/* ---------- 新手關 ---------- */
function tutorial() {
  const card = CARD(C.TUTORIAL.cardId) || C.COMMUNITY_CARDS[0];
  show(`<div class="hero stack"><div class="beast"><img src="${C.CREATURES.dragon.calm}" alt="火龍"></div>
  <h2>${esc(C.TUTORIAL.title)}</h2><p>${esc(C.TUTORIAL.intro)}</p>
  <button class="btn" id="st">開始練習</button></div>`);
  $('#st').onclick = () => runCard({ zone: card.zone, title: card.title, guide: card.guide, note: card.note, onDone: r => {
    P().foot.push({ cardId: card.id, zone: card.zone, mood: r.mood, text: r.text, at: Date.now(), tutorial: true });
    const st = { type: 'foot', id: 'F-tutorial', zone: card.zone, name: '新手啟程', at: Date.now() };
    P().stamps.push(st); P().tutorialDone = true;
    addMemory({ id: 'tutorial', zone: card.zone, title: '新手啟程', ...r });
    save();
    API.call('checkin', { kind: 'foot', place: '新手啟程', zone: card.zone, mood: r.mood, text: r.text }).catch(() => {});
    ceremony(st, '第一個足跡章！', () => { installTip(); go('home'); });
  } });
}

/* 嚮導的紀錄：每個任務各有一題跟任務有關的提示（note: { by, q, ph }）。
   by:'kid' = 請孩子說、嚮導照著記；by:'guide' = 嚮導寫下自己的觀察。沒有設定時用通用題。 */
/* v1.2.4 筆記頁先放第一個問題，其他的收進「？」 */
function noteQ(q) {
  const t = String(q || '').replace(/^請小旅人說一說：/, ''), i = t.indexOf('？');
  return i < 0 ? { short: t, rest: '' } : { short: t.slice(0, i + 1), rest: t.slice(i + 1).trim() };
}
/* 給嚮導的話（可以問的問題、小提醒）平常收起來，點「聊一聊」或「？」才打開；用 | 分段，第一段是問題時字比較大 */
const iBtn = t => `<button type="button" class="chat-i" data-chat="${esc(t)}" aria-label="說明">？</button>`;
const chatBtn = (q, tip) => q || tip ? `<button type="button" class="chat-b" data-q="${esc(q || '')}" data-chat="${esc(tip || '')}"><span>💬</span><small>聊一聊</small></button>` : '';
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-chat]'); if (!b) return;
  e.preventDefault();
  const o = overlay(`<div class="stack chat-pop">${b.dataset.q ? `<p class="hint">可以這樣問</p><p class="hand chat-q">「${esc(b.dataset.q)}」</p>` : ''}${b.dataset.chat.split('|').filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}<button class="btn" id="ok">知道了</button></div>`);
  o.querySelector('#ok').onclick = () => o.remove();
});
function noteBox(n, id = 'nt') {
  n = n || { by: 'kid', q: '請小旅人說一說：今天他發現了什麼？把他說的話記下來。', ph: '例如：我發現慢慢來也可以做得很好' };
  const kid = n.by !== 'guide';
  const { short, rest } = noteQ(n.q);
  return `<div class="note-paper big-mic"><p class="note-q hand">${esc(short)}</p>${voiceBtn(id)}<textarea id="${id}" maxlength="100" placeholder="${esc(n.ph || '')}"></textarea><p class="hint"><b class="ncount" data-for="${id}">0 / ${NOTE_MIN}</b>　至少 ${NOTE_MIN} 個字<button type="button" class="chat-i" data-chat="${esc([kid ? '請小旅人說，嚮導照著記。' : '嚮導寫下自己看到的。', rest, '孩子不想說也可以照實寫。社工老師也會看到這段筆記。'].filter(Boolean).join('|'))}" aria-label="說明">？</button></p></div>`;
}
/* ---------- 必須完成（v0.5.0） ----------
   正式家庭：筆記要寫、關卡照片要拍、任務不能「先跳過」、故事不能跳過、小遊戲不能跳過（v1.1.1 起只有長按標題進來的示範隊能跳過）。
   試玩（保留跳過）：本機試玩版、按「直接試玩」、正式版隊名開頭是「測試」。
   開場的試玩選單（長按標題 3 秒、輸入秘笈）可以勾「跟正式家庭一樣」，自己試試必填的感覺（xfl.strictSim）。
   溫和例外照舊：冷泉不想碰也能完成、「只有一個人在」、風車改用手指轉、✕ 先離開（會存檔）。 */
const NOTE_MIN = 10;

/* ---------- 用說的代替打字（v0.8.5）：打字和說話兩種都保留 ----------
   手機支援「語音轉文字」：按 🎤 說話，說的話直接變成文字放進框框，家長可以再改；社工看到的是文字。
   不支援的手機：改成錄一段音（最長 60 秒），錄音只存在這支手機，框框裡自動寫一句「已錄音」讓筆記可以送出。 */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
const voiceBtn = id => (SR || canRec()) ? `<button type="button" class="vbtn" data-voice="${id}"><span>🎤</span>用說的</button><audio class="vplay" data-for="${id}" controls hidden></audio>` : '';
const VOICE = { stop: null };
function voiceStop() { if (VOICE.stop) { const f = VOICE.stop; VOICE.stop = null; try { f(); } catch (e) {} } }
function voiceSet(t, v) {
  const max = +t.getAttribute('maxlength') || 200; t.value = [...v].slice(0, max).join('');
  t.dispatchEvent(new Event('input', { bubbles: true }));
}
function voiceStart(b) {
  const t = document.getElementById(b.dataset.voice); if (!t) return;
  const label = b.innerHTML, on = txt => { b.classList.add('on'); b.innerHTML = `<span>⏹</span>${txt}`; }, off = () => { b.classList.remove('on'); b.innerHTML = label; };
  if (SR && !b.dataset.noSr) {
    const r = new SR(), base = t.value.trim();
    r.lang = 'zh-TW'; r.continuous = true; r.interimResults = true;
    let done = '', ended = false, freed = false;
    const free = () => { if (!freed) { freed = true; SND.mic(false); } };
    SND.mic(true);
    r.onresult = e => { let mid = ''; for (let k = e.resultIndex; k < e.results.length; k++) { const x = e.results[k]; if (x.isFinal) done += x[0].transcript; else mid += x[0].transcript; } voiceSet(t, (base ? base + '，' : '') + done + mid); };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        ended = true; off(); free();
        if (canRec()) { b.dataset.noSr = 1; b.innerHTML = '<span>🎤</span>用說的'; toast('這支手機不能把話變成文字，改成錄音：再按一次 🎤'); }
        else toast('沒有拿到麥克風權限，用打的就好');
      } else if (e.error === 'no-speech') toast('沒有聽到聲音，再按一次 🎤 試試看');
    };
    r.onend = () => { ended = true; off(); free(); if (VOICE.stop === stopIt) VOICE.stop = null; };
    const stopIt = () => { if (!ended) try { r.stop(); } catch (e) {} setTimeout(() => { if (!ended) { ended = true; off(); free(); try { r.abort(); } catch (e) {} } }, 1500); };   /* 關過螢幕後，手機有時不會通知「聽完了」，按鈕就一直停在錄音中 */
    try { r.start(); } catch (e) { free(); return; }
    VOICE.stop = stopIt; on('說完了，按這裡'); SND.hush();
    return;
  }
  /* 錄音版 */
  navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
    const rec = new MediaRecorder(stream), chunks = [];
    rec.ondataavailable = d => chunks.push(d.data);
    let tm = 0;
    rec.onstop = async () => {
      clearTimeout(tm); stream.getTracks().forEach(x => x.stop()); off();
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      if (blob.size < 1200) return toast('錄得太短了，再按一次 🎤');
      const key = `note:${t.id}:${Date.now()}`;
      await media.put(key, blob);
      t.dataset.audio = key;   /* 使用者決定：筆記錄音只留在這支手機，不上傳 */
      const pl = document.querySelector(`.vplay[data-for="${t.id}"]`); if (pl) { pl.src = URL.createObjectURL(blob); pl.hidden = false; }
      if (!t.value.includes('（已錄音')) voiceSet(t, (t.value.trim() ? t.value.trim() + ' ' : '') + '🎤（已錄音，錄音存在這支手機）');
      fitSoon();
    };
    const stopIt = () => { if (rec.state === 'recording') rec.stop(); else { stream.getTracks().forEach(x => x.stop()); off(); } };
    rec.start(); VOICE.stop = stopIt; on('錄好了，按這裡停'); SND.hush();
    tm = setTimeout(voiceStop, 60000);
  }).catch(() => toast('沒有拿到麥克風權限，用打的就好'));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.vbtn'); if (!b) return;
  e.preventDefault();
  if (b.classList.contains('on')) return voiceStop();
  voiceStop(); voiceStart(b);
});
const noteLen = v => [...String(v || '').replace(/\s/g, '')].length;
function isPlay() {
  if (ls.get('strictSim', false)) return false;
  const tn = (S && S.team && S.team.name) || (S && S.session && S.session.teamName) || '';
  return API.mode === 'local' || !!(S && S.session && S.session.token === 'guest') || /^\s*測試/.test(tn);
}
const strict = () => !isPlay();
const canSkipGame = () => facGuest() && !ls.get('strictSim', false);
/* 筆記還不夠：提示並回傳 true（擋住送出） */
function noteShort(id) {
  const t = $('#' + id); if (!t) return false;   /* v0.8：試玩也一樣，至少 10 個字 */
  const n = noteLen(t.value); if (n >= NOTE_MIN) return false;
  t.classList.add('need'); t.focus();
  toast(n ? `再多寫一點，至少 ${NOTE_MIN} 個字（現在 ${n} 個）` : '請先寫下筆記，才能送出喔');
  return true;
}
document.addEventListener('input', e => {
  const t = e.target; if (!t.matches || !t.matches('.note-paper textarea')) return;
  const c = document.querySelector(`.ncount[data-for="${t.id}"]`), n = noteLen(t.value);
  if (c) { c.textContent = n >= NOTE_MIN ? '✓ 可以送出了' : `${n} / ${NOTE_MIN}`; c.classList.toggle('ok', n >= NOTE_MIN); }
  if (n >= NOTE_MIN) t.classList.remove('need');
  ls.set('draft', { k: draftKey(t.id), v: t.value });
});
/* ---------- 任務三步：看卡、做事、回報 ---------- */
function runCard({ zone, title, guide, place, step0, onDone, onBack, note }) {
  const z = Z(zone);
  const card = (n) => `<div class="steps"><i class="on"></i><i class="${n > 0 ? 'on' : ''}"></i><i class="${n > 1 ? 'on' : ''}"></i></div>`;
  const s1 = () => {
    show(`${onBack ? back() : ''}${card(0)}<div class="taskcard" style="background:${z.color}">
      <span class="tag" style="background:#0002">${zIcon(zone)}${esc(z.name)}${place ? '・' + esc(place) : ''}</span>
      <div class="big hand">${esc(title)}</div>
      <div class="gd"><b>嚮導說：</b>${esc(guide)}</div><div class="wm">${zIcon(zone)}</div></div>
      <div style="margin-top:20px" class="stack"><button class="btn" id="n">我們去做！</button></div>`);
    $('#n').onclick = s2; if (onBack) $('[data-go]').onclick = onBack;
  };
  const s2 = () => {
    show(`${card(1)}<div class="center stack" style="padding-top:20px"><div class="person-wrap">${S.avatar ? A.person(S.avatar.kid, 'kid') : ''}</div>
      <h2>${esc(title)}</h2><p>${esc(guide)}</p><p class="hint">慢慢來，做完再按下面的按鈕。</p>
      <button class="btn" id="n">做完了！</button><button class="btn ghost" id="b">再看一次任務卡</button></div>`);
    $('.person-wrap svg') && ($('.person-wrap svg').style.width = '110px');
    $('#n').onclick = s3; $('#b').onclick = s1;
  };
  let mood = null, photo = null;
  const s3 = () => {
    show(`${card(2)}<h2>說出心情</h2><p>小旅人，現在你的心情是哪一個？</p>
      <div class="moods">${C.MOODS.map(m => `<button data-m="${m.id}" class="${mood === m.id ? 'on' : ''}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>
      ${noteBox(note, 'tx')}
      <label for="ph">${strict() ? '拍一張照（不想入鏡，拍手或影子也行）' : '拍一張照（可以不拍）'}</label><input id="ph" type="file" accept="image/*" capture="environment"><div id="pv"></div>
      <p class="hint">照片只存在你們的回憶卡，不會公開。</p>
      <p class="err" id="er"></p><button class="btn" id="n">完成任務</button>`);
    $$('[data-m]').forEach(b => b.onclick = () => { mood = b.dataset.m; $$('[data-m]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#ph').onchange = e => resizePhoto(e.target.files[0]).then(d => { photo = d; $('#pv').innerHTML = d ? `<img class="photo-prev" src="${d}" alt="">` : ''; });
    $('#n').onclick = () => {
      if (!mood) return $('#er').textContent = '請小旅人先點一個心情臉。';
      if (noteShort('tx')) return;
      if (strict() && !photo) return $('#er').textContent = '請拍一張照，才能完成任務。';
      onDone({ mood, text: $('#tx').value.trim(), photo });
    };
  };
  step0 ? step0(s1) : s1();
}
function resizePhoto(f) {
  return new Promise(res => {
    if (!f) return res(null);
    const img = new Image(), u = URL.createObjectURL(f);
    img.onload = () => { const k = Math.min(1, 480 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .7)); };
    img.onerror = () => res(null); img.src = u;
  });
}
function addMemory(m) { P().cards.unshift(Object.assign({ at: Date.now() }, m)); if (!ls.set('state', S)) { m.photo = null; toast('手機空間不足，這次的照片沒有存下來'); } }

/* ---------- 蓋章典禮 ---------- */
function ceremony(st, title, next) {
  SND.sfx('stamp');
  const o = overlay(`<div class="center stack" style="position:relative"><h2>${esc(title)}</h2>${stampHTML(st, 'stamp-big press')}<p>護照多了一個章，卡冊多了一張回憶卡。</p><button class="btn" id="ok">好耶！</button></div>`);
  setTimeout(() => { celebrate(o.querySelector('.card')); sparks(o.querySelector('.card > div')); }, 450);
  o.querySelector('#ok').onclick = () => { o.remove(); next && next(); };
}

/* ---------- 主畫面 ---------- */
function home() {
  trailRoot('house');
  setTimeout(staffNotice, 1500);
  const av = S.avatar;
  /* 下一站：還沒開始的領地優先；都開始了，就找還沒變成好朋友的領地、還沒去過的據點 */
  const leads = C.LOCATIONS.filter(l => l.active && l.lead).sort((a, b) => a.stage - b.stage);
  const nextLoc = leads.find(l => !siteDone(l.zone)) || (() => { const z = ZONE_ORDER.find(z => !friendDone(z)); return z && zoneSpots(z).find(l => !P().stamps.some(s => s.id === l.id)); })();
  const bh = beastsHome(), walkOn = feat('walk'), lu = hpLineup(bh);
  /* v0.8 風之家：背景鋪滿整個畫面，風車、親子、好朋友心風獸都站在草地上；下一站的提示放在左上角，不壓縮畫面 */
  show(`<div class="home-world" id="sc">
    <div class="top home-top"><div><div class="hint">旅隊</div><h1 class="team">${esc(S.team.name)}</h1></div><span class="row" style="flex:none;gap:6px"><span class="badge">🌀 ${bladesDone()} / 5</span><button class="gear" id="gear" aria-label="設定">⚙️</button></span></div>
    <div class="hw-left">${nextLoc ? `<button class="hw-next" id="nx" style="--c:${Z(nextLoc.zone).color}"><span class="dot" style="background:${Z(nextLoc.zone).color}">${zIcon(nextLoc.zone)}</span><span><small>下一站・${esc(Z(nextLoc.zone).name)}</small><b>${esc(nextLoc.name)}</b></span></button>` : `<div class="hw-next done"><b>開放的據點都完成了！</b></div>`}
    <p class="hw-note">${bladesDone() ? `${bladesDone()} 片葉片在轉${bh.length ? `・${lu.note}` : ''}` : '大風車還停著，陪心風獸平靜下來，葉片就會轉'}${walkOn ? '' : '<br>完成第一個據點，心風獸就會開始寄信'}</p></div>
    ${feat('village') ? `<button type="button" class="hw-vill" data-go="village">${A.nav.vill}風車村</button>` : ''}
    <div class="hw-mill">${millHTML()}</div>
    ${lu.list.map(([k, slot], i) => `<div class="hw-beasts hws ${slot} k-${k}"><button type="button" class="hwb${slot === 's1' || slot === 's2' ? '' : ' perch'}" data-k="${k}" style="--d:${-i * 1.3}s" aria-label="${esc(C.CREATURES[k].name)}"><img src="${hwCalm(k)}" alt="${esc(C.CREATURES[k].name)}">${HW_AMB[k] || ''}</button></div>`).join('')}
    <button type="button" class="hw-duo${manyCls()}" id="duo" aria-label="換裝">${kidsSVG()}${A.person(av.guide, 'guide')}<span class="duo-tag">👕 點我換裝</span></button>
  </div>`, { nav: 'house', bg: 'home', cls: 'homefull' });
  $('#gear').onclick = houseMenu;
  /* 點人物：大家先開心地跳一下，再打開換裝 */
  $('#duo').onclick = e => { const d = e.currentTarget; if (d.classList.contains('hop')) return; d.classList.add('hop');
    setTimeout(() => avatarEditor(false), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 480); };
  /* 隊名比較長、換成兩行時，下一站卡片跟著往下，不會蓋住隊名 */
  const ht = $('.home-top'), hl = $('.hw-left'); if (ht && hl) hl.style.top = Math.max(100, ht.offsetTop + ht.offsetHeight + 10) + 'px';
  spinMill(); handMill($('.hw-mill'));
  if (nextLoc) $('#nx').onclick = () => zonePage(nextLoc.zone);
  homePlay(lu);
  announce();
}

/* ---------- 風之家互動（v0.9.4）：好朋友心風獸跟親子玩 ----------
   不算進度、不給獎勵，只存在這支手機（ls.homePlay），單純好玩。
   1. 陪伴：會呼吸、飄動，偶爾跑到親子旁邊；點牠會跳一下、說一句話。
   2. 心事：隨機一隻有心事（同一隻至少隔 3 小時），頭上冒小雲、換回不開心的圖；親子點牠才開始猜心情、選安撫方法，安撫完換回平靜的圖。
   3. 一起玩：擊掌（兩個人同時按住）、餵心情（輪流選心情、對麥克風長長吐氣）、聊回憶（牠想起去過的據點）。 */
const beastKey = c => Object.keys(C.CREATURES).find(k => C.CREATURES[k] === c) || '';
const HP_REDUCE = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let hpTimer = 0;
/* 心事：每次回到風之家，如果現在沒有誰有心事，就隨機決定要不要讓一隻有心事；
   同一隻安撫完以後至少隔 3 小時才會再有心事（使用者指定）。沒被點的心事會一直留著，等親子有空 */
const SULK_GAP = 3 * 3600e3, SULK_CHANCE = 0.4;
function hpState(keys) {
  const st = ls.get('homePlay', {}); st.last = st.last || {};
  if (st.sulk && !keys.includes(st.sulk)) st.sulk = '';
  if (!st.sulk && Math.random() < SULK_CHANCE) {
    const ok = keys.filter(k => Date.now() - (st.last[k] || 0) >= SULK_GAP);
    if (ok.length) st.sulk = ok[Math.floor(Math.random() * ok.length)];
  }
  ls.set('homePlay', st);
  return st;
}
/* 誰在家（v0.9.6）：好朋友 3 隻以內全部在家；4 隻以上平常隨機 2～3 隻在家、其他出去散步，
   大約 1/6 的機會大家都回來（團聚：霧霧飄在空中、咕咕停在風車頂，大小都不縮）。
   有心事的那隻一定在家。同一批維持 20 分鐘，切換分頁回來不會一直換。 */
const HP_KEEP = 20 * 60e3, REUNION_CHANCE = 1 / 6;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function hpLineup(bh) {
  const all = bh.map(beastKey).filter(Boolean), st = hpState(all), nm = k => esc(C.CREATURES[k].name);
  let w = st.who, fresh = false;
  const ok = w && Date.now() - w.at < HP_KEEP && w.keys.every(k => all.includes(k)) && (!st.sulk || w.keys.includes(st.sulk)) && (w.reunion ? w.keys.length === all.length : all.length > 3 || w.keys.length === all.length);
  if (!ok) {
    fresh = true;
    const reunion = all.length > 3 && Math.random() < REUNION_CHANCE;
    let keys = all;
    if (all.length > 3 && !reunion) {
      const m = Math.random() < 0.5 ? 2 : 3, rest = shuffle(all.filter(k => k !== st.sulk));
      keys = (st.sulk ? [st.sulk] : []).concat(rest).slice(0, m);
    }
    w = st.who = { at: Date.now(), keys, reunion }; ls.set('homePlay', st);
  }
  const ground = ['s1', 's2', 's3'], list = [];
  let gk = shuffle(w.keys);
  if (w.reunion) { if (gk.includes('ghost')) list.push(['ghost', 'air']); if (gk.includes('keeper')) list.push(['keeper', 'roof']); gk = gk.filter(k => k !== 'ghost' && k !== 'keeper'); }
  gk.forEach((k, i) => list.push([k, ground[i] || 's3']));
  const out = all.filter(k => !w.keys.includes(k));
  const note = w.reunion ? '今天大家都在家！' : out.length ? `${w.keys.map(nm).join('、')}在家，${out.map(nm).join('、')}出去散步了` : `${w.keys.map(nm).join('、')}住在這裡`;
  return { list, note, reunion: w.reunion, party: w.reunion && fresh, st };
}
function homePlay(lu) {
  const box = $('.home-world'), btns = [...document.querySelectorAll('.hw-beasts .hwb')]; if (!box || !btns.length) return;
  /* 按鈕寬度跟著圖片實際寬度（百分比高度的圖片，按鈕會撐成原圖寬） */
  const fitW = () => btns.forEach(b => { const im = b.querySelector('img'); if (im.complete && im.naturalHeight) b.style.width = (b.clientHeight * im.naturalWidth / im.naturalHeight) + 'px'; });
  btns.forEach(b => b.querySelector('img').addEventListener('load', fitW)); fitW();
  const st = lu.st;
  /* 團聚：大家輪流跳一下，打招呼 */
  if (lu.party) setTimeout(() => { toast('🎉 心風獸大家都回家了！'); SND.sfx('cheer'); btns.forEach((b, i) => setTimeout(() => hpHop(b), 300 + i * 250)); }, 700);
  if (st.sulk) { const b = box.querySelector(`[data-k="${st.sulk}"]`); if (b) { b.classList.add('sulk'); b.querySelector('img').src = C.CREATURES[st.sulk].idle; b.insertAdjacentHTML('beforeend', '<span class="hwb-cloud" aria-hidden="true">💭</span>'); b.setAttribute('aria-label', C.CREATURES[st.sulk].name + '好像有心事，點牠看看'); } }
  btns.forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.k; b.classList.contains('sulk') ? sulkFlow(k, b) : beastTap(k, b); });
  /* 偶爾有一隻跑去親子旁邊，再走回來 */
  clearInterval(hpTimer);
  if (!HP_REDUCE()) hpTimer = setInterval(() => {
    if (!document.body.contains(box)) return clearInterval(hpTimer);
    if (document.querySelector('.overlay') || document.querySelector('.hwb-say')) return;
    const free = btns.filter(b => !b.classList.contains('sulk') && !b.classList.contains('visit') && !b.classList.contains('perch'));
    if (!free.length || Math.random() < 0.5) return;   /* 每 15 秒抽一次、一半機會：平均約 30 秒一次（使用者指定） */
    const b = free[Math.floor(Math.random() * free.length)];
    /* 走到嚮導右手邊（不會走到親子身上） */
    const g = document.querySelector('#duo svg.person.guide') || document.querySelector('#duo'), br = b.getBoundingClientRect();
    if (g) b.style.setProperty('--vx', Math.min(0, g.getBoundingClientRect().right - br.left - br.width * .12) + 'px');
    b.classList.add('visit');
    setTimeout(() => hpEmote(b), 1700);
    setTimeout(() => b.classList.remove('visit'), 5200);
  }, 15000);
  /* v0.9.9 偶爾有一隻自己換成新姿勢約 3 秒再換回來（小焰伸懶腰、小岩揮手、霧霧轉圈、藤藤捧小芽、咕咕拍翅膀）（使用者指定：偶爾自己換） */
  clearInterval(hpPoseTimer);
  if (!HP_REDUCE()) hpPoseTimer = setInterval(() => {
    if (!document.body.contains(box)) return clearInterval(hpPoseTimer);
    if (document.querySelector('.overlay') || document.querySelector('.hwb-say') || Math.random() < 0.6) return;
    const free = btns.filter(b => HW_POSE[b.dataset.k] && !b.classList.contains('sulk') && !b.classList.contains('visit') && !b.classList.contains('posing'));
    if (free.length) hwPose(free[Math.floor(Math.random() * free.length)]);
  }, 12000);
}
let hpPoseTimer = 0;
const HW_POSE = { dragon: 'assets/creatures/pose/dragon.webp', giant: 'assets/creatures/pose/giant.webp', ghost: 'assets/creatures/pose/ghost.webp', vine: 'assets/creatures/pose/vine.webp', keeper: 'assets/creatures/keeper-fly.webp' };
function hwPose(b) {
  const im = new Image(); im.className = 'hwb-pose'; im.alt = ''; im.src = HW_POSE[b.dataset.k];
  const go = () => { if (!b.isConnected || b.classList.contains('sulk')) return; b.appendChild(im); b.classList.add('posing');
    setTimeout(() => { b.classList.remove('posing'); im.remove(); }, 3200); };
  im.complete ? go() : (im.onload = go);
}
/* 心風獸走到親子旁邊時，牠和親子頭上都冒出開心臉（v0.9.7）。有心事的那隻不會主動靠近，要親子自己去點牠 */
/* 開心符號：水彩開心臉、愛心、音符、星星，隨機混用 */
const EMO = ['assets/mood/happy.webp', 'assets/fx/emo-heart.webp', 'assets/fx/emo-notes.webp', 'assets/fx/emo-note.webp', 'assets/ic/star.webp'];
function hpEmote(b) {
  const w = b.closest('.home-world'); if (!w || !b.isConnected || document.querySelector('.overlay')) return;
  const wr = w.getBoundingClientRect(), heads = [b, ...document.querySelectorAll('#duo svg.person')];
  heads.forEach((el, i) => {
    const r = el.getBoundingClientRect(), d = document.createElement('img');
    d.src = EMO[Math.floor(Math.random() * EMO.length)]; d.alt = ''; d.className = 'hp-emo';
    d.style.left = (r.left - wr.left + r.width / 2) + 'px'; d.style.top = (r.top - wr.top + r.height * (el === b ? .08 : .07)) + 'px';
    d.style.animationDelay = (i * .15) + 's';
    w.appendChild(d); setTimeout(() => d.remove(), 2600);
  });
  SND.sfx('star');
}
/* 心風獸頭上的對話泡泡；chips 是可以一起玩的按鈕 */
function hpSay(b, text, k, chips = []) {
  const box = b.closest('.home-world') || b.parentElement; box.querySelectorAll('.hwb-say').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'hwb-say';
  d.innerHTML = `<p>${esc(text)}</p>${chips.length ? `<div class="hwb-chips">${chips.map(([id, t]) => `<button type="button" data-p="${id}">${t}</button>`).join('')}</div>` : ''}`;
  const r = b.getBoundingClientRect(), pr = box.getBoundingClientRect();
  d.style.left = Math.max(8, Math.min(r.left - pr.left + r.width / 2 - 125, pr.width - Math.min(250, pr.width - 16) - 8)) + 'px';
  d.style.bottom = (pr.bottom - r.top + 6) + 'px';
  box.appendChild(d); SND.say(text, k);
  const close = ev => { if (!d.contains(ev.target)) { d.remove(); document.removeEventListener('pointerdown', close, true); } };
  setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
  d.querySelectorAll('[data-p]').forEach(x => x.onclick = ev => { ev.stopPropagation(); d.remove(); document.removeEventListener('pointerdown', close, true);
    ({ five: highFive, feed: feedWind, mem: () => memoryTalk(k, b) })[x.dataset.p](k); });
  return d;
}
function hpHop(b) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); setTimeout(() => b.classList.remove('hop'), 700); }
function beastTap(k, b) {
  const t = (C.HOME_PLAY[k] || {}).talk || ['你們好！']; SND.sfx('tap'); hpHop(b);
  hpSay(b, t[Math.floor(Math.random() * t.length)], k, [['five', '🙌 擊掌'], ['feed', '💗 餵心情'], ['mem', '💭 聊回憶']]);
}
/* 回憶：牠想起一起去過的據點（先找牠自己領地的），帶出親子對話 */
function memoryTalk(k, b) {
  const c = C.CREATURES[k], ss = P().stamps.filter(s => s.type === 'site' && s.name);
  const mine = ss.filter(s => s.zone === c.zone), pool = mine.length ? mine : ss;
  const st = pool[Math.floor(Math.random() * pool.length)];
  const qs = ['你們還記得那裡有什麼嗎？', '那天你們最喜歡哪一段？', '那天誰最勇敢？', '下次想跟誰一起再去？'];
  hpHop(b); hpSay(b, st ? `我想起上次在${st.name}，好好玩喔！${qs[Math.floor(Math.random() * qs.length)]}` : '我們一起去的地方，我都會記得喔！', k);
}
/* 擊掌：兩個人各按住一隻手，同時按住一下下才算 */
function highFive(k) {
  const c = C.CREATURES[k];
  const o = overlay(`<div class="center stack hp-five"><h2>跟${esc(c.name)}擊掌！</h2><p class="hint">小旅人和嚮導各按住一隻手，兩個人<b>一起按住</b>不要放。</p>
    <div class="hp-stage"><button class="hp-hand l" data-h="0" aria-label="小旅人的手">✋<small>小旅人</small></button><img src="${c.calm}" alt="" class="hp-beast"><button class="hp-hand r" data-h="1" aria-label="嚮導的手">🤚<small>嚮導</small></button></div>
    <div class="hp-bar"><i></i></div><button class="btn soft" id="x">先不玩了</button></div>`);
  const on = [false, false], bar = o.querySelector('.hp-bar i'); let held = 0, raf = 0, last = 0, fin = false;
  const tick = t => { if (fin) return; const dt = last ? t - last : 0; last = t; held = on[0] && on[1] ? held + dt : Math.max(0, held - dt * 2);
    bar.style.width = Math.min(100, held / 12) + '%';
    if (held >= 1200) { fin = true; o.querySelector('.hp-stage').classList.add('done'); celebrate(null);
      o.querySelector('h2').textContent = '啪！擊掌成功！'; o.querySelector('.hint').textContent = `${c.name}：「你們兩個好有默契！」`; SND.say('你們兩個好有默契！', k); o.querySelector('#x').textContent = '好開心'; return; }
    raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  o.querySelectorAll('.hp-hand').forEach(h => { const i = +h.dataset.h;
    h.onpointerdown = e => { e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch (er) {} on[i] = true; h.classList.add('on'); if (!fin) SND.sfx('tap'); };
    h.onpointerup = h.onpointercancel = h.onlostpointercapture = () => { on[i] = false; h.classList.remove('on'); };
    h.oncontextmenu = e => e.preventDefault(); });
  o.querySelector('#x').onclick = () => { fin = true; cancelAnimationFrame(raf); o.remove(); };
}
/* 餵心情（v0.9.8，取代原本的「餵風」）：把現在的心情化成一口長長的呼吸，餵給心風獸。
   小旅人、嚮導輪流：先點自己現在的心情（情緒覺察），再用鼻子吸氣 4 秒、對著麥克風慢慢吐氣（自我調節）；吐得越長，牠吃得越飽，也會依那份心情回應。
   麥克風只在這支手機上判斷音量大小，不錄音、不上傳。不能用麥克風（拒絕、不支援）就改成「按住慢慢吐氣」。
   吃飽後同一隻 2 小時內不能再餵，再點會說還飽飽的。 */
/* 餵心情的回應：接住心情、不評價（難過、生氣也不說「不要」），再邀請親子聊聊。
   小旅人和嚮導選一樣的心情就用完整的一句；不一樣就合成一句。聊聊的對象隨機：嚮導的稱呼或社工老師（使用者指定，不寫爸爸媽媽） */
/* v1.0.1 吃到心情時是「接住」，不說喜歡（有的心情是生氣、難過）（使用者指定） */
const FEED_SAY = { happy: '開心暖暖的，謝謝你分給我，我也跟著笑了～', sad: '難過有點重，我接住了，幫你一起抱著。', angry: '我收到你的生氣了，熱熱的。生氣沒關係，我在這裡。',
  scared: '害怕抖抖的，我把它抱緊了，你不是一個人喔。', surprised: '咦！跳跳的驚訝，我接到了，發生了什麼事？', calm: '平靜軟軟的，好舒服，我好好收下了。' };
const FEED_TASTE = { happy: '開心暖暖的', sad: '難過重重的', angry: '生氣燙燙的', scared: '害怕抖抖的', surprised: '驚訝跳跳的', calm: '平靜軟軟的' };
const FEED_NEG = new Set(['sad', 'angry', 'scared']);
/* 回傳 [心風獸說的話, 給大人的小提醒]。嚮導（家長）選了負面心情（難過、生氣、害怕）時，聊聊的對象一律是社工老師（使用者指定） */
function feedLine(m1, m2) {
  const g = (S.avatar && S.avatar.guide && S.avatar.guide.title) || '嚮導', talk = FEED_NEG.has(m2.id) || Math.random() < 0.5 ? '社工老師' : g;
  /* 有人選了難過、生氣、害怕：問發生什麼事；都是開心、平靜、驚訝：邀請分享今天的事 */
  const ask = FEED_NEG.has(m1.id) || FEED_NEG.has(m2.id) ? `想跟${talk}說說發生什麼事嗎？` : `想跟${talk}分享今天的事嗎？`;
  if (m1.id === 'angry' && m2.id === 'angry') return ['哇，兩股好燙的風！你們都生氣了，沒關係，生氣是在說「我很在意」。我們先一起再慢慢吐一口氣，讓風涼一點。等心情軟一點了，再輪流說說自己在意的是什麼吧～也可以找社工老師聊聊喔。',
    '大人小提醒：先照顧好自己的情緒，再陪孩子說說看。'];
  if (m1.id === m2.id) return [`你們兩個都是${m1.name}！${FEED_SAY[m1.id].replace(/你/g, '你們')}${m1.id === 'surprised' ? `想跟${talk}說說嗎？` : ask}`, ''];
  return [`小旅人的${FEED_TASTE[m1.id]}，${g}的${FEED_TASTE[m2.id]}，我都好好收下了。${ask}`, ''];
}
const FEED_GAP = 2 * 3600e3, FEED_TURNS = 2;   /* v1.0.4 小旅人、嚮導各餵一口就飽（使用者指定） */
function feedWind(k) {
  const c = C.CREATURES[k], hp = ls.get('homePlay', {}), fed = hp.fed || {};
  if (Date.now() - (fed[k] || 0) < FEED_GAP) {
    const b = document.querySelector(`.hwb[data-k="${k}"]`), left = Math.ceil((FEED_GAP - (Date.now() - fed[k])) / 60e3);
    const line = `我還飽飽的！肚子裡裝滿你們的心情。${left > 60 ? `再過 ${Math.ceil(left / 60)} 小時左右` : `再過 ${left} 分鐘`}再餵我吧。`;
    return b ? (hpHop(b), hpSay(b, line, k)) : toast(line);
  }
  const who = ['小旅人', '嚮導'];
  /* v1.0.1 餵心情：選自己現在的心情圖案，把圖案拖到心風獸身上（或點一下讓它飛過去）餵給牠；不用吹氣、不用按住（使用者指定） */
  const o = overlay(`<div class="center stack hp-feed"><h2>餵${esc(c.name)}吃心情</h2>
    <p class="hint">${esc(c.name)}想收下大家的心情。小旅人和嚮導各選一個自己現在的心情，把心情圖案餵給牠，牠就吃飽了。</p>
    <div class="hp-stage solo"><img src="${c.calm}" alt="" class="hp-beast"></div><div class="hp-bar"><i></i></div>
    <div class="hp-fstep"></div></div>`);   /* v1.0.4 拿掉「先不玩了」：常被誤點，要餵飽才結束（使用者指定） */
  const img = o.querySelector('.hp-beast'), bar = o.querySelector('.hp-bar i'), step = o.querySelector('.hp-fstep');
  let tm = 0, closed = false, turn = 0, kidFeel = null;
  const stop = () => { closed = true; clearTimeout(tm); };
  const pick = () => {
    if (closed) return;
    if (turn) o.querySelector('.hp-feed > .hint')?.remove();   /* 第二輪起把說明收起來，小手機才放得下 */
    if (turn >= FEED_TURNS) return finish();
    const p = who[turn % 2];
    step.innerHTML = `<p class="hp-who">換<b>${p}</b>：你現在是什麼心情？</p><div class="moods small">${C.MOODS.map(m => `<button data-m="${m.id}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>`;
    step.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { SND.sfx('tap'); serve(MOOD(x.dataset.m)); });
  };
  /* 心情圖案出現在下面：拖到心風獸身上放開就吃到；點一下圖案，它會自己飛過去 */
  const serve = mood => {
    const p = who[turn % 2];
    step.innerHTML = `<p class="hp-who"><b>${p}</b>的「${esc(mood.name)}」</p><div class="hp-morsel" role="button" tabindex="0" aria-label="把${esc(mood.name)}餵給${esc(c.name)}">${A.mood(mood.id, mood.color)}</div><p class="hint">把心情拖到${esc(c.name)}身上，或點一下讓它飛過去</p>`;
    const m = step.querySelector('.hp-morsel'); let sx = 0, sy = 0, dx = 0, dy = 0, drag = false, moved = false, fed = false;
    const onBeast = () => { const a = m.getBoundingClientRect(), r = img.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; return cx > r.left && cx < r.right && cy > r.top && cy < r.bottom + 10; };
    const fly = () => { if (fed) return; fed = true; const a = m.getBoundingClientRect(), r = img.getBoundingClientRect();
      m.style.transition = 'transform .55s cubic-bezier(.3,.7,.4,1), opacity .55s'; m.style.transform = `translate(${r.left + r.width / 2 - (a.left + a.width / 2 - dx)}px,${r.top + r.height * .45 - (a.top + a.height / 2 - dy)}px) scale(.25)`; m.style.opacity = '.2';
      img.classList.add('eat'); tm = setTimeout(() => eat(mood), 560); };
    m.onpointerdown = e => { if (fed) return; e.preventDefault(); drag = true; moved = false; sx = e.clientX - dx; sy = e.clientY - dy; m.setPointerCapture(e.pointerId); m.classList.add('on'); };
    m.onpointermove = e => { if (!drag) return; dx = e.clientX - sx; dy = e.clientY - sy; if (Math.hypot(dx, dy) > 8) moved = true; m.style.transform = `translate(${dx}px,${dy}px) scale(1.1)`; img.classList.toggle('want', onBeast()); };
    m.onpointerup = m.onpointercancel = () => { if (!drag) return; drag = false; m.classList.remove('on'); img.classList.remove('want');
      if (!moved || onBeast()) return fly();
      dx = dy = 0; m.style.transition = 'transform .3s'; m.style.transform = ''; setTimeout(() => { m.style.transition = ''; }, 320); };
    m.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fly(); } };
  };
  const eat = feel => {
    if (closed) return;
    img.classList.remove('eat'); bar.style.width = Math.min(100, (turn + 1) / FEED_TURNS * 100) + '%';
    let say, tip = '', pair = turn % 2 === 1;
    if (!pair) { kidFeel = feel; say = `小旅人，${FEED_SAY[feel.id]}`; }
    else { [say, tip] = feedLine(kidFeel, feel); img.classList.remove('m-happy', 'm-sad', 'm-angry'); void img.offsetWidth; img.classList.add('m-' + kidFeel.id); }
    SND.sfx('soft'); SND.say(say, k);
    /* 兩人都餵完的那句比較長，讓親子讀完、聊一聊再按繼續 */
    step.innerHTML = `<p class="bubble">${esc(c.name)}：「${esc(say)}」</p>${tip ? `<p class="hp-tip">${esc(tip)}</p>` : ''}${pair ? '<button class="btn soft" id="go">好，繼續</button>' : ''}`;
    img.classList.remove('gulp'); void img.offsetWidth; img.classList.add('gulp');
    turn++;
    if (pair) step.querySelector('#go').onclick = pick; else tm = setTimeout(pick, 2800);
  };
  const finish = () => {
    stop(); const st = ls.get('homePlay', {}); st.fed = st.fed || {}; st.fed[k] = Date.now(); ls.set('homePlay', st);
    const line = '謝謝你們把心情分給我，每一種心情我都好好接住了，現在肚子飽飽的。';
    SND.sfx('chime'); SND.say(line, k); bar.style.width = '100%'; img.classList.add('spin');
    o.querySelector('h2').textContent = `${c.name}吃飽飽了！`;
    step.innerHTML = `<p class="bubble">${esc(line)}</p><p class="hint">把心情說出來、交給願意聽的人，心會輕一點。下次生氣、難過或緊張的時候，也可以一起說說看。</p><button class="btn" id="ok">不客氣！</button>`;
    step.querySelector('#ok').onclick = () => o.remove();
  };
  pick();
}
/* 今天的心事：猜心情 → 牠說發生了什麼事 → 選一種安撫方法一起做 → 換回平靜 */
function sulkFlow(k, b) {
  const c = C.CREATURES[k], why = (C.HOME_PLAY[k] || {}).why || '';
  SND.sfx('soft');
  const o = overlay(`<div class="stack"><div class="center"><img src="${c.idle}" alt="" class="hp-beast sm"></div><h2>${esc(c.name)}今天好像怪怪的</h2>
    <p class="hint">大家一起看看牠的樣子，牠現在是什麼心情？小旅人點一個。</p><div class="moods small">${C.MOODS.map(m => `<button data-m="${m.id}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>
    <button class="btn ghost" id="x">等一下再陪牠</button></div>`);
  o.querySelector('#x').onclick = () => o.remove();
  o.querySelectorAll('[data-m]').forEach(x => x.onclick = () => {
    const right = x.dataset.m === c.mood || (c.feel && c.feel.includes((MOOD(x.dataset.m) || {}).name || '#'));
    const line = (right ? `對，我今天有點${c.feel}……被你們看出來了。` : `謝謝你們猜猜看。其實我今天有點${c.feel}……`) + why;
    SND.sfx(right ? 'correct' : 'soft'); SND.say(line, k);
    o.querySelector('.card').innerHTML = `<div class="stack"><div class="center"><img src="${c.idle}" alt="" class="hp-beast sm"></div><p class="bubble">${esc(line)}</p>
      <h3>我們可以怎麼陪牠？選一個一起做：</h3><div class="hp-soothe">${C.SOOTHE.map(s => `<button class="chip" data-s="${s.id}">${esc(s.name)}</button>`).join('')}</div></div>`;
    o.querySelectorAll('[data-s]').forEach(y => y.onclick = () => soothePlay(o, k, b, C.SOOTHE.find(s => s.id === y.dataset.s)));
  });
}
function soothePlay(o, k, b, s) {
  const c = C.CREATURES[k], card = o.querySelector('.card');
  const done = () => {
    const st = ls.get('homePlay', {}); st.last = st.last || {}; st.last[k] = Date.now(); st.sulk = ''; ls.set('homePlay', st);
    const line = `呼……我好多了。謝謝你們陪我${s.name}。`; SND.sfx('chime'); SND.say(line, k);
    card.innerHTML = `<div class="stack center"><img src="${c.calm}" alt="" class="hp-beast sm glow"><h2>${esc(c.name)}平靜下來了</h2><p class="bubble">${esc(line)}</p><button class="btn" id="ok">太好了</button></div>`;
    card.querySelector('#ok').onclick = () => o.remove();
    b.classList.remove('sulk'); b.querySelector('img').src = hwCalm(b.dataset.k); b.querySelector('.hwb-cloud')?.remove(); b.setAttribute('aria-label', c.name); hpHop(b);
  };
  const head = `<div class="center"><img src="${c.idle}" alt="" class="hp-beast sm"></div><h2>${esc(s.name)}</h2>`;
  if (s.id === 'breath') {
    card.innerHTML = `<div class="stack center">${head}<div class="hp-breath"><span>準備</span></div><p class="hint">跟著圓圈一起：圓圈變大時用鼻子吸氣，變小時用嘴巴慢慢吐氣。做 2 次。</p><button class="btn soft" id="sk">做好了</button></div>`;
    const ci = card.querySelector('.hp-breath'), lb = ci.querySelector('span'); let i = 0, tm = 0;
    const step = () => { if (!document.body.contains(ci)) return; if (i >= 4) return done();
      const inh = i % 2 === 0; lb.textContent = inh ? '吸氣…' : '吐氣…'; ci.className = 'hp-breath ' + (inh ? 'in' : 'out'); SND.sfx(inh ? 'breathIn' : 'breathOut'); i++; tm = setTimeout(step, inh ? 4000 : 5000); };
    tm = setTimeout(step, 800); card.querySelector('#sk').onclick = () => { clearTimeout(tm); done(); };
  } else if (s.id === 'stay') {
    card.innerHTML = `<div class="stack center">${head}<p>${esc(s.how)}</p><p class="hint">輕輕點牠，每個人輪流拍拍。</p><b class="hp-count">0 / 10</b></div>`;
    const im = card.querySelector('.hp-beast'), ct = card.querySelector('.hp-count'); let n = 0; im.classList.add('pat');
    im.onclick = () => { if (n >= 10) return; n++; ct.textContent = `${n} / 10`; SND.sfx('soft'); im.classList.remove('gulp'); void im.offsetWidth; im.classList.add('gulp'); if (n >= 10) setTimeout(done, 500); };
  } else {
    const say = s.id === 'say' ? `一起對${c.name}說：「你是不是覺得${c.feel}？沒關係，我們陪你。」` : `每個人說一件今天開心的小事，送給${c.name}聽。`;
    card.innerHTML = `<div class="stack center">${head}<p class="bubble">${esc(say)}</p><p class="hint">說完了再按下面的按鈕。</p><button class="btn" id="ok">我們說好了</button></div>`;
    card.querySelector('#ok').onclick = done;
  }
}

/* 已經從手機桌面打開：不用再教怎麼放到桌面 */
const onDesk = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const inLine = () => /\bLine\//i.test(navigator.userAgent);
/* v1.2.12 放到手機桌面：圖解步驟。iPhone 不讓網頁自己加，要家長照著點；LINE 裡面加不了，先換到瀏覽器 */
function installTip() {
  if (onDesk()) return;
  const ua = navigator.userAgent, and = /Android/.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    share: ic('<path d="M12 15V3M8 7l4-4 4 4M8 11H6v10h12V11h-2"/>'),
    plus: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'),
    ok: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    dots: ic('<g class="dot"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></g>')
  };
  const steps = l => `<ol class="inst">${l.map(([i, t, sub]) => `<li>${IC[i]}<div><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div></li>`).join('')}</ol>`;
  const iosS = steps([['share', '點「分享」', '沒看到？先點 ⋯'], ['plus', '點「加入主畫面」', '往下滑就會看到'], ['ok', '點「加入」']]);
  const andS = steps([['dots', '點右上角 ⋮'], ['plus', '點「加到主畫面」', '有的手機寫「安裝應用程式」'], ['ok', '點「安裝」或「新增」']]);
  const line = inLine(), url = new URL(location.href); url.searchParams.set('openExternalBrowser', '1');
  const body = line ? `<p>LINE 裡面不能放，先換到瀏覽器。</p><a class="btn" href="${esc(url.href)}">用瀏覽器打開</a>`
    : window._bip ? '<button class="btn" id="ins">放到桌面</button>'
    : ios ? iosS : and ? andS : `<h3>iPhone</h3>${iosS}<h3>Android</h3>${andS}`;
  const o = overlay(`<div class="stack center"><img class="inst-app" src="assets/icons/icon-192.png?v=101" alt=""><h2>放到手機桌面</h2>
  <p class="hint">下次點這個圖示，就能開始玩。</p>
  ${body}${ios && !line ? '<p class="hint">第一次從桌面打開，要再登入一次旅隊。</p>' : ''}<button class="btn soft" id="ok">知道了</button></div>`);
  const i = o.querySelector('#ins'); if (i) i.onclick = () => { const e = window._bip; window._bip = null; e.prompt(); o.remove(); };
  o.querySelector('#ok').onclick = () => o.remove();
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window._bip = e; });

/* ---------- 出發：地圖 ---------- */
const MAP = { W: 1400, H: 1700, lon0: 120.80, lon1: 121.48, lat0: 24.36, lat1: 24.98 };
(() => { const k = Math.cos(24.7 * Math.PI / 180); const s = Math.min((MAP.W - 80) / ((MAP.lon1 - MAP.lon0) * k), (MAP.H - 260) / (MAP.lat1 - MAP.lat0)); Object.assign(MAP, { k, s, ox: (MAP.W - (MAP.lon1 - MAP.lon0) * k * s) / 2, oy: 200 }); })();
const proj = (lon, lat) => [(MAP.ox + (lon - MAP.lon0) * MAP.k * MAP.s) / MAP.W, (MAP.oy + (MAP.lat1 - lat) * MAP.s) / MAP.H];
let mapView = 'town', mapWho = 'us', mapVisits = null;

/* ---------- 出發：五境領地地圖（不依實際地理） ---------- */
const WORLD = {
  W: 400, H: 500, village: [200, 214],
  zones: {
    mist:  { c: [105, 112], deco: 'cloud' },
    fire:  { c: [297, 112], deco: 'fire' },
    moss:  { c: [80, 300],  deco: 'stone' },
    vine:  { c: [322, 300], deco: 'tree' },
    cross: { c: [200, 425], deco: 'gate' }
  },
/* v1.2.2 每個領地排成一組：心風獸在上、名牌在中間、據點圖釘散在周圍的地形上（以前會壓到名牌和角色）。at 是名牌中心 */
  at: { mist: [102, 92], fire: [298, 92], moss: [84, 308], vine: [316, 308], cross: [200, 434] },
/* 圖釘順著地形高低錯落（v1.2.2 使用者指定：不要排得太整齊），彼此、名牌、心風獸都不重疊。每區 4 個；之後加據點就接在後兩個備用位置 */
  spots: {
    mist:  [[35, 55], [64, 132], [118, 142], [172, 115], [162, 58], [24, 104]],
    fire:  [[236, 106], [280, 134], [334, 130], [362, 72], [238, 60], [376, 118]],
    moss:  [[46, 212], [148, 286], [38, 356], [112, 364], [26, 274], [158, 334]],
    vine:  [[366, 238], [256, 300], [288, 360], [358, 350], [376, 292], [322, 386]],
    cross: [[126, 414], [138, 461], [256, 464], [286, 430], [290, 392], [100, 446]]   /* v1.2.14 中間下方留給選單凸出來的風之家 */
  },
  pinAt(z, i) { const a = this.spots[z]; return a[i % a.length]; },
  /* v1.2.2 滿版地圖：底圖可以拉長（只有柔軟的色塊），上面疊 6 塊不變形的水彩（assets/bg/map/，由 world 原圖切出來）。
     手機越長，各領地就往下散開、稍微放大，不留空白。box 是每塊在原圖（寬 400）的 [x, y, 寬, 高]；
     fit：c 是放大縮小的中心，dy 是往下分到多少空間，s 是最多放大多少。top 是留給上方標題的高度。 */
  top: 62,
  box: { mist: [6.6, 6.6, 207.4, 182], fire: [190.6, 6.6, 203.5, 191.8], moss: [6.6, 160.9, 192.2, 236.7], vine: [219.5, 169.9, 174.6, 241.4], cross: [73.8, 331.6, 268.8, 158.6], village: [115.2, 133.2, 167.2, 155.9], tuft1: [10.5, 166, 127.3, 86.3], tuft2: [220.3, 275.4, 71.1, 71.1] },
  img: { cross: 'gate' },
  fit: { mist: { c: [60, 92], dy: .08, s: .1 }, fire: { c: [345, 92], dy: .2, s: .1 }, moss: { c: [30, 280], dy: .62, s: .14 }, vine: { c: [375, 290], dy: .7, s: .14 }, cross: { c: [200, 415], dy: .9, s: .2 }, village: { c: [200, 210], dy: .4, s: .16 },
    /* 手機很長時，領地之間的空地補上草叢、石頭和秋天的樹叢 */
    tuft1: { c: [70, 200], dy: .36, s: .05 }, tuft2: { c: [255, 311], dy: -.02, dx: 95, s: 0 } },
  /* 風車村通往各領地的石板路：前半段的點跟著領地走，後半段跟著村子走，中間自然拉長 */
  roads: { mist: [[113, 117], [127, 137], [150, 157], [161, 179]], fire: [[288, 123], [275, 142], [249, 163], [241, 178]], moss: [[80, 250], [101, 245], [124, 243], [135, 237]], vine: [[307, 269], [288, 256], [270, 252], [256, 249]], cross: [[199, 346], [204, 322], [200, 301], [195, 278]] },
  at4(z, U) { const f = this.fit[z], R = Math.max(0, U - this.H - this.top), k = 1 + f.s * Math.min(1, R / 200); return (x, y) => [f.c[0] + (f.dx || 0) + (x - f.c[0]) * k, f.c[1] + (y - f.c[1]) * k + this.top + f.dy * R, k]; }
};
/* 地圖的底圖和各領地的圖；位置由 placeMap 依螢幕高度決定 */
function worldArt() {
  const lit = id => P().stamps.some(s => s.zone === id && s.type === 'site');
  const sp = Math.max(2, 14 - stampCount() * 3);
  return `<img class="wm-base" src="assets/bg/map/base.webp" alt="">
    ${['tuft1', 'tuft2', 'mist', 'fire', 'moss', 'vine', 'cross', 'village'].map(k => `<img class="wm-part" data-part="${k}" src="assets/bg/map/${WORLD.img[k] || k}.webp" alt="">`).join('')}
    <svg class="world-svg" id="roads" aria-hidden="true"></svg>
    ${C.ZONES.filter(z => WORLD.box[z.id] && !lit(z.id)).map(z => `<i class="wm-fog" data-fog="${z.id}"></i>`).join('')}
    <i class="wm-cloud"></i><i class="wm-cloud b"></i><i class="wm-cloud c"></i>
    <svg class="wm-hub" viewBox="-42 -42 84 84" data-z4="village" data-x="${WORLD.village[0]}" data-y="${WORLD.village[1]}" aria-hidden="true"><circle r="40" fill="#FBF6EAd9" stroke="#8A5A3A" stroke-width="2.5"/><g style="animation:spin ${sp}s linear infinite;${stampCount() ? '' : 'animation-play-state:paused'}"><path d="M0 0 L6.0 -30.0 L-6.0 -30.0z" fill="${siteDone('fire') || feathers('fire') ? Z('fire').color : '#F3E6C2'}" stroke="#8A5A3A" stroke-width="2"/><path d="M0 0 L30.4 -3.6 L26.7 -15.0z" fill="${siteDone('moss') || feathers('moss') ? Z('moss').color : '#F3E6C2'}" stroke="#8A5A3A" stroke-width="2"/><path d="M0 0 L12.8 27.8 L22.5 20.7z" fill="${siteDone('mist') || feathers('mist') ? Z('mist').color : '#F3E6C2'}" stroke="#8A5A3A" stroke-width="2"/><path d="M0 0 L-22.5 20.7 L-12.8 27.8z" fill="${siteDone('vine') || feathers('vine') ? Z('vine').color : '#F3E6C2'}" stroke="#8A5A3A" stroke-width="2"/><path d="M0 0 L-26.7 -15.0 L-30.4 -3.6z" fill="${siteDone('cross') || feathers('cross') ? Z('cross').color : '#F3E6C2'}" stroke="#8A5A3A" stroke-width="2"/></g><circle r="4" fill="#E0833F"/></svg>`;
}
function placeMap() {
  const w = $('.world'); if (!w) return;
  const k = w.clientWidth / WORLD.W, U = w.clientHeight / k; if (!k) return;
  const put = (e, x, y) => { e.style.left = x * k + 'px'; e.style.top = y * k + 'px'; };
  w.style.setProperty('--u', k + 'px');
  w.querySelectorAll('[data-part]').forEach(e => { const b = WORLD.box[e.dataset.part], [x, y, z] = WORLD.at4(e.dataset.part, U)(b[0], b[1]); put(e, x, y); e.style.width = b[2] * z * k + 'px'; e.style.height = b[3] * z * k + 'px'; });
  w.querySelectorAll('[data-fog]').forEach(e => { const [x, y] = WORLD.at4(e.dataset.fog, U)(...WORLD.zones[e.dataset.fog].c); put(e, x, y); });
  w.querySelectorAll('[data-z4]').forEach(e => { const [x, y] = WORLD.at4(e.dataset.z4, U)(+e.dataset.x, +e.dataset.y); put(e, x, y); });
  const rd = $('#roads'); rd.setAttribute('viewBox', `0 0 ${WORLD.W} ${U}`);
  rd.innerHTML = Object.keys(WORLD.roads).map(z => {
    const za = WORLD.at4(z, U), va = WORLD.at4('village', U), r = WORLD.roads[z], n = r.length - 1;
    const [a, b, c, d] = r.map((q, i) => { const t = i / n, A = za(...q), B = va(...q); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; });
    const path = `M${a} C${b} ${c} ${d}`;
    return `<path d="${path}" stroke="#6B4A2E" stroke-width="5" stroke-dasharray="5.4 2.4"/><path d="${path}" stroke="#F6EBD3" stroke-width="3.2" stroke-dasharray="3.6 4.2" stroke-dashoffset="-.9"/>`;
  }).join('');
}
window.addEventListener('resize', () => requestAnimationFrame(placeMap));
/* GPS 解鎖：在據點 300 公尺內（扣掉手機回報的誤差）就算到了；誤差超過 500 公尺的讀數不採用。
   拒絕權限、室內抓不到、iPhone 主畫面版沒跳權限時，一律退回用密語。 */
const GPS_RANGE = 300, GPS_MAX_ACC = 500, GPS_TRIES = {};
const distM = (a1, o1, a2, o2) => { const R = 6371000, r = Math.PI / 180, da = (a2 - a1) * r, dn = (o2 - o1) * r; const h = Math.sin(da / 2) ** 2 + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const fmtDist = m => m >= 1000 ? (m / 1000).toFixed(m >= 10000 ? 0 : 1) + ' 公里' : Math.round(m / 10) * 10 + ' 公尺';
function gpsNear(l) {
  return new Promise(done => {
    if (!navigator.geolocation || !window.isSecureContext) return done({ why: '這支手機沒辦法用定位。' });
    navigator.geolocation.getCurrentPosition(p => {
      const acc = Math.round(p.coords.accuracy >= 0 ? p.coords.accuracy : 9999), dist = Math.round(distM(p.coords.latitude, p.coords.longitude, l.lat, l.lon));
      if (acc > GPS_MAX_ACC) return done({ why: '位置抓得不太準（室內常常這樣），走到戶外比較好抓。' });
      if (dist - acc <= GPS_RANGE) return done({ ok: true, dist, acc });
      done({ why: `看起來離${l.name}還有大約 ${fmtDist(dist)}。` });
    }, e => done({ why: e.code === 1 ? '沒有拿到定位權限（iPhone 可到「設定 > 隱私權與安全性 > 定位服務」打開）。' : '現在抓不到位置（室內常常這樣），走到戶外比較好抓。' }),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });
}

/* 執行到一半：輸入過密語解鎖、或章節玩到一半先離開，但還沒蓋章 */
const FOOT = '<img src="assets/fx/foot.webp" alt="" class="fx-ic">';
function locDoing(id) {
  const p = P(); if (p.stamps.some(s => s.id === id)) return false;
  return !!(p.unlocked || {})[id] || !!(p.run && p.run.loc === id) || (p.tasks[id] || []).some(Boolean);
}
function goMap() {
  trailRoot('go');
  const done = id => P().stamps.some(s => s.id === id);
  const cnt = id => mapWho === 'all' && mapVisits ? (mapVisits[id] || 0) : null;
  const pins = C.ZONES.map(z => {
    const w = WORLD.zones[z.id]; if (!w) return '';
    const locs = C.LOCATIONS.filter(l => l.zone === z.id);
    const cr = C.CREATURES[z.creature], [lx, ly] = WORLD.at[z.id];
    const lit = P().stamps.some(s => s.zone === z.id && s.type === 'site');
    const head = `<button class="zone-label" data-z="${z.id}" data-z4="${z.id}" data-x="${lx}" data-y="${ly}" style="background:${z.color}">${esc(z.name)}</button>
      ${cr ? `<img class="zone-beast" src="${beastImg(z.creature)}" alt="${esc(cr.name)}" data-z4="${z.id}" data-x="${lx}" data-y="${ly - 10}">` : ''}`;
    return head + locs.map((l, i) => {
      const [px, py] = WORLD.pinAt(z.id, i);
      const c = cnt(l.id);
      return `<button class="pin-b ${l.active ? '' : 'off'} ${done(l.id) ? 'done' : locDoing(l.id) ? 'doing' : ''}" data-z4="${z.id}" data-x="${px}" data-y="${py}" style="background:${z.color}" data-l="${l.id}" aria-label="${esc(l.name)}${done(l.id) ? '（完成）' : locDoing(l.id) ? '（進行中）' : ''}">${zIcon(l.zone)}${locDoing(l.id) ? `<span class="doing-ic">${FOOT}</span>` : ''}${c != null ? `<span class="cnt">${c}</span>` : ''}</button>`;
    }).join('');
  }).join('');
  show(`<div class="world">${worldArt()}${pins}
    <div class="top map-top"><h1>地圖</h1><div class="seg" style="width:180px"><button data-who="us" class="${mapWho === 'us' ? 'on' : ''}">看我們</button><button data-who="all" class="${mapWho === 'all' ? 'on' : ''}">看大家</button></div></div>
    ${mapWho === 'all' ? `<p class="map-tip l">數字是有幾隊<br>去過${API.mode === 'local' ? '（示範）' : ''}</p>` : `<p class="map-tip l"><span><i class="k-done">✓</i>完成</span><span><i class="k-doing">${FOOT}</i>進行中</span></p><p class="map-tip r">點名字看地點<br>點圖釘直接去</p>`}
  </div>`, { nav: 'go', cls: 'mapfull' });
  placeMap();
  $$('[data-l]').forEach(b => b.onclick = () => locPage(b.dataset.l));
  $$('.zone-label').forEach(b => b.onclick = () => zonePage(b.dataset.z));
  $$('[data-who]').forEach(b => b.onclick = async () => {
    mapWho = b.dataset.who;
    if (mapWho === 'all' && !mapVisits) {
      try { const f = await API.call('feed'); mapVisits = f.visits || {}; if (API.mode === 'local') { C.LOCATIONS.forEach((l, i) => { mapVisits[l.id] = l.active ? 3 + i % 4 : 0; }); } } catch (e) { mapVisits = {}; }
    }
    goMap();
  });
}

/* 據點名稱下面那一行：只放「要不要錢、什麼時候休」。固定休館日當天改成醒目的提醒；
   國定假日和臨時休館這裡判斷不了，所以平常只寫固定的規則，不寫「今天有開」。 */
/* 社工在試算表改了費用或時間：短標籤改用新的內容，不會跟「地點資訊」對不起來 */
function retag(l) {
  const d = /週([日一二三四五六])休/.exec(l.hours || '');
  l.tag = [String(l.fee || '').split(/[（；]/)[0], l.hours].filter(Boolean).join('・');
  l.closed = d ? ['日一二三四五六'.indexOf(d[1])] : []; l.closedWhy = '';
}
const quickTag = l => (l.closed || []).includes(new Date().getDay()) ? `<span class="q-tag shut">⚠️ 今天是固定${esc(l.closedWhy || '休館日')}</span>` : l.tag ? `<span class="q-tag">${esc(l.tag)}</span>` : '';

/* ---------- 返回 ----------
   領地頁和據點頁可以從好幾個地方打開（地圖、風之家的「下一站」、據點頁的「其他地點」），所以記住走過的路，按「返回」就回到剛才那一頁。
   root 是從哪個分頁出發的；st 是接著打開的頁，例如 [['zone','fire'],['loc','L01']]。同一頁再打開就退回那一格，不會兩頁互相繞圈。 */
const TRAIL = { root: 'go', st: [] };
function trailRoot(r) { TRAIL.root = r; TRAIL.st = []; }
function trailTo(k, id) {
  const i = TRAIL.st.findIndex(x => x[0] === k && x[1] === id);
  if (i >= 0) TRAIL.st.length = i + 1; else TRAIL.st.push([k, id]);
}
function trailBack() {
  TRAIL.st.pop(); const p = TRAIL.st[TRAIL.st.length - 1];
  p ? (p[0] === 'zone' ? zonePage : locPage)(p[1]) : go(TRAIL.root);
}

/* ---------- 領地頁：同一章的 3 個地點任選一個 ---------- */
function zonePage(zone) {
  trailTo('zone', zone);
  setBg(zone);
  const z = Z(zone), spots = zoneSpots(zone), cr = C.CREATURES[z.creature], lead = spots.find(x => x.lead) || spots[0], ch = CH(lead);
  const did = x => P().stamps.some(s => s.id === x.id), n = Math.min(3, spotsDone(zone)), who = esc(metNamed(z.creature) ? cr.nick : cr.name);
  const goal = n >= 3 ? `${who}是好朋友了！` : n ? `再去 ${3 - n} 個就變好朋友` : '選一個地點出發';
  show(`${back()}<div class="taskcard has-beast" style="background:${z.color}"><span class="tag" style="background:#0002">${zIcon(zone)}${esc(z.name)}＝${esc(z.town || '')}</span>
    <div class="big hand">${esc(ch ? ch.title : z.name)}</div><img class="tc-beast" src="${beastImg(z.creature)}" alt="${esc(cr.name)}"></div>
  <div class="z-goal"><span class="z-dots">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">${i < n ? '✓' : ''}</i>`).join('')}</span><b>${goal}</b></div>
  <div class="rows">${spots.map(x => `<button class="loc" data-l="${x.id}"><span class="dot" style="background:${did(x) ? 'var(--ok)' : z.color}">${did(x) ? '✓' : zIcon(zone)}${!did(x) && locDoing(x.id) ? `<span class="doing-ic">${FOOT}</span>` : ''}</span><span><b>${esc(x.name)}${!did(x) && locDoing(x.id) ? ' <span class="doing-tag">進行中</span>' : ''}</b><small>${quickTag(x)}</small></span></button>`).join('')}</div>`, { nav: 'go', cls: 'bal zonep' });
  $('[data-go]').onclick = trailBack;
  $$('[data-l]').forEach(b => b.onclick = () => locPage(b.dataset.l));
}

/* ---------- 據點頁 ---------- */
function locPage(id) {
  here(null); trailTo('loc', id);
  const l = LOC(id), z = Z(l.zone);
  setBg(l.zone);
  if (l.active && P().unlocked[id] && !CH(l)) revealBeast(z.creature);
  if (!l.active) {
    show(`${back()}<div class="taskcard" style="background:${z.color}"><span class="tag" style="background:#0002">${zIcon(l.zone)}${esc(z.name)}</span><div class="big hand">${esc(l.name)}</div><div class="gd">這個據點還在準備中，之後的活動會開放。現在可以先試試「附近走走」。</div></div>`, { nav: 'go' });
    $('[data-go]').onclick = trailBack;
    return;
  }
  const unlocked = !!P().unlocked[id], tasks = P().tasks[id] || [], doneAll = l.tasks.every((_, i) => tasks[i]), stamped = P().stamps.some(s => s.id === id);
  const nav = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.navQ || (l.lat + ',' + l.lon))}`;
  const lockLeft = Math.max(0, P().lock.until - Date.now());
  const resume = !!(P().run && P().run.loc === id), codeOnly = GPS_TRIES[id] >= 2, others = zoneSpots(l.zone).length > 1;
  /* v1.2.3 一眼只看三件事：這是哪裡、怎麼去、開始任務。地址、費用、廁所等收在「地點資訊」，其他地點收在領地頁 */
  show(`${back()}<div class="taskcard loc-head" style="background:${z.color}"><span class="tag" style="background:#0002">${zIcon(l.zone)}${esc(z.name)}</span><div class="big hand">${esc(l.name)}</div>${quickTag(l)}${l.safe ? `<p class="lh-safe">⚠️ ${esc(l.safe)}</p>` : ''}
    <div class="lh-btns"><a class="navi" href="${nav}" target="_blank" rel="noopener">🧭 導航</a><button type="button" class="navi soft" id="fac">ℹ️ 地點資訊</button></div></div>
  ${sceneHTML(beastImg(z.creature), z.creature)}
  ${!unlocked ? `<div class="card loc-main">${codeOnly ? '' : `<button class="btn" id="gps">📍 我們到了！</button><p class="hint" id="gpsm"></p>`}
    <details class="tip" id="cd" ${codeOnly || lockLeft ? 'open' : ''}><summary>🔑 ${codeOnly ? '輸入現場密語' : '改用密語'}</summary><p class="hint" style="margin:0 0 4px">社工老師給的密語${API.mode === 'local' ? `。試玩密語：${esc(((ls.get('demoCodes', {}) || {})[l.id] || {}).code || l.demoCode)}` : ''}</p>
    <input id="code" class="pin" inputmode="numeric" maxlength="8" autocomplete="off" aria-label="現場密語" ${lockLeft ? 'disabled' : ''}><p class="err" id="er" style="margin:4px 0">${lockLeft ? `錯太多次了，請 ${Math.ceil(lockLeft / 60000)} 分鐘後再試。` : ''}</p>
    <button class="btn soft" id="ul" ${lockLeft ? 'disabled' : ''}>解鎖</button></details></div>`
  : CH(l) ? `<div class="card loc-main"><h3>${esc(CH(l).sub)}</h3><p class="hint">⏱ ${CH(l).minutes} 分鐘${stamped ? '・已完成' : resume ? '・上次玩到一半' : ''}</p><button class="btn" id="ch">${stamped ? '再玩一次' : resume ? '繼續這一章' : '開始這一章'}</button></div>`
  : `<h3 style="margin-top:18px">三個任務</h3>${l.tasks.map((t, i) => `<button class="loc" data-t="${i}"><span class="dot" style="background:${tasks[i] ? 'var(--ok)' : z.color}">${tasks[i] ? '✓' : i + 1}</span><span><b>${esc(t.title)}</b><small>${tasks[i] ? '完成了・' + esc(MOOD(tasks[i].mood)?.name || '') : '還沒做'}</small></span></button>`).join('')}
    ${stamped ? `<div class="card center" style="margin-top:10px">${stampHTML({ type: 'site', zone: l.zone, name: l.name }, '')}<p>這裡的章已經蓋好了！</p></div>`
    : `<button class="btn" id="bs" ${doneAll ? '' : 'disabled'}>${doneAll ? C.CREATURES[z.creature]?.name + '出現了！去安撫牠' : '完成三個任務，心風獸就會出現'}</button>`}`}
  ${others ? `<button type="button" class="more-spots" id="ot">其他地點<span>${Math.min(3, spotsDone(l.zone))} / 3 ›</span></button>` : ''}`, { nav: 'go', cls: 'bal' });
  $('[data-go]').onclick = trailBack;
  const ot = $('#ot'); if (ot) ot.onclick = () => zonePage(l.zone);
  $('#fac').onclick = () => facSheet(l, unlocked || stamped);
  const opened = () => { P().unlocked[id] = Date.now(); P().lock = { fails: 0, until: 0 }; if (!CH(l)) revealBeast(Z(l.zone).creature); save(); toast('解鎖成功！'); CH(l) ? chapterIntro(l) : locPage(id); };
  const gb = $('#gps');
  if (gb) gb.onclick = async () => {
    const msg = t => { $('#gpsm').textContent = t; };
    gb.disabled = true; msg('正在找你們的位置⋯⋯（可能要十幾秒）');
    const r = await gpsNear(l);
    if (r.ok) {
      API.call('unlockGps', { locationId: id, dist: r.dist, acc: r.acc }).catch(() => {}); /* 後台只是紀錄，失敗也照樣解鎖 */
      return opened();
    }
    GPS_TRIES[id] = (GPS_TRIES[id] || 0) + 1;
    const last = GPS_TRIES[id] >= 2;
    msg(r.why + (last ? '定位這次幫不上忙，沒關係，請跟社工老師拿密語，輸入在下面。' : '可以再按一次試試，或直接輸入下面的密語。')); $('#cd').open = true;
    gb.disabled = last; if (last) gb.style.display = 'none';
  };
  const ul = $('#ul');
  if (ul) ul.onclick = async () => {
    const code = $('#code').value.trim(); if (!code) return;
    ul.disabled = true;
    try {
      await API.call('unlock', { locationId: id, code });
      opened();
    } catch (e) {
      if (e.net) { $('#er').textContent = e.message; ul.disabled = false; return; }
      const lk = P().lock; lk.fails++;
      if (lk.fails >= 5) { lk.until = Date.now() + 10 * 60000; lk.fails = 0; }
      save(false); $('#er').textContent = lk.until > Date.now() ? '錯太多次了，請 10 分鐘後再試。' : API.mode === 'remote' ? e.message : e.message + `（還可以試 ${5 - lk.fails} 次）`;
      ul.disabled = lk.until > Date.now();
    }
  };
  $$('[data-t]').forEach(b => b.onclick = () => {
    const i = +b.dataset.t, t = l.tasks[i];
    runCard({ zone: l.zone, title: t.title, guide: t.guide, note: t.note, place: l.name, onBack: () => locPage(id), onDone: r => {
      P().tasks[id] = P().tasks[id] || []; P().tasks[id][i] = { mood: r.mood, text: r.text, at: Date.now() };
      if (r.photo) P().tasks[id].photo = r.photo;
      save(); toast('任務完成！'); locPage(id);
    } });
  });
  const bs = $('#bs'); if (bs) bs.onclick = () => soothe(l);
  const chb = $('#ch'); if (chb) chb.onclick = () => chapterIntro(l);
}

/* ---------- 安撫心風獸（一回合） ---------- */
function soothe(l) {
  setBg(l.zone);
  const cr = C.CREATURES[Z(l.zone).creature];
  if (!cr) return toast('這區的心風獸還在路上');
  let guess = null, method = null;
  const s1 = () => {
    if (!s1.played) { s1.played = true; const key = Z(l.zone).creature; return miniGame(key, s1, siteDone(l.zone) && !P().stamps.some(x => x.id === l.id)); }
    show(`${beastTalk(cr.idle, cr.name)}<h2 class="center">${esc(cr.name)}</h2><div class="bubble">${esc(cr.appear)}</div>
    <h3>牠現在是什麼心情？</h3><p class="hint">小旅人點一個心情臉。</p><div class="moods">${C.MOODS.map(m => `<button data-m="${m.id}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>`);
    $$('[data-m]').forEach(b => b.onclick = () => { guess = b.dataset.m; s2(); });
  };
  const s2 = () => {
    const right = guess === cr.mood;
    show(`${beastTalk(cr.idle)}<div class="bubble">${esc(right ? cr.right : cr.wrong)}</div>
    ${right ? '' : `<p class="hint">嚮導可以問問：「你剛剛為什麼覺得牠是${esc(MOOD(guess).name)}？」</p>`}
    <h3>要用什麼方法陪牠？</h3><div class="methods">${C.SOOTHE.map(m => `<button data-s="${m.id}">${esc(m.name)}</button>`).join('')}</div><div id="how"></div>`);
    $$('[data-s]').forEach(b => b.onclick = () => {
      method = C.SOOTHE.find(m => m.id === b.dataset.s); $$('[data-s]').forEach(x => x.classList.toggle('on', x === b));
      $('#how').innerHTML = `<div class="card" style="margin-top:12px"><b>現在一起做：</b>${esc(method.how)}</div><p class="hint" style="margin-top:12px">做完以後，嚮導按住下面的按鈕 2 秒。</p><button class="btn holdbtn" id="hold"><span class="fill"></span>按住 2 秒，送出安撫</button>`;
      hold($('#hold'), s3);
    });
  };
  const s3 = () => {
    show(`${beastTalk(cr.calm, '', 'calm')}<h2 class="center">${esc(cr.name)}平靜下來了</h2><div class="bubble">${esc(cr.calmed)}</div><button class="btn" id="st">蓋上據點章</button>`);
    sparks($('#bx'), 24); if (GREY) app.dataset.reveal = '1'; GREY = 0; WIND.color($('#bx'));
    $('#st').onclick = () => {
      const tk = P().tasks[l.id] || [];
      const st = { type: 'site', id: l.id, zone: l.zone, name: l.name, at: Date.now() };
      P().stamps.push(st);
      const last = tk[2] || tk[0] || {};
      addMemory({ id: l.id, zone: l.zone, title: l.name, mood: last.mood, text: last.text, photo: tk.photo || null, creature: cr.name, guess, method: method && method.id });
      save();
      API.call('checkin', { kind: 'site', place: l.name, locationId: l.id, zone: l.zone, mood: last.mood || 'calm', text: last.text || `我們安撫了${cr.name}！` }).catch(() => {});
      ceremony(st, l.name + ' 據點章', () => locPage(l.id));
    };
  };
  s1();
}
function hold(btn, done) {
  let t0 = 0, raf = 0; const fill = btn.querySelector('.fill');
  const tick = () => { const p = Math.min(1, (Date.now() - t0) / 2000); fill.style.transform = `scaleX(${p})`; if (p >= 1) { stop(); navigator.vibrate && navigator.vibrate(60); done(); } else raf = requestAnimationFrame(tick); };
  const start = e => { e.preventDefault(); t0 = Date.now(); raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); if (fill) fill.style.transform = 'scaleX(0)'; };
  btn.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  btn.oncontextmenu = e => e.preventDefault();
}

/* ---------- 大風車：一隻心風獸一片葉片（v0.8） ----------
   每片葉片 3 格＝那個領地的 3 個據點，每完成一個亮一格。第 1 格亮了，葉片就開始轉，也開放下一個領地。
   3 格全亮：心風獸完全平靜，變成「好朋友」，搬到風之家、解鎖圖鑑卡（在護照那一區的頁面）。
   心情圖：生氣 idle → 完成 1、2 個據點是「稍微冷靜」mid → 3 個都完成是「平靜」calm。
   委託不再亮格子，改成學到技能卡（收在背包）。 */
const ZONE_ORDER = ['fire', 'moss', 'mist', 'vine', 'cross'];
const siteDone = zone => P().stamps.some(s => s.type === 'site' && s.zone === zone);
const spotsDone = zone => new Set(P().stamps.filter(s => s.type === 'site' && s.zone === zone).map(s => s.id)).size;
const errandsOf = zone => STORY.ERRANDS.filter(e => e.zone === zone);
function bladeOn(zone) { const n = spotsDone(zone); return [n >= 1, n >= 2, n >= 3]; }
function feathers(zone) { return bladeOn(zone).filter(Boolean).length; }
/* 舊存檔（v0.7 用委託變成好朋友的）照樣算好朋友 */
const friendDone = zone => feathers(zone) >= 3 || !!((P().friends || {})[zone]);
/* 心風獸現在的樣子：好朋友＝平靜；完成過據點＝稍微冷靜；還沒＝生氣 */
/* v0.9.9 風之家小動畫：不用新圖，用疊在上面的小圖層動（有心事時全部停掉）
   小焰火焰閃動＋偶爾打哈欠冒煙；小岩身上的小鳥偶爾飛走再回來、眨眼；霧霧變淡變濃（只用 CSS）；藤藤隨風搖＋開小花；咕咕轉頭歪頭（只用 CSS） */
const HW_AMB = {
  dragon: '<i class="amb flame"></i><i class="amb smoke"></i>',
  giant: '<i class="amb bird"></i><i class="amb blink"></i>',
  vine: '<i class="amb bloom"></i>'
};
const hwCalm = k => k === 'giant' ? 'assets/creatures/amb/giant-calm-nobird.webp' : C.CREATURES[k].calm;
const beastImg = k => { const c = C.CREATURES[k]; if (!c) return ''; return friendDone(c.zone) ? c.calm : siteDone(c.zone) ? (c.mid || c.idle) : c.idle; };
const featherTotal = () => ZONE_ORDER.reduce((a, z) => a + feathers(z), 0);
const bladeData = () => ZONE_ORDER.map(z => ({ color: Z(z).color, on: bladeOn(z) }));
const bladesDone = () => ZONE_ORDER.filter(siteDone).length;
const friendsCount = () => ZONE_ORDER.filter(friendDone).length;
const millHTML = fresh => `<div class="mill">${A.windmill(bladeData(), fresh)}</div>`;
/* 亮越多格轉越快：轉一圈幾秒 */
const millSec = lit => Math.max(3, 20 - lit);
function spinMill(root) {
  const r = (root || app).querySelector('.wm-rot'); if (!r) return;
  r.style.animationDuration = millSec(featherTotal()) + 's';
  r.style.animationPlayState = bladesDone() ? 'running' : 'paused';
}
/* 風之家的大風車可以用手轉（v0.9.0）：手指在風車上滑動，風葉跟著轉，放手後慢慢回到原本的速度。轉的時候有風聲。 */
function handMill(box) {
  const r = box && box.querySelector('.wm-rot'), svg = box && box.querySelector('svg'); if (!r || !svg) return;
  const base = () => bladesDone() ? 360 / millSec(featherTotal()) : 0;   /* 原本自己轉的速度（度／秒） */
  let ang = 0, vel = base(), drag = null, moved = 0, t0 = performance.now(), lastSnd = 0;
  const m = getComputedStyle(r).transform;
  if (m && m.startsWith('matrix(')) { const [a1, b1] = m.slice(7, -1).split(',').map(Number); ang = Math.atan2(b1, a1) * 180 / Math.PI; }
  r.style.animation = 'none';
  const set = () => { r.style.transform = `rotate(${ang.toFixed(2)}deg)`; };
  const whoosh = () => { const n = performance.now(); if (n - lastSnd > 900) { lastSnd = n; SND.sfx('whoosh'); } };
  /* 手指對風車中心的角度（風車中心在 svg 座標 0,0） */
  const at = e => { const b = svg.getBoundingClientRect(), cx = b.left + b.width * .5, cy = b.top + b.height * (100 / 280); return Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI; };
  const tick = now => {
    if (!box.isConnected) return;
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    if (!drag) { const b = base(); vel += (b - vel) * Math.min(1, dt * .9); ang += vel * dt; }
    set(); requestAnimationFrame(tick);
  };
  box.style.touchAction = 'none'; box.style.cursor = 'grab';
  box.onpointerdown = e => { drag = { a: at(e), t: performance.now() }; moved = 0; try { box.setPointerCapture(e.pointerId); } catch (_) {} };
  box.onpointermove = e => {
    if (!drag) return;
    let d = at(e) - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
    const n = performance.now(), dt = Math.max(.016, (n - drag.t) / 1000);
    ang += d; moved += Math.abs(d); vel = vel * .5 + (d / dt) * .5; drag = { a: at(e), t: n };
    if (moved > 20) whoosh();
  };
  const up = () => {
    if (!drag) return; drag = null;
    vel = Math.max(-1440, Math.min(1440, vel));
    if (Math.abs(vel) > 120) whoosh();
  };
  box.onpointerup = up; box.onpointercancel = up;
  requestAnimationFrame(tick);
}
const accUnlocked = id => { const z = (C.AVATAR.accItems[id] || {}).zone; return !z || siteDone(z); };
/* 做完一件事之後：哪一格要閃、是不是剛好平靜下來（送配飾）、是不是剛好變成好朋友 */
function gainFeather(zone, before) {
  const on0 = before.on || [false, false, false], on1 = bladeOn(zone), k = ZONE_ORDER.indexOf(zone);
  const j = on1.findIndex((v, i) => v && !on0[i]);
  const accKey = Object.keys(C.AVATAR.accItems).find(id => C.AVATAR.accItems[id].zone === zone);
  return { fresh: j >= 0 ? { k, j } : null, after: feathers(zone), on: on1,
    accI: on1[0] && !on0[0] && accKey ? accKey : null,
    friend: on1.every(Boolean) && !on0.every(Boolean) && !before.friend };
}
const bladeSnap = zone => ({ on: bladeOn(zone), friend: !!((P().friends || {})[zone]) });
function featherLine(zone, g) {
  const z = Z(zone), cr = C.CREATURES[z.creature], nm2 = esc(cr ? cr.name : '心風獸');
  const left = 3 - g.after;
  if (g.friend) return `${nm2}的葉片全亮了！`;
  if (g.fresh) return left ? `葉片亮了！再 ${left} 個據點` : '葉片亮了！';
  return '';
}
function bladeReward(zone, accI, cb) {
  const z = Z(zone), cr = C.CREATURES[z.creature], it = C.AVATAR.accItems[accI];
  /* 只換這個部位，其他部位的配飾照戴 */
  const worn = k => Object.assign({}, k, { acc: undefined, wear: Object.assign({}, A.wearOf(k), { [it.slot]: accI }) });
  const o = overlay(`<div class="center stack"><img class="gift-icon" src="assets/acc/${accI}.webp" alt=""><h2>${esc(cr ? cr.name : '心風獸')}送你們${esc(it.name)}！</h2>
    <div class="reward-person">${KIDS().map(k => A.person(worn(k), 'kid')).join('')}</div>
    <button class="btn" id="wear">${KIDS().length > 1 ? '大家一起戴上' : '戴上'}</button><button class="btn soft" id="no">先收起來</button></div>`);
  spinMill(o); celebrate(o.querySelector('.card'));
  o.querySelector('#wear').onclick = () => { KIDS().forEach(k => { k.wear = worn(k).wear; k.acc = undefined; }); save(); o.remove(); cb(); };
  o.querySelector('#no').onclick = () => { o.remove(); cb(); };
}
/* 圖鑑卡：3 格全亮後解鎖。內容取自心風獸設定和牠那一章學的事 */
function dexCard(zone) {
  const z = Z(zone), cr = C.CREATURES[z.creature]; if (!cr) return '';
  const at = ((P().friends || {})[zone]) || Date.now();
  return `<div class="dex" style="--c:${z.color}"><div class="dex-top"><span>${zIcon(zone)} ${esc(z.name)}</span><small>${new Date(at).toLocaleDateString('zh-TW')} 成為好朋友</small></div>
    <img src="${cr.calm}" alt="${esc(cr.name)}"><h3>${esc((cr.species || '') + (cr.nick || cr.name))}</h3>
    <p class="dex-say">「${esc((cr.stg && cr.stg.friend) || cr.calmed)}」</p></div>`;
}
function friendReward(zone, cb) {
  const z = Z(zone), cr = C.CREATURES[z.creature];
  P().friends = P().friends || {}; if (!P().friends[zone]) { P().friends[zone] = Date.now(); save(false); }
  SND.sfx('chime');
  const o = overlay(`<div class="center stack"><img src="${cr.calm}" alt="" class="big-pic"><h2>${esc(cr.name)}變成你們的好朋友了！</h2><button class="btn" id="ok">太好了</button></div>`);
  celebrate(o.querySelector('.card'));
  o.querySelector('#ok').onclick = () => { o.remove(); cb(); };
}
const beastsHome = () => C.ZONES.filter(z => friendDone(z.id)).map(z => C.CREATURES[z.creature]).filter(Boolean);

/* ---------- 小旅人的元氣：最多 3 格，每 30 分鐘自動補 1 格（不能用任務補） ---------- */
const REFILL = 30 * 60e3;
function lamp() {
  const p = P(), max = C.LANTERN.max, now = Date.now();
  if (!p.energy) p.energy = { n: max, t: now };
  const E = p.energy;
  if (E.n >= max) { E.n = max; E.t = now; }
  else { const g = Math.floor((now - E.t) / REFILL); if (g > 0) { E.n = Math.min(max, E.n + g); E.t = E.n >= max ? now : E.t + g * REFILL; } }
  return E;
}
function useLamp() { const E = lamp(); if (E.n >= C.LANTERN.max) E.t = Date.now(); E.n = Math.max(0, E.n - 1); save(false); }
const lampMax = () => C.LANTERN.max;
const lampLeft = () => lamp().n;
const nextRefillMin = () => { const E = lamp(); return E.n >= C.LANTERN.max ? 0 : Math.max(1, Math.ceil((E.t + REFILL - Date.now()) / 60e3)); };
const lampHTML = () => `<div class="lamp energy"><span class="en-face">${S.avatar ? A.person(S.avatar.kid, 'kid') : ''}</span><b>元氣</b><span class="flames">${[...Array(lampMax())].map((_, k) => `<i class="${k < lampLeft() ? 'on' : ''}"></i>`).join('')}</span>
  ${lampLeft() || !nextRefillMin() ? '' : `<small>再 ${nextRefillMin()} 分鐘補 1 格</small>`}</div>`;

/* ---------- 功能一步一步開放 ---------- */
const FEATURES = [
  { id: 'pass', when: () => P().stamps.some(s => s.type === 'site'), icon: '📖', title: '護照開放了！', btn: '去看護照', to: () => go('pass') },
  { id: 'walk', when: () => P().stamps.some(s => s.type === 'site'), icon: '✉️', title: '風信箱開放了！', btn: '打開風信箱', to: () => go('mail') },
  { id: 'village', when: () => (P().errands || []).length > 0, icon: '🏘️', title: '風車村開放了！', btn: '去風車村看看', to: () => go('village') }
];
const feat = id => { const f = FEATURES.find(x => x.id === id); return !f || f.when(); };
function announce() {
  const seen = P().seen = P().seen || [];
  const f = FEATURES.find(x => x.when() && !seen.includes(x.id));
  if (!f) return false;
  seen.push(f.id); save(false);
  const o = overlay(`<div class="center stack"><div class="unlock-ic">${f.icon}</div><h2>${esc(f.title)}</h2><button class="btn" id="g">${esc(f.btn)}</button><button class="btn soft" id="l">等一下再看</button></div>`);
  o.querySelector('#g').onclick = () => { o.remove(); f.to(); };
  o.querySelector('#l').onclick = () => { o.remove(); announce(); };
  return true;
}

/* ---------- 技能卡（v0.8，收在背包） ----------
   完成委託學到跟委託有關的技能：第一次 → 新技能；再做同一封、或生活中用了 SKILL_UP 次 → 加強版（lv 2）。
   據點安撫前可以出一張卡；卡片的 fits 有那隻心風獸的心情就是「選對了」，牠會冷靜得更快。 */
function skills() {
  const p = P(); p.skills = p.skills || {};
  (p.moves || []).forEach(id => { if (C.SKILLS[id] && !p.skills[id]) p.skills[id] = { lv: 1, uses: 0, at: Date.now() }; });
  return p.skills;
}
const skillOf = e => Object.keys(C.SKILLS).find(k => C.SKILLS[k].from === e.id);
function learnSkill(e) {
  const id = skillOf(e); if (!id) return null;
  const sk = skills(), h = sk[id];
  if (!h) { sk[id] = { lv: 1, uses: 0, at: Date.now() }; save(false); return { id, fresh: true, lv: 1 }; }
  if (h.lv < 2) { h.lv = 2; h.upAt = Date.now(); save(false); return { id, up: true, lv: 2 }; }
  return { id, lv: 2, again: true };
}
function useSkill(id) {
  const h = skills()[id]; if (!h) return null;
  h.uses = (h.uses || 0) + 1; h.lastUse = Date.now();
  const up = h.lv < 2 && h.uses >= C.SKILL_UP; if (up) { h.lv = 2; h.upAt = Date.now(); }
  save(); return { up, uses: h.uses };
}
function skillCardHTML(id, info = {}) {
  const k = C.SKILLS[id], h = skills()[id] || { lv: 1, uses: 0 }, z = Z(k.zone), lv2 = h.lv >= 2;
  const head = info.fresh ? '學到新技能！' : info.up ? '技能升級：加強版！' : '';
  return `${head ? `<h2 class="center" style="margin:0">${head}</h2>` : ''}<div class="skill-card${lv2 ? ' lv2' : ''}" style="--c:${z.color}">
    <div class="sk-ic">${SK_IC[id] || '🃏'}</div><b class="hand sk-name">${esc(k.name)}</b>${lv2 ? ' <b class="sk-plus">加強版</b>' : ''}
    <p>${esc(k.how)}</p>${iBtn([`${k.when}可以用。`, lv2 ? `加強版：${k.plus}` : `生活中用過就按「我們用了」，用 ${C.SKILL_UP} 次會升級成加強版。`].join('|'))}</div>`;
}
/* 背包：技能卡。一屏原則，一次放 2 張，用上一頁／下一頁翻 */
function backpack() {
  const sk = skills(), ids = Object.keys(C.SKILLS), have = ids.filter(id => sk[id]);
  const pg = paged('bag', have, 6);
  show(`<div class="top"><h1>背包</h1><span class="badge">技能卡 ${have.length} / ${ids.length}</span></div>
    ${have.length ? `<div class="sk-grid">` + pg.items.map(id => { const k = C.SKILLS[id], z = Z(k.zone);
      return `<button data-sk="${id}" style="--c:${z.color}"><span>${SK_IC[id] || '🃏'}</span><b class="hand">${esc(k.name)}</b>${sk[id].lv >= 2 ? '<i class="sk-plus">加強版</i>' : ''}</button>`; }).join('') + '</div>' + (pg.items.length < 5 ? famScene() : '') + pg.bar
      : '<div class="card center"><div style="font-size:40px">🎒</div><b>背包還是空的</b></div>' + famScene()}`, { nav: 'bag', cls: 'bal' });
  bindPager(backpack);
  $$('[data-sk]').forEach(b => b.onclick = () => {
    const id = b.dataset.sk, h = sk[id];
    const o = overlay(`${skillCardHTML(id)}<button class="btn" id="us">🙌 我們用了${h.lv < 2 ? `（${Math.min(h.uses || 0, C.SKILL_UP)} / ${C.SKILL_UP}）` : ''}</button><button class="btn ghost" id="kx">關閉</button>`);
    o.querySelector('#kx').onclick = () => o.remove();
    o.querySelector('#us').onclick = () => { o.remove(); used(id); };
    fitSoon();
  });
  const used = id => {
    const r = useSkill(id); if (!r) return;
    SND.sfx(r.up ? 'fanfare' : 'star');
    if (r.up) { const o = overlay(`<div class="center stack">${skillCardHTML(id, { up: true })}<p>在生活中用了 ${C.SKILL_UP} 次，你們好厲害！</p><button class="btn" id="ok">太好了</button></div>`); celebrate(o.querySelector('.card')); o.querySelector('#ok').onclick = () => { o.remove(); backpack(); }; }
    else { toast('記下來了！用技能照顧心情，好棒'); backpack(); }
  };
}

/* ---------- 附近走走：心風獸的委託（風信箱） ---------- */
function errandState() { const p = P(); p.errands = p.errands || []; return p.errands; }
/* 認識了哪些心風獸：火龍在一開始認識；其他的要由上一隻介紹（上一隻的據點完成後） */
const friendAgainLine = k => { const c = C.CREATURES[k]; return `失衡之風又讓${c.name}有點${c.feel || '不安'}了`; };
const metBeast = k => { const c = C.CREATURES[k]; return !!c && (!c.by || siteDone(C.CREATURES[c.by].zone)); };
const metErrands = () => STORY.ERRANDS.filter(e => metBeast(e.creature));
function recommendErrand() {
  const done = errandState().map(e => e.id), M = metErrands(), E = M.filter(e => !done.includes(e.id));
  const pool = E.length ? E : M;
  /* 先接續最近完成的章節，再預習下一章，最後輪流其他區域 */
  const lastSite = P().stamps.filter(st => st.type === 'site').slice(-1)[0];
  const nextLoc = C.LOCATIONS.filter(l => l.active && l.lead).sort((a, b) => a.stage - b.stage).find(l => !siteDone(l.zone));
  const byZone = z => pool.find(e => e.zone === z);
  return (lastSite && byZone(lastSite.zone)) || (nextLoc && byZone(nextLoc.zone)) || pool[0];
}
/* 風信箱的信：一次送來一封，同時最多 3 封；每封 1.5 小時後隨風飛走；飛走（或拆開）後 10 分鐘再送新的。
   只有風信箱的委託信會飛走，主線劇情（序章、據點章節）都保留。 */
const MAIL_LIFE = 90 * 60e3, MAIL_GAP = 10 * 60e3, MAIL_MAX = 3;   /* v0.8：10 分鐘一封 */
function pickLetter(have) {
  const M = metErrands(); if (!M.length) return null;
  const rec = recommendErrand();
  if (rec && !have.includes(rec.id)) return rec.id;
  const done = errandState().map(e => e.id);
  const pool = M.filter(e => !have.includes(e.id));
  const fresh = pool.filter(e => !done.includes(e.id));
  const list = fresh.length ? fresh : pool; if (!list.length) return null;
  const zs = have.map(id => (STORY.ERRANDS.find(e => e.id === id) || {}).zone);
  return (list.find(e => !zs.includes(e.zone)) || list[0]).id;
}
function mailbox() {
  const p = P(), now = Date.now();
  const M = p.mail = p.mail || { letters: [], nextAt: now, flew: 0 };
  for (let k = 0; k < 30 && M.nextAt <= now; k++) {
    const t = M.nextAt;
    const before = M.letters.length; M.letters = M.letters.filter(l => l.at + MAIL_LIFE > t); M.flew += before - M.letters.length;
    if (M.letters.length < MAIL_MAX) {
      const id = pickLetter(M.letters.map(l => l.id));
      if (id) M.letters.push({ id, at: t });
      M.nextAt = t + MAIL_GAP;
    } else M.nextAt = Math.min(...M.letters.map(l => l.at + MAIL_LIFE)) + MAIL_GAP;
  }
  const before = M.letters.length; M.letters = M.letters.filter(l => l.at + MAIL_LIFE > now); M.flew += before - M.letters.length;
  if (M.letters.length < MAIL_MAX && M.nextAt > now + MAIL_GAP) M.nextAt = now + MAIL_GAP;
  return M;
}
function takeLetter(id) {
  const M = mailbox(); M.letters = M.letters.filter(l => l.id !== id);
  M.nextAt = Math.min(M.nextAt, Date.now() + MAIL_GAP); save(false);
}
const minsLeft = t => Math.max(1, Math.ceil((t - Date.now()) / 60e3));
const hm = m => m >= 60 ? `${Math.floor(m / 60)} 小時${m % 60 ? ' ' + (m % 60) + ' 分' : ''}` : `${m} 分鐘`;
function walk() {
  here(null);
  if (!feat('walk')) return home();
  const done = errandState();
  const M = mailbox(), flew = M.flew; M.flew = 0; save(false);
  const letters = M.letters.map(l => ({ e: STORY.ERRANDS.find(x => x.id === l.id), at: l.at })).filter(x => x.e);
  const run = P().erun;
  const letter = e => {
    const z = Z(e.zone), cr = C.CREATURES[e.creature], did = done.some(d => d.id === e.id);
    const at = (letters.find(x => x.e.id === e.id) || {}).at;
    return `<button class="mail1" data-e="${e.id}" style="--c:${z.color}"><img src="${siteDone(e.zone) ? (cr.mid || cr.idle) : cr.idle}" alt=""><b class="hand">${esc(e.title)}</b><small>⏱ ${e.minutes} 分鐘${did ? '　✓ 做過了' : ''}${at ? `　🍃 ${hm(minsLeft(at + MAIL_LIFE))}後飛走` : ''}</small></button>`;
  };
  /* v1.2.4 一次只看一封信，左右翻 */
  const pg = paged('mail', letters, 1);
  show(`<div class="top"><h1>風信箱</h1></div>
    ${lampHTML()}
    ${run ? '<button class="btn soft" id="rs">▶ 繼續上次的委託</button>' : ''}
    ${letters.length ? pg.items.map(x => letter(x.e)).join('') + pg.bar : `<div class="card center empty-mail"><div style="font-size:64px">📭</div><b>還沒有新的信</b><p class="hint">✉️ ${hm(minsLeft(M.nextAt))}後送到</p></div>${famScene()}`}`, { nav: 'mail', cls: 'bal mailp' });
  if (flew) toast(`🍃 有 ${flew} 封信飛走了，下一封快來囉！`);
  bindPager(walk);
  $$('[data-e]').forEach(b => b.onclick = () => errandIntro(STORY.ERRANDS.find(e => e.id === b.dataset.e)));
  const rs = $('#rs'); if (rs) rs.onclick = () => { const e = STORY.ERRANDS.find(x => x.id === run.loc); if (e) runErrand(e, run); };
  announce();
}
function lampOut() {
  const o = overlay(`<div class="center stack"><div class="unlock-ic">😴</div><h2>元氣用完囉</h2>
    <p>再 <b>${nextRefillMin()} 分鐘</b>就有 1 格</p>
    <button class="btn" id="c">好</button></div>`);
  o.querySelector('#c').onclick = () => o.remove();   /* 留在剛才那封信 */
}
function errandIntro(e) {
  setBg('meadow');
  const z = Z(e.zone), cr = C.CREATURES[e.creature];
  show(nm(`${back()}<div class="envelope" style="--c:${z.color}"><div class="seal">${zIcon(e.zone)}</div>
    <div class="big hand">${esc(e.title)}</div></div>
    ${beastTalk(siteDone(e.zone) ? (cr.mid || cr.idle) : cr.idle, cr.name, '', 'env-beast')}
    <div class="card facts"><p>⏱ <b>${e.minutes} 分鐘</b></p><p>📍 ${esc(e.where)}</p></div>
    <div class="b-row">${chatBtn('', [`這封信在練習：${e.link}`, friendDone(e.zone) ? `${friendAgainLine(e.creature)}，${cr.name}是你們的好朋友，一起幫幫牠。` : '', errandState().some(d => d.id === e.id) ? '這封做過了，再做一次技能卡會升級成加強版。' : '第一次做這封，會學到一張新的技能卡。', '拆開信會用掉 1 格元氣。'].filter(Boolean).join('|'))}<button class="btn" id="go">拆開信</button></div>`), { nav: 'mail', cls: 'bal envp' });
  $('[data-go]').onclick = () => walk();
  $('#go').onclick = () => { if (!lampLeft()) return lampOut(); useLamp(); takeLetter(e.id); runErrand(e, null); };
}
function runErrand(e, resume, quick) {
  const pseudo = { id: e.id, zone: e.zone, name: e.title };
  const introHi = !metNamed(e.creature); revealBeast(e.creature); meetBeast(e.creature); beastNames();
  runChapter(pseudo, resume, { quick, ch: e, runKey: 'erun', introHi, exit: () => walk(), finish: (d, cr) => {
    errandState().push({ id: e.id, zone: e.zone, creature: e.creature, title: e.title, mood: d.mood, note: d.note || '', at: Date.now() });
    P().stamps.push({ type: 'foot', id: 'E' + Date.now(), zone: e.zone, name: e.title, at: Date.now() });
    const sk = learnSkill(e);
    const photo = Object.values(d).map(v => v && (v.photo || (v.shots && (v.shots.find(Boolean) || {}).photo))).find(Boolean) || null;
    addMemory({ id: 'E-' + Date.now(), zone: e.zone, title: '委託：' + e.title, mood: d.mood, photo, community: true, words: Object.keys(d).filter(k => k.startsWith('words_')).map(k => d[k]).filter(Boolean), creature: cr.name });
    save();
    API.call('checkin', { kind: 'foot', place: '委託：' + e.title, zone: e.zone, mood: d.mood || 'calm', text: '' }).catch(() => {});
    const fr = friendDone(e.zone), k = sk && C.SKILLS[sk.id];
    /* v1.2.4 只留道謝、學到的卡和委託章；怎麼用這張卡在背包裡看 */
    show(`<div class="center stack" style="padding-top:12px"><div class="line hand speak" data-who="${e.creature}" data-auto>${esc(e.thanks)}</div>
      <div class="beast calm"><img src="${fr ? cr.calm : (cr.mid || cr.calm)}" alt=""></div>
      <div class="got-row">${k ? `<div class="skill-got" style="--c:${Z(k.zone).color}"><small>${sk.fresh ? '新技能卡' : sk.up ? '升級了！' : '技能卡'}</small><span>${SK_IC[sk.id] || '🃏'}</span><b class="hand">${esc(k.name)}</b></div>` : ''}<div class="foot-got">${stampHTML(P().stamps[P().stamps.length - 1])}</div></div>
      <button class="btn" id="n">太好了</button></div>`, { cls: 'bal endp' });
    if (sk) setTimeout(() => celebrate($('.skill-got')), 300);
    $('#n').onclick = () => {
      const after = () => {
        const o = overlay(`<div class="center stack"><h2>委託完成！</h2>${lampHTML()}<button class="btn" id="a">回風信箱</button><button class="btn soft" id="b">回主畫面</button></div>`);
        o.querySelector('#a').onclick = () => { o.remove(); walk(); };
        o.querySelector('#b').onclick = () => { o.remove(); go('home'); };
      };
      after();
    };
  } });
}

/* ---------- 護照 ---------- */
let passTab = 'fire';
function passport() {
  const tabs = [{ id: 'book', name: '📖 故事書', color: '#5B7FA6' }, ...C.ZONES.map(z => ({ id: z.id, name: z.name, color: z.color })), { id: 'foot', name: '足跡', color: '#7A5C44' }, { id: 'album', name: '卡冊', color: '#4E3420' }];
  let body = '';
  if (passTab === 'book') {
    const row = (id, img, title, sub, open) => open
      ? `<button class="loc story-row" data-story="${id}"><img src="${img}" alt=""><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="go">▶</span></button>`
      : `<div class="loc story-row locked-letter"><img src="${img}" alt=""><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></div>`;
    const rows = [row('prologue', C.CREATURES.dragon.idle, '大風車停下來了', '', true),
      ...BOOK_ORDER.map(k => { const c = C.CREATURES[k]; if (!c) return ''; const met = metBeast(k) || ((P().met || {})[k]); const calm = siteDone(c.zone);
      return row(k, beastImg(k), met ? `${c.name}的故事` : '？？？', '', met); }).filter(Boolean),
      ...helped().map(h => row('E:' + h.e.id, beastImg(h.e.creature), '✉️ ' + h.e.title, h.n > 1 ? `${h.n} 次` : '', true))];
    const pg = paged('book', rows, 3);
    body = `<div class="page" style="--zc:#5B7FA6"><h2>故事書</h2>
    <div class="stack">${pg.items.join('')}</div>${pg.bar}</div>`;
  } else if (passTab === 'foot') {
    const fs = P().stamps.filter(s => s.type === 'foot');
    body = `<div class="page" style="--zc:#7A5C44"><div class="head"><div class="ic">${A.nav.go}</div><div><h2>委託章　${(P().errands || []).length} 個</h2></div></div>
    <div class="stamps">${fs.map(s => stampHTML(s)).join('')}${[...Array(Math.max(3, 6 - fs.length))].map(() => '<div class="stamp empty"><span>足跡</span></div>').join('')}</div></div>`;
  } else if (passTab === 'album') {
    const act = C.LOCATIONS.filter(l => l.active);
    const pg = paged('album', act, 6);
    body = `<div class="page" style="--zc:#4E3420"><h2>卡冊</h2>
    <div class="album">${pg.items.map(l => { const m = P().cards.find(c => c.id === l.id); const z = Z(l.zone); return m ? `<div class="mcard" style="--c:${z.color}" data-c="${l.id}">${m.photo ? `<img src="${m.photo}" alt="">` : `<div style="color:${z.color};width:60%">${zIcon(l.zone)}</div>`}${esc(l.name)}</div>` : `<div class="mcard lock"><span class="q">?</span>${esc(z.name)}</div>`; }).join('')}</div>${pg.bar}</div>`;
  } else {
    const z = Z(passTab), locs = C.LOCATIONS.filter(l => l.zone === passTab);
    const have = P().stamps.filter(s => s.zone === passTab && s.type === 'site').length;
    body = `<div class="page" style="--zc:${z.color}"><div class="head"><div class="ic">${zIcon(passTab)}</div><div><h2>${esc(z.name)}　${Math.min(have, 3)} / 3</h2></div></div>
    <div class="stamps">${locs.map(l => P().stamps.some(s => s.id === l.id) ? stampHTML({ type: 'site', id: l.id, zone: l.zone, name: l.name }) : `<div class="stamp empty" style="--c:${z.color}">${zIcon(l.zone)}<span>${esc(l.name)}</span></div>`).join('')}</div>
    ${friendDone(passTab) ? '<button class="btn soft" id="dx">看圖鑑卡</button>' : ''}</div>`;
  }
  show(`<div class="top"><h1>護照</h1><span class="badge">${stampCount()} 個章</span></div>
  <div class="ztabs" style="margin-top:12px">${tabs.map(t => `<button data-p="${t.id}" class="${passTab === t.id ? 'on' : ''}" style="background:${t.color}">${esc(t.name)}</button>`).join('')}</div>${body}`, { nav: 'pass', cls: 'bal passp' });
  $$('[data-p]').forEach(b => b.onclick = () => { passTab = b.dataset.p; passport(); });
  bindPager(passport);
  const dx = $('#dx'); if (dx) dx.onclick = () => { const o = overlay(`${dexCard(passTab)}<button class="btn soft" id="ok" style="margin-top:12px">關閉</button>`); o.querySelector('#ok').onclick = () => o.remove(); };
  $$('[data-story]').forEach(b => b.onclick = () => readStory(b.dataset.story));
  $$('[data-c]').forEach(b => b.onclick = () => memoryView(P().cards.find(c => c.id === b.dataset.c)));
}
/* 故事書：只收主線劇情（序章、每隻心風獸的故事），會一直保留，孩子隨時可以重看 */
const BOOK_ORDER = ['dragon', 'giant', 'ghost', 'vine', 'keeper'];
function storyOf(k) {
  const c = C.CREATURES[k], z = Z(c.zone), kn = kidsName(), gn = guideName();
  const who = KIDS().length ? joinNames([...KIDS().map(x => x.name), gn]) : `${kn}和${gn}`;
  const lead = C.LOCATIONS.find(l => l.zone === c.zone && l.lead), ch = lead && STORY.CHAPTERS[lead.id];
  const pages = [
    { scene: 'storm', img: c.idle, text: `在${z.name}，住著${c.species || ''}${c.nick || c.name}。失衡之風吹過以後，牠的心裡好${c.feel || '亂'}。` },
    { scene: 'storm', img: c.idle, text: `第一次見到${who}的時候，${c.name}說：「${c.first}」` },
    { scene: 'storm', img: c.idle, text: `「${c.appear}」` }
  ];
  if (siteDone(c.zone)) {
    pages.push({ scene: 'village', img: c.mid || c.calm, text: `${who}到${z.town || ''}陪牠，一起完成挑戰，一起摸摸牠的頭數到 3。${c.name}說：「${((c.stg || {}).calm || [])[0] || c.calmed}」` });
    if (ch && ch.gift) pages.push({ scene: 'village', img: c.mid || c.calm, text: `「${ch.gift.text.replace(/小旅人/g, kn)}」` });
    if (friendDone(c.zone)) {
      pages.push({ scene: 'village', img: c.calm, text: `${z.name}的 3 個據點都走完了。${c.name}說：「${(c.stg || {}).friend || c.calmed}」` });
      pages.push({ scene: 'village', img: c.calm, text: `現在，${c.name}住在風之家。晚上牠會說：「${c.night}」` });
    } else pages.push({ scene: 'storm', img: c.mid || c.idle, text: `${c.name}稍微冷靜下來了，可是還沒有完全平靜。${z.name}還有 ${3 - spotsDone(c.zone)} 個據點，陪牠走完，牠就會變成好朋友。` });
  } else pages.push({ scene: 'storm', img: c.idle, text: `${c.name}還在等你們。到${z.town || z.name}的據點陪牠，牠就會平靜下來。` });
  return pages;
}
/* 做完的風信箱委託：同一封只收一篇，記下最近一次和幫了幾次 */
function helped() {
  const m = {};
  errandState().forEach(d => { const e = STORY.ERRANDS.find(x => x.id === d.id); if (!e) return; const h = m[d.id] = m[d.id] || { e, n: 0, at: 0 }; h.n++; h.at = Math.max(h.at, d.at || 0); });
  return Object.values(m).sort((a, b) => b.at - a.at);
}
function errandStory(id) {
  const h = helped().find(x => x.e.id === id); if (!h) return null;
  const e = h.e, c = C.CREATURES[e.creature], gn = guideName();
  const who = KIDS().length ? joinNames([...KIDS().map(x => x.name), gn]) : `${kidsName()}和${gn}`;
  const first = (e.stages[0].steps.find(st => st.say) || {}).say || `${c.name}寄來一封信。`;
  return [
    { scene: 'storm', img: c.idle, text: first.replace(/小旅人/g, kidsName()).replace(/嚮導/g, gn) },
    { scene: 'village', img: c.calm, text: `${new Date(h.at).getMonth() + 1} 月 ${new Date(h.at).getDate()} 日，${who}幫${c.name}完成了「${e.title}」${h.n > 1 ? `，一共幫了 ${h.n} 次` : ''}。${c.name}說：「${e.thanks}」` }
  ];
}
function readStory(id) {
  const back = () => { passTab = 'book'; go('pass'); };
  if (id.startsWith('E:')) { const pg = errandStory(id.slice(2)); return pg ? storyPages(pg, { endBtn: '回故事書' }, back) : back(); }
  if (id === 'prologue') return storyPages(STORY.PROLOGUE, { endBtn: '回故事書' }, back);
  storyPages(storyOf(id), { endBtn: '回故事書' }, back);
}
function memoryView(m, after) {
  if (!m) return after && after();
  const z = Z(m.zone), md = MOOD(m.mood);
  const o = overlay(`<div class="stack memv"><div class="mcard" style="--c:${z.color};aspect-ratio:auto;cursor:default">${m.photo ? `<img src="${m.photo}" alt="">` : `<div style="color:${z.color};width:40%">${zIcon(m.zone)}</div>`}</div>
  <h2>${esc(m.title)}</h2><p class="hint">${new Date(m.at).toLocaleDateString('zh-TW')}${m.creature ? '・安撫了' + esc(m.creature) : ''}</p>
  ${md ? `<div class="row" style="justify-content:flex-start"><span style="flex:0 0 48px">${A.mood(md.id, md.color)}</span><span>心情：${md.name}</span></div>` : ''}
  ${m.text ? `<p class="hand" style="font-size:20px">「${esc(m.text)}」</p>` : ''}
  ${(m.words || []).map(w => `<p class="hint" style="margin-bottom:0">嚮導想對你說：</p><p class="hand" style="font-size:20px;margin-top:2px">「${esc(w)}」</p>`).join('')}
  ${m.photo0 ? `<p class="hint">剛到的時候 → 現在</p><div class="row"><img src="${m.photo0}" alt="剛到" style="border-radius:12px;width:100%">${m.photo ? `<img src="${m.photo}" alt="現在" style="border-radius:12px;width:100%">` : `<div class="center">${MOOD(m.mood1) ? A.mood(m.mood1, MOOD(m.mood1).color) : ''}<small>現在（沒拍照）</small></div>`}</div>` : ''}
  ${(m.audio || []).length ? `<p class="hint">🎤 我們的錄音${iBtn(API.mode === 'remote' ? '有備份在雲端，只有你們登入後聽得到，社工看不到也聽不到。' : '試玩模式只存在這支手機。')}</p><div id="aud"></div>` : ''}
  <button class="btn soft" id="cl">${after ? '回到風之家' : '關閉'}</button></div>`);
  o.querySelector('#cl').onclick = () => { o.remove(); after && after(); };
  if ((m.audio || []).length) m.audio.forEach(async k => { let b = await media.get(k);
    if (!b && API.mode === 'remote') { try { const r = await API.call('getAudio', { key: k }); const bin = atob(r.b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); b = new Blob([u], { type: r.mime }); media.put(k, b); } catch (e) {} } const box = o.querySelector('#aud'); if (b && box) { const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(b); a.style.width = '100%'; box.appendChild(a); } });
}

/* ---------- 風之家的設定（一屏原則：原本在主畫面下半，改成右上角 ⚙️ 打開的小視窗） ---------- */
function houseMenu() {
  const zonesHit = new Set(P().stamps.map(s => s.zone));
  const title = zonesHit.size >= 5 ? '五境旅人' : P().stamps.length >= 3 ? '小小探險家' : '新手旅人';
  const o = overlay(`<div class="stack house-menu"><div><b>${esc(S.team.name)}</b>　<span class="badge">${esc(title)}</span></div>
    ${onDesk() ? '' : '<button class="btn soft" id="it">放到手機桌面</button>'}
    <div class="vol-box"><b>🔊 聲音大小</b>${[['m', '🎵 音樂'], ['s', '🔔 音效'], ['v', '🗣️ 語音']].map(([k, t]) => `<label class="vol-row"><span>${t}</span><input type="range" min="0" max="100" step="5" data-vol="${k}" value="${Math.round(SND.vol[k] * 100)}"><output>${Math.round(SND.vol[k] * 100)}</output></label>`).join('')}<button class="btn ghost" id="vt" style="min-height:34px">試聽</button></div>
    <button class="btn soft" id="lo">登出</button>
    <details class="tip"><summary>其他</summary><div class="stack"><button class="btn soft" id="cc">清除暫存</button>
    ${API.mode === 'local' ? '<button class="btn soft" id="rs">試玩用：清空進度重新玩</button>' : ''}
    <button class="btn ghost" id="stf" style="min-height:36px">🔒 社工登入</button><p class="hint center" style="margin:0">v${esc(CONFIG.VERSION)}</p></div></details>
    <button class="btn" id="cl">關閉</button></div>`);
  const q = k => o.querySelector(k), close = () => o.remove();
  q('#cl').onclick = close;
  q('#stf').onclick = () => { close(); openStaff(); };
  o.querySelectorAll('[data-vol]').forEach(r => r.oninput = () => { SND.setVol(r.dataset.vol, r.value / 100); r.nextElementSibling.textContent = r.value; });
  o.querySelectorAll('[data-vol]').forEach(r => r.onchange = () => { if (r.dataset.vol === 's') SND.sfx('star'); if (r.dataset.vol === 'v') SND.say('這是語音的大小。', 'wisp'); });
  q('#vt').onclick = () => { SND.sfx('chime'); setTimeout(() => SND.say('音樂、音效和語音，這樣聽起來剛好嗎？', 'wisp'), 600); };
  const it = q('#it'); if (it) it.onclick = () => { close(); installTip(); };
  q('#cc').onclick = async () => { try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {} toast('暫存清好了，下次開啟會重新下載'); };
  const rs = q('#rs'); if (rs) rs.onclick = () => { close(); const o2 = overlay(`<div class="stack center"><h2>確定要清空嗎？</h2><p>這支手機上的章、任務、回憶卡都會刪掉。</p><button class="btn" id="y">清空</button><button class="btn soft" id="n">取消</button></div>`); o2.querySelector('#n').onclick = () => o2.remove(); o2.querySelector('#y').onclick = () => { o2.remove(); wipe(); }; };
  q('#lo').onclick = () => { close(); if (S.session && S.session.token !== 'guest') { ls.set('stash', { team: S.team, avatar: noMedia(S.avatar), progress: noMedia(S.progress) }); clearTimeout(saveT); API.call('save', { progress: noMedia(S.progress), avatar: noMedia(S.avatar) }).catch(() => {}); } S = { session: null, team: null, avatar: null, progress: blank() }; ls.del('state'); ls.del('session'); ls.del('savedPin'); welcome(); };
}

/* ---------- 風車村 ---------- */
const STK_IC = { cheer: '👏', wow: '🤩', been: '🙋' };
async function village(cached) {
  let f = cached === true && village.f;
  if (!f) { show(`${back(village.from || 'house')}<div class="top"><h1>風車村</h1></div><p class="hint">載入中…</p>`, { nav: 'house' });
    try { f = await API.call('feed'); } catch (e) { f = { posts: [], village: 0 }; } village.f = f; }
  const mine = ls.get('mystickers', {});
  const g = C.VILLAGE_GOAL, pct = Math.min(100, Math.round(f.village / g.target * 100));
  show(`${back(village.from || 'house')}<div class="top"><h1>風車村</h1></div>
  <div class="card goal v-goal"><b>${f.village} / ${g.target} 個章</b><div class="bar"><i style="width:${pct}%"></i></div>${iBtn(`全村一起集章：${g.reward}${f.villageDemo ? '（試玩含示範數字）' : ''}|只能送貼紙、不開放留言；照片社工看過才貼出。`)}</div>
  ${paged('feed', f.posts, 2).bar.replace('class="pager"', 'class="pager mini"')}
  ${paged('feed', f.posts, 2).items.map(p => { const md = MOOD(p.mood); return `<div class="card post"><div class="who">${md ? A.mood(md.id, md.color) : A.nav.vill}<div><b>${esc(p.team)}</b>${p.demo ? ' <span class="hint">（示範）</span>' : ''}<div class="when">${esc(p.place || '')}・${when(p.at)}</div></div></div>
    ${p.text ? `<p>${esc(p.text)}</p>` : ''}${p.reply ? `<p class="hint">社工回覆：${esc(p.reply)}</p>` : ''}
    <div class="stk">${C.STICKERS.map(s => `<button data-p="${esc(p.id)}" data-s="${s.id}" class="${mine[p.id + ':' + s.id] ? 'on' : ''}" aria-label="${esc(s.name)}">${STK_IC[s.id] || esc(s.name)} ${(p.stickers || {})[s.id] || 0}</button>`).join('')}</div></div>`; }).join('') || '<p class="hint">還沒有動態。</p>'}
  ${famScene()}`, { nav: 'house', cls: 'bal' });
  bindPager(() => village(true));
  $$('[data-p]').forEach(b => b.onclick = async () => { if (b.classList.contains('on')) return; b.classList.add('on'); b.textContent = b.textContent.replace(/\d+$/, n => +n + 1); mine[b.dataset.p + ':' + b.dataset.s] = 1; ls.set('mystickers', mine); API.call('sticker', { postId: b.dataset.p, sticker: b.dataset.s }).catch(() => {}); });
}

/* ---------- 序章：小風帶路，吹風車、點火星、氣球呼吸，認識小焰 ----------
   第一次打開時玩一次（約 10 分鐘）。不用元氣。
   吹氣只用麥克風量「音量大小」，不錄音、不存檔；不能用時改成手指轉圈。 */
const WISP = '<img src="assets/wisp.webp" alt="" class="wisp-img">'; /* v0.6 水彩小風 */
const FLAME = '<img src="assets/fx/flame.webp" alt="" class="fx-ic">';
/* t 要是已經處理過的 HTML */
const wispSay = (t, id = '') => `<div class="wisp"><div class="wisp-pic">${WISP}</div><div class="wisp-bubble" data-auto ${id ? `id="${id}"` : ''}>${t}</div></div>`;
const greyBlades = () => ZONE_ORDER.map(z => ({ color: Z(z).color, n: 0 }));

/* 1. 吹風車 */
function blowMill(done, won, onWin = () => {}) {
  SND.bgm('title');
  show(`<div class="intro stack">
    ${wispSay('嗨！我是<b>小風</b>，住在這座大風車裡。<br>風車停好久好久了……誰能幫我<b>吹一口氣</b>？', 'wb')}
    <div class="blow-mill" id="bm">${A.windmill(greyBlades())}</div>
    <div class="meter" aria-hidden="true"><i id="mt"></i></div>
    <p class="hint center" id="bh">對著手機下面輕輕吹</p>
    <div class="stack" id="bb"><button class="btn" id="mic">好，我們來吹！</button>
    <button class="btn ghost" id="fg">用手指轉</button></div></div>`);
  const rot = $('#bm .wm-rot'); rot.style.animation = 'none';
  let ang = 0, vel = 0, power = 0, stop = null, over = false, raf = 0;
  const push = amt => { if (over) return; vel = Math.min(vel + amt * 0.5, 22); power += amt; };
  const tick = () => {
    vel *= over ? 0.995 : 0.965; ang += vel; rot.style.transform = `rotate(${ang}deg)`;
    const m = $('#mt'); if (!m) return; m.style.width = Math.min(100, power) + '%';
    if (power >= 100 && !over) finish();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  const finish = () => {
    over = true; onWin(); vel = Math.max(vel, 14); if (stop) { stop(); stop = null; }
    navigator.vibrate && navigator.vibrate(80);
    $('#bm').classList.add('whoosh'); SND.sfx('whoosh'); setTimeout(() => sparks($('#bm') || document.body, 14), 500);
    $('#wb').innerHTML = '哇！轉起來了！謝謝你們～<br>可是……你看，它又慢慢停下來了。<br>讓我說個故事，你們就知道為什麼。';
    $('#bh').textContent = '';
    $('#bb').innerHTML = '<button class="btn" id="go1">聽小風說故事</button>';
    $('#go1').onclick = () => { cancelAnimationFrame(raf); done(); };
  };
  const fingerMode = pre => {
    if (stop) { stop(); stop = null; }
    $('#bb').innerHTML = '';
    $('#bh').textContent = (pre || '') + '用手指在風車上轉圈圈';
    const bm = $('#bm'); let last = null; bm.classList.add('finger');
    const angOf = e => { const r = bm.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height * 0.36), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
    bm.onpointerdown = e => { last = angOf(e); try { bm.setPointerCapture(e.pointerId); } catch (_) {} };
    bm.onpointermove = e => { if (last == null) return; const a = angOf(e); let d = a - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = a; push(Math.abs(d) / 7); };
    bm.onpointerup = bm.onpointercancel = () => { last = null; };
  };
  $('#fg').onclick = () => fingerMode('');
  $('#mic').onclick = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no mic');
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 512;
      ac.createMediaStreamSource(st).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const iv = setInterval(() => {
        an.getByteTimeDomainData(buf); let s = 0; for (let k = 0; k < buf.length; k++) s += (buf[k] - 128) ** 2;
        const rms = Math.sqrt(s / buf.length); if (rms > 14) push(rms / 9);
      }, 60);
      if (!$('#bm') || over) { clearInterval(iv); st.getTracks().forEach(t => t.stop()); ac.close && ac.close(); return; }
      onBack = () => { if (stop && !over) fingerMode('麥克風休息了，'); };   /* 關過螢幕，麥克風會斷掉，吹了也沒反應 */
      stop = () => { clearInterval(iv); st.getTracks().forEach(t => t.stop()); ac.close && ac.close(); };
      $('#bb').innerHTML = '<button class="btn ghost" id="fg2">改用手指轉</button>';
      $('#fg2').onclick = () => fingerMode('');
      $('#bh').textContent = '吹吹看！吹越久，風車轉越快。';
    } catch (e) { if ($('#bm') && !over) fingerMode('麥克風打不開也沒關係，'); }
  };
  if (won) finish();
}

/* v1.0.6 小焰正面大臉：生氣、有點生氣、稍微平靜（點火星時躲在石頭後探頭、氣球呼吸時一次換一張） */
const DRAGON_FACE = ['angry', 'mid', 'calm'].map(k => `assets/creatures/dragon-face-${k}.webp`);
/* 2. 火星突發事件：點掉 10 顆火星（沒有時間限制、不會失敗） */
function sparkEvent(done, x = {}, at = () => {}) {
  SND.bgm('tense'); SND.sfx('hello');
  navigator.vibrate && navigator.vibrate([120, 60, 120]);
  const cr = C.CREATURES.dragon, NEED = 10;
  show(`<div class="intro stack">
    ${wispSay('糟了！天上掉下好多<b>火星</b>！<br>好像有誰在生氣……火星會燒到風車，快幫我點掉它們！', 'wb').replace('class="wisp"', 'class="wisp pg-off"')}
    <div class="spark-field" id="sf"><div class="sf-mill">${A.windmill(greyBlades())}</div>
      <div class="sf-hide"><img class="sf-tail" src="${DRAGON_FACE[0]}" alt=""><img class="sf-rock" src="assets/fx/rock.webp" alt=""></div></div>
    <p class="center hand" style="font-size:26px;margin:0"><span id="cnt">${x.w ? NEED : x.g || 0}</span> / ${NEED}</p></div>`);
  const sf = $('#sf'); let got = x.g || 0, made = 0, over = !!x.w;
  const spawn = () => {
    if (over || !document.body.contains(sf)) return;
    if (sf.querySelectorAll('.spark').length < 4) {
      const b = document.createElement('button'); b.className = 'spark'; b.setAttribute('aria-label', '火星');
      /* v1.0.6 火星從右上角（小焰躲的石頭那邊）斜斜飄向左下的風車，路上被風吹得左右擺 */
      const W = sf.clientWidth, H = sf.clientHeight, top = Math.random() < .6;
      const x0 = top ? W * (.5 + Math.random() * .45) : W - 20, y0 = top ? -60 : H * Math.random() * .3;
      const x1 = W * (.05 + Math.random() * .35);
      b.innerHTML = FLAME; b.style.left = (x0 - 31) + 'px'; b.style.top = y0 + 'px';
      b.style.setProperty('--dx', (x1 - x0) + 'px'); b.style.setProperty('--dy', (H + 70 - y0) + 'px');
      b.style.animationDuration = (4 + Math.random() * 1.6) + 's';
      b.onclick = () => {
        if (b.classList.contains('pop')) return; b.classList.add('pop'); SND.sfx('pop'); got++; $('#cnt').textContent = got; if (got < NEED) at({ g: got });
        navigator.vibrate && navigator.vibrate(25); setTimeout(() => b.remove(), 250);
        if (got >= NEED) win();
      };
      b.addEventListener('animationend', e => { if (e.animationName === 'drift') b.remove(); });
      sf.appendChild(b); made++;
    }
    setTimeout(spawn, 650);
  };
  const win = () => {
    over = true; if (!x.w) at({ w: 1 }); sf.querySelectorAll('.spark').forEach(x => x.remove());
    $('#wb').innerHTML = `點掉了！你們好厲害！<br>咦……石頭後面那是誰？`;
    const peek = () => sf.classList.add('peek');
    const teach = () => {
      at({ w: 2 });
      const o2 = overlay(`<div class="center stack">${wispSay('別怕，牠不是壞龍。牠只是很生氣，氣到停不下來。<br>火星還會一直冒，要讓小焰<b>慢下來</b>才行。我教你們一招！')}<button class="btn" id="ok">好，教我們！</button></div>`);
      o2.querySelector('#ok').onclick = () => { o2.remove(); done(); };
    };
    const meet = () => {
      meetBeast('dragon'); beastNames();
      const o = overlay(`<div class="center stack"><img src="${cr.idle}" alt="${esc(cr.name)}" style="width:150px;margin:0 auto" class="shake">
        <div class="bubble" data-who="dragon" data-auto>${esc(cr.first)}</div>
        <button class="btn" id="ok">下一步</button></div>`);
      o.querySelector('#ok').onclick = () => { o.remove(); teach(); };
    };
    if (x.w) { peek(); return x.w === 2 ? teach() : meet(); }   /* 接著玩：直接回到那個對話框 */
    /* 先讀到「那是誰？」，鏡頭再拉近石頭，小焰從後面探出頭 */
    if (!camShot('peek', $('.sf-hide'), { move: 'in', z: Math.max(2.3, app.clientHeight / sf.clientHeight), at: [.5, .3], within: sf, wait: 700, go: 1000, hold: 1300, quiet: false, hit: peek, done: meet })) { peek(); setTimeout(meet, 900); }
  };
  x.w ? win() : got >= NEED ? win() : spawn();
}

/* 3. 氣球呼吸：一起做 3 次，小焰的正面大臉在上、氣球在下，每吐一口氣小焰就平靜一些 */
function balloonBreath(done, x = {}, at = () => {}) {
  SND.bgm('calm');
  const cr = C.CREATURES.dragon, ROUNDS = 3, IN = 3000, OUT = 4000;
  show(`<div class="intro stack">
    ${wispSay('這招叫<b>氣球呼吸</b>。<br>用鼻子吸氣，把肚子裡的氣球吹大；再用嘴巴慢慢吐氣，讓氣球消下去。我們做 3 次，小焰也會跟著做喔。', 'wb')}
    <div class="breath-face"><img src="${DRAGON_FACE[0]}" alt="${esc(cr.name)}" id="dg"><img src="${DRAGON_FACE[1]}" alt="" id="dg2" aria-hidden="true"></div>
    <div class="breath-stage"><div class="balloon" id="bl"><span id="bt">準備</span></div></div>
    <div class="dots" id="rd">${Array.from({ length: ROUNDS }, () => '<i></i>').join('')}</div>
    <button class="btn" id="go">準備好了，開始吸氣</button></div>`);
  let round = Math.min(x.r || 0, ROUNDS), busy = false;
  const bl = $('#bl'), bt = $('#bt');
  const count = (label, ms, n, cb) => { let k = 1; bt.textContent = label + ' 1'; const iv = setInterval(() => { k++; if (k > n) { clearInterval(iv); cb(); } else bt.textContent = label + ' ' + k; }, ms / n); };
  const end = () => {
    $('#wb').innerHTML = '你看，小焰的火變小了一點，臉也沒那麼兇了。<br>牠慢慢在慢下來喔。';
    $('#go').outerHTML = '<button class="btn" id="go2">太好了！</button>';
    $('#go2').onclick = () => moveCard('balloon', done);
  };
  const one = () => {
    if (busy) return; busy = true; $('#go').disabled = true;
    bl.style.transition = `transform ${IN}ms ease-in-out`; bl.classList.add('big'); SND.sfx('breathIn');
    count('吸氣', IN, 3, () => {
      bl.style.transition = `transform ${OUT}ms ease-in-out`; bl.classList.remove('big'); SND.sfx('breathOut');
      count('吐氣', OUT, 4, () => {
        round++; at({ r: round });
        $$('#rd i').forEach((d, k) => d.classList.toggle('on', k < round));
        /* v1.0.6 吐完第 1 口變有點生氣，吐完第 3 口才稍微平靜（後面主線還要繼續陪小焰） */
        const next = DRAGON_FACE[[0, 1, 1, 2][round]], d1 = $('#dg'), d2 = $('#dg2');
        if (!d1.src.endsWith(next)) { d2.src = next; d2.classList.add('on'); setTimeout(() => { d1.src = next; d2.classList.remove('on'); }, 900); }
        bt.textContent = round < ROUNDS ? '很好！' : '做到了！';
        busy = false;
        if (round >= ROUNDS) {
          end();
        } else { $('#go').disabled = false; $('#go').textContent = `再一次（第 ${round + 1} 次）`; }
      });
    });
  };
  $('#go').onclick = one;
  if (round) {   /* 接著玩：前面做過的呼吸還算數 */
    $$('#rd i').forEach((d, k) => d.classList.toggle('on', k < round)); $('#dg').src = DRAGON_FACE[[0, 1, 1, 2][round]];
    if (round >= ROUNDS) { bt.textContent = '做到了！'; end(); } else $('#go').textContent = `再一次（第 ${round + 1} 次）`;
  }
}

/* 情緒招式卡 */
const MOVES = {
  balloon: { name: '氣球呼吸', when: '生氣、緊張、心怦怦跳的時候', how: '用鼻子吸氣，數 1、2、3，把肚子裡的氣球吹大；用嘴巴慢慢吐氣，數 1、2、3、4。做 3 次。', from: 'dragon' }
};
function moveCard(id, next) {
  const m = MOVES[id], p = P(); p.moves = p.moves || [];
  const fresh = !p.moves.includes(id); if (fresh) p.moves.push(id);
  skills(); save();
  const o = overlay(`<div class="center stack"><h2>拿到第一張卡！</h2>
    <div class="move-card"><div class="sk-ic">${SK_IC[id] || '🃏'}</div><b class="hand">${esc(m.name)}</b><p>${esc(m.how)}</p></div>
    <button class="btn" id="ok">收進背包</button></div>`);
  celebrate(o.querySelector('.card')); setTimeout(() => sparks(o.querySelector('.move-card')), 500);
  o.querySelector('#ok').onclick = () => { o.remove(); next(); };
}

/* 4. 懸念（v1.0.8 小焰用呼吸完的「稍微平靜」正面臉）：小焰說謝謝，但還是好生氣，約你們去火光谷 */
function introCliff(done, x = {}, at = () => {}) {
  SND.bgm('story');
  const cr = C.CREATURES.dragon, l = LOC('L04'), z = Z('fire');
  if (!x.n) show(`<div class="intro stack">
    <div class="beast"><img src="${DRAGON_FACE[2]}" alt="${esc(cr.name)}" style="width:200px"></div>
    <div class="bubble" data-who="dragon" data-auto>呼……好一點了。謝謝你們陪我呼吸。<br>可是……我心裡還是好生氣，氣到說不出為什麼。<br>我住在<b>${esc(z.name)}</b>，你們……會來找我嗎？</div>
    <button class="btn" id="ok1">下一步</button></div>`);
  const second = () => {
  at({ n: 1 });
  show(`<div class="intro stack"><div class="beast"><img src="${DRAGON_FACE[2]}" alt="${esc(cr.name)}" style="width:200px"></div>
    ${wispSay(`小焰願意說話了！<br>牠的家在${esc(z.name)}，就是<b>${esc(z.town)}</b>。台泥公園、鐵道親子公園、河濱公園、圖書館，選一個去找牠吧！`)}
    <button class="btn" id="ok">好！我們會去找你</button></div>`);
  $('#ok').onclick = () => {
    const p = P(); p.met = Object.assign(p.met || {}, { dragon: Date.now() }); p.introDone = true; delete p.story; save();
    const o = overlay(`<div class="center stack"><h2>序章完成！</h2><div class="mill">${A.windmill(greyBlades())}</div>
      <p><b>下一站：${esc(z.name)}（${esc(z.town)}）</b></p>
      <button class="btn" id="ok2">出發</button></div>`);
    celebrate(o.querySelector('.card'));
    o.querySelector('#ok2').onclick = () => { o.remove(); done(); };
  };
  };
  if (x.n) second(); else $('#ok1').onclick = second;
}

/* ---------- 每一章的動手小遊戲（約 20 到 40 秒，交給小旅人） ----------
   dragon 摸摸降溫、giant 滾石頭找朋友、ghost 擦掉霧、vine 輪流按解開藤結、keeper 幫貓頭鷹做決定。
   沒有失敗；做不到也可以按「跳過」。 */
const GAMES = {
  dragon: { title: '幫小焰降溫', say: '小焰好熱好熱！用手指在牠身上輕輕摸摸，幫牠降溫。', hard: '小焰今天更熱了，一停下來又會變燙！不要停，一直摸到牠涼下來。' },
  giant:  { title: '滾石頭找朋友', say: '小岩想找朋友，可是不敢走過去。幫牠把小石頭滾到霧霧身邊！', hard: '路上有刺刺的仙人掌，碰到就要從頭來！小心繞過去，把石頭滾到霧霧身邊。' },
  ghost:  { title: '擦掉迷霧', say: '霧好大，霧霧躲在裡面好害怕。用手指把霧擦掉，找到牠！', hard: '今天的霧好濃，擦掉了還會慢慢飄回來！快一點，把霧全部擦乾淨。' },
  vine:   { title: '輪流解開藤結', say: '藤藤和小葉都搶著說話，藤蔓就打結了。亮起來的那一邊才按，大人小孩輪流！', hard: '這次有 10 個結，而且不知道下一個輪到誰！看清楚哪邊亮，才可以按。' },
  keeper: { title: '幫咕咕做決定', say: '咕咕遇到好多選擇，頭一直轉。幫牠選一個，說說為什麼！', hard: '這次的選擇比較難，有三個選項。選好以後，還要告訴咕咕為什麼！' }
};
/* hard：加分探訪（這一章已經完成、來到同領地的另一個地點）時，小遊戲變難 */
function miniGame(key, done, hard) {
  const g = GAMES[key], cr = C.CREATURES[key];
  if (!g || !cr) return done();
  let over = false;
  if (key !== 'vine' && CUR == null) takeTurn();
  const win = (line) => {
    if (over) return; over = true;
    SND.sfx('chime'); navigator.vibrate && navigator.vibrate([30, 30, 60]);
    const o = overlay(`<div class="center stack"><img src="${cr.calm}" alt="" style="width:130px;margin:0 auto" class="pop-in"><div class="bubble" data-who="${key}" data-auto>${esc(line)}</div><button class="btn" id="ok">太棒了！</button></div>`);
    sparks(o.querySelector('.card'), 20);
    o.querySelector('#ok').onclick = () => { o.remove(); done(); };
  };
  const shell = inner => show(nm(`
    <div class="game">${hard ? '<p class="center" style="margin:0 0 6px"><span class="hard-tag">🔥 加分挑戰</span></p>' : ''}<p class="game-say line hand speak pg-off" data-who="${key}" data-auto>${esc(hard && g.hard ? g.hard : g.say)}</p>${inner}
    ${canSkipGame() ? '<button class="btn ghost" id="gsk">跳過小遊戲</button>' : ''}</div>`), { cls: 'fullbg' });
  /* v1.1.1 只有長按標題 3 秒進來的示範／測試隊看得到「跳過小遊戲」，其他人都拿掉；卡關就按「✕ 先離開」（使用者指定） */
  const bindSkip = () => { const b = $('#gsk'); if (!b) return; b.onclick = () => { over = true; done(); }; };

  if (key === 'dragon') {
    shell(`<div class="g-dragon" id="gd"><img src="${cr.idle}" alt="" draggable="false"><div class="heat" id="ht"></div></div><div class="meter"><i id="mt"></i></div>`);
    bindSkip();
    const gd = $('#gd'); let p = 0, last = null, puff = 0;
    gd.onpointerdown = e => { last = [e.clientX, e.clientY]; try { gd.setPointerCapture(e.pointerId); } catch (_) {} };
    gd.onpointermove = e => {
      if (!last || over) return; const d = Math.hypot(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY];
      p = Math.min(100, p + d / (hard ? 26 : 14)); $('#mt').style.width = p + '%'; $('#ht').style.opacity = String(1 - p / 100);
      if (p > puff + 12) { puff = p; SND.sfx('soft'); const s = document.createElement('span'); s.className = 'steam'; s.style.left = (e.clientX - gd.getBoundingClientRect().left) + 'px'; gd.appendChild(s); setTimeout(() => s.parentNode && s.parentNode.removeChild(s), 900); }
      if (p >= 100) { gd.querySelector('img').src = cr.calm; win('呼～涼涼的，好舒服。謝謝你！'); }
    };
    gd.onpointerup = gd.onpointercancel = () => { last = null; };
    if (hard) { const iv = setInterval(() => { if (over || !document.body.contains(gd)) return clearInterval(iv); if (!last && p > 0) { p = Math.max(0, p - 3); $('#mt').style.width = p + '%'; $('#ht').style.opacity = String(1 - p / 100); } }, 200); }
    return;
  }

  if (key === 'giant') {
    const friend = C.CREATURES.ghost;
    shell(`<div class="g-roll" id="gr"><img class="g-friend" src="${friend.calm}" alt=""><div class="g-target"></div>${hard ? '<div class="cactus c1"><img src="assets/fx/cactus.webp" alt="" class="fx-ic"></div><div class="cactus c2"><img src="assets/fx/cactus.webp" alt="" class="fx-ic"></div><div class="cactus c3"><img src="assets/fx/cactus.webp" alt="" class="fx-ic"></div>' : ''}<div class="g-stone" id="gs"><img src="assets/fx/rock.webp" alt="" class="fx-ic"></div><img class="g-giant" src="${cr.idle}" alt=""></div>`);
    bindSkip();
    const gr = $('#gr'), gs = $('#gs'); let drag = false, rot = 0, lx = 0;
    const place = (x, y) => { const r = gr.getBoundingClientRect(); const cx = Math.max(24, Math.min(r.width - 24, x - r.left)), cy = Math.max(24, Math.min(r.height - 24, y - r.top)); rot += (cx - lx) * 3; lx = cx; gs.style.left = cx + 'px'; gs.style.top = cy + 'px'; gs.style.transform = `translate(-50%,-50%) rotate(${rot}deg)`;
      if (hard) { for (const c of gr.querySelectorAll('.cactus')) { const b = c.getBoundingClientRect(); if (Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2)) < b.width * 0.6) { drag = false; SND.sfx('pop'); gs.classList.add('ouch'); setTimeout(() => { gs.classList.remove('ouch'); gs.style.left = ''; gs.style.top = ''; }, 350); return; } } }
      const t = gr.querySelector('.g-target').getBoundingClientRect(); if (Math.hypot(x - (t.left + t.width / 2), y - (t.top + t.height / 2)) < t.width / 2) { drag = false; gs.classList.add('arrived'); gr.querySelector('.g-giant').src = cr.calm; win('嗯……原來走過去打招呼，沒有那麼難。謝謝你陪我！'); } };
    gs.onpointerdown = e => { drag = true; lx = gs.offsetLeft; try { gs.setPointerCapture(e.pointerId); } catch (_) {} SND.sfx('soft'); };
    gs.onpointermove = e => { if (drag && !over) place(e.clientX, e.clientY); };
    gs.onpointerup = gs.onpointercancel = () => { drag = false; };
    return;
  }

  if (key === 'ghost') {
    shell(`<div class="g-fog" id="gf"><img src="${cr.calm}" alt=""><canvas id="cv"></canvas></div><div class="meter"><i id="mt"></i></div>`);
    bindSkip();
    const gf = $('#gf'), cv = $('#cv'), r = gf.getBoundingClientRect();
    cv.width = Math.round(r.width); cv.height = Math.round(r.height);
    const x = cv.getContext('2d');
    /* v1.2.2 水彩霧：底色配合迷霧之丘，疊上邊緣柔軟的霧團（以前是一顆顆灰圓圈） */
    const grd = x.createLinearGradient(0, 0, 0, cv.height); grd.addColorStop(0, '#C9D9E6'); grd.addColorStop(.55, '#DDE6EA'); grd.addColorStop(1, '#C3D2D2');
    x.fillStyle = grd; x.fillRect(0, 0, cv.width, cv.height);
    const puff = (cx, cy, rx, ry, rgb, a) => { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.6, `rgba(${rgb},${a * .55})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore(); };
    for (let i = 0; i < 46; i++) { const w = cv.width * (.2 + Math.random() * .3); puff(Math.random() * cv.width, Math.random() * cv.height, w, w * (.28 + Math.random() * .22), i % 3 ? '255,255,255' : '142,170,192', i % 3 ? .5 : .32); }
    x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = 46 * Math.max(1, Math.sqrt(cv.width * cv.height) / 280);   /* 畫面變大，手指擦的範圍跟著變寬，擦的時間差不多 */
    let last = null, checkT = 0;
    const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
    const check = () => {
      const d = x.getImageData(0, 0, cv.width, cv.height).data; let clear = 0, n = 0;
      for (let i = 3; i < d.length; i += 4 * 37) { n++; if (d[i] < 40) clear++; }
      const p = clear / n * 100 / (hard ? 0.78 : 0.6); $('#mt').style.width = Math.min(100, p) + '%';
      if (p >= 100) { cv.style.transition = 'opacity .6s'; cv.style.opacity = '0'; win('我看見你了！霧散開，我就不那麼害怕了。'); }
    };
    cv.onpointerdown = e => { last = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} SND.sfx('whoosh'); };
    cv.onpointermove = e => { if (!last || over) return; const p = pt(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; if (Date.now() - checkT > 250) { checkT = Date.now(); check(); } };
    cv.onpointerup = cv.onpointercancel = () => { last = null; check(); };
    if (hard) { const iv = setInterval(() => { if (over || !document.body.contains(cv)) return clearInterval(iv); x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(205,212,216,.55)'; x.beginPath(); x.arc(Math.random() * cv.width, Math.random() * cv.height, 26 + Math.random() * 20, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; }, 450); }
    return;
  }

  if (key === 'vine') {
    const ppl = [['g', guideName()]].concat(KIDS().length ? KIDS().map((k, i) => ['k' + i, k.name]) : [['k0', kidName()]]);
    const N = (hard ? 10 : 6) + (ppl.length > 2 ? ppl.length - 2 : 0) * 2;
    shell(`<div class="g-vine"><img src="${cr.idle}" alt="" id="vi"><div class="knots" id="kn">${Array.from({ length: N }, () => '<i></i>').join('')}</div></div>
      <div class="turns${ppl.length > 2 ? ' many' : ''}">${ppl.map(([w, n]) => `<button class="turn" data-w="${w}">${esc(n)}</button>`).join('')}</div><p class="hint center" id="th"></p>`);
    bindSkip();
    let who = 'g', n = 0, wi = 0;
    const nameOf = w => (ppl.find(x => x[0] === w) || ['', ''])[1];
    const paint = () => { $$('.turn').forEach(b => b.classList.toggle('lit', b.dataset.w === who)); $('#th').textContent = `換${nameOf(who)}按！`; };
    paint();
    $$('.turn').forEach(b => b.onclick = () => {
      if (over) return;
      if (b.dataset.w !== who) { b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 400); $('#th').textContent = '等一下，現在是換對方喔'; return; }
      n++; SND.sfx('pop'); $$('#kn i').forEach((k, i) => k.classList.toggle('off', i < n));
      if (n >= N) { $('#vi').src = cr.calm; return win('輪流說，結就解開了！我也要去跟小葉輪流說說看。'); }
      if (hard) { let r; do { r = ppl[Math.floor(Math.random() * ppl.length)][0]; } while (ppl.length > 2 && r === who); who = r; } else { wi = (wi + 1) % ppl.length; who = ppl[wi][0]; } if (hard) { $$('.turn').forEach(b => b.classList.remove('lit')); setTimeout(paint, 250); } else paint();
    });
    return;
  }

  if (key === 'keeper') {
    const Q = [
      { q: '下雨了，要出門。', a: [['☂️', '帶雨傘', '好主意！拿著傘，雨就淋不到頭。'], ['🧥', '穿雨衣', '好主意！穿雨衣，兩隻手還可以空出來。']] },
      { q: '肚子餓了，可是快要吃晚餐了。', a: [['🍎', '先吃一點水果', '嗯，吃一點點，就不會餓到生氣。'], ['⏳', '再等一下', '忍耐一下，晚餐會更好吃！']] },
      { q: '朋友想玩別的遊戲。', a: [['🤝', '先玩他的，再玩我的', '輪流玩，兩個人都開心！'], ['💡', '一起想新遊戲', '一起想，說不定更好玩！']] }
    ];
    if (hard) {
      Q.length = 0;
      Q.push(
        { q: '只剩一塊蛋糕，你和家人都想吃。', a: [['🔪', '切一半分著吃', '分著吃，大家都吃得到！'], ['🎲', '猜拳決定', '猜拳很公平！輸了也要說沒關係喔。'], ['🎁', '讓給對方', '好大方！對方一定很開心。']] },
        { q: '要出門了，可是玩具還沒收。', a: [['🧺', '先收好再出門', '回家就不用收，好舒服！'], ['⏰', '回家再收', '記得回家第一件事就是收喔！'], ['🤝', '請家人幫忙一起收', '一起收比較快，記得說謝謝！']] },
        { q: '你不小心把朋友的畫弄髒了。', a: [['🙇', '說對不起', '勇敢說對不起，朋友會覺得被在乎。'], ['🧽', '幫忙擦乾淨', '想辦法補救，很負責任！'], ['🖍️', '一起畫一張新的', '一起畫新的，說不定更漂亮！']] }
      );
    }
    let i = 0;
    const draw = () => {
      shell(`<div class="g-owl"><img src="${i >= 2 ? cr.calm : cr.idle}" alt="" class="owl-spin s${i}"></div>
        <div class="dots">${Q.map((_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</div>
        <p class="g-q speak" data-who="keeper" data-auto>${esc(Q[i].q)}</p><div class="g-opts ${Q[i].a.length > 2 ? 'three' : ''}">${Q[i].a.map((o, k) => `<button class="g-opt" data-o="${k}"><span>${o[0]}</span>${esc(o[1])}</button>`).join('')}</div>`);
      bindSkip();
      $$('[data-o]').forEach(b => b.onclick = () => {
        const o = Q[i].a[+b.dataset.o]; SND.sfx('star');
        $$('[data-o]').forEach(x => { x.disabled = true; x.classList.toggle('on', x === b); });
        const t = document.createElement('div'); t.className = 'bubble'; t.dataset.who = 'keeper'; t.setAttribute('data-auto', ''); t.textContent = o[2]; $('.g-opts').after(t);
        const go = () => setTimeout(() => { if (over) return; i++; if (i >= Q.length) win('我學會了：想一想再選，怎麼選都可以！'); else draw(); }, 2400);
        if (!hard) return go();
        const why = document.createElement('div'); why.className = 'why'; why.innerHTML = `<p class="speak" data-who="keeper" data-auto>為什麼選這個呢？</p><div class="g-opts"><button class="g-opt sm" data-y="0">😊 大家都開心</button><button class="g-opt sm" data-y="1">👍 這樣比較好</button></div>`;
        t.after(why); why.querySelectorAll('[data-y]').forEach(y => y.onclick = () => { SND.sfx('star'); why.querySelectorAll('[data-y]').forEach(z => { z.disabled = true; z.classList.toggle('on', z === y); }); go(); });
      });
    };
    draw();
  }
}

/* ---------- 開場故事 ---------- */
function prologue(next) {
  const pages = STORY.PROLOGUE; let i = 0;
  const cr = C.CREATURES;
  const art = sc => sc === 'beasts'
    ? `<div class="pro-beasts">${['dragon', 'giant', 'ghost'].map(k => `<img src="${cr[k].idle}" alt="${esc(cr[k].name)}">`).join('')}</div>`
    : sc === 'duo' && S.avatar ? `<div class="duo-static${manyCls()}">${kidsSVG()}${A.person(S.avatar.guide, 'guide')}</div>` : '';
  const draw = () => {
    const p = pages[i];
    show(`<div class="pro ${p.scene}"><div class="scene pro-scene ${p.scene === 'village' || p.scene === 'duo' ? '' : 'grey'}"><div class="sun"></div><div class="layer far">${A.layers.far}</div><div class="layer mid">${A.layers.mid}</div><div class="layer near ${p.scene === 'village' ? '' : 'still'}">${A.layers.near}</div><div class="pro-mill">${A.windmill(ZONE_ORDER.map(z => ({ color: Z(z).color, n: p.scene === 'village' ? 3 : 0 })))}</div>${art(p.scene)}</div>
      <div class="role-ribbon guide">大人念給孩子聽</div>
      <p class="story-text hand">${esc(p.text)}</p>
      <div class="dots">${pages.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <button class="btn" id="n">${esc(p.btn || '下一頁')}</button>${i === 0 && !strict() ? '<button class="btn ghost" id="sk">跳過故事</button>' : ''}</div>`);
    $('#n').onclick = () => { if (++i < pages.length) draw(); else { P().prologueDone = true; save(); next(); } };
    const sk = $('#sk'); if (sk) sk.onclick = () => { P().prologueDone = true; save(); next(); };
  };
  draw();
}

/* ---------- 章節關卡：抵達、暖身、任務、安撫、回顧 ---------- */
const media = (() => {
  let db;
  const open = () => db || (db = new Promise((res, rej) => { try { const r = indexedDB.open('xfl-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  return {
    async put(k, v) { try { const d = await open(); await new Promise((res, rej) => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); return true; } catch (e) { return false; } },
    async get(k) { try { const d = await open(); return await new Promise(res => { const r = d.transaction('m').objectStore('m').get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); } catch (e) { return null; } }
  };
})();

/* 3–6 歲還不識字（v0.8.3）：交給小旅人的步驟，題目自動念出來，選項配圖示 */
const KS = st => st.role === 'kid' ? ' class="speak" data-who="narr" data-auto' : '';
const OPT_IC = { 難過: '😢', 害怕: '😨', 生氣: '😠', 開心: '😄', 沒關係: '👌', 不知道: '🤔', 都還好: '🙂', 其他: '💭', 選錯: '↩️', 別人不喜歡: '💔', 想太久: '⏳', 都不擔心: '😎', 心怦怦跳: '💓', 肚子怪怪的: '🌀', 手腳冰冰的: '🧊', 想躲起來: '🙈', 大聲說話: '📢', 不理對方: '🙅', 哭出來: '😭', 跑去找大人: '🏃', 腳想跑: '🦶', 手想動: '✋', 嘴巴想唸: '👄', 肚子熱熱的: '🔥', 眼睛: '👀', 眉毛: '🤨', 嘴巴: '👄', 身體動作: '🤸', 鳥叫: '🐦', 風聲: '🌬️', 車子聲: '🚗', 人說話: '🗣️', 鬆鬆的: '🎈', 還是緊緊的: '🪢', 暖暖的: '☀️', 有一點可惜: '🥲', 直直走: '⬆️', 左邊: '⬅️', 右邊: '➡️', 盪鞦韆: '🛝', 吃點心: '🍪', 下次再做: '📅', 想到別的辦法: '💡', '謝謝你！': '🙏', '早安！': '🌅', '你好！': '👋', 揮揮手: '👋', 撿三片垃圾: '🗑️', 幫植物澆水: '🪴', 一起疊一座石頭塔: '🪨', 一起提東西回家: '🛍️' };
const SK_IC = { balloon: '🎈', wait: '🔢', snail: '🐌', detect: '🔍', invite: '🤝', sounds: '👂', weather: '🌦️', greet: '👋', team: '🧩', reason: '🤔', letgo: '⚖️' };
const optIc = t => /^\p{Extended_Pictographic}/u.test(t) ? '' : (OPT_IC[t] ? `<span class="c-ic">${OPT_IC[t]}</span>` : '');
const ROLE = { guide: ['guide', '嚮導念給小旅人聽'], kid: ['kid', '嚮導念，小旅人來按'], both: ['both', '嚮導和小旅人一起做'] };

function chapterIntro(l) {
  const ch = CH(l), cr = C.CREATURES[ch.creature], z = Z(l.zone);
  setBg(l.zone);
  show(nm(`${back()}<div class="taskcard loc-head" style="background:${z.color}"><span class="tag" style="background:#0002">${zIcon(l.zone)}${esc(z.name)}</span><div class="big hand">${esc(ch.title)}</div></div>
  ${sceneHTML(beastImg(ch.creature), ch.creature)}
  <div class="card facts"><p>⏱ <b>${ch.minutes} 分鐘</b></p><p>🎒 ${esc(ch.need)}</p></div>
  <div class="stack"><div class="b-row">${chatBtn('', [ch.guideIntro, `練習：${ch.skill}`, l.lead && l.stage === 1 && !siteDone(l.zone) ? '第一章建議在第一次月課，跟社工老師和其他旅隊一起去。之後的章節，由你們自己找時間去。' : '', KIDS().length > 1 ? `${kidsName()}會自動輪流拿手機。` : ''].filter(Boolean).join('|'))}<button class="btn" id="go">${P().run && P().run.loc === l.id ? '繼續' : '開始'}</button></div>${P().run && P().run.loc === l.id ? '<button class="btn soft" id="re">從頭開始</button>' : ''}</div>`), { nav: 'go', cls: 'bal' });
  $('[data-go]').onclick = () => locPage(l.id);
  $('#go').onclick = () => runChapter(l, P().run && P().run.loc === l.id ? P().run : null);
  const re = $('#re'); if (re) re.onclick = () => runChapter(l, null);
}

/* 心風獸的兩隻手（掌心朝上），座標 360×270 */
function handsSVG() {
  /* v0.6.6 水彩雙手（assets/fx/hands.webp，左手＋鏡像右手，掌心位置與舊圖相同，光點仍落在掌心） */
  return '<img class="hands-svg" src="assets/fx/hands.webp" alt="" aria-hidden="true">';
}
/* 頭頂的光點（v0.8）：沿著頭頂排成一道弧，彼此隔開，每次位置稍微不同。
   有正式的頭頂特寫圖（cr.head）時用畫面中央；還沒有時用全身圖，光點放在牠頭的位置（HEAD_AT，百分比）。 */
const HEAD_AT = { dragon: [64, 26, 15], giant: [52, 30, 18], ghost: [50, 30, 18], vine: [50, 28, 18], keeper: [50, 30, 18] };
function headSlots(n, k) {
  const [cx, cy, r] = (k && HEAD_AT[k]) || [50, 27, 15];   /* 頭頂特寫圖：光點放在額頭上 */
  const span = Math.min(150, 50 + n * 28), a0 = -90 - span / 2;
  return [...Array(n)].map((_, i) => { const a = (a0 + (n === 1 ? span / 2 : span * i / (n - 1))) * Math.PI / 180, j = (Math.random() - .5) * 3;
    return [cx + Math.cos(a) * r * 1.25 + j, cy + Math.sin(a) * r * .55 + r * .55 + j]; });
}
/* 光點的位置：分在兩隻手上（左右輪流），同一隻手兩個時一上一下錯開，再加一點隨機，每次都不太一樣 */
function handSlots(n) {
  const sides = [0, 1].sort(() => Math.random() - .5), per = [0, 0];
  for (let i = 0; i < n; i++) per[sides[i % 2]]++;
  const out = [];
  per.forEach((k, side) => {
    const flip = Math.random() < .5;
    const base = k === 1 ? [[90, 200]] : flip ? [[52, 178], [132, 230]] : [[132, 178], [52, 230]];
    base.slice(0, k).forEach(([x, y]) => { const jx = (Math.random() - .5) * 14, jy = (Math.random() - .5) * 14; out.push([side ? 360 - (x + jx) : x + jx, y + jy]); });
  });
  return out.sort(() => Math.random() - .5);
}
function runChapter(l, resume, opt = {}) {
  const ch = opt.ch || CH(l), cr = C.CREATURES[ch.creature], z = Z(l.zone);
  setBg(opt.ch ? 'meadow' : l.zone);
  const flat = []; ch.stages.forEach((s, si) => s.steps.forEach(st => flat.push(Object.assign({ stage: si }, st))));
  const key = opt.runKey || 'run', boss = !opt.ch;
  if (boss) revealBeast(ch.creature); /* 第一次進入據點任務：心風獸現出真面目 */
  document.body.dataset.who = ch.creature; SND.bgm(l.zone || z.id);
  const stars = () => Object.keys(R.data).filter(k => /^t\d+$/.test(k)).reduce((a, k) => a + (R.data[k].g || []).length, 0);
  const starMax = flat.filter(x => x.type === 'trial').length * 3;
  const exitTo = () => opt.exit ? opt.exit() : locPage(l.id);
  /* 做過這隻心風獸的委託，牠會先認得你們：平靜度從 1 開始 */
  const known = !opt.ch && ((P().errands || []).some(e => e.creature === ch.creature) || !!(P().met || {})[ch.creature]);
  const R = resume || { loc: l.id, i: 0, calm: known ? 1 : 0, data: {} };
  /* 這隻心風獸已經在據點平靜過（v0.5.1）：情緒又出現了，但之前的努力還在。
     狀態改說「又有點生氣了」，信裡的「好生氣」也改成「又有點生氣」，第一則故事前加一句「牠記得你們」。 */
  const again = siteDone(l.zone);
  const feel1 = cr.feel || '不安';
  /* v0.8 進度：這是這個領地的第幾個據點、會不會剛好變成好朋友 */
  const sp0 = spotsDone(l.zone), fr0 = friendDone(l.zone), stamped0 = P().stamps.some(s => s.id === l.id);
  const after = sp0 + (boss && !stamped0 ? 1 : 0), becomesFriend = boss && !fr0 && after >= 3;
  const endCalm = fr0 || becomesFriend;
  /* 開始的樣子：好朋友（或委託）是「稍微冷靜」，還沒變朋友的據點是「生氣」；結束：變成朋友才是「平靜」 */
  const imgStart = (fr0 || (!boss && again)) ? (cr.mid || cr.idle) : cr.idle;
  const imgEnd = endCalm ? cr.calm : (cr.mid || cr.calm);
  const friendAgain = () => `失衡之風又讓${cr.name}有點${feel1}了`;
  const soft = t => fr0 ? oldNames(t).replace(/(還是)?(好|又有點|有點)(生氣|孤單|害怕|委屈|難過|緊張|擔心)/g, '有點$3') : again ? oldNames(t).replace(/(還是)?好(生氣|孤單|害怕|委屈|難過|緊張|擔心)/g, '又有點$2') : t;
  const firstStory = flat.findIndex(x => x.type === 'story');
  if (opt.quick && R.at === R.i) { R.handed = true; if (R.cur != null) CUR = R.cur; } else { R.handed = null; if (!opt.quick) R.hold = null; }   /* 接著玩：手機還在同一個人手上，不用再交一次 */
  new Image().src = imgEnd;   /* 平靜後的圖先抓好，鏡頭貼近時不會空白 */
  P()[key] = R; if (!resume) ls.del('draft');
  const persist = () => { P()[key] = R; save(); };
  const setSub = x => { R.sub = Object.assign({ i: R.i }, x); persist(); };   /* 一步裡面的位置（問到第幾題、拍好的照片） */
  const subNow = () => (R.sub && R.sub.i === R.i ? R.sub : {});
  const lastRole = () => { for (let k = R.i - 1; k >= 0; k--) if (flat[k].role) return flat[k].role; return 'guide'; };

  function frame(st, body) {
    /* v1.2.4 誰要做、心風獸的心情，都用中間的圖表示（見 placeScene）；進度用小圓點，不寫字 */
    return nm(`<div class="ch-top"><button class="x-btn" id="ex" aria-label="先離開">✕</button>
      <div class="ch-dots" aria-label="第 ${R.i + 1} 步，共 ${flat.length} 步">${flat.map((_, k) => `<i class="${k < R.i ? 'd' : k === R.i ? 'o' : ''}"></i>`).join('')}</div></div>
      <i class="scene-src" hidden data-src="${R.done ? imgEnd : imgStart}" data-key="${ch.creature}" data-role="${st.role || 'guide'}"></i>
      <div class="ch-body">${body}</div>`);
  }
  function next() {
    const st = flat[R.i];
    if (st.calm != null) R.calm = Math.max(R.calm, st.calm);
    R.i++; persist();
    if (st.calm != null && !R.done) return calmToast(() => step());
    step();
  }
  function calmToast(cb) {
    const lines = ch.calmLines || ['', `${cr.name}的表情放鬆了一點點。`, `${cr.name}說：「謝謝你們。」`, `${cr.name}靠近你們一步了。`, `${cr.name}聽到了，牠的眼睛變溫柔了。`];
    const msg = lines[Math.min(4, R.calm)];
    const o = overlay(`<div class="center stack"><div class="mini-beast lvl${Math.min(4, R.calm)}" style="margin:0 auto;justify-content:center"><img src="${imgStart}" alt="" style="width:140px"></div><p class="hand" style="font-size:22px">${esc(msg)}</p><button class="btn">繼續</button></div>`);
    o.querySelector('.btn').onclick = () => { o.remove(); cb(); };
  }
  function step() {
    if (R.i >= flat.length) return finish();
    here(boss ? 'run' : 'erun', { loc: l.id, i: R.i });
    const st = flat[R.i];
    /* v1.2.5 又被失衡之風影響的領地先變灰，心風獸每平靜一點，顏色就回來一點 */
    GREY = !boss || R.done ? 0 : (fr0 ? .7 : siteDone(l.zone) ? .85 : 1) * (1 - .08 * Math.min(4, R.calm));
    /* v1.2.4 少換手：手機已經在孩子手上就不用再交一次（兩個以上的孩子要輪流，還是會換）；
       交回給嚮導只留在嚮導要說話、寫筆記的時候 */
    const writes = st.role === 'guide' && (st.type === 'ask' || st.type === 'record');
    if (st.role === 'kid' && lastRole() !== 'kid' && !R.handed && (R.hold !== 'kid' || KIDS().length > 1)) { R.handed = true; R.hold = 'kid'; return handoff('kid', step); }
    if (writes && R.hold === 'kid' && !R.handed) { R.handed = true; R.hold = 'guide'; return handoff('guide', step); }
    R.handed = null; R.at = R.i; R.cur = CUR; persist();
    (STEP[st.type] || STEP.story)(st);
    const ex = $('#ex'); if (ex) ex.onclick = () => { persist(); toast('進度已保存，下次可以繼續'); exitTo(); };
  }
  function handoff(to, cb) {
    if (to === 'kid' && R.turn === R.i && R.cur != null) CUR = R.cur;   /* 同一步不會因為重開就換到下一個孩子 */
    const turn = to !== 'kid' ? null : R.turn === R.i && R.cur != null && KIDS().length > 1 ? KIDS()[R.cur] : takeTurn();
    if (turn) { R.turn = R.i; R.cur = CUR; persist(); }
    const who = turn || KIDS()[0], kid = to === 'kid';
    show(nm(`<div class="handoff ${to}">${S.avatar ? `<div class="ho-who">${kid ? A.person(who, 'kid') : A.person(S.avatar.guide, 'guide')}</div>` : '<div class="hand-ic"><img src="assets/fx/hands.webp" alt=""></div>'}<h1>輪到${kid ? esc(turn ? turn.name : '小旅人') : '嚮導'}了！</h1>
      <div class="b-row">${turn ? chatBtn('', `${joinNames(KIDS().filter(k => k !== turn).map(k => k.name))}先當加油員，下一關就輪到你！|有人等不及的時候，可以說：「我知道你很想玩，等待很難，我們一起數到 10。」`) : ''}<button class="btn" id="n">拿到手機了</button></div></div>`));
    $('#n').onclick = cb;
  }
  const tipHTML = (st, more = '') => chatBtn(st.guideSay, [st.tip, more, st.tip || st.guideSay || more ? '遇到困難，可以找社工老師幫忙喔～' : ''].filter(Boolean).join('|'));
  /* 有錄音的句子一律用 line()，照原文一個字不改；tell() 是沒有錄音的短說明 */
  const line = (t, auto = true, who = 'narr') => `<div class="line hand speak" data-who="${who}"${auto ? ' data-auto' : ''}>${esc(t)}</div>`;
  const tell = t => `<div class="line hand">${esc(t)}</div>`;
  /* v1.2.4 做完任務自動跳出一個問題（只問第一題），可以略過 */
  const askOne = (st, cb) => {
    if (!st.guideSay) return cb();
    const o = overlay(`<div class="center stack chat-pop"><div class="ask-fam">${S.avatar ? A.person(S.avatar.guide, 'guide') + A.person(KIDS()[CUR == null ? 0 : CUR] || KIDS()[0], 'kid') : '💬'}</div><p class="hand chat-q">「${nm(esc(noteQ(st.guideSay).short))}」</p><button class="btn" id="ok">聊完了</button><button class="btn ghost" id="no">先不聊</button></div>`);
    o.querySelector('#ok').onclick = o.querySelector('#no').onclick = () => { o.remove(); cb(); };
  };
  const skip = strict() ? '' : '<button class="btn ghost" id="sk">先跳過</button>';
  const bindSkip = () => { const s = $('#sk'); if (s) s.onclick = () => next(true); };

  const STEP = {
    /* 據點出牌（v0.8）：選一張技能卡，一起做一次。卡片適合這隻心風獸的心情，牠會冷靜得更快 */
    skill(st) {
      const sk = skills(), ids = Object.keys(sk).filter(id => C.SKILLS[id]);
      if (!ids.length || R.data.skill) return next();
      const fits = id => (C.SKILLS[id].fits || []).includes(cr.mood);
      const pick = id => {
        const k = C.SKILLS[id], ok = fits(id);
        show(frame(st, `<div class="line hand speak" data-who="${ch.creature}" data-auto>${ok ? '就是這招！這就是我現在最需要的。' : '謝謝你們！這招也很好，我們一起試試看。'}</div>
          <div class="skill-how" style="--c:${Z(k.zone).color}"><b class="hand">${SK_IC[id] || '🃏'} ${esc(k.name)}</b><p>${esc(k.how)}</p></div>
          <button class="btn" id="n">一起做好了</button><button class="btn ghost" id="re">換一張</button>`));
        $('#n').onclick = () => { R.data.skill = { id, ok }; useSkill(id); if (ok) { R.calm = Math.max(R.calm, Math.min(4, R.calm + 1)); toast(`選對了！${cr.name}冷靜得更快了`); } next(); };
        $('#re').onclick = () => list();
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      /* 一次只看 3 張，第一組一定有適合的；按「看別張」換下一組 */
      const good = ids.filter(fits), rest = ids.filter(id => !fits(id)), order = [];
      while (good.length || rest.length) { if (good.length) order.push(good.shift()); order.push(...rest.splice(0, 2)); }
      let from = 0;
      const list = () => {
        const three = order.slice(from, from + 3).sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
        show(frame(st, `${tell(`哪一張可以幫${cr.name}？`)}
          <div class="skill3">${three.map(id => `<button data-k="${id}" style="--c:${Z(C.SKILLS[id].zone).color}"><span>${SK_IC[id] || '🃏'}</span><b class="hand">${esc(C.SKILLS[id].name)}</b></button>`).join('')}</div>
          <div class="g-row">${order.length > 3 ? '<button class="btn ghost" id="more">看別張</button>' : ''}<button class="btn ghost" id="sk2">這次不用</button></div>`));
        $$('[data-k]').forEach(b => b.onclick = () => pick(b.dataset.k));
        const mo = $('#more'); if (mo) mo.onclick = () => { from = from + 3 >= order.length ? 0 : from + 3; SND.sfx('page'); list(); };
        $('#sk2').onclick = () => { R.data.skill = { none: true }; next(); };
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      list();
    },
    play(st) { miniGame(st.game, () => next(), !opt.ch && siteDone(l.zone) && !P().stamps.some(x => x.id === l.id)); },
    story(st) {
      const remind = R.i !== firstStory ? '' : fr0 ? `<p class="again-note">🌀 ${esc(friendAgain())}。好朋友有需要，我們一起幫牠。</p>`
        : again ? `<p class="again-note">💛 ${esc(cr.name)}記得你們上次陪牠。心情還是會再來，沒關係，這次也一起面對。</p>` : '';
      /* 第一次見面（例如還沒到據點就先收到信）：心風獸在信裡先介紹自己 */
      let say1 = soft(st.say);
      if (R.i === firstStory && opt.introHi && cr.hi) say1 = say1.includes('「') ? say1.replace('「', '「' + cr.hi) : cr.hi + say1;
      show(frame(st, `${remind}<div class="line hand speak" data-who="${ch.creature}" data-auto>${esc(say1)}</div>${tipHTML(st)}<button class="btn" id="n">${esc(st.btn || '下一步')}</button>`));
      $('#n').onclick = () => next();
    },
    faces(st) {
      let k = 0;
      const draw = () => {
        show(frame(st, `${line(k ? st.then : st.say)}<div class="face-pair"><span>${A.mood(k ? 'calm' : 'angry', k ? '#86A367' : '#E0833F')}</span></div>${tipHTML(st)}<button class="btn" id="n">做好了！</button>${skip}`));
        $('#n').onclick = () => { if (!k) { k = 1; draw(); } else next(); };
        bindSkip(); $('#ex').onclick = () => { persist(); exitTo(); };
      };
      draw();
    },
    breath(st) {
      let n = 0;
      show(frame(st, `${tell('跟著氣球一起呼吸')}<div class="balloon-wrap"><div class="balloon" id="bl"></div><div class="b-txt hand" id="bt">準備…</div></div><p class="center hint" id="bc">0 / ${st.rounds}</p><button class="btn" id="n" disabled>完成了</button>${skip}`));
      const bl = $('#bl'), bt = $('#bt'), bc = $('#bc');
      let alive = true;
      const cycle = () => {
        if (!alive || !document.body.contains(bl)) return;
        bt.textContent = '吸氣…'; bl.className = 'balloon in';
        setTimeout(() => { if (!alive) return; bt.textContent = '吐氣…'; bl.className = 'balloon out';
          setTimeout(() => { n++; if (!document.body.contains(bl)) return; bc.textContent = `${n} / ${st.rounds}`; if (n >= st.rounds) { bt.textContent = '好棒！'; $('#n').disabled = false; } else cycle(); }, 5000); }, 4000);
      };
      setTimeout(cycle, 800);
      $('#n').onclick = () => { alive = false; next(); };
      const sk = $('#sk'); if (sk) sk.onclick = () => { alive = false; next(true); };
    },
    task(st) {
      show(frame(st, `${line(st.do)}${tipHTML(st)}<button class="btn" id="n">${esc(st.btn || '做完了！')}</button>${skip}`));
      $('#n').onclick = () => askOne(st, next); bindSkip();
    },
    record(st) {
      /* v1.1.1 嚮導的話（說一句話給孩子、換嚮導播報）：不用按住了。按一下 🎤 說話，說的話變成文字，
         家長可以改，至少 10 個字才能送出（使用者指定）。不能轉文字的手機改成按一下開始、再按一下停的錄音。 */
      if (st.role === 'guide') {
        const id = 'gw';
        show(frame(st, `${st.id === 'guideWords' ? tell(st.line) : line(st.line)}
          <div class="note-paper big-mic">${voiceBtn(id)}<textarea id="${id}" maxlength="100" placeholder="${st.id === 'guideWords' ? '說一件孩子今天做得很好的事' : '也可以打字'}"></textarea><p class="hint"><b class="ncount" data-for="${id}">0 / ${NOTE_MIN}</b>　至少 ${NOTE_MIN} 個字<button type="button" class="chat-i" data-chat="${esc(st.say)}" aria-label="說明">？</button></p></div>
          <button class="btn" id="n">送出</button>${skip}`));
        bindSkip();
        $('#n').onclick = () => {
          if (noteShort(id)) return;
          voiceStop();
          const t = $('#' + id);
          R.data['words_' + (st.id || R.i)] = t.value.trim();
          if (t.dataset.audio) R.data[st.id || ('rec' + R.i)] = t.dataset.audio;
          persist(); next();
        };
        return;
      }
      const can =!!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
      show(frame(st, `${line(st.line)}
        <div class="rec-wrap"><button class="mic" id="mic" aria-label="按住錄音">🎤</button><div class="hint" id="rs">${can ? '按住，跟著說' : '直接說出來就好'}</div><audio id="pl" controls hidden></audio></div>
        <button class="btn" id="n" ${can ? 'disabled' : ''}>${can ? '說完了' : '我說完了！'}</button>${skip}`));
      bindSkip();
      $('#n').onclick = () => next();
      if (!can) { $('#mic').onclick = () => toast('直接說出來就可以了！'); return; }
      let rec, chunks = [], stream, t0;
      const mic = $('#mic');
      const start = async e => {
        e.preventDefault();
        try {
          stream = stream || await navigator.mediaDevices.getUserMedia({ audio: true });
          chunks = []; rec = new MediaRecorder(stream); rec.ondataavailable = d => chunks.push(d.data);
          rec.onstop = async () => {
            /* v0.8.5：錄完就把麥克風關掉。iPhone 麥克風一直開著，背景音樂會被壓到幾乎聽不見 */
            if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
            const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            const key = `rec:${l.id}:${st.id || R.i}:${Date.now()}`;
            const ok = await media.put(key, blob);
            R.data[st.id || ('rec' + R.i)] = ok ? key : null; persist();
            if (API.mode === 'remote') { const fr = new FileReader(); fr.onload = () => API.call('uploadAudio', { key, mime: blob.type, b64: String(fr.result).split(',')[1] }).catch(() => {}); fr.readAsDataURL(blob); }
            const pl = $('#pl'); if (pl) { pl.src = URL.createObjectURL(blob); pl.hidden = false; }
            if ($('#rs')) $('#rs').textContent = '錄好了！';
            if ($('#n')) $('#n').disabled = false;
          };
          rec.start(); t0 = Date.now(); mic.classList.add('on'); $('#rs').textContent = '錄音中…放開就停';
          setTimeout(() => { if (rec && rec.state === 'recording') stop(); }, 10000);
        } catch (err) {
          $('#rs').textContent = '沒有拿到麥克風權限，直接說出來就好。'; $('#n').disabled = false; mic.disabled = true;
        }
      };
      const stop = () => { mic.classList.remove('on'); if (rec && rec.state === 'recording') rec.stop(); };
      mic.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => mic.addEventListener(ev, stop));
      mic.oncontextmenu = e => e.preventDefault();
    },
    selfie(st) {
      let { photo = null, mood = null } = subNow();
      const draw = () => {
        show(frame(st, `${tell(photo ? '現在是哪一種心情？' : '一起拍一張合照！')}
          ${photo ? `<div class="selfie-box" id="sb"><img src="${photo}" alt="合照"></div><div class="moods small">${C.MOODS.map(m => `<button data-m="${m.id}" class="${mood === m.id ? 'on' : ''}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>` : ''}
          <label class="btn ${photo ? 'soft' : ''}" for="cam">📷 ${photo ? '重拍' : '拍照'}</label><input id="cam" type="file" accept="image/*" capture="user" hidden>
          ${photo ? `<button class="btn" id="n" ${mood ? '' : 'disabled'} style="margin-top:12px">貼好了</button>` : ''}${photo ? '' : tipHTML({}, '不想入鏡也沒關係，拍你們的手、腳或影子也可以。')}${strict() ? '' : '<button class="btn ghost" id="sk">這次不拍，只選心情</button>'}`));
        const cam = $('#cam'); cam.onchange = e => resizePhoto(e.target.files[0]).then(d => { if (d) { photo = d; setSub({ photo, mood }); draw(); } });
        $$('[data-m]').forEach(b => b.onclick = () => { mood = b.dataset.m; setSub({ photo, mood }); draw(); });
        const n = $('#n'); if (n) n.onclick = async () => { R.data[st.id] = { photo: await compose(photo, mood, st.title), mood }; persist(); next(); };
        const sk = $('#sk'); if (sk) sk.onclick = () => moodOnly();
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      const moodOnly = () => {
        show(frame(st, `${tell('現在是哪一種心情？')}<div class="moods">${C.MOODS.map(m => `<button data-m="${m.id}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>`));
        $$('[data-m]').forEach(b => b.onclick = () => { R.data[st.id] = { photo: null, mood: b.dataset.m }; persist(); next(); });
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      draw();
    },
    cohold(st) {
      if (R.done) return calmed(st);
      /* 兄弟姊妹一起：大家都在，所以這一步叫全部的名字 */
      const many = KIDS().length > 1; if (many) CUR = null;
      /* 心風獸伸出兩隻手，大家的光點放在牠手上，每次位置不同、彼此隔開，比較好按（v0.4.9） */
      /* v0.8：不是按心風獸的手，而是把手放在牠的頭頂摸摸牠（人數幾個就幾個光點） */
      const ppl = [['嚮導', guideName()], ...(KIDS().length ? KIDS().map(k => [k.name, k.name]) : [['小旅人', kidName()]])];
      show(frame(st, `${tell(`一起摸摸${cr.name}的頭`)}
        <div class="cohold head${cr.head ? ' art' : ''}" style="--hc:${z.color}"><img src="${cr.head || imgStart}" alt="" id="ci" class="${cr.head ? '' : 'hd-' + ch.creature}">
          ${headSlots(ppl.length, cr.head ? null : ch.creature).map(([x, y], i) => `<button class="dotp" id="d${i + 1}" style="left:${x}%;top:${y}%" aria-label="${esc(ppl[i][1])}按這裡"><span class="hp">✋</span>${esc(ppl[i][1])}</button>`).join('')}</div>
        <div class="bar" style="margin-top:10px"><i id="cb" style="width:0%"></i></div><p class="hint center" id="ch">按住光點</p>
        <button class="btn ghost" id="solo">只有一個人在？</button>`));
      const ids = [...$$('.dotp')].map(d => d.id), CN = ['', '一', '兩', '三', '四'];
      const held = new Set(); let t0 = 0, raf = 0, need = ids.length;
      const tick = () => {
        if (!$('#cb')) return;
        const ok = held.size >= need;
        if (!ok) { t0 = 0; $('#cb').style.width = '0%'; $('#ch').textContent = need > 1 ? `${CN[need]}個光點一起按住` : '按住光點'; raf = requestAnimationFrame(tick); return; }
        if (!t0) t0 = Date.now();
        const p = Math.min(1, (Date.now() - t0) / 3000); $('#cb').style.width = p * 100 + '%'; $('#ch').textContent = ['一…', '二…', '三！'][Math.min(2, Math.floor(p * 3))];
        if (p >= 1) { cancelAnimationFrame(raf); navigator.vibrate && navigator.vibrate(80); R.done = true; R.calm = 5; persist(); return calmed(st); }
        raf = requestAnimationFrame(tick);
      };
      ids.forEach(id => { const d = $('#' + id);
        d.addEventListener('pointerdown', e => { e.preventDefault(); try { d.releasePointerCapture(e.pointerId); } catch (x) {} held.add(id); d.classList.add('on'); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => d.addEventListener(ev, () => { held.delete(id); d.classList.remove('on'); }));
        d.oncontextmenu = e => e.preventDefault(); });
      $('#solo').onclick = () => { need = 1; $('#solo').remove(); };
      if (ids.length > 2) $('#solo').textContent = '有人不在？';
      raf = requestAnimationFrame(tick);
      $('#ex').onclick = () => { cancelAnimationFrame(raf); persist(); exitTo(); };
    },
    mood(st) {
      let m = subNow().m || null, size = null;
      const draw = () => {
        /* 先選心情，再選大小。原本那句話（有錄音）照原文放在第一頁 */
        show(frame(st, m == null ? `${line(st.say)}<div class="moods">${C.MOODS.map(x => `<button data-m="${x.id}">${A.mood(x.id, x.color)}${x.name}</button>`).join('')}</div>`
          : `${tell(`有多${MOOD(m).name}？`)}<div class="sizes big">${['一點點', '中間', '好大'].map((t, k) => `<button data-s="${k}">${A.mood(m, MOOD(m).color)}${t}</button>`).join('')}</div><button class="btn ghost" id="re">換一個心情</button>`));
        $$('[data-m]').forEach(b => b.onclick = () => { m = b.dataset.m; setSub({ m }); draw(); });
        $$('[data-s]').forEach(b => b.onclick = () => { size = +b.dataset.s; R.data.mood = m; R.data.size = size; persist(); next(); });
        const re = $('#re'); if (re) re.onclick = () => { m = null; setSub({}); draw(); };
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      draw();
    },
    ask(st) {
      let q = subNow().q || 0;
      const draw = () => {
        /* v1.2.4 問題一頁一題，聊完再到筆記頁 */
        const note = q >= st.questions.length;
        show(frame(st, note ? `${noteBox(st.note)}<button class="btn" id="n">寫好了</button>` : `${line(st.questions[q])}${tipHTML(st)}<button class="btn" id="n">聊完了</button>`));
        $('#n').onclick = () => { if (note) { if (noteShort('nt')) return; R.data.note = $('#nt').value.trim(); persist(); next(); } else { q++; setSub({ q }); draw(); } };
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      draw();
    },
    appear(st) {
      SND.sfx('hello');
      /* 台詞跟著進度走（v0.8）：第一個據點是初次見面（沒見過就自我介紹）；第 2、3 個據點、變成好朋友以後各有自己的話 */
      const met0 = metNamed(ch.creature), stg = cr.stg || {};
      const apLine = fr0 ? (stg.meet || [])[2] || cr.meet : sp0 >= 1 ? (stg.meet || [])[Math.min(sp0, 2) - 1] || cr.meet
        : `${met0 ? cr.meet || '' : cr.first || ''}\n${soft(st.say)}`;
      const apName = (cr.species && cr.species !== cr.nick ? cr.species : '') + (cr.nick || cr.name);   /* v1.2.2 藤藤的種類和小名一樣，不要念兩次 */
      meetBeast(ch.creature); beastNames();
      show(nm(`<div class="appear" style="--c:${z.color}"><div class="ch-top"><button class="x-btn" id="ex" aria-label="先離開">✕</button></div>
        <h1 class="center ap-name">${esc(apName)}</h1><div class="ap-beast ap-${ch.creature}"><img src="${imgStart}" alt=""></div>
        <div class="bubble big" data-who="${ch.creature}" data-auto style="margin-bottom:8px">${esc(apLine).replace(/\n/g, '<br>')}</div>
        <button class="btn" id="n">${esc(st.btn || '我們來幫你')}</button></div>`), { cls: 'fullbg' });
      $('#n').onclick = () => next();
      if (boss && !stamped0) camShot('appear-' + l.id, $('.ap-beast img'), { z: 2.1, hold: 700, back: 1600 });
    },
    landmark(st) {
      let photo = R.data[st.id] && R.data[st.id].photo;
      const draw = () => {
        show(frame(st, `<div class="line hand speak${photo ? ' pg-off' : ''}" data-who="${ch.creature}" ${photo ? '' : 'data-auto'}>${esc(st.clue)}</div>${tipHTML(st, '找不到？拍一個你們覺得最像的地方也可以。')}
          ${photo ? `<div class="selfie-box"><img src="${photo}" alt="地標"></div>` : ''}
          <label class="btn ${photo ? 'soft' : ''}" for="lm">📷 ${photo ? '重拍' : '找到了，拍下來'}</label><input id="lm" type="file" accept="image/*" capture="environment" hidden>
          ${photo ? '<button class="btn" id="n" style="margin-top:12px">好了</button>' : ''}${strict() ? '' : '<button class="btn ghost" id="sk">找不到也沒關係，繼續</button>'}`));
        $('#lm').onchange = e => resizePhoto(e.target.files[0]).then(d => { if (d) { photo = d; R.data[st.id] = { photo: d }; persist(); draw(); } });
        const n = $('#n'); if (n) n.onclick = () => next();
        const sk = $('#sk'); if (sk) sk.onclick = () => next();
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      draw();
    },
    trial(st) {
      const tk = 't' + R.i, got = new Set((R.data[tk] || {}).g || []);
      /* v1.2.4 分兩頁：先看要做什麼，做完再點星星 */
      const first = () => {
        show(frame(st, `${line(st.do)}${tipHTML(st)}<button class="btn" id="n">做完了！</button>`));
        $('#n').onclick = () => askOne(st, () => { setSub({ did: 1 }); draw(); }); $('#ex').onclick = () => { persist(); exitTo(); };
      };
      const draw = () => {
        show(frame(st, `${tell('做到就點星星')}
          <div class="goals">${st.goals.map((g, k) => `<button class="goal ${got.has(k) ? 'on' : ''}" data-g="${k}"><span class="star">${got.has(k) ? '★' : '☆'}</span>${esc(g)}</button>`).join('')}</div>
          <button class="btn" id="n">${got.size ? `拿到 ${got.size} 顆星！` : '下一步'}</button>`));
        $$('[data-g]').forEach(b => b.onclick = () => { const k = +b.dataset.g; got.has(k) ? got.delete(k) : (got.add(k), SND.sfx('star')); R.data[tk] = { g: [...got] }; persist(); draw(); });
        $('#n').onclick = () => { R.data[tk] = { g: [...got] }; next(); };
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      got.size || subNow().did ? draw() : first();
    },
    hunt(st) {
      const shots = (R.data[st.id] && R.data[st.id].shots) || [];
      let tagging = null;
      const first = () => {
        show(frame(st, `${line(st.say)}${tipHTML(st)}<button class="btn" id="n">📷 開始找</button>`));
        $('#n').onclick = draw; $('#ex').onclick = () => { persist(); exitTo(); };
      };
      const draw = () => {
        const full = shots.filter(Boolean).length >= st.n;
        show(frame(st, `${tell(tagging != null ? '這張是什麼心情？' : st.title)}
          <div class="hunt n${st.n}">${[...Array(st.n)].map((_, k) => { const h = shots[k]; return `<label class="slot ${h ? 'got' : ''}" for="hc" data-k="${k}">${h ? `<img src="${h.photo}" alt="">${h.mood ? `<span class="tagm">${A.mood(h.mood, MOOD(h.mood).color)}</span>` : ''}` : `<b>${k + 1}</b><small>📷 拍照</small>`}</label>`; }).join('')}</div>
          <input id="hc" type="file" accept="image/*" capture="environment" hidden>
          ${tagging != null ? `<div class="moods small">${C.MOODS.map(m => `<button data-m="${m.id}">${A.mood(m.id, m.color)}${m.name}</button>`).join('')}</div>` : ''}
          <button class="btn" id="n" ${full && tagging == null ? '' : 'disabled'}>${full ? '找齊了！' : `還差 ${st.n - shots.filter(Boolean).length} 個`}</button>
          ${strict() ? '' : '<button class="btn ghost" id="sk">拍不到也沒關係，用說的</button>'}`));
        let slot = 0;
        $$('.slot').forEach(sl => sl.onclick = () => { slot = +sl.dataset.k; });
        $('#hc').onchange = e => resizePhoto(e.target.files[0]).then(d => { if (!d) return; shots[slot] = { photo: d }; tagging = st.tag ? slot : null; R.data[st.id] = { shots }; persist(); draw(); });
        $$('[data-m]').forEach(b => b.onclick = () => { shots[tagging].mood = b.dataset.m; tagging = null; R.data[st.id] = { shots }; persist(); draw(); });
        $('#n').onclick = () => next();
        const sk = $('#sk'); if (sk) sk.onclick = () => next(true);
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      const begun = shots.some(Boolean);
      for (let k = 0; k < st.n; k++) if (!shots[k]) shots[k] = null;
      begun ? draw() : first();
    },
    count(st) {
      let n = (R.data[st.id] && R.data[st.id].n) || 0;
      show(frame(st, `${line(st.say)}${tipHTML(st)}
        <button class="tap-big" id="tp" style="--c:${z.color}"><b id="tn">${n}</b><small>${esc(st.unit || '')}</small></button>
        <div class="pips">${[...Array(st.target)].map((_, k) => `<i class="${k < n ? 'on' : ''}" style="--c:${z.color}"></i>`).join('')}</div>
        <button class="btn" id="n" ${n >= st.target ? '' : 'disabled'}>${n >= st.target ? '數到了！' : `數到 ${st.target}`}</button>${skip}`));
      $('#tp').onclick = () => {
        n++; R.data[st.id] = { n }; persist(); $('#tn').textContent = n; navigator.vibrate && navigator.vibrate(20);
        $$('.pips i').forEach((p, k) => p.classList.toggle('on', k < n));
        const tp = $('#tp'); tp.classList.remove('pop'); void tp.offsetWidth; tp.classList.add('pop');
        if (n >= st.target) { const b = $('#n'); b.disabled = false; b.textContent = '數到了！'; if (n === st.target) sparks(tp, 14); }
      };
      $('#n').onclick = () => next(); bindSkip();
    },
    choice(st) {
      const pickOne = (picked) => {
        const o = st.options[picked];
        show(frame(st, `${picked == null ? `${line(st.say)}${tipHTML(st)}<div class="choices big c${st.options.length}">${st.options.map((x, k) => `<button data-c="${k}" style="--c:${z.color}">${optIc(x.t)}${esc(x.t)}</button>`).join('')}</div>`
            : `${line(o.reply, true, ch.creature)}<button class="btn" id="n">下一步</button><button class="btn ghost" id="re">換一個</button>`}`));
        if (picked == null) $$('[data-c]').forEach(b => b.onclick = () => { R.data[st.id] = st.options[+b.dataset.c].t; persist(); pickOne(+b.dataset.c); });
        else { $('#n').onclick = () => next(); $('#re').onclick = () => pickOne(null); }
        $('#ex').onclick = () => { persist(); exitTo(); };
      };
      pickOne(null);
    },
    timer(st) {
      let left = st.seconds, tid = 0;
      show(frame(st, `${tell('一起慢慢走，誰走最慢誰就贏！')}${tipHTML(st)}
        <div class="snail-track"><span class="snail" id="sn">🐌</span></div><p class="center hand" style="font-size:44px;margin:6px 0" id="tl">${left}</p>
        <button class="btn" id="go">開始</button><button class="btn" id="n" hidden>走完了！</button>${skip}`));
      $('#go').onclick = () => {
        $('#go').hidden = true;
        tid = setInterval(() => {
          if (!document.body.contains($('#tl'))) return clearInterval(tid);
          left--; $('#tl').textContent = Math.max(0, left); $('#sn').style.left = `calc(${(1 - left / st.seconds) * 100}% - ${(1 - left / st.seconds) * 40}px)`;
          if (left <= 0) { clearInterval(tid); $('#tl').textContent = '到了！'; $('#n').hidden = false; navigator.vibrate && navigator.vibrate(80); }
        }, 1000);
      };
      $('#n').onclick = () => next();
      const sk = $('#sk'); if (sk) sk.onclick = () => { clearInterval(tid); next(true); };
      $('#ex').onclick = () => { clearInterval(tid); persist(); exitTo(); };
    },
    stamp(st) {
      show(frame(st, `<div class="stamp-panel"><h2 class="center">蓋上章！</h2>${starMax ? `<p class="center stars-line">${'★'.repeat(stars())}${'☆'.repeat(starMax - stars())}</p>` : ''}<button class="stamp-btn" id="sp" style="--c:${z.color}"><div class="stamp empty" style="--c:${z.color}">${zIcon(l.zone)}<span>${esc(l.name)}</span></div></button><p class="center hint">按一下</p></div>`));
      $('#sp').onclick = () => {
        const sb = $('#sp'); if (sb.dataset.done) return; sb.dataset.done = 1; sb.innerHTML = stampHTML({ type: 'site', id: l.id, zone: l.zone, name: l.name }, 'press'); sparks(sb, 24); navigator.vibrate && navigator.vibrate(60);
        setTimeout(() => next(), 1400);
      };
    }
  };

  function calmed(st) {
    const stg = cr.stg || {};
    const says = fr0 ? cr.calmed : becomesFriend ? stg.friend || cr.calmed : (stg.calm || [])[Math.min(1, Math.max(0, after - 1))] || cr.calmed;
    show(frame(Object.assign({}, st), `<div class="beast calm" id="bx"><img src="${imgEnd}" alt=""></div><div class="line hand speak" data-who="${ch.creature}" data-auto>${esc(says)}</div><button class="btn" id="n">太好了！</button>`));
    /* 鏡頭先貼近牠恢復顏色，再跟著往外暈開的顏色一起拉遠（跟原本等文字出現的時間一樣長） */
    const shot = boss && !stamped0 && camShot('calm-' + l.id, $('#bx img'), { z: 2.3, hold: 1200, back: 1900 });
    sparks($('#bx'), 26); if (GREY) app.dataset.reveal = shot ? 'cam' : '1'; GREY = 0; WIND.color($('#bx'));
    $('#n').onclick = () => next(true);
  }

  async function finish() {
    if (opt.finish) { P()[key] = null; save(false); here(null); return opt.finish(R.data, cr, ch); }
    const fBefore = bladeSnap(l.zone);
    if (!P().stamps.some(s => s.id === l.id)) P().stamps.push({ type: 'site', id: l.id, zone: l.zone, name: l.name, stars: stars(), at: Date.now() });
    const fg = gainFeather(l.zone, fBefore);
    P().gifts = Array.from(new Set([...(P().gifts || []), ch.gift.id]));
    P().tasks[l.id] = [{ mood: R.data.mood, at: Date.now() }, { at: Date.now() }, { at: Date.now() }];
    const d = R.data;
    addMemory({ id: l.id, zone: l.zone, title: l.name, mood: d.mood, size: d.size, text: d.note, photo: (d.end && d.end.photo) || (d.mark && d.mark.photo), photo0: d.start && d.start.photo, mood0: d.start && d.start.mood, mood1: d.end && d.end.mood, audio: Object.keys(d).filter(k => k.startsWith('rec') || k === 'guideWords').map(k => d[k]).filter(Boolean), words: Object.keys(d).filter(k => k.startsWith('words_')).map(k => d[k]).filter(Boolean), creature: cr.name, chapter: ch.title });
    P().run = null;
    // 禮物
    const left = Math.max(0, 3 - spotsDone(l.zone));
    /* 第 6 點：禮物以「這個領地的禮物送過了沒」為準，不只看葉片第 1 格剛亮（舊存檔、重玩也補得到） */
    const accKey = Object.keys(C.AVATAR.accItems).find(id => C.AVATAR.accItems[id].zone === l.zone);
    if (accKey && !((P().accGot || {})[l.zone])) fg.accI = accKey;
    if (fg.accI) { P().accGot = Object.assign(P().accGot || {}, { [l.zone]: Date.now() }); save(false); }
    P().end = { loc: l.id, n: 0, fg, left, fr0, mood: d.mood }; save();
    chapterEnd(l);
  }

  /* 合照加上區域色框和心情貼紙 */
  function compose(photo, mood, label) {
    return new Promise(res => {
      if (!photo) return res(null);
      const img = new Image();
      img.onload = () => {
        const S2 = 480, c = document.createElement('canvas'); c.width = c.height = S2; const g = c.getContext('2d');
        const k = Math.max(S2 / img.width, S2 / img.height); g.drawImage(img, (S2 - img.width * k) / 2, (S2 - img.height * k) / 2, img.width * k, img.height * k);
        g.lineWidth = 22; g.strokeStyle = z.color; g.strokeRect(11, 11, S2 - 22, S2 - 22);
        g.fillStyle = '#fffd'; g.fillRect(22, 22, 230, 40); g.fillStyle = '#4E3420'; g.font = 'bold 22px sans-serif'; g.fillText(label, 32, 50);
        const m = MOOD(mood);
        if (!m) return res(c.toDataURL('image/jpeg', .72));
        const sv = new Image(); sv.onload = () => { g.drawImage(sv, S2 - 140, S2 - 140, 110, 110); res(c.toDataURL('image/jpeg', .72)); }; sv.onerror = () => res(c.toDataURL('image/jpeg', .72));
        sv.src = 'assets/mood/' + m.id + '.webp';
      };
      img.onerror = () => res(photo); img.src = photo;
    });
  }

  step();
}

/* 章節結尾：送禮物、好朋友、寫筆記、看回憶卡。章已經先蓋好存檔；P().end 記得看到第幾頁，中途離開回來接著看（v1.2.8） */
function chapterEnd(l) {
    const E = P().end, { fg, left, fr0 } = E, ch = CH(l), cr = C.CREATURES[ch.creature], z = Z(l.zone);
    const at = n => { E.n = n; P().end = E; save(); here('end', { loc: l.id, i: n }); };
    if (BG !== l.zone) { setBg(l.zone); document.body.dataset.who = ch.creature; SND.bgm(l.zone); }
    at(E.n || 0);
    const giftLine = fg.friend ? ((cr.stg || {}).friend || cr.calmed) : fg.accI != null ? ch.gift.text
      : fr0 ? '謝謝好朋友又來陪我！' : left ? `謝謝你們又來陪我！${left === 1 ? '再一個據點，我就能完全平靜下來了。' : ''}` : '謝謝你們又來陪我！';
    show(`<div class="center stack" style="padding-top:12px"><div class="beast calm" id="bx"><img src="${fg.friend || fr0 ? cr.calm : (cr.mid || cr.calm)}" alt=""></div><div class="bubble big" data-who="${ch.creature}" data-auto>${nm(esc(giftLine))}</div>
      ${millHTML(fg.fresh)}<p class="hand" style="font-size:22px">${featherLine(l.zone, fg)}</p>
      <button class="btn" id="n">${fg.accI != null ? '打開禮物' : '太好了'}</button></div>`, { cls: 'bal endp' });
    spinMill();
    /* 鏡頭拉近大風車：新的一格亮起來、風車被風吹得轉一大圈，再拉遠聽心風獸說話 */
    const mill = $('.mill'), rot = $('.wm-rot'), light = () => {
      mill.classList.remove('seg-wait'); mill.classList.add('seg-glow'); sparks(document.body, 22);
      rot.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 2400, delay: 700, easing: 'cubic-bezier(.35,0,.3,1)' }).onfinish = () => { rot.style.animationPlayState = 'running'; };
    };
    if (E.n) { mill.classList.remove('seg-wait'); }
    else if (fg.fresh && camShot('blade-' + l.id, $('.windmill'), { move: 'inout', z: 3, at: [.5, 100 / 280], wait: 350, go: 900, hold: 1900, back: 1100, hit: light })) { mill.classList.add('seg-wait'); rot.style.animationPlayState = 'paused'; }
    else sparks($('#bx'));
    const afterGift = () => {
      at(2);
      show(`<div class="stack" style="padding-top:30px"><div class="line hand">${nm(esc(ch.affirm))}</div>${famScene()}<button class="btn" id="n">下一步</button></div>`, { cls: 'bal endp' });
      $('#n').onclick = afterNote;
    };
    const afterNote = () => {
      at(3);
      const tr = ch.stages.flatMap(x => x.steps).find(x => x.type === 'trial');
      show(nm(`<div class="stack" style="padding-top:30px">${noteBox(tr && tr.note, 'gn')}
        <label class="share"><input type="checkbox" id="sh"> 分享到風車村<button type="button" class="chat-i" data-chat="只會分享心情臉和「完成了${esc(ch.title.replace(/\s.*/, ''))}」，不含照片、錄音和孩子說的話。" aria-label="說明">？</button></label>
        <button class="btn" id="n">看看我們的回憶卡</button></div>`), { cls: 'bal endp' });
      $('#n').onclick = () => {
        if (noteShort('gn')) return;
        const gn = $('#gn').value.trim(); if (gn) { const mc = P().cards.find(c => c.id === l.id); if (mc) { mc.text = gn; save(false); } }
        if ($('#sh').checked) API.call('checkin', { kind: 'site', place: l.name, locationId: l.id, zone: l.zone, mood: E.mood || 'calm', text: `我們完成了${ch.title}，陪${cr.name}平靜下來了！` }).catch(() => {});
        P().end = null; save(); here(null); ls.del('draft');
        memoryView(P().cards.find(c => c.id === l.id) || P().cards[0], () => go('house'));
      };
    };
    /* 還沒變成好朋友：提醒還差幾個據點（第 5 點），讓親子有動力繼續 */
    const friendTip = next => {
      if (fg.friend || fr0) return next();
      const o = overlay(`<div class="center stack"><img src="${cr.mid || cr.idle}" alt="" style="width:170px;margin:0 auto">
        <p class="hand" style="font-size:25px;line-height:1.45">再去 <b>${left}</b> 個據點，${esc(cr.name)}就會變成你們的好朋友！</p>
        <button class="btn" id="ok">知道了</button></div>`);
      o.querySelector('#ok').onclick = () => { o.remove(); next(); };
    };
    const afterAll = () => fg.friend ? friendReward(l.zone, afterGift) : friendTip(afterGift);
    $('#n').onclick = () => fg.accI != null ? bladeReward(l.zone, fg.accI, () => { at(1); afterAll(); }) : afterAll();
    if (E.n === 1) afterAll(); else if (E.n === 2) afterGift(); else if (E.n === 3) afterNote();
}

/* v1.2.6 載入畫面：等開場用到的字型和圖都好了，再柔和淡出。最多等 5 秒，網路慢或離線也不會卡住 */
function loaderOut() {
  const ld = document.getElementById('loader'); if (!ld) return document.body.classList.remove('cam');
  const img = u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; });
  const urls = new Set(['assets/bg/title.webp', ...[...app.querySelectorAll('img')].map(i => i.getAttribute('src')), ...[...app.querySelectorAll('svg image')].map(i => i.getAttribute('href'))]);
  const css = document.getElementById('webfont');
  const sheet = !css || css.media === 'all' ? Promise.resolve() : new Promise(r => { css.addEventListener('load', r); css.addEventListener('error', r); });
  const fonts = document.fonts ? Promise.all([document.fonts.load('700 50px "XFL Title"', '心之風旅'), sheet.then(() => document.fonts.load('700 22px "Noto Sans TC"', '點擊進入遊戲'))]).catch(() => {}) : null;
  /* 至少讓小風車轉一下（1 秒），載入很快時才不會一閃而過 */
  const min = new Promise(r => setTimeout(r, Math.max(0, 1000 - performance.now())));
  Promise.race([Promise.all([min, fonts, ...[...urls].filter(Boolean).map(img)]), new Promise(r => setTimeout(r, 5000))]).then(() => {
    camOut(ld).catch(() => {}).then(() => { ld.remove(); document.body.classList.remove('cam'); fitSoon(); });
  });
}
/* 鏡頭拉遠：載入畫面的大風車（近看才清楚）蓋在開場風車上面，兩座一起縮小、轉的角度也一樣；
   拉遠到一半時大風車淡掉，換成場景裡的風車，看不出接縫 */
const CAM_MS = 2000;
async function camOut(ld) {
  const big = ld.querySelector('.ld-mill'), a = big.querySelector('.windmill'), b = $('.kv-mill2 .windmill');
  ld.classList.add('out');
  if (!a || !b || !app.animate || HP_REDUCE()) { big.style.opacity = 0; return new Promise(r => setTimeout(r, 600)); }
  fit();
  const hub = r => [r.left + r.width / 2, r.top + r.height * 100 / 280], ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), box = app.getBoundingClientRect();
  const [ax, ay] = hub(ra), [bx, by] = hub(rb), z = ra.width / rb.width, dx = ax - bx, dy = ay - by, move = { duration: CAM_MS, delay: 500, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' };
  /* 兩座風車從同一個角度開始轉。亮了幾格就用原本的速度；還沒亮的慢慢停在正的位置（空扇架每 72 度都一樣） */
  const wa = a.querySelector('.wm-rot'), wb = b.querySelector('.wm-rot'), m = getComputedStyle(wa).transform.match(/-?[\d.e-]+/g) || [1, 0];
  const ang = (Math.atan2(+m[1], +m[0]) * 180 / Math.PI + 360) % 360, on = wb.style.animationPlayState === 'running';
  if (on) [wa, wb].forEach(w => { const d = parseFloat(wb.style.animationDuration); w.style.animation = 'none'; w.getBoundingClientRect(); w.style.animation = `spin ${d}s linear ${-ang / 360 * d}s infinite`; });
  else { const end = (Math.ceil(ang / 72) + 2) * 72; wa.style.animation = 'none'; [wa, wb].forEach(w => w.animate([{ transform: `rotate(${ang}deg)` }, { transform: `rotate(${end}deg)` }], { duration: CAM_MS + 700, easing: 'cubic-bezier(.2,.5,.4,1)' })); }
  app.style.transformOrigin = `${bx - box.left}px ${by - box.top}px`;
  big.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${-dx}px,${-dy}px) scale(${1 / z})` }], move);
  big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CAM_MS * .2, delay: 500 + CAM_MS * .25, fill: 'both' });
  const cam = app.animate([{ transform: `translate(${dx}px,${dy}px) scale(${z})` }, { transform: 'translate(0,0) scale(1)' }], move);
  /* 動畫沒有回報結束（例如切到別的 App）也不會卡住 */
  await Promise.race([cam.finished, new Promise(r => setTimeout(r, CAM_MS + 1500))]);
  cam.cancel(); app.style.transformOrigin = '';
}

/* v1.2.7 重點劇情的運鏡：整個畫面對著 el 拉近、拉遠（跟開場同一種鏡頭）。
   只用在四個地方：石頭後面探出頭的小焰、心風獸現身、平靜下來、葉片亮起來。
   - key：同一幕每個家庭只播一次，重玩、接著玩都不用等。點一下畫面就略過；開了「減少動態效果」不播。
   - move：out 從近處拉遠；inout 拉近、停一下、再拉遠；in 拉近後停住（後面會跳出對話框）。
   - quiet：鏡頭在動時先收起文字和按鈕，配音也等鏡頭停了才念。
   - at：對準 el 的哪一點 [寬, 高]，心風獸的圖自動對準臉。within：鏡頭不超出這個框（預設是整個畫面）。
   - hit：鏡頭停在近處時做的事。done：結束（或略過）時做的事。換到別的畫面就直接收掉，不做 done。
   回傳 false 代表不播，由呼叫的地方照原本的方式進行。 */
const SHOT_EASE = 'cubic-bezier(.45,0,.2,1)';
/* 每張心風獸圖上臉的位置（寬、高的比例），鏡頭對著臉 */
const FACE_AT = { 'dragon-idle': [.72, .32], 'dragon-mid': [.78, .32], 'dragon-calm': [.62, .38], 'giant-idle': [.5, .48], 'giant-mid': [.54, .46], 'giant-calm': [.53, .37], 'ghost-idle': [.55, .44], 'ghost-mid': [.53, .45], 'ghost-calm': [.55, .48], 'vine-idle': [.55, .34], 'vine-mid': [.54, .32], 'vine-calm': [.51, .35], 'keeper-idle': [.54, .36], 'keeper-mid': [.46, .36], 'keeper-calm': [.52, .37] };
let shotStop = null, shotSkip = null;
function camShot(key, el, { move = 'out', z = 2, at, within, wait = 0, go = 900, hold = 500, back = 1500, quiet = true, hit, done }) {
  if (!el || !app.animate || HP_REDUCE() || (P().cams || {})[key]) return false;
  if (shotStop) shotStop();
  P().cams = Object.assign(P().cams || {}, { [key]: 1 }); save(false);
  const come = move === 'out' ? 0 : wait + go, total = come + hold + (move === 'in' ? 0 : back), k = ms => ms / total;
  const far = 'translate(0px,0px) scale(1)', timers = [], t0 = performance.now();
  let near, cam;
  /* 量位置、架好鏡頭（先停在第一格） */
  const aim = () => {
    if (cam) cam.cancel();
    fit(); app.style.transformOrigin = '0 0';
    const box = app.getBoundingClientRect(), b = el.getBoundingClientRect(), W = box.width, H = box.height;
    const face = el.matches('img') && FACE_AT[(el.src.match(/([a-z]+-[a-z]+)\.webp/) || [])[1]], [fx, fy] = at || face || [.5, .5];
    /* 圖是正方形，靠下對齊在自己的框裡 */
    const bw = face ? Math.min(b.width, b.height) : b.width, bh = face ? bw : b.height;
    const x = b.left - box.left + (b.width - bw) / 2 + bw * fx, y = b.bottom - box.top - bh + bh * fy;
    /* 目標移到畫面中間偏上；鏡頭不會拍到場景外面 */
    const e = (within || app).getBoundingClientRect(), lim = (v, n, a, c) => Math.min(-a * z, Math.max(n - c * z, v));
    near = `translate(${lim(W / 2 - x * z, W, e.left - box.left, e.right - box.left)}px,${lim(H * .45 - y * z, H, e.top - box.top, e.bottom - box.top)}px) scale(${z})`;
    const frames = move === 'out' ? [] : [{ transform: far, offset: 0 }, { transform: far, offset: k(wait), easing: SHOT_EASE }];
    frames.push({ transform: near, offset: k(come) }, { transform: near, offset: k(come + hold), easing: SHOT_EASE });
    if (move !== 'in') frames.push({ transform: far, offset: 1 });
    cam = app.animate(frames, { duration: total, fill: 'both' }); cam.pause();
  };
  aim();
  const tap = document.createElement('div'); tap.className = 'shot-tap'; tap.setAttribute('aria-hidden', 'true'); document.body.appendChild(tap);
  document.body.classList.toggle('shot-q', quiet);
  let over = false, hitDone = false;
  const doHit = () => { if (hitDone || over) return; hitDone = true; hit && hit(); };
  const end = play => {
    if (over) return; if (play) doHit(); over = true; shotStop = shotSkip = null;
    timers.forEach(clearTimeout); tap.remove(); document.body.classList.remove('shot-q'); cam.cancel();
    if (quiet) app.dataset.shot = 'done';
    const rest = () => { app.style.transformOrigin = ''; fitSoon(); };
    /* 對話框蓋上來時，鏡頭在後面退回原位 */
    if (play && move === 'in') { const out = app.animate([{ transform: near }, { transform: far }], { duration: 600, easing: SHOT_EASE }); out.onfinish = out.oncancel = rest; } else rest();
    if (play && done) done();
  };
  shotStop = () => end(false); shotSkip = () => end(true);
  /* 剛按完按鈕的連點不算略過 */
  tap.onclick = () => { if (performance.now() - t0 > 350) end(true); };
  /* 圖還沒好就先等一下（最多 0.7 秒），鏡頭才不會對著空白 */
  const im = el.matches('img') ? el : el.querySelector('img');
  Promise.race([im && im.decode ? im.decode().catch(() => {}) : null, new Promise(r => setTimeout(r, 700))]).then(() => {
    if (over) return; aim(); cam.play();   /* 圖載入後位置可能不同，重量一次 */
    timers.push(setTimeout(doHit, come), setTimeout(() => end(true), total));
  });
  return true;
}

/* ---------- 離開再回來（v1.2.8） ----------
   iPhone 放在主畫面的遊戲，關過螢幕或切去別的 app 後，偶爾會變成「畫面還在，但怎麼按都沒反應」（蘋果系統的已知問題，程式沒辦法從根本避免）。
   所以每次回來都先蓋上一個「繼續」：按得到，就從原本那一句接著玩，聲音也在這時候重新打開；
   10 秒都沒有人按到（可能就是卡住了），自動重新載入，再回到同一句。 */
function resumeHere() {
  const h = ls.get('here', null), quick = ls.get('quick', 0); ls.del('quick');
  if (!S.session || !P() || (S.session.token !== 'guest' && !ls.get('session', null))) return false;
  const back = Date.now() - quick < 60e3;
  try {
    normKids(); beastNames();
    if (h && Date.now() - h.at < HERE_KEEP) {
      const l = h.loc && LOC(h.loc), e = h.loc && STORY.ERRANDS.find(x => x.id === h.loc);
      const play = h.k === 'intro' && !P().introDone && !P().stamps.length && P().story ? () => boot()
        : h.k === 'run' && l && P().run && P().run.loc === l.id ? () => runChapter(l, P().run, { quick: true })
        : h.k === 'erun' && e && P().erun && P().erun.loc === e.id ? () => runErrand(e, P().erun, true)
        : h.k === 'end' && l && P().end && P().end.loc === l.id ? () => chapterEnd(l) : null;
      if (play) { entered = true; MARK = ls.get('mark', null); play(); welcomeBack(); return true; }
    }
    if (back) { entered = true; boot(); return true; }   /* 在地圖、風之家卡住而重新載入：回到同一頁，不用再登入 */
  } catch (e) { console.error(e); here(null); document.querySelectorAll('.overlay').forEach(x => x.remove()); entered = false; }
  return false;
}
function welcomeBack(watch) {
  if (document.querySelector('.back-pop')) return;
  const o = document.createElement('div'); o.className = 'overlay back-pop';
  o.innerHTML = `<div class="card center stack"><div class="back-wisp">${WISP}</div><h2>歡迎回來！</h2><button class="btn" id="bk-go">繼續</button>${watch ? '' : '<button class="btn ghost" id="bk-home">回開場</button>'}</div>`;
  document.body.appendChild(o); SND.hush();
  o.querySelector('#bk-go').onclick = () => { o.remove(); fitSoon(); SND.back(); };
  const hm = o.querySelector('#bk-home'); if (hm) hm.onclick = () => { document.querySelectorAll('.overlay').forEach(x => x.remove()); entered = false; welcome(); };
  if (watch) rescue(o);
}
/* 沒有人按到「繼續」：確定有網路才重新載入；正在打的字還沒存就不動 */
let rescueT = 0;
function rescue(o) {
  clearTimeout(rescueT);
  rescueT = setTimeout(async () => {
    const typing = () => [...document.querySelectorAll('#app input:not([type=checkbox]):not([type=file]):not([type=range])')].some(x => x.value);
    if (!o.isConnected || document.hidden || typing()) return;
    try { const c = new AbortController(), t = setTimeout(() => c.abort(), 4000); const r = await fetch('js/config.js?ping=' + Date.now(), { cache: 'no-store', signal: c.signal }); clearTimeout(t); if (!r.ok) throw 0; } catch (e) { return rescue(o); }
    if (!o.isConnected || document.hidden) return;
    ls.set('quick', Date.now()); location.reload();
  }, 10000);
}
let leftAt = 0, backAt = 0, picking = 0, beat = Date.now();
function leaving() { leftAt = leftAt || Date.now(); clearTimeout(rescueT); const h = ls.get('here', null); if (h) { h.at = Date.now(); ls.set('here', h); } voiceStop(); }
function cameBack(gap) {
  leftAt = 0; if (Date.now() - backAt < 2000) return; backAt = Date.now();
  if (shotSkip) shotSkip();      /* 鏡頭動到一半就離開：直接到下一個畫面 */
  if (onBack) { try { onBack(); } catch (e) {} }
  window.scrollTo(0, 0); fitSoon();
  const o = document.querySelector('.back-pop'); if (o) return rescue(o);
  /* 去拍照、選照片回來不算離開；開場、登入、社工頁也不用 */
  if (gap < 5000 || !entered || picking || document.querySelector('.staff-layer')) return;
  welcomeBack(true);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); else cameBack(leftAt ? Date.now() - leftAt : 0); });
window.addEventListener('pagehide', leaving);
window.addEventListener('pageshow', e => { if (e.persisted) cameBack(leftAt ? Date.now() - leftAt : 6000); });
/* 有些 iPhone 關螢幕不會通知網頁：每秒看一次時間，中間空了一大段就當作離開過 */
setInterval(() => { const n = Date.now(), gap = n - beat; beat = n; if (gap > 6000 && !document.hidden) cameBack(gap); }, 1000);
document.addEventListener('click', e => { if (e.target.matches && e.target.matches('input[type=file]')) picking = Date.now(); }, true);
['change', 'cancel'].forEach(k => document.addEventListener(k, e => { if (e.target.type === 'file') setTimeout(() => { picking = 0; }, 3000); }, true));
document.addEventListener('pointerdown', e => { if (picking && Date.now() - picking > 1000) picking = 0; }, true);

/* 內容覆蓋：正式模式從試算表讀最新內容 */
(async () => {
  if (API.mode === 'remote') {
    /* v0.5.5：遊戲內容以 content.js 為準，不再用試算表蓋掉（試算表少了劇情需要的欄位，蓋掉會壞）。
       只接受試算表上的「開放」開關和地址、費用、時間、備註，方便社工臨時關閉某個據點。 */
    try { /* v1.0.5 後台最多等 4 秒，連不上或太慢就先用手機裡的內容開始，不會一直卡在「載入中」 */ const c = await Promise.race([API.call('content'), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]); (c.LOCATIONS || []).forEach(r => { const l = C.LOCATIONS.find(x => x.id === String(r.id)); if (!l) return; const was = l.fee + '|' + l.hours; l.active = r.active !== false; ['address', 'fee', 'hours', 'note'].forEach(k => { if (r[k] !== '' && r[k] != null) l[k] = String(r[k]); }); if (was !== l.fee + '|' + l.hours) retag(l); }); } catch (e) {}
  }
  window.XFL_TEST = { miniGame, state: () => S, fn: { go, home, walk, runErrand, passport, chapterIntro, runChapter, LOC, CH, save, backpack, houseMenu, storyPages, sparkEvent, balloonBreath, introCliff, boot, resumeHere, cameBack, leaving, chapterEnd, setPassTab: t => { passTab = t; } } };
  document.body.classList.add('cam');
  try { if (!resumeHere()) boot(); loaderOut(); } catch (e) {
    const ld = document.getElementById('loader'); if (ld) ld.remove();
    document.body.classList.remove('cam');
    /* v1.0.5 開不起來時不要停在「載入中」：顯示原因和重新整理按鈕 */
    console.error(e);
    const a = document.getElementById('app');
    if (a) a.innerHTML = `<main class="screen full"><div class="hero"><h1 class="logo">心之風旅</h1><p>開啟時出了一點問題，請按下面重新整理。</p><button class="btn" onclick="location.reload()">重新整理</button><p class="hint" style="font-size:12px">${String(e && e.message || e).replace(/[<>&]/g, '')}</p></div></main>`;
  }
})();

if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  /* 新版快取裝好後自動重新整理一次，避免新舊檔混用而缺圖 */
  let hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { /* v1.2.8 只在開場畫面換新版；玩到一半不會突然跳回開場，下次打開就是新版 */ if (hadCtl && !reloaded && !entered) { reloaded = true; location.reload(); } hadCtl = true; });
  /* v1.2.0 離線包：每次打開、恢復網路時檢查有沒有缺檔，缺的補抓 */
  const askFill = () => navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage({ t: 'fill' })).catch(() => {});
  askFill(); window.addEventListener('online', askFill);
  navigator.serviceWorker.addEventListener('message', e => {
    const m = e.data || {}; if (m.t !== 'pack') return;
    netPill.pack = m.done < m.total ? Math.floor(m.done / m.total * 100) : null; netPill();
    if (m.done >= m.total && !ls.get('packOk', false)) { ls.set('packOk', true); toast('離線包下載好了，沒有網路也能玩！'); }
  });
}
/* v1.2.0 右上角小提示：離線包下載進度、還沒上傳的紀錄筆數 */
function netPill() {
  let d = document.getElementById('netpill');
  const n = API.pending ? API.pending() : 0, txt = n ? `☁️ ${n} 筆紀錄還沒上傳${navigator.onLine === false ? '・有網路會自動補傳' : '・上傳中'}` : netPill.pack != null ? `📦 離線包下載中 ${netPill.pack}%` : '';
  if (!txt) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement('div'); d.id = 'netpill'; d.setAttribute('role', 'status'); document.body.appendChild(d); }
  d.textContent = txt;
}
if (API.onPending) { API.onPending(netPill); window.addEventListener('online', netPill); window.addEventListener('offline', netPill); setTimeout(netPill, 500); }
}

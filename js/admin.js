/* 心之風旅：社工管理（v0.9.2 起從風之家 ⚙️ 設定的「社工登入」打開，也可以單獨開 admin.html）
   - XFL_ADMIN.open(容器, 離開時要做的事)
   - 正式版：資料走 Google 試算表後台（config.js 的 API_URL），密碼是試算表「設定」分頁的 ADMIN_PIN。
   - 試玩版（API_URL 空白）：用這支手機裡的資料示範，管理密碼 0000。 */
window.XFL_ADMIN = (() => {
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const URL_ = (window.CONFIG && CONFIG.API_URL) || '';
const DEMO_PIN = '0000';
let m = null, onExit = null, pin = '', tab = 'home', data = null, fac = null;
const $id = id => m.querySelector('#' + id);
const day = t => t ? new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

/* 筆記：從進度裡挑出有文字的回憶卡與委託（不含照片、錄音） */
function notesOf(p) {
  p = p || {};
  const out = [];
  (p.cards || []).forEach(c => { if (c && c.text) out.push({ at: c.at || 0, where: c.title || '', what: c.chapter || (c.creature ? '陪' + c.creature : ''), mood: c.mood || '', text: String(c.text).slice(0, 200) }); });
  (p.errands || []).forEach(e => { if (e && e.note) out.push({ at: e.at || 0, where: '心風獸的委託', what: e.title || '', mood: e.mood || '', text: String(e.note).slice(0, 200) }); });
  return out.sort((a, b) => b.at - a.at);
}

async function call(action, d = {}) {
  if (!URL_) { await new Promise(r => setTimeout(r, 150)); return demo(action, d); }
  const r = await fetch(URL_, { method: 'POST', body: JSON.stringify(Object.assign({ action, adminPin: pin }, d)) });
  const j = await r.json(); if (j.error) throw new Error(j.error); return j;
}

/* ---------- 試玩版：用這支手機的資料示範 ---------- */
const L = () => window.API.ls;
async function demoFeedAll() {
  let f = L().get('feed', null);
  if (!f) { f = (await API.call('feed')).posts; L().set('feed', f); }
  return f;
}
async function demo(action, d) {
  if (pin !== DEMO_PIN) throw new Error('管理密碼不對（試玩版是 0000）');
  const acc = L().get('accounts', {});
  const C = window.CONTENT || {};
  if (action === 'adminOverview') {
    const over = L().get('demoCodes', {});
    const zn = z => ((C.ZONES || []).find(x => x.id === z) || {}).name || z;
    const codes = (C.LOCATIONS || []).map(l => ({ id: l.id, name: l.name, zone: zn(l.zone), active: l.active !== false, code: String((over[l.id] || {}).code || l.demoCode || ''), rotate: !!(over[l.id] || {}).rotate, used: (over[l.id] || {}).used || 0, at: (over[l.id] || {}).at || 0 }));
    const team = (code, name, av, p, paper, extra) => {
      av = av || {}; p = p || {}; const g = av.guide || {};
      const kids = (av.kids && av.kids.length ? av.kids : (av.kid ? [av.kid] : [])).map(k => ({ name: k.name || '', gender: k.gender || '', age: k.age || '' }));
      return Object.assign({ code, name, kid: kids.map(k => k.name).join('、'), cardsLeft: 0, cardsUsed: 0,
        profile: { guideTitle: g.title || '', guideGender: g.gender || '', guideAge: g.age || '', kids, kidName: kids.map(k => k.name).join('、'), kidGender: kids.map(k => k.gender).join('、'), kidAge: kids.map(k => k.age).join('、') },
        stamps: (p.stamps || []).length, outings: Object.keys(p.unlocked || {}).length + (p.foot || []).length, last: 0, paper: paper || [],
        stampList: (p.stamps || []).map(s => ({ id: s.id, name: s.name, type: s.type, zone: s.zone })), notes: notesOf(p) }, extra || {});
    };
    const teams = Object.keys(acc).map(k => team(k, acc[k].name, acc[k].avatar, acc[k].progress, acc[k].paper));
    const st = L().get('state', null);
    if (st && st.session && st.session.token === 'guest' && st.progress) teams.unshift(team('試玩', '試玩隊（這支手機）', st.avatar, st.progress, L().get('guestPaper', []), { guest: true }));
    const posts = (await demoFeedAll()).map(p => Object.assign({}, p, { hidden: !!p.hidden }));
    return { codes, teams, posts, demo: true };
  }
  if (action === 'adminNewCode') {
    const over = L().get('demoCodes', {}), o = over[d.locationId] = over[d.locationId] || {};
    if (d.rotate !== undefined) o.rotate = !!d.rotate; else o.code = String(Math.floor(1000 + Math.random() * 9000));
    o.at = Date.now(); L().set('demoCodes', over); return { ok: true, code: o.code };
  }
  if (action === 'adminResetPin') {
    if (!/^\d{4}$/.test(String(d.newPin))) throw new Error('密碼要是 4 個數字');
    if (!acc[d.teamCode]) throw new Error('試玩隊不用密碼');
    acc[d.teamCode].pin = await API.hash(d.newPin); L().set('accounts', acc); return { ok: true };
  }
  if (action === 'adminCodeCard') throw new Error('密語卡要接上正式後台才能用。');
  if (action === 'adminPaper') {
    const list = d.teamCode === '試玩' ? L().get('guestPaper', []) : ((acc[d.teamCode] || {}).paper || []);
    const k = String(d.stampId), i = list.indexOf(k); if (d.on && i < 0) list.push(k); if (!d.on && i >= 0) list.splice(i, 1);
    if (d.teamCode === '試玩') L().set('guestPaper', list); else if (acc[d.teamCode]) { acc[d.teamCode].paper = list; L().set('accounts', acc); }
    return { ok: true, paper: list };
  }
  if (action === 'adminPost') {
    const text = String(d.text || '').trim(); if (!text) throw new Error('請先寫公告內容');
    const f = await demoFeedAll();
    f.unshift({ id: 'n' + Date.now(), team: String(d.name || '社工').slice(0, 12), kind: 'note', place: '公告', zone: '', mood: '', text: text.slice(0, 200), at: Date.now(), stickers: { cheer: 0, wow: 0, been: 0 }, staff: true });
    L().set('feed', f.slice(0, 60)); return { ok: true };
  }
  if (action === 'adminReply') {
    const f = await demoFeedAll(), p = f.find(x => x.id === d.postId); if (!p) throw new Error('找不到動態');
    if (d.reply !== undefined) p.reply = String(d.reply).slice(0, 120);
    if (d.hidden !== undefined) p.hidden = !!d.hidden;
    L().set('feed', f); return { ok: true };
  }
  /* 設施回報：試玩版用這支手機的回報（每個據點一筆） */
  if (action === 'adminFacility') {
    const all = L().get('facReports', {}) || {}, locs = C.LOCATIONS || [];
    return { list: Object.keys(all).map(id => { const r = all[id], items = {}; ['wc', 'baby', 'park', 'stroller', 'rain'].forEach(k => { if (r[k]) items[k] = r[k]; });
      return { row: id, at: r.at || 0, team: '試玩隊（這支手機）', locationId: id, place: ((locs.find(l => l.id === id)) || {}).name || id, items, note: r.note || '', ok: !!r.ok, no: !!r.no }; }) };
  }
  if (action === 'adminFacSet') {
    const all = L().get('facReports', {}) || {}, r = all[d.row]; if (!r) throw new Error('找不到這筆回報');
    if (d.items) { ['wc', 'baby', 'park', 'stroller', 'rain'].forEach(k => { r[k] = d.items[k] || ''; }); r.note = d.note || ''; }
    if (d.ok !== undefined) r.ok = !!d.ok;
    if (d.no !== undefined) r.no = !!d.no;
    L().set('facReports', all); return { ok: true };
  }
  throw new Error('試玩版沒有這個功能');
}

/* ---------- 畫面 ----------
   底部四個分頁（跟遊戲的導覽列同一個樣子）：總覽、密語、回報、公告。第一眼看各家庭進度（使用者指定）。
   總覽的旅隊點進去是那一隊的完整資料（team 有值時）；同一類資訊放在同一張卡片裡，一列一筆，左右對齊。 */
const TABS = [['home', '總覽', '🏠'], ['codes', '密語', '🔑'], ['fac', '回報', '📋'], ['posts', '公告', '📣']];
const TITLES = { home: '進度總覽', codes: '現場密語', fac: '家長回報', posts: '公告和動態' };
let team = null, teamFrom = 0, openCode = '', busy = false;
const on = (sel, fn) => m.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });
const row = (k, v) => `<div class="s-row"><span>${k}</span><b>${v}</b></div>`;
const card = (title, body, more = '') => `<section class="card s-card">${title ? `<div class="s-head"><h3>${title}</h3>${more}</div>` : ''}${body}</section>`;
const empty = t => `<p class="hint s-empty">${t}</p>`;
const layer = () => m.closest('.staff-layer');
const toTop = () => { const l = layer(); if (l) l.scrollTop = 0; };
/* 最後上線：直接寫幾天前，不用自己算日期 */
function ago(t) {
  if (!t) return '還沒上線';
  const d0 = x => { const d = new Date(x); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const n = Math.round((d0(Date.now()) - d0(t)) / 864e5);
  return n <= 0 ? '今天' : n === 1 ? '昨天' : n + ' 天前';
}
const isNote = p => p.staff || p.kind === 'note';
const waiting = () => Array.isArray(fac) ? fac.filter(r => !r.ok && !r.no).length : 0;
const kidsOf = t => { const f = t.profile || {}; const k = (f.kids || []).filter(x => x.name); return k.length ? k : [f.kidName || t.kid].filter(Boolean).map(name => ({ name, gender: f.kidGender, age: f.kidAge })); };

function toast(t) {
  const l = layer(); if (!l) return;
  l.querySelectorAll('.toast').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; l.appendChild(d); setTimeout(() => d.remove(), 2600);
}
function exit() { pin = ''; data = null; try { sessionStorage.removeItem('xfl.admin'); } catch (e) {} if (onExit) onExit(); else login(); }

function login(msg = '') {
  m.classList.add('s-login');
  m.innerHTML = `${onExit ? '<button class="s-back" id="ex">← 回到遊戲</button>' : ''}
    <form id="f" class="card"><h1>社工登入</h1><p class="hint">社工老師專用</p>
    <label for="p">管理密碼</label><input id="p" class="pin" type="password" inputmode="numeric" autocomplete="off">
    <p class="err" role="alert">${esc(msg)}</p><button class="btn" id="go">登入</button></form>`;
  const ex = $id('ex'); if (ex) ex.onclick = exit;
  $id('f').onsubmit = async e => {
    e.preventDefault(); const v = $id('p').value.trim(), go = $id('go');
    if (!v) { m.querySelector('.err').textContent = '請輸入管理密碼'; $id('p').focus(); return; }
    pin = v; go.disabled = true; go.textContent = '登入中…';
    try { await load(); try { sessionStorage.setItem('xfl.admin', v); } catch (x) {} } catch (err) { pin = ''; login(netMsg(err)); }
  };
  setTimeout(() => { const p = $id('p'); if (p) p.focus(); }, 50);
}
const netMsg = e => e instanceof TypeError || e instanceof SyntaxError ? '連不上網路，請再試一次' : e.message;
/* 先畫出主要資料，家長回報晚一點到再補上數字 */
async function load() {
  data = await call('adminOverview'); draw();
  await loadFac(); if (data && (tab === 'home' || tab === 'fac')) draw(); else badge();
}
async function loadFac() { try { fac = (await call('adminFacility')).list || []; } catch (e) { fac = { err: netMsg(e) }; } }
function badge() { const b = m.querySelector('[data-tab="fac"] i'), n = waiting(); if (b) { b.textContent = n; b.hidden = !n; } }

function draw() {
  if (!data) return;
  m.classList.remove('s-login');
  const t = team && data.teams.find(x => String(x.code) === String(team));
  if (!t) team = null;
  const old = $id('nt'), keep = old ? { v: old.value, n: $id('nn').value } : null; /* 重畫時留住寫到一半的公告 */
  m.innerHTML = `<header class="s-top">${t ? '<button class="s-back" id="bk">← 返回</button>' : onExit ? '<button class="s-back" id="ex">← 回到遊戲</button>' : '<button class="s-back" id="ex">登出</button>'}<button class="s-back" id="rf">重新整理</button></header>
    <h1>${t ? esc(t.name) : TITLES[tab]}</h1>
    ${data.demo ? '<p class="hint">試玩版：這支手機裡的示範資料</p>' : ''}
    ${t ? teamPage(t) : { home: homePage, codes: codesPage, fac: facPage, posts: postsPage }[tab]()}
    <nav class="s-nav" aria-label="社工分頁">${TABS.map(([k, n, ic]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}"${tab === k ? ' aria-current="page"' : ''}><span aria-hidden="true">${ic}</span>${n}${k === 'fac' ? '<i hidden></i>' : ''}</button>`).join('')}</nav><div id="dlg"></div>`;
  if (keep && $id('nt')) { $id('nt').value = keep.v; $id('nn').value = keep.n; }
  badge(); bind();
}

/* 總覽：各家庭進度、等你處理的事、最新筆記、家庭組成 */
function homePage() {
  const n = waiting(), week = data.teams.filter(t => t.last > Date.now() - 7 * 864e5).length;
  const notes = data.teams.flatMap(t => (t.notes || []).map(x => Object.assign({ team: t.name, code: t.code }, x))).sort((a, b) => b.at - a.at).slice(0, 3);
  return `<div class="card s-nums"><div><b>${data.teams.length}</b>旅隊</div><div><b>${week}</b>這 7 天有上線</div><div><b>${data.teams.reduce((a, t) => a + (Number(t.outings) || 0), 0)}</b>出門次數</div></div>
    ${card('各家庭進度', '<p class="hint">點旅隊看完整資料、筆記，或重設密碼。</p>' + teamTable())}
    ${!fac ? card('等你處理', empty('讀取中…')) : fac.err ? card('等你處理', empty('家長回報讀不到，請按「重新整理」。')) : card('等你處理', n ? `<button class="s-link" data-go="fac"><span>家長回報等你確認</span><b>${n} 筆 ›</b></button>` : empty('目前沒有要處理的事。'))}
    ${card('最新筆記', notes.map(x => `<button class="s-note" data-team="${esc(x.code)}"><span class="hint"><b>${esc(x.team)}</b><span>${day(x.at)}</span></span>${esc(x.text)}</button>`).join('') || empty('還沒有筆記。'))}
    ${profileStats(data.teams)}`;
}
function teamTable() {
  if (!data.teams.length) return empty('還沒有旅隊。');
  return `<div class="s-tbl"><div class="s-th"><span>旅隊</span><span>章</span><span>出門</span><span>上線</span></div>
    ${data.teams.slice().sort((a, b) => b.last - a.last).map(t => `<button data-team="${esc(t.code)}"><span><b>${esc(t.name)}</b><small>${esc(kidsOf(t).map(k => k.name).join('、') || '還沒創角')}</small></span><span>${t.stamps}</span><span>${t.outings}</span><span>${ago(t.last)}</span></button>`).join('')}</div>`;
}

/* 旅隊 */
function teamPage(t) {
  const f = t.profile || {}, kids = kidsOf(t), bits = a => a.filter(Boolean).map(esc).join('・');
  const paper = (t.paper || []).map(String);
  return `${card('家庭成員', `${kids.map((k, i) => row(kids.length > 1 ? '小旅人 ' + (i + 1) : '小旅人', bits([k.name, k.gender, k.age && k.age + ' 歲']))).join('')}${row('嚮導', f.guideTitle ? bits([f.guideTitle, f.guideGender, f.guideAge]) : '還沒創角')}`)}
    ${card('遊戲進度', row('旅隊代碼', esc(t.code)) + row('集到的章', t.stamps + ' 個') + row('出門', t.outings + ' 次') + row('最後上線', t.last ? `${ago(t.last)}（${day(t.last)}）` : '還沒上線') + (t.guest ? '' : row('密語卡', `剩 ${t.cardsLeft || 0} 組・已用 ${t.cardsUsed || 0} 組`)))}
    ${card(`筆記（${(t.notes || []).length}）`, (t.notes || []).map(n => `<div class="s-note"><span class="hint"><span>${esc([n.where, n.what].filter(Boolean).join('・'))}</span><span>${day(n.at)}</span></span>${esc(n.text)}</div>`).join('') || empty('還沒有筆記。'))}
    ${card('紙本護照貼紙', (t.stampList || []).length ? `<p class="hint">幫孩子貼好貼紙後打勾，家長的護照會顯示「已貼貼紙」。</p>${t.stampList.map(s => { const y = paper.includes(String(s.id)); return `<button class="s-check" role="checkbox" aria-checked="${y}" data-stamp="${esc(s.id)}"><span>${esc(s.name || s.id)}</span><b>${y ? '✓ 已貼' : '還沒貼'}</b></button>`; }).join('')}` : empty('還沒有章。'))}
    ${t.guest ? '' : card('幫這一隊', `<div class="s-acts"><div><b>重設密碼</b><span class="hint">家長忘記密碼時用</span></div><button class="btn soft mini" id="rst">重設</button></div>
      <div class="s-acts"><div><b>密語卡</b><span class="hint">一次 5 組，每組可在任一據點解鎖一次</span></div><button class="btn soft mini" id="mkc">產生</button></div>`)}`;
}

/* 現場密語：依區域排，密語靠右對齊；點一列才出現換密語的按鈕 */
function codesPage() {
  const line = c => { const o = openCode === c.id; return `<button class="s-code" data-code="${esc(c.id)}" aria-expanded="${o}"><span><b>${esc(c.name)}</b><small>解鎖 ${esc(c.used)} 次・${c.rotate ? '每次用完換新' : '固定不變'}</small></span><strong>${esc(c.code)}</strong></button>
    ${o ? `<div class="s-codeopt"><p class="hint">更新時間：${day(c.at)}</p><div class="row"><button class="btn soft mini" data-new="${esc(c.id)}">換新密語</button><button class="btn soft mini" data-rot="${esc(c.id)}">${c.rotate ? '改成固定不變' : '改成用完換新'}</button></div></div>` : ''}`; };
  const live = data.codes.filter(c => c.active), off = data.codes.filter(c => !c.active);
  const zones = [...new Set(live.map(c => c.zone))];
  return `<p class="hint">家長到據點輸入密語就能解鎖。點據點可以換密語。</p>
    ${zones.map(z => card(esc(z || '其他'), live.filter(c => c.zone === z).map(line).join(''))).join('')}
    ${off.length ? card('未開放的據點', off.map(line).join('')) : ''}${data.codes.length ? '' : card('', empty('還沒有據點。'))}`;
}

/* 公告和動態 */
function postsPage() {
  const notes = data.posts.filter(isNote), posts = data.posts.filter(p => !isNote(p));
  const one = (p, note) => `<div class="s-post${p.hidden ? ' off' : ''}"><span class="hint"><b>${esc(p.team)}</b><span>${day(p.at)}</span></span>${note || !p.place ? '' : `<small>${esc(p.place)}</small>`}<p>${esc(p.text) || '（沒有寫字）'}</p>
    ${p.reply ? `<p class="s-reply">社工回覆：${esc(p.reply)}</p>` : ''}
    <div class="row">${note ? '' : `<button class="btn soft mini" data-reply="${esc(p.id)}">${p.reply ? '修改回覆' : '回覆'}</button>`}<button class="btn soft mini" data-hide="${esc(p.id)}" data-v="${p.hidden ? 0 : 1}">${note ? (p.hidden ? '重新公告' : '收回公告') : (p.hidden ? '取消隱藏' : '隱藏')}</button></div></div>`;
  return `${card('發公告', `<form id="nf"><label for="nt">內容</label><textarea id="nt" maxlength="200" placeholder="例如：這週六下午兩點在竹東台泥公園集合，記得帶水壺！"></textarea><label for="nn">署名</label><input id="nn" value="社工" maxlength="12">
    <p class="hint">所有家長下次打開遊戲就會看到。</p><button class="btn">發給所有家長</button></form>`)}
    ${card(`發過的公告（${notes.length}）`, notes.map(p => one(p, true)).join('') || empty('還沒有公告。'))}
    ${card(`家庭動態（${posts.length}）`, posts.map(p => one(p)).join('') || empty('還沒有動態。'))}`;
}

/* ---------- 小視窗 ---------- */
function box(html) { const d = $id('dlg'); d.innerHTML = `<div class="overlay" role="dialog" aria-modal="true">${html}</div>`; const no = $id('ac'); if (no) no.onclick = shut; }
function shut() { const d = $id('dlg'); if (d) d.innerHTML = ''; }
function alertBox(t) { if (!$id('dlg')) return; box(`<div class="card"><p>${esc(t)}</p><button class="btn" id="ok">好</button></div>`); $id('ok').onclick = shut; }
function confirmBox(title, text, yes, fn) {
  box(`<div class="card"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row"><button class="btn soft" id="ac">取消</button><button class="btn" id="ok">${esc(yes)}</button></div></div>`);
  $id('ok').onclick = () => { shut(); fn(); };
}
/* 輸入錯了留在原地說明，不用重打 */
function ask({ title, text = '', ph = '', value = '', numeric, max, check, done, fn }) {
  box(`<form class="card" id="af"><h3>${esc(title)}</h3>${text ? `<p class="hint">${esc(text)}</p>` : ''}<input id="av" aria-label="${esc(title)}" placeholder="${esc(ph)}" value="${esc(value)}" maxlength="${max}" ${numeric ? 'inputmode="numeric" autocomplete="off"' : ''}><p class="err" role="alert"></p><div class="row"><button type="button" class="btn soft" id="ac">取消</button><button class="btn">確定</button></div></form>`);
  $id('av').focus();
  $id('af').onsubmit = e => { e.preventDefault(); const v = $id('av').value.trim(), bad = check(v); if (bad) { m.querySelector('#af .err').textContent = bad; return; } shut(); act(() => fn(v), done); };
}
function cardBox(r) {
  box(`<div class="card"><h3>${esc(r.team)} 的密語卡</h3><p class="hint">每組可在任一據點解鎖一次。抄在紙本護照，或截圖傳給家長。</p><div class="s-cards">${r.codes.map(c => `<b>${esc(c)}</b>`).join('')}</div><button class="btn" id="ok">好</button></div>`);
  $id('ok').onclick = () => { shut(); act(async () => {}); };
}
/* 送出後重新讀資料，停在原來的位置；處理中擋住重複點 */
async function act(fn, done) {
  if (busy) return; busy = true; m.classList.add('s-busy'); toast('處理中…');
  let res, ok = false;
  try { res = await fn(); ok = true; await load(); toast(done || '已更新'); }
  catch (e) { const l = layer(), t = l && l.querySelector('.toast'); if (t) t.remove(); alertBox(ok ? '已經送出，但畫面沒有更新，請按「重新整理」。' : netMsg(e)); }
  busy = false; m.classList.remove('s-busy'); return res;
}

function bind() {
  const go = k => { tab = k; team = null; openCode = ''; draw(); toTop(); };
  const ex = $id('ex'); if (ex) ex.onclick = exit;
  const bk = $id('bk'); if (bk) bk.onclick = () => { team = null; draw(); const l = layer(); if (l) l.scrollTop = teamFrom; };
  $id('rf').onclick = () => act(async () => {}, '已是最新資料');
  on('[data-tab]', b => go(b.dataset.tab));
  on('[data-go]', b => go(b.dataset.go));
  on('[data-team]', b => { const l = layer(); teamFrom = l ? l.scrollTop : 0; team = b.dataset.team; draw(); toTop(); });
  on('[data-code]', b => { openCode = openCode === b.dataset.code ? '' : b.dataset.code; draw(); });
  const place = id => data.codes.find(c => c.id === id) || {};
  on('[data-new]', b => { const c = place(b.dataset.new); confirmBox('換新密語？', `「${c.name}」現在的密語 ${c.code} 會不能用，現場貼的也要換。`, '換新', () => act(() => call('adminNewCode', { locationId: c.id }), '已換新密語')); });
  on('[data-rot]', b => { const c = place(b.dataset.rot); confirmBox(c.rotate ? '改成固定不變？' : '改成用完換新？', c.rotate ? `「${c.name}」換一組新密語，之後不再自動更換。` : `「${c.name}」換一組新密語，之後每有一隊解鎖就自動換新。適合社工在現場告訴家長時用。`, '確定', () => act(() => call('adminNewCode', { locationId: c.id, rotate: !c.rotate }), '已更改')); });
  on('[data-stamp]', b => act(() => call('adminPaper', { teamCode: team, stampId: b.dataset.stamp, on: b.getAttribute('aria-checked') !== 'true' })));
  const t = data.teams.find(x => String(x.code) === String(team));
  const rst = $id('rst'); if (rst) rst.onclick = () => ask({ title: `重設「${t.name}」的密碼`, text: '重設後，家長要用新密碼重新登入。', ph: '4 個數字', numeric: true, max: 4, check: v => /^\d{4}$/.test(v) ? '' : '密碼要是 4 個數字', done: '密碼已重設', fn: v => call('adminResetPin', { teamCode: t.code, newPin: v }) });
  const mkc = $id('mkc'); if (mkc) mkc.onclick = () => confirmBox('產生 5 組密語卡？', `「${t.name}」還有 ${t.cardsLeft || 0} 組沒用過，會再多 5 組。`, '產生', async () => { if (busy) return; busy = true; toast('處理中…'); try { cardBox(await call('adminCodeCard', { teamCode: t.code, count: 5 })); } catch (e) { alertBox(netMsg(e)); } busy = false; });
  on('[data-reply]', b => { const p = data.posts.find(x => String(x.id) === b.dataset.reply) || {}; ask({ title: `回覆「${p.team}」`, text: p.text, ph: '例如：好棒！下次也分享喔', value: p.reply || '', max: 120, check: v => v || p.reply ? '' : '請先寫回覆', done: '已回覆', fn: v => call('adminReply', { postId: p.id, reply: v }) }); });
  on('[data-hide]', b => act(() => call('adminReply', { postId: b.dataset.hide, hidden: b.dataset.v === '1' })));
  const nf = $id('nf'); if (nf) nf.onsubmit = e => {
    e.preventDefault(); const text = $id('nt').value.trim(), name = $id('nn').value.trim() || '社工';
    if (!text) { $id('nt').focus(); return toast('請先寫公告內容'); }
    confirmBox('發給所有家長？', text, '發出', () => act(async () => { await call('adminPost', { name, text }); if ($id('nt')) $id('nt').value = ''; }, '公告已發出'));
  };
  const csv = $id('csv'); if (csv) csv.onclick = downloadCSV;
  bindFac();
}

/* ---------- 家長回報（v0.8.4） ----------
   家長在據點頁回報廁所、停車等。社工確認後才顯示給大家；可以先改內容。不採用的回報留在試算表，但不會顯示。 */
const FAC = () => (window.CONTENT && CONTENT.FACILITY) || [];
function facCard(r) {
  return `<section class="card s-card fac-card" data-row="${esc(r.row)}"><div class="s-head"><h3>${esc(r.place)}</h3></div><p class="hint">${esc(r.team)}・${day(r.at)}</p>
    ${FAC().map(([k, name, opts]) => `<div class="s-fac"><span>${name}</span><div>${opts.map(v => `<button type="button" data-fk="${k}" data-v="${esc(v)}" aria-pressed="${r.items[k] === v}" class="${r.items[k] === v ? 'on' : ''}">${esc(v)}</button>`).join('')}</div></div>`).join('')}
    <input class="fac-note" aria-label="補充" maxlength="60" value="${esc(r.note)}" placeholder="補充（例如：廁所在二樓）">
    <div class="row">${r.no ? '<button class="btn soft mini" data-fs="back">改回待確認</button>' : r.ok ? '<button class="btn soft mini" data-fs="unok">先不顯示</button><button class="btn mini" data-fs="save">儲存修改</button>' : '<button class="btn soft mini" data-fs="no">不採用</button><button class="btn mini" data-fs="ok">確認並顯示</button>'}</div></section>`;
}
function facPage() {
  if (!fac) return card('', empty('讀取中…'));
  if (fac.err) return card('', empty('家長回報讀不到，請按「重新整理」。') + `<p class="err">${esc(fac.err)}</p>`);
  const part = (t, l) => `<h2 class="s-sec">${t}（${l.length}）</h2>${l.map(facCard).join('')}`;
  const wait = fac.filter(r => !r.ok && !r.no), shown = fac.filter(r => r.ok && !r.no), no = fac.filter(r => r.no);
  return `<p class="hint">家長去過據點後填的資訊。確認後，其他家長才看得到；有錯可以先改再確認。</p>
    ${wait.length ? part('等你確認', wait) : card('', empty('目前沒有新的回報。'))}${shown.length ? part('已顯示給家長', shown) : ''}${no.length ? part('不採用', no) : ''}`;
}
function bindFac() {
  on('.fac-card [data-fk]', b => { const y = b.classList.contains('on'); b.parentNode.querySelectorAll('button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); if (!y) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } });
  on('.fac-card [data-fs]', async b => {
    if (busy) return;
    const c = b.closest('.fac-card'), id = c.dataset.row, items = {}, k = b.dataset.fs;
    c.querySelectorAll('[data-fk].on').forEach(x => { items[x.dataset.fk] = x.dataset.v; });
    const d = { row: /^[0-9]+$/.test(id) ? Number(id) : id };
    if (k === 'ok' || k === 'save') Object.assign(d, { items, note: c.querySelector('.fac-note').value.trim(), ok: true, no: false });
    if (k === 'unok' || k === 'back') Object.assign(d, { ok: false, no: false });
    if (k === 'no') Object.assign(d, { ok: false, no: true });
    busy = true; toast('處理中…');
    try { await call('adminFacSet', d); await loadFac(); draw(); toast({ ok: '已顯示給家長', save: '已儲存', no: '已標成不採用' }[k] || '已改回待確認'); } catch (e) { alertBox(netMsg(e)); }
    busy = false;
  });
}

/* 創角統計與 CSV 下載 */
function profileStats(teams) {
  const done = teams.filter(t => t.profile && t.profile.guideTitle);
  if (!done.length) return card('家庭組成', empty('還沒有旅隊完成創角。'));
  const tally = list => { const o = {}; list.forEach(v => { v = String(v || '未填'); o[v] = (o[v] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ${n}`).join('、'); };
  const kids = done.flatMap(t => t.profile.kids && t.profile.kids.length ? t.profile.kids : [{ gender: t.profile.kidGender, age: t.profile.kidAge }]);
  const ages = kids.map(k => Number(k.age)).filter(n => n > 0);
  return card('家庭組成', row('已創角', `${done.length} / ${teams.length} 隊`) + row('嚮導稱謂', tally(done.map(t => t.profile.guideTitle))) + row('嚮導性別', tally(done.map(t => t.profile.guideGender))) + row('嚮導年齡', tally(done.map(t => t.profile.guideAge)))
    + row('小旅人', `${kids.length} 位`) + row('兄弟姊妹一起玩', `${done.filter(t => (t.profile.kids || []).length > 1).length} 隊`) + row('小旅人性別', tally(kids.map(k => k.gender)))
    + row('小旅人年齡', ages.length ? `平均 ${(ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1)} 歲（${Math.min(...ages)}–${Math.max(...ages)}）` : '－')
    + '<button class="btn soft mini" id="csv">下載旅隊資料（Excel 可開）</button>');
}
function downloadCSV() {
  const head = ['旅隊代碼', '旅隊名稱', '小旅人人數', '小旅人', '小旅人性別', '小旅人年齡', '嚮導稱謂', '嚮導性別', '嚮導年齡', '章數', '出門次數'];
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rowsOut = data.teams.map(t => { const f = t.profile || {}; return [t.code, t.name, (f.kids || []).length || 1, f.kidName || t.kid, f.kidGender, f.kidAge, f.guideTitle, f.guideGender, f.guideAge, t.stamps, t.outings].map(q).join(','); });
  const blob = new Blob(['﻿' + [head.map(q).join(',')].concat(rowsOut).join('\r\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '心之風旅_旅隊資料.csv'; a.click();
}

function open(el, exitFn) {
  m = el; onExit = exitFn || null; tab = 'home'; team = null; openCode = ''; data = null; fac = null; busy = false;
  try { pin = sessionStorage.getItem('xfl.admin') || ''; } catch (e) { pin = ''; }
  if (!pin) return login();
  m.innerHTML = '<h1>社工管理</h1><p class="hint">讀取中…</p>';
  load().catch(e => { pin = ''; login(netMsg(e)); });
}
return { open, notesOf };
})();

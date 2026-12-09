/* 心之風旅：社工管理（v0.9.2 起從風之家 ⚙️ 設定的「社工登入」打開，也可以單獨開 admin.html）
   - XFL_ADMIN.open(容器, 離開時要做的事)
   - 正式版：資料走 Google 試算表後台（config.js 的 API_URL），密碼是試算表「設定」分頁的 ADMIN_PIN。
   - 試玩版（API_URL 空白）：用這支手機裡的資料示範，管理密碼 0000。 */
window.XFL_ADMIN = (() => {
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const URL_ = (window.CONFIG && CONFIG.API_URL) || '';
const DEMO_PIN = '0000';
let m = null, onExit = null, pin = '', tab = 'codes', data = null, fac = null;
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

/* ---------- 畫面 ---------- */
const head = (extra = '') => `<div class="top"><h1>社工管理</h1><div class="row" style="flex:none">${extra}${onExit ? '<button class="btn soft mini" id="ex">回到遊戲</button>' : ''}</div></div>`;
function bindExit() { const b = $id('ex'); if (b) b.onclick = exit; }
function exit() { pin = ''; data = null; try { sessionStorage.removeItem('xfl.admin'); } catch (e) {} if (onExit) onExit(); }

function login(msg = '') {
  m.innerHTML = `${head()}<form id="f" class="card" style="margin-top:14px"><label for="p">管理密碼</label><input id="p" class="pin" type="password" inputmode="numeric" autocomplete="off">
    <p class="hint">${URL_ ? '密碼在 Google 試算表「設定」分頁的 ADMIN_PIN。家長不知道這組密碼，進不來。' : '現在是試玩版，資料是這支手機裡的示範資料。試玩版的管理密碼是 <b>0000</b>。'}</p>
    <p class="err">${esc(msg)}</p><button class="btn">進入</button></form>`;
  bindExit();
  $id('f').onsubmit = async e => { e.preventDefault(); pin = $id('p').value.trim(); try { await load(); try { sessionStorage.setItem('xfl.admin', pin); } catch (x) {} } catch (err) { pin = ''; login(err.message); } };
  setTimeout(() => { const p = $id('p'); if (p) p.focus(); }, 50);
}
async function load() { data = await call('adminOverview'); fac = null; if (tab === 'fac') await loadFac(); draw(); }
async function loadFac() { try { fac = (await call('adminFacility')).list || []; } catch (e) { fac = { err: e.message }; } }

function draw() {
  const tabs = [['codes', '現場密語'], ['teams', '旅隊・筆記'], ['fac', '設施回報'], ['note', '發公告'], ['posts', '動態']];
  let body = '';
  if (tab === 'codes') {
    body = `<p class="hint">家長在據點輸入這組密語就能解鎖。「一次一碼」打開時，每成功一次就自動換新碼，請按「重新整理」看最新的。</p>
    ${data.codes.filter(c => c.active).concat(data.codes.filter(c => !c.active)).map(c => `<div class="card" style="margin-top:10px;${c.active ? '' : 'opacity:.6'}"><b>${esc(c.name)}</b> <span class="hint">${esc(c.zone)}${c.active ? '' : '・未開放'}</span>
      <div class="code">${esc(c.code)}</div><div class="hint">已解鎖 ${esc(c.used)} 次・更新 ${day(c.at)}・${c.rotate ? '一次一碼' : '固定密語'}</div>
      <div class="row" style="margin-top:8px"><button class="btn soft mini" data-new="${esc(c.id)}">換新碼</button><button class="btn soft mini" data-rot="${esc(c.id)}" data-v="${c.rotate ? 0 : 1}">改成${c.rotate ? '固定密語' : '一次一碼'}</button></div></div>`).join('')}`;
  } else if (tab === 'teams') {
    body = `<p class="hint">筆記是家長在遊戲裡寫給嚮導的紀錄（家長畫面有寫「社工老師也會看到」）。照片和錄音只留在家長手機，這裡看不到。</p>
    ${profileStats(data.teams)}
    ${data.teams.map(t => { const f = t.profile || {}, n = (t.notes || []).length; return `<div class="card" style="margin-top:10px"><b>${esc(t.name)}</b>${t.guest ? '' : `（${esc(t.code)}）`}
      ${(f.kids && f.kids.length ? f.kids : [{ name: f.kidName || t.kid, gender: f.kidGender, age: f.kidAge }]).map((k, i, all) => `<div>小旅人${all.length > 1 ? ' ' + (i + 1) : ''}：${esc(k.name)}${k.gender ? `・${esc(k.gender)}` : ''}${k.age ? `・${esc(k.age)} 歲` : ''}</div>`).join('')}
      <div>嚮導：${f.guideTitle ? `${esc(f.guideTitle)}・${esc(f.guideGender)}・${esc(f.guideAge)}` : '<span class="hint">還沒創角</span>'}</div>
      <div class="hint">章數 ${t.stamps}・出門 ${t.outings} 次・最後上線 ${day(t.last)}</div>
      <div>${t.stampList.map(s => `<span class="chip ${t.paper.includes(String(s.id)) ? 'on' : ''}" data-team="${esc(t.code)}" data-stamp="${esc(s.id)}">${esc(s.name || s.id)}</span>`).join('') || '<span class="hint">還沒有章</span>'}</div>
      ${t.guest ? '' : `<div class="hint">密語卡：剩 ${t.cardsLeft || 0} 組可用・已用 ${t.cardsUsed || 0} 組</div>`}
      <div class="row"><button class="btn mini" data-notes="${esc(t.code)}" ${n ? '' : 'disabled'}>看筆記（${n}）</button>${t.guest ? '' : `<button class="btn soft mini" data-card="${esc(t.code)}">產生 5 組密語卡</button><button class="btn ghost mini" data-reset="${esc(t.code)}">重設密碼</button>`}</div></div>`; }).join('') || '<p>還沒有旅隊。</p>'}`;
  } else if (tab === 'fac') {
    body = facBody();
  } else if (tab === 'posts') {
    body = data.posts.map(p => `<div class="card" style="margin-top:10px;${p.hidden ? 'opacity:.5' : ''}"><b>${esc(p.team)}</b>${p.staff || p.kind === 'note' ? ' <span class="badge">公告</span>' : ''} <span class="hint">${esc(p.place)}・${day(p.at)}</span><p>${esc(p.text)}</p>
      ${p.reply ? `<p class="hint">已回覆：${esc(p.reply)}</p>` : ''}<div class="row"><button class="btn soft mini" data-reply="${esc(p.id)}">回覆</button><button class="btn soft mini" data-hide="${esc(p.id)}" data-v="${p.hidden ? 0 : 1}">${p.hidden ? '取消隱藏' : '隱藏'}</button></div></div>`).join('') || '<p>還沒有動態。</p>';
  } else {
    body = `<form id="nf" class="card" style="margin-top:10px"><label for="nn">署名</label><input id="nn" value="社工" maxlength="12"><label for="nt">公告內容</label><textarea id="nt" maxlength="200" placeholder="例如：這週六下午兩點在竹東台泥公園集合，記得帶水壺！"></textarea>
      <p class="hint">家長下次打開遊戲、回到風之家時，會跳出這則公告；之後也會留在「風車村」的動態裡。要收回可以到「動態」分頁按隱藏。</p><button class="btn" style="margin-top:6px">發出公告</button></form>`;
  }
  m.innerHTML = `${head('<button class="btn soft mini" id="rf">重新整理</button>')}
  ${data.demo ? '<p class="hint" style="margin:6px 0 0">試玩版：顯示的是這支手機裡的示範資料。</p>' : ''}
  <div class="seg" style="margin-top:12px">${tabs.map(([k, t]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>${body}<div id="dlg"></div>`;
  bind();
}
function ask(title, ph, cb) {
  const d = $id('dlg');
  d.innerHTML = `<div class="overlay"><form class="card" id="af"><h3>${esc(title)}</h3><input id="av" placeholder="${esc(ph)}" style="margin-top:10px"><div class="row" style="margin-top:12px"><button class="btn">確定</button><button type="button" class="btn soft" id="ac">取消</button></div></form></div>`;
  $id('ac').onclick = () => d.innerHTML = '';
  $id('af').onsubmit = async e => { e.preventDefault(); const v = $id('av').value.trim(); d.innerHTML = ''; try { await cb(v); await load(); } catch (err) { alertBox(err.message); } };
}
function notesBox(code) {
  const t = data.teams.find(x => String(x.code) === String(code)); if (!t) return;
  const d = $id('dlg');
  d.innerHTML = `<div class="overlay"><div class="card"><h3>${esc(t.name)} 的筆記</h3>
    ${(t.notes || []).map(n => `<div style="border-top:1px solid var(--line);padding:8px 0"><div class="hint">${day(n.at)}・${esc(n.where)}${n.what ? '・' + esc(n.what) : ''}</div><div>${esc(n.text)}</div></div>`).join('') || '<p class="hint">還沒有筆記。</p>'}
    <button class="btn" id="ok" style="margin-top:8px">關閉</button></div></div>`;
  $id('ok').onclick = () => d.innerHTML = '';
}
function cardBox(code, r) {
  const d = $id('dlg');
  d.innerHTML = `<div class="overlay"><div class="card"><h3>${esc(r.team)} 的密語卡</h3><p class="hint">每組 6 位數可以在任何一個據點解鎖一次。抄在紙本護照上，或截圖傳給家長。</p><div style="font-size:26px;font-weight:700;letter-spacing:.12em;line-height:1.8">${r.codes.map(esc).join('<br>')}</div><p class="hint">（${esc(code)}，目前共 ${r.codes.length} 組未使用）</p><button class="btn" id="ok">好</button></div></div>`;
  $id('ok').onclick = () => { d.innerHTML = ''; load(); };
}
function alertBox(t) { const d = $id('dlg'); if (!d) return; d.innerHTML = `<div class="overlay"><div class="card"><p>${esc(t)}</p><button class="btn" id="ok">好</button></div></div>`; $id('ok').onclick = () => d.innerHTML = ''; }
const act = (fn) => async () => { try { await fn(); await load(); } catch (e) { alertBox(e.message); } };
function bind() {
  const $$ = s => m.querySelectorAll(s);
  bindExit();
  $id('rf').onclick = act(async () => {});
  $$('[data-tab]').forEach(b => b.onclick = async () => { tab = b.dataset.tab; if (tab === 'fac' && !fac) { draw(); await loadFac(); } draw(); });
  bindFac($$);
  $$('[data-new]').forEach(b => b.onclick = act(() => call('adminNewCode', { locationId: b.dataset.new })));
  $$('[data-rot]').forEach(b => b.onclick = act(() => call('adminNewCode', { locationId: b.dataset.rot, rotate: b.dataset.v === '1' })));
  $$('[data-stamp]').forEach(b => b.onclick = act(() => call('adminPaper', { teamCode: b.dataset.team, stampId: b.dataset.stamp, on: !b.classList.contains('on') })));
  $$('[data-notes]').forEach(b => b.onclick = () => notesBox(b.dataset.notes));
  $$('[data-reset]').forEach(b => b.onclick = () => ask('幫 ' + b.dataset.reset + ' 設新的 4 位數密碼', '例如 1234', v => call('adminResetPin', { teamCode: b.dataset.reset, newPin: v })));
  $$('[data-card]').forEach(b => b.onclick = async () => { try { const r = await call('adminCodeCard', { teamCode: b.dataset.card, count: 5 }); cardBox(b.dataset.card, r); } catch (e) { alertBox(e.message); } });
  $$('[data-reply]').forEach(b => b.onclick = () => ask('回覆這則動態', '例如：好棒！下次也分享喔', v => call('adminReply', { postId: b.dataset.reply, reply: v })));
  $$('[data-hide]').forEach(b => b.onclick = act(() => call('adminReply', { postId: b.dataset.hide, hidden: b.dataset.v === '1' })));
  const nf = $id('nf'); if (nf) nf.onsubmit = e => { e.preventDefault(); act(async () => { await call('adminPost', { name: $id('nn').value, text: $id('nt').value }); tab = 'posts'; })(); };
  const csv = $id('csv'); if (csv) csv.onclick = downloadCSV;
}

/* ---------- 設施回報（v0.8.4） ----------
   家長在據點頁回報廁所、停車等。社工確認後才顯示給大家；可以先改內容。不採用的回報留在試算表，但不會顯示。 */
const FAC = () => (window.CONTENT && CONTENT.FACILITY) || [];
function facCard(r) {
  const st = r.no ? '<span class="badge" style="background:#999;color:#fff">不採用</span>' : r.ok ? '<span class="badge" style="background:#86A367;color:#fff">已顯示給家長</span>' : '<span class="badge">待確認</span>';
  return `<div class="card fac-card" data-row="${esc(r.row)}" style="margin-top:10px;${r.no ? 'opacity:.55' : ''}"><b>${esc(r.place)}</b> ${st}<div class="hint">${esc(r.team)}・${day(r.at)}</div>
    ${FAC().map(([k, name, opts]) => `<div class="fac-q"><span>${name}</span><div class="fac-opts">${opts.map(v => `<button type="button" data-fk="${k}" data-v="${esc(v)}" class="${r.items[k] === v ? 'on' : ''}">${esc(v)}</button>`).join('')}</div></div>`).join('')}
    <input class="fac-note" maxlength="60" value="${esc(r.note)}" placeholder="補充（例如：廁所在二樓）">
    <div class="row" style="margin-top:8px">${r.ok && !r.no ? '<button class="btn mini" data-fs="save">修改後儲存</button><button class="btn soft mini" data-fs="unok">先不顯示</button>' : '<button class="btn mini" data-fs="ok">確認，顯示給家長</button>'}${r.no ? '<button class="btn soft mini" data-fs="back">改回待確認</button>' : '<button class="btn ghost mini" data-fs="no">不採用</button>'}</div></div>`;
}
function facBody() {
  if (!fac) return '<p class="hint" style="margin-top:10px">讀取中…</p>';
  if (fac.err) return `<p class="err" style="margin-top:10px">${esc(fac.err)}</p><p class="hint">如果寫「未知的動作」，請到 Apps Script 貼上新版 Code.gs，執行一次 setup，再部署新版本。</p>`;
  const wait = fac.filter(r => !r.ok && !r.no), shown = fac.filter(r => r.ok && !r.no), no = fac.filter(r => r.no);
  return `<p class="hint">家長去過據點後回報的資訊。點選項可以修改，按「確認」後才會出現在那個據點的「家長須知」。同一個據點有好幾筆確認的，以最新的為準。</p>
    <h3 style="margin-top:12px">待確認（${wait.length}）</h3>${wait.map(facCard).join('') || '<p class="hint">目前沒有新的回報。</p>'}
    ${shown.length ? `<h3 style="margin-top:16px">已顯示給家長（${shown.length}）</h3>${shown.map(facCard).join('')}` : ''}
    ${no.length ? `<details style="margin-top:16px"><summary>不採用（${no.length}）</summary>${no.map(facCard).join('')}</details>` : ''}`;
}
function bindFac($$) {
  $$('.fac-card [data-fk]').forEach(b => b.onclick = () => { const on = b.classList.contains('on'); b.parentNode.querySelectorAll('button').forEach(x => x.classList.remove('on')); if (!on) b.classList.add('on'); });
  $$('.fac-card [data-fs]').forEach(b => b.onclick = async () => {
    const card = b.closest('.fac-card'), row = card.dataset.row, items = {};
    card.querySelectorAll('[data-fk].on').forEach(x => { items[x.dataset.fk] = x.dataset.v; });
    const note = card.querySelector('.fac-note').value.trim(), k = b.dataset.fs;
    const d = { row: /^[0-9]+$/.test(row) ? Number(row) : row };
    if (k === 'ok' || k === 'save') Object.assign(d, { items, note, ok: true, no: false });
    if (k === 'unok' || k === 'back') Object.assign(d, { ok: false, no: false });
    if (k === 'no') Object.assign(d, { ok: false, no: true });
    b.disabled = true;
    try { await call('adminFacSet', d); await loadFac(); draw(); } catch (e) { alertBox(e.message); b.disabled = false; }
  });
}

/* 創角統計與 CSV 下載 */
function profileStats(teams) {
  const done = teams.filter(t => t.profile && t.profile.guideTitle);
  if (!done.length) return '<div class="card"><b>家庭組成統計</b><p class="hint">還沒有旅隊完成創角。</p></div>';
  const count = key => { const o = {}; done.forEach(t => { const v = String(t.profile[key] || '未填'); o[v] = (o[v] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ${n}`).join('、'); };
  const allKids = done.flatMap(t => t.profile.kids && t.profile.kids.length ? t.profile.kids : [{ gender: t.profile.kidGender, age: t.profile.kidAge }]);
  const ages = allKids.map(k => Number(k.age)).filter(n => n > 0);
  const kidG = (() => { const o = {}; allKids.forEach(k => { const v = String(k.gender || '未填'); o[v] = (o[v] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} ${n}`).join('、'); })();
  const avg = ages.length ? (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1) : '－';
  return `<div class="card"><b>家庭組成統計</b>（${done.length} / ${teams.length} 隊已創角）
    <p>嚮導稱謂：${count('guideTitle')}</p><p>嚮導性別：${count('guideGender')}</p><p>嚮導年齡：${count('guideAge')}</p>
    <p>小旅人人數：共 ${allKids.length} 位（${done.filter(t => (t.profile.kids || []).length > 1).length} 隊是兄弟姊妹一起玩）</p><p>小旅人性別：${kidG}</p><p>小旅人年齡：平均 ${avg} 歲（${ages.length ? Math.min(...ages) + '–' + Math.max(...ages) : '－'} 歲）</p>
    <button class="btn soft mini" id="csv">下載旅隊資料（CSV，可用 Excel 開）</button></div>`;
}
function downloadCSV() {
  const head = ['旅隊代碼', '旅隊名稱', '小旅人人數', '小旅人', '小旅人性別', '小旅人年齡', '嚮導稱謂', '嚮導性別', '嚮導年齡', '章數', '出門次數'];
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rowsOut = data.teams.map(t => { const f = t.profile || {}; return [t.code, t.name, (f.kids || []).length || 1, f.kidName || t.kid, f.kidGender, f.kidAge, f.guideTitle, f.guideGender, f.guideAge, t.stamps, t.outings].map(q).join(','); });
  const blob = new Blob(['﻿' + [head.map(q).join(',')].concat(rowsOut).join('\r\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '心之風旅_旅隊資料.csv'; a.click();
}

function open(el, exitFn) {
  m = el; onExit = exitFn || null; tab = 'codes';
  try { pin = sessionStorage.getItem('xfl.admin') || ''; } catch (e) { pin = ''; }
  pin ? load().catch(e => { pin = ''; login(e.message); }) : login();
}
return { open, notesOf };
})();

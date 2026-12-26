/* 心之風旅：資料存取
   - 試玩模式（config.js 的 API_URL 留空）：所有資料存在這支手機裡。
   - 正式模式（填入 Apps Script 網址）：登入、密語、打卡、動態都走 Google 試算表。 */
window.API = (() => {
  const URL = (window.CONFIG && CONFIG.API_URL) || '';
  const mode = URL ? 'remote' : 'local';

  const ls = {
    get(k, d) { try { const v = localStorage.getItem('xfl.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('xfl.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem('xfl.' + k); } catch (e) {} }
  };

  async function hash(t) {
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('xfl:' + t));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) { return 'p' + t; }
  }

  /* 連不上網路（不是後台說錯）時丟出 net:true，讓下面決定要不要先排隊 */
  async function remote(action, data, opt = {}) {
    let j;
    try {
      opt.timeout = opt.timeout || 25000; /* v1.2.8 關過螢幕，連線有時不會有回應：最多等 25 秒，按鈕才不會一直停在「建立中…」 */
      const ctl = opt.timeout && typeof AbortController !== 'undefined' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), opt.timeout);
      const r = await fetch(URL, { method: 'POST', body: JSON.stringify(Object.assign({ action, token: opt.token !== undefined ? opt.token : (ls.get('session', {}) || {}).token }, data)), signal: ctl ? ctl.signal : undefined });
      clearTimeout(t);
      j = await r.json();
    } catch (e) { throw Object.assign(new Error('現在連不上網路，等一下再試試。'), { net: true }); }
    if (j.error && /重新登入/.test(j.error) && !opt.quiet) { ls.del('session'); /* v1.2.8 進度留在手機，重新登入後接回去 */ setTimeout(() => location.reload(), 1500); }
    if (j.error) throw new Error(j.error);
    return j;
  }

  /* ---------- v1.2.0 離線排隊：沒網路時，解鎖紀錄、打卡、家長回報、進度、錄音先存在手機，有網路自動補傳 ---------- */
  const QUEUE = ['save', 'unlockGps', 'unlockOffline', 'checkin', 'facReport', 'sticker', 'uploadAudio'];
  const outbox = () => ls.get('outbox', []) || [];
  const listeners = [];
  const changed = () => { const n = outbox().length; listeners.forEach(f => { try { f(n); } catch (e) {} }); };
  function enqueue(action, data) {
    const token = (ls.get('session', {}) || {}).token;
    let q = outbox();
    if (action === 'save') q = q.filter(x => !(x.a === 'save' && x.token === token)); /* 進度只要留最新的一份 */
    q.push({ a: action, d: data, token, at: Date.now() });
    if (!ls.set('outbox', q)) { q = q.filter(x => x.a !== 'uploadAudio'); if (action !== 'uploadAudio') ls.set('outbox', q); } /* 手機空間不夠時先放棄錄音備份（錄音本身還在手機裡） */
    changed(); later(20000);
    return { ok: true, queued: true };
  }
  let flushing = false, retryT = 0;
  function later(ms) { clearTimeout(retryT); retryT = setTimeout(flush, ms); }
  async function flush() {
    if (flushing || mode !== 'remote' || !outbox().length) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return later(30000);
    flushing = true;
    try {
      while (outbox().length) {
        const x = outbox()[0];
        try { await remote(x.a, x.d, { token: x.token, quiet: true, timeout: 20000 }); }
        catch (e) { if (e.net) { later(30000); break; } } /* 後台說不行（例如登入過期）就丟掉這筆，避免卡住後面的 */
        const q = outbox(); if (q[0] && q[0].at === x.at && q[0].a === x.a) { q.shift(); ls.set('outbox', q); }
        changed();
      }
    } finally { flushing = false; }
  }
  if (typeof window !== 'undefined') { window.addEventListener('online', () => flush()); setTimeout(flush, 3000); }
  /* ---------- v1.2.0 離線密語：手機只存後台給的「加鹽雜湊」，沒有密語本身 ---------- */
  async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async function refreshKeys() {
    const tok = (ls.get('session', {}) || {}).token;
    if (mode !== 'remote' || !tok || tok === 'guest' || (api.isGuest && api.isGuest()) || navigator.onLine === false) return;
    try { const k = await remote('offlineKeys', {}, { quiet: true, timeout: 15000 }); if (k && k.salt) ls.set('okeys', Object.assign(k, { token: tok })); } catch (e) {} /* 後台還沒更新也沒關係，只是離線不能用密語 */
  }
  async function unlockOffline(d) {
    const k = ls.get('okeys', null), tok = (ls.get('session', {}) || {}).token;
    if (!k || !k.salt || k.token !== tok) throw Object.assign(new Error('這支手機還沒存好離線密語，請用上面的定位解鎖，或等有訊號再輸入。'), { net: true });
    const code = String(d.code).trim();
    const hc = await sha(k.salt + '|card|' + code), hl = await sha(k.salt + '|loc|' + d.locationId + '|' + code);
    let h = null;
    if ((k.cards || []).includes(hc)) { h = hc; k.cards = k.cards.filter(x => x !== hc); ls.set('okeys', k); } /* 密語卡用過就從手機清單拿掉 */
    else if ((k.loc || {})[d.locationId] === hl) h = hl;
    if (!h) throw new Error('密語不對喔，再看一次現場的牌子。');
    enqueue('unlockOffline', { locationId: d.locationId, h, at: Date.now() });
    return { ok: true, offline: true };
  }
  if (typeof window !== 'undefined') { window.addEventListener('online', () => setTimeout(refreshKeys, 2000)); setTimeout(refreshKeys, 5000); }


  /* ---------- 試玩模式：用手機本機模擬後台 ---------- */
  const demoFeed = () => [
    { id: 'd1', team: '向日葵隊', kind: 'site', place: '竹東台泥公園', zone: 'fire', mood: 'happy', text: '溜滑梯排隊數到10，弟弟忍住沒有插隊！', at: Date.now() - 3600e3 * 5, stickers: { cheer: 2, wow: 1, been: 3 }, demo: true },
    { id: 'd2', team: '彩虹橋隊', kind: 'foot', place: '附近走走', zone: 'moss', mood: 'calm', text: '路口的小黑狗尾巴一直搖，我們猜牠很開心。', at: Date.now() - 3600e3 * 26, stickers: { cheer: 1, wow: 0, been: 0 }, demo: true },
    { id: 'd3', team: '社工 小雯', kind: 'note', place: '公告', zone: '', mood: '', text: '歡迎大家加入心之風旅！照片要經過社工看過才會貼出來喔。', at: Date.now() - 3600e3 * 48, stickers: { cheer: 4, wow: 0, been: 0 }, demo: true, staff: true }
  ];

  /* 隊名就是帳號：比對時忽略空白和大小寫 */
  const normName = n => String(n || '').replace(/\s+/g, '').toLowerCase();
  const local = {
    async register(d) {
      const acc = ls.get('accounts', {});
      if (Object.values(acc).some(a => normName(a.name) === normName(d.teamName))) throw new Error('這個隊名已經有人用了，換一個吧。');
      let code;
      do { code = 'FENG' + Math.floor(1000 + Math.random() * 9000); } while (acc[code]);
      acc[code] = { name: d.teamName, kid: d.kidName || '', pin: await hash(d.pin), progress: null, avatar: null };
      ls.set('accounts', acc);
      return { teamCode: code, token: code, team: { code, name: d.teamName, kid: d.kidName || '' } };
    },
    async login(d) {
      const acc = ls.get('accounts', {});
      const code = Object.keys(acc).find(k => normName(acc[k].name) === normName(d.teamName)) || (d.teamCode || '').toUpperCase().trim();
      const a = acc[code];
      if (!a || a.pin !== await hash(d.pin)) throw new Error('旅隊名稱或密碼不對，再試一次。');
      return { token: code, team: { code, name: a.name, kid: a.kid }, avatar: a.avatar, progress: a.progress };
    },
    async save(d) {
      const acc = ls.get('accounts', {}), code = ls.get('session', {}).token, a = acc[code];
      if (a) { a.progress = d.progress; a.avatar = d.avatar; ls.set('accounts', acc); }
      return { ok: true };
    },
    async unlock(d) {
      const loc = CONTENT.LOCATIONS.find(l => l.id === d.locationId);
      const over = (ls.get('demoCodes', {}) || {})[d.locationId] || {};
      if (loc && String(d.code).trim() === String(over.code || loc.demoCode)) { if (over.code || over.rotate) { const all = ls.get('demoCodes', {}); const o = all[d.locationId] = all[d.locationId] || {}; o.used = (o.used || 0) + 1; if (o.rotate) { o.code = String(Math.floor(1000 + Math.random() * 9000)); o.at = Date.now(); } ls.set('demoCodes', all); } return { ok: true }; }
      throw new Error('密語不對喔，再看一次現場的牌子。');
    },
    async unlockGps() { return { ok: true }; },
    async checkin(d) {
      const feed = ls.get('feed', null) || demoFeed();
      const s = ls.get('session', {});
      feed.unshift({ id: 'p' + Date.now(), team: s.teamName || '我們', kind: d.kind, place: d.place, zone: d.zone, mood: d.mood, text: d.text, at: Date.now(), stickers: { cheer: 0, wow: 0, been: 0 }, mine: true });
      ls.set('feed', feed.slice(0, 60));
      return { ok: true };
    },
    async feed() {
      const feed = ls.get('feed', null) || demoFeed();
      const acc = ls.get('accounts', {});
      let stamps = 0;
      Object.values(acc).forEach(a => { stamps += ((a.progress && a.progress.stamps) || []).length; });
      return { posts: feed.filter(p => !p.hidden), village: stamps + 23, villageDemo: true, visits: {} };
    },
    async sticker(d) {
      const feed = ls.get('feed', null) || demoFeed();
      const p = feed.find(x => x.id === d.postId);
      const mine = ls.get('mystickers', {});
      const key = d.postId + ':' + d.sticker;
      if (p && !mine[key]) { p.stickers[d.sticker] = (p.stickers[d.sticker] || 0) + 1; mine[key] = 1; ls.set('mystickers', mine); ls.set('feed', feed); }
      return { ok: true };
    },
    /* 家長須知：試玩模式沒有社工確認，自己的回報只存在這支手機 */
    async facReport(d) { const all = ls.get('facReports', {}); all[d.locationId] = Object.assign({ at: Date.now() }, d.items, { note: d.note || '' }); ls.set('facReports', all); return { ok: true }; },
    async facInfo() { return { info: {} }; },
    async content() { return {}; },
    async uploadAudio() { return { ok: true, local: true }; },
    async getAudio() { throw new Error('試玩模式沒有雲端備份'); }
  };

  async function call(action, data = {}) {
    /* 試玩隊（長按標題進來的）就算在正式版也只用手機本機，不碰後台、不會用到這支手機上其他家庭的登入 */
    if (mode === 'remote' && !(GUEST_LOCAL.includes(action) && api.isGuest && api.isGuest())) {
      if (action === 'unlock') {
        if (navigator.onLine === false) return unlockOffline(data);
        try { const r = await remote(action, data, { timeout: 15000 }); setTimeout(refreshKeys, 1000); return r; }
        catch (e) { if (e.net) return unlockOffline(data); throw e; }
      }
      if (!QUEUE.includes(action)) { const r = await remote(action, data); if (action === 'login' || action === 'register') setTimeout(refreshKeys, 1500); return r; }
      /* 前面還有沒傳出去的，就排在後面，順序才不會亂（例如舊進度蓋掉新進度） */
      if (outbox().length || (typeof navigator !== 'undefined' && navigator.onLine === false)) { const r = enqueue(action, data); flush(); return r; }
      try { return await remote(action, data, { timeout: 15000 }); }
      catch (e) { if (e.net) return enqueue(action, data); throw e; }
    }
    await new Promise(r => setTimeout(r, 250));
    return local[action](data);
  }

  const GUEST_LOCAL = ['save', 'unlock', 'unlockGps', 'checkin', 'feed', 'sticker', 'facReport', 'facInfo', 'uploadAudio', 'getAudio'];
  const api = { call, mode, ls, hash, isGuest: null, pending: () => outbox().length, onPending: f => listeners.push(f), flush };
  return api;
})();

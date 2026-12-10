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

  async function remote(action, data) {
    const r = await fetch(URL, { method: 'POST', body: JSON.stringify(Object.assign({ action, token: (ls.get('session', {}) || {}).token }, data)) });
    const j = await r.json();
    if (j.error && /重新登入/.test(j.error)) { ls.del('session'); ls.del('state'); setTimeout(() => location.reload(), 1500); }
    if (j.error) throw new Error(j.error);
    return j;
  }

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
    if (mode === 'remote' && !(GUEST_LOCAL.includes(action) && api.isGuest && api.isGuest())) return remote(action, data);
    await new Promise(r => setTimeout(r, 250));
    return local[action](data);
  }

  const GUEST_LOCAL = ['save', 'unlock', 'unlockGps', 'checkin', 'feed', 'sticker', 'facReport', 'facInfo', 'uploadAudio', 'getAudio'];
  const api = { call, mode, ls, hash, isGuest: null };
  return api;
})();

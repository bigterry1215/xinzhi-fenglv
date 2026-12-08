/**
 * 心之風旅 後台（Google Apps Script）
 * ------------------------------------------------------------
 * 貼到試算表的「擴充功能 → Apps Script」，取代原本的 Code.gs。
 * 第一次使用：在上方選單選 setup 函式，按「執行」，會自動建立所有分頁。
 * 部署：部署 → 新增部署作業 → 類型「網頁應用程式」
 *       執行身分：我；誰可以存取：所有人。複製網址貼到前端 js/config.js 的 API_URL。
 * 改了程式後要「管理部署作業 → 編輯 → 版本選新版本」，網址不變。
 */

const SHEETS = {
  teams:     ['旅隊',   ['旅隊代碼', '隊名', '小旅人', '密碼雜湊', '問題1', '答案1雜湊', '問題2', '答案2雜湊', '登入金鑰', '角色', '進度', '章數', '出門次數', '已貼貼紙', '建立時間', '最後上線']],
  locations: ['據點',   ['編號', '關卡', '開放', '名稱', '區域', '鄉鎮', '經度', '緯度', '地址', '費用', '開放時間', '備註', '任務1', '任務1引導', '任務2', '任務2引導', '任務3', '任務3引導']],
  codes:     ['密語',   ['據點編號', '目前密語', '一次一碼', '更新時間', '已使用次數']],
  cards:     ['社區卡', ['編號', '區域', '快速卡', '標題', '嚮導引導語']],
  creatures: ['心風獸', ['代號', '名稱', '區域', '真正心情', '待機圖', '平靜圖', '出場台詞', '猜對台詞', '猜錯台詞', '平靜台詞', '晚安台詞']],
  checkins:  ['打卡',   ['編號', '時間', '旅隊代碼', '隊名', '類型', '地點', '據點編號', '區域', '心情', '一句話', '社工回覆', '隱藏', '貼紙']],
  stickers:  ['貼紙',   ['時間', '旅隊代碼', '動態編號', '貼紙']],
  unlocks:   ['解鎖',   ['時間', '旅隊代碼', '據點編號', '結果']],
  cards2:    ['密語卡', ['旅隊代碼', '密語', '已使用', '使用時間', '使用據點']],
  audio:     ['錄音',   ['時間', '旅隊代碼', '錄音編號', '檔案ID']],
  settings:  ['設定',   ['項目', '值', '說明']]
};
const ZONE_NAMES = { mist: '迷霧之丘', fire: '火光谷', moss: '苔石原', vine: '藤結林', cross: '岔路門' };
const ZONE_IDS = Object.keys(ZONE_NAMES).reduce((o, k) => (o[ZONE_NAMES[k]] = k, o), {});

/* ================= 進入點 ================= */
function doGet() {
  return out({ ok: true, name: '心之風旅後台', time: new Date().toISOString() });
}
function doPost(e) {
  let req = {};
  try { req = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out({ error: '資料格式錯誤' }); }
  /* 忘了執行 setup 也沒關係：第一次有人連線時自動建立分頁 */
  if (!sh('teams')) { const lock = LockService.getScriptLock(); lock.waitLock(20000); try { if (!sh('teams')) setup(); } finally { lock.releaseLock(); } }
  const fn = ACTIONS[req.action];
  if (!fn) return out({ error: '未知的動作' });
  try { return out(fn(req)); } catch (err) { return out({ error: String(err.message || err) }); }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ================= 共用工具 ================= */
function sh(key) { return SpreadsheetApp.getActive().getSheetByName(SHEETS[key][0]); }
function rows(key) {
  const s = sh(key), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, SHEETS[key][1].length).getValues();
}
function setting(k, d) {
  const r = rows('settings').find(x => x[0] === k);
  return r && r[1] !== '' ? r[1] : d;
}
function hash(t) {
  const salt = setting('SALT', 'xfl');
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + String(t).trim())
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function now() { return new Date(); }
function newCode() { return String(Math.floor(1000 + Math.random() * 9000)); }
/* 隊名就是帳號：比對時忽略空白和大小寫 */
function normName(n) { return String(n || '').replace(/\s+/g, '').toLowerCase(); }
function findTeamByName(name) {
  const s = sh('teams'), data = rows('teams'), n = normName(name);
  if (!n) return null;
  for (let i = 0; i < data.length; i++) if (data[i][0] && normName(data[i][1]) === n) return { row: i + 2, v: data[i], s };
  return null;
}
function findTeamRow(code) {
  const s = sh('teams'), data = rows('teams'), c = String(code || '').toUpperCase().trim();
  for (let i = 0; i < data.length; i++) if (data[i][0] === c) return { row: i + 2, v: data[i], s };
  return null;
}
function auth(req) {
  if (!req.token) throw new Error('請重新登入');
  const data = rows('teams');
  for (let i = 0; i < data.length; i++) if (data[i][8] && data[i][8] === req.token) {
    sh('teams').getRange(i + 2, 16).setValue(now());
    return { row: i + 2, v: data[i], s: sh('teams') };
  }
  throw new Error('登入過期，請重新登入');
}
function admin(req) {
  if (String(req.adminPin || '') !== String(setting('ADMIN_PIN', ''))) throw new Error('管理密碼不對');
}
function tooMany(key) {
  const c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
  return n >= 5;
}
function fail(key) {
  const c = CacheService.getScriptCache(), n = Number(c.get(key) || 0) + 1;
  c.put(key, String(n), 600); /* 10 分鐘 */
  return 5 - n;
}

/* ================= 給家長 App 的動作 ================= */
const ACTIONS = {

  /* 遊戲內容：據點、任務卡、心風獸都從試算表讀 */
  content() {
    const LOCATIONS = rows('locations').filter(r => r[0]).map(r => ({
      id: String(r[0]), stage: Number(r[1]) || 0, active: r[2] === true || String(r[2]).toUpperCase() === 'TRUE',
      name: r[3], zone: ZONE_IDS[r[4]] || r[4], town: r[5], lon: Number(r[6]), lat: Number(r[7]),
      address: r[8], fee: r[9], hours: r[10], note: r[11],
      tasks: [[12, 13], [14, 15], [16, 17]].filter(([a]) => r[a]).map(([a, b]) => ({ title: r[a], guide: r[b] }))
    }));
    const COMMUNITY_CARDS = rows('cards').filter(r => r[0]).map(r => ({ id: String(r[0]), zone: ZONE_IDS[r[1]] || r[1], quick: r[2] === true || String(r[2]).toUpperCase() === 'TRUE', title: r[3], guide: r[4] }));
    const CREATURES = {};
    rows('creatures').filter(r => r[0]).forEach(r => {
      CREATURES[r[0]] = { name: r[1], zone: ZONE_IDS[r[2]] || r[2], mood: r[3], idle: r[4], calm: r[5], appear: r[6], right: r[7], wrong: r[8], calmed: r[9], night: r[10] };
    });
    return { LOCATIONS, COMMUNITY_CARDS, CREATURES };
  },

  register(req) {
    if (!/^\d{4}$/.test(String(req.pin))) throw new Error('密碼要是 4 個數字');
    if (!req.teamName) throw new Error('請幫旅隊取個名字');
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      if (findTeamByName(req.teamName)) throw new Error('這個隊名已經有人用了，換一個吧');
      const used = rows('teams').map(r => r[0]);
      let code; do { code = 'FENG' + Math.floor(1000 + Math.random() * 9000); } while (used.indexOf(code) >= 0);
      const token = Utilities.getUuid();
      sh('teams').appendRow([code, String(req.teamName).slice(0, 12), String(req.kidName || '').slice(0, 10), hash(req.pin), '', '', '', '', token, /* 原本的安全問題欄位留空：忘記密碼改由社工在後台重設 */ '', '', 0, 0, '[]', now(), now()]);
      return { teamCode: code, token, team: { code, name: req.teamName, kid: req.kidName || '' } };
    } finally { lock.releaseLock(); }
  },

  login(req) {
    /* 用旅隊名稱登入（舊版用旅隊代碼也還能登入） */
    const key = 'login:' + (req.teamName ? normName(req.teamName) : String(req.teamCode).toUpperCase());
    if (tooMany(key)) throw new Error('錯太多次了，請 10 分鐘後再試');
    const t = req.teamName ? findTeamByName(req.teamName) : findTeamRow(req.teamCode);
    if (!t || t.v[3] !== hash(req.pin)) { fail(key); throw new Error('旅隊名稱或密碼不對，再試一次'); }
    const token = t.v[8] || Utilities.getUuid();
    t.s.getRange(t.row, 9).setValue(token);
    return { token, team: { code: t.v[0], name: t.v[1], kid: t.v[2] }, avatar: parse(t.v[9]), progress: parse(t.v[10]), paper: parse(t.v[13]) || [] };
  },

  /* 存進度：只存章數與出門次數給社工看，任務答案不顯示在後台 */
  save(req) {
    const t = auth(req), p = noMedia(req.progress || {});
    const stamps = (p.stamps || []).length;
    const outings = Object.keys(p.unlocked || {}).length + (p.foot || []).length;
    let pj = JSON.stringify(p);
    if (pj.length > 49000) { /* 試算表一格最多 5 萬字：太長時先拿掉章節暫存 */ delete p.run; delete p.erun; pj = JSON.stringify(p); }
    if (pj.length > 49000) throw new Error('存檔太大，請聯絡社工');
    t.s.getRange(t.row, 10, 1, 4).setValues([[JSON.stringify(noMedia(req.avatar || '')), pj, stamps, outings]]);
    return { ok: true, paper: parse(t.v[13]) || [] };
  },

  /* 現場密語：一次一碼，用鎖避免兩隊同時輸入 */
  unlock(req) {
    const t = auth(req), key = 'unlock:' + t.v[0];
    if (tooMany(key)) throw new Error('錯太多次了，請 10 分鐘後再試');
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const s = sh('codes'), data = rows('codes');
      const i = data.findIndex(r => String(r[0]) === String(req.locationId));
      if (i < 0) throw new Error('這個據點還沒有密語，請問社工');
      const code = String(req.code).trim();
      /* 每戶專用密語卡（6位數）：任何據點都能用一次 */
      const cards = rows('cards2');
      const ci = cards.findIndex(r => r[0] === t.v[0] && String(r[1]) === code && !(r[2] === true || String(r[2]).toUpperCase() === 'TRUE'));
      if (ci >= 0) {
        sh('cards2').getRange(ci + 2, 3, 1, 3).setValues([[true, now(), req.locationId]]);
        sh('unlocks').appendRow([now(), t.v[0], req.locationId, '成功']);
        return { ok: true, via: 'card' };
      }
      const ok = String(data[i][1]).trim() === code;
      sh('unlocks').appendRow([now(), t.v[0], req.locationId, ok ? '成功' : '失敗']);
      if (!ok) { const left = fail(key); throw new Error('密語不對喔（還可以試 ' + Math.max(0, left) + ' 次）'); }
      const rotate = data[i][2] === true || String(data[i][2]).toUpperCase() === 'TRUE';
      s.getRange(i + 2, 2, 1, 4).setValues([[rotate ? newCode() : data[i][1], data[i][2], now(), Number(data[i][4] || 0) + 1]]);
      return { ok: true };
    } finally { lock.releaseLock(); }
  },

  /* 錄音備份：存在雲端硬碟的私人資料夾，只有這個家庭登入後能取回；管理頁不提供播放 */
  uploadAudio(req) {
    const t = auth(req);
    if (!req.key || !req.b64) throw new Error('沒有錄音資料');
    if (String(req.b64).length > 1500000) throw new Error('錄音太長了');
    let fid = setting('AUDIO_FOLDER', '');
    let folder;
    try { folder = fid ? DriveApp.getFolderById(fid) : null; } catch (e) { folder = null; }
    if (!folder) {
      folder = DriveApp.createFolder('心之風旅_錄音（請勿分享）');
      const st = rows('settings'), si = st.findIndex(r => r[0] === 'AUDIO_FOLDER');
      if (si >= 0) sh('settings').getRange(si + 2, 2).setValue(folder.getId()); else sh('settings').appendRow(['AUDIO_FOLDER', folder.getId(), '錄音資料夾，請勿分享']);
    }
    const blob = Utilities.newBlob(Utilities.base64Decode(req.b64), req.mime || 'audio/webm', t.v[0] + '_' + String(req.key).replace(/[^\w:.-]/g, '') );
    const f = folder.createFile(blob);
    sh('audio').appendRow([now(), t.v[0], String(req.key), f.getId()]);
    return { ok: true };
  },
  getAudio(req) {
    const t = auth(req);
    const r = rows('audio').filter(x => x[1] === t.v[0] && x[2] === String(req.key)).pop();
    if (!r) throw new Error('找不到這段錄音');
    const b = DriveApp.getFileById(r[3]).getBlob();
    return { mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
  },

  checkin(req) {
    const t = auth(req);
    const id = 'p' + Date.now() + Math.floor(Math.random() * 100);
    sh('checkins').appendRow([id, now(), t.v[0], t.v[1], req.kind || '', String(req.place || '').slice(0, 40), req.locationId || '', ZONE_NAMES[req.zone] || req.zone || '', req.mood || '', String(req.text || '').slice(0, 80), '', false, '{}']);
    return { ok: true, id };
  },

  feed(req) {
    auth(req);
    const zoneId = z => ZONE_IDS[z] || z;
    const posts = rows('checkins').filter(r => r[0] && !(r[11] === true || String(r[11]).toUpperCase() === 'TRUE'))
      .slice(-60).reverse().map(r => ({ id: String(r[0]), at: new Date(r[1]).getTime(), team: r[3], kind: r[4], place: r[5], zone: zoneId(r[7]), mood: r[8], text: r[9], reply: r[10], stickers: parse(r[12]) || {}, staff: r[4] === 'note' }));
    const village = rows('teams').reduce((a, r) => a + (Number(r[11]) || 0), 0);
    const visits = {}, seen = {};
    rows('unlocks').forEach(r => { if (r[3] === '成功' && !seen[r[1] + r[2]]) { seen[r[1] + r[2]] = 1; visits[r[2]] = (visits[r[2]] || 0) + 1; } });
    return { posts, village, visits };
  },

  sticker(req) {
    const t = auth(req);
    if (['cheer', 'wow', 'been'].indexOf(req.sticker) < 0) throw new Error('沒有這種貼紙');
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      if (rows('stickers').some(r => r[1] === t.v[0] && r[2] === req.postId && r[3] === req.sticker)) return { ok: true };
      sh('stickers').appendRow([now(), t.v[0], req.postId, req.sticker]);
      const data = rows('checkins'), i = data.findIndex(r => String(r[0]) === String(req.postId));
      if (i >= 0) { const s = parse(data[i][12]) || {}; s[req.sticker] = (s[req.sticker] || 0) + 1; sh('checkins').getRange(i + 2, 13).setValue(JSON.stringify(s)); }
      return { ok: true };
    } finally { lock.releaseLock(); }
  },

  /* ================= 社工管理頁的動作（需要管理密碼） ================= */
  adminOverview(req) {
    admin(req);
    const locs = rows('locations');
    const codes = rows('codes').map(r => { const l = locs.find(x => String(x[0]) === String(r[0])) || []; return { id: String(r[0]), name: l[3] || r[0], zone: l[4] || '', active: l[2] === true || String(l[2]).toUpperCase() === 'TRUE', code: String(r[1]), rotate: r[2] === true || String(r[2]).toUpperCase() === 'TRUE', used: r[4] || 0, at: r[3] ? new Date(r[3]).getTime() : 0 }; });
    const teams = rows('teams').filter(r => r[0]).map(r => {
      const p = parse(r[10]) || {};
      const av = parse(r[9]) || {}, g = av.guide || {};
      const kids = (av.kids && av.kids.length ? av.kids : (av.kid ? [av.kid] : [])).map(k => ({ name: k.name || '', gender: k.gender || '', age: k.age || '' }));
      /* 創角資料：給社工做統計用（兄弟姊妹模式：kids 是全部小旅人） */
      const profile = { guideTitle: g.title || '', guideGender: g.gender || '', guideAge: g.age || '', kids, kidName: kids.map(k => k.name).join('、'), kidGender: kids.map(k => k.gender).join('、'), kidAge: kids.map(k => k.age).join('、') };
      const myCards = rows('cards2').filter(c => c[0] === r[0]);
      return { cardsLeft: myCards.filter(c => !(c[2] === true || String(c[2]).toUpperCase() === 'TRUE')).length, cardsUsed: myCards.filter(c => c[2] === true || String(c[2]).toUpperCase() === 'TRUE').length, profile, code: r[0], name: r[1], kid: r[2], stamps: Number(r[11]) || 0, outings: Number(r[12]) || 0, last: r[15] ? new Date(r[15]).getTime() : 0, paper: parse(r[13]) || [],
        /* 只回傳章的名稱，不回傳孩子的回答 */
        stampList: (p.stamps || []).map(s => ({ id: s.id, name: s.name, type: s.type, zone: s.zone })),
        /* 嚮導筆記（家長畫面有告知社工會看到）；不含照片、錄音 */
        notes: notesOf(p) };
    });
    const posts = feedAll();
    return { codes, teams, posts };
  },
  __end: null
};
function feedAll() {
    return rows('checkins').filter(r => r[0]).slice(-80).reverse().map(r => ({ id: String(r[0]), at: new Date(r[1]).getTime(), team: r[3], kind: r[4], place: r[5], mood: r[8], text: r[9], reply: r[10], hidden: r[11] === true || String(r[11]).toUpperCase() === 'TRUE' }));
}
Object.assign(ACTIONS, {
  adminNewCode(req) {
    admin(req);
    const data = rows('codes'), i = data.findIndex(r => String(r[0]) === String(req.locationId));
    if (i < 0) throw new Error('找不到據點');
    const c = req.code && /^\d{4,8}$/.test(String(req.code)) ? String(req.code) : newCode();
    sh('codes').getRange(i + 2, 2, 1, 3).setValues([[c, req.rotate === undefined ? data[i][2] : !!req.rotate, now()]]);
    return { ok: true, code: c };
  },
  adminResetPin(req) {
    admin(req);
    const t = findTeamRow(req.teamCode); if (!t) throw new Error('找不到旅隊');
    if (!/^\d{4}$/.test(String(req.newPin))) throw new Error('密碼要是 4 個數字');
    t.s.getRange(t.row, 4).setValue(hash(req.newPin)); t.s.getRange(t.row, 9).setValue(Utilities.getUuid());
    return { ok: true };
  },
  adminCodeCard(req) {
    admin(req);
    const t = findTeamRow(req.teamCode); if (!t) throw new Error('找不到旅隊');
    const n = Math.min(10, Math.max(1, Number(req.count) || 5));
    const used = rows('cards2').map(r => String(r[1]));
    const out = [];
    while (out.length < n) { const c = String(Math.floor(100000 + Math.random() * 900000)); if (used.indexOf(c) < 0 && out.indexOf(c) < 0) out.push(c); }
    out.forEach(c => sh('cards2').appendRow([t.v[0], c, false, '', '']));
    const unused = rows('cards2').filter(r => r[0] === t.v[0] && !(r[2] === true || String(r[2]).toUpperCase() === 'TRUE')).map(r => String(r[1]));
    return { ok: true, team: t.v[1], codes: unused };
  },
  adminPaper(req) {
    admin(req);
    const t = findTeamRow(req.teamCode); if (!t) throw new Error('找不到旅隊');
    const list = parse(t.v[13]) || [], k = String(req.stampId);
    const i = list.indexOf(k); if (req.on && i < 0) list.push(k); if (!req.on && i >= 0) list.splice(i, 1);
    t.s.getRange(t.row, 14).setValue(JSON.stringify(list));
    return { ok: true, paper: list };
  },
  adminPost(req) {
    admin(req);
    sh('checkins').appendRow(['p' + Date.now(), now(), 'STAFF', String(req.name || '社工'), 'note', '公告', '', '', '', String(req.text || '').slice(0, 200), '', false, '{}']);
    return { ok: true };
  },
  adminReply(req) {
    admin(req);
    const data = rows('checkins'), i = data.findIndex(r => String(r[0]) === String(req.postId));
    if (i < 0) throw new Error('找不到動態');
    if (req.reply !== undefined) sh('checkins').getRange(i + 2, 11).setValue(String(req.reply).slice(0, 120));
    if (req.hidden !== undefined) sh('checkins').getRange(i + 2, 12).setValue(!!req.hidden);
    return { ok: true };
  }
});
delete ACTIONS.__end;
/* 照片、錄音（data: 開頭的字串）不存進試算表 */
function noMedia(o) { return JSON.parse(JSON.stringify(o, function (k, v) { return typeof v === 'string' && v.indexOf('data:') === 0 ? null : v; })); }
function notesOf(p) {
  const out = [];
  (p.cards || []).forEach(c => { if (c && c.text) out.push({ at: c.at || 0, where: c.title || '', what: c.chapter || (c.creature ? '陪' + c.creature : ''), mood: c.mood || '', text: String(c.text).slice(0, 200) }); });
  (p.errands || []).forEach(e => { if (e && e.note) out.push({ at: e.at || 0, where: '心風獸的委託', what: e.title || '', mood: e.mood || '', text: String(e.note).slice(0, 200) }); });
  return out.sort((a, b) => b.at - a.at);
}
function parse(v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }

/* ================= 第一次設定：建立分頁與預設內容 ================= */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(k => {
    const [name, head] = SHEETS[k];
    let s = ss.getSheetByName(name);
    if (!s) s = ss.insertSheet(name);
    s.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#F3EBDA');
    s.setFrozenRows(1);
  });
  const seedIfEmpty = (k, data) => { const s = sh(k); if (s.getLastRow() < 2 && data.length) s.getRange(2, 1, data.length, data[0].length).setValues(data); };
  seedIfEmpty('locations', SEED.locations.map(l => {
    const t = l.tasks || [];
    return [l.id, l.stage || '', !!l.active, l.name, ZONE_NAMES[l.zone], l.town || '', l.lon, l.lat, l.address || '', l.fee || '', l.hours || '', l.note || '',
      (t[0] || {}).title || '', (t[0] || {}).guide || '', (t[1] || {}).title || '', (t[1] || {}).guide || '', (t[2] || {}).title || '', (t[2] || {}).guide || ''];
  }));
  seedIfEmpty('codes', SEED.locations.map(l => [l.id, newCode(), true, now(), 0]));
  seedIfEmpty('cards', SEED.cards.map(c => [c.id, ZONE_NAMES[c.zone], !!c.quick, c.title, c.guide]));
  seedIfEmpty('creatures', Object.keys(SEED.creatures).map(k => { const c = SEED.creatures[k]; return [k, c.name, ZONE_NAMES[c.zone], c.mood, c.idle, c.calm, c.appear, c.right, c.wrong, c.calmed, c.night]; }));
  seedIfEmpty('settings', [
    ['ADMIN_PIN', String(Math.floor(100000 + Math.random() * 900000)), '社工管理頁的密碼，可自行修改'],
    ['SALT', Utilities.getUuid(), '密碼加密用，設定後請勿修改，否則所有人要重設密碼'],
    ['VILLAGE_TARGET', 100, '全村足跡目標章數']
  ]);
  try { SpreadsheetApp.getUi().alert('心之風旅分頁建立完成！\n社工管理密碼在「設定」分頁的 ADMIN_PIN。'); } catch (e) { Logger.log('心之風旅分頁建立完成！社工管理密碼在「設定」分頁的 ADMIN_PIN。'); }
}

/* 預設內容（只在分頁是空的時候寫入一次）。之後請直接改試算表。 */
const SEED = /*SEED*/{
 "locations": [
  {
   "id": "L04",
   "stage": 1,
   "active": true,
   "name": "竹東台泥公園",
   "zone": "fire",
   "town": "竹東鎮",
   "lon": 121.099,
   "lat": 24.737,
   "address": "新竹縣竹東鎮東寧路一段（國光客運竹東站對面）",
   "fee": "免費",
   "hours": "24小時",
   "note": "3座大滑梯加大沙坑",
   "tasks": [
    {
     "title": "排隊等一等",
     "guide": "在溜滑梯前排隊。等待的時候，一起慢慢數到10，看看身體有什麼感覺。"
    },
    {
     "title": "樹懶慢動作",
     "guide": "像樹懶一樣，用最慢的速度走過沙坑。誰能走得最慢、最穩？"
    },
    {
     "title": "氣球呼吸",
     "guide": "雙手放肚子上，吸氣讓肚子像氣球鼓起來，再慢慢吐氣，做3次。"
    }
   ]
  },
  {
   "id": "L07",
   "stage": 2,
   "active": true,
   "name": "竹東中央市場",
   "zone": "moss",
   "town": "竹東鎮",
   "lon": 121.09,
   "lat": 24.735,
   "address": "新竹縣竹東鎮（竹東火車站附近）",
   "fee": "免費",
   "hours": "早上較熱鬧",
   "note": "週六晚上另有竹東夜市",
   "tasks": [
    {
     "title": "找一張笑臉",
     "guide": "在市場裡找一個笑得很開心的人。小聲說說看：你怎麼知道他很開心？"
    },
    {
     "title": "猜猜老闆的心情",
     "guide": "看一位老闆的臉和動作，猜猜他現在是什麼心情，點一個心情臉。"
    },
    {
     "title": "說聲謝謝",
     "guide": "找一位老闆，大聲對他說「謝謝」。說完看看他的表情有沒有變。"
    }
   ]
  },
  {
   "id": "L01",
   "stage": 3,
   "active": true,
   "name": "竹東秘境公園",
   "zone": "mist",
   "town": "竹東鎮",
   "lon": 121.093,
   "lat": 24.744,
   "address": "新竹縣竹東鎮北興路一段",
   "fee": "免費",
   "hours": "全日",
   "note": "草坡、攀爬、滾輪滑梯",
   "tasks": [
    {
     "title": "像心情的東西",
     "guide": "找一個看起來「像你今天心情」的東西，可以是葉子、石頭或雲。說說為什麼像。"
    },
    {
     "title": "摸摸心跳",
     "guide": "跑上草坡再跑下來，把手放在胸口，感覺心跳快快的。再慢慢走一圈，心跳變慢了嗎？"
    },
    {
     "title": "我做得很好",
     "guide": "說一件今天自己做得很好的事。照顧你的人也說一件。"
    }
   ]
  },
  {
   "id": "L02",
   "name": "竹東生態河濱公園",
   "zone": "mist",
   "town": "竹東鎮",
   "lon": 121.08,
   "lat": 24.749
  },
  {
   "id": "L03",
   "name": "北埔冷泉",
   "zone": "mist",
   "town": "北埔鄉",
   "lon": 121.0724,
   "lat": 24.663
  },
  {
   "id": "L05",
   "name": "新竹公園大沙坑",
   "zone": "fire",
   "town": "新竹市東區",
   "lon": 120.983,
   "lat": 24.8
  },
  {
   "id": "L06",
   "name": "新竹水道取水口展示館",
   "zone": "fire",
   "town": "新竹市東區",
   "lon": 121.001,
   "lat": 24.812
  },
  {
   "id": "L08",
   "name": "北埔老街",
   "zone": "moss",
   "town": "北埔鄉",
   "lon": 121.0575,
   "lat": 24.6995
  },
  {
   "id": "L09",
   "name": "新竹市立動物園",
   "zone": "moss",
   "town": "新竹市東區",
   "lon": 120.979,
   "lat": 24.799
  },
  {
   "id": "L10",
   "name": "紙寮窩造紙工坊",
   "zone": "vine",
   "town": "芎林鄉",
   "lon": 121.105,
   "lat": 24.76
  },
  {
   "id": "L11",
   "name": "新竹市玻璃工藝博物館",
   "zone": "vine",
   "town": "新竹市東區",
   "lon": 120.977,
   "lat": 24.803
  },
  {
   "id": "L12",
   "name": "劉興欽漫畫教育博物館",
   "zone": "vine",
   "town": "橫山鄉",
   "lon": 121.182,
   "lat": 24.705
  },
  {
   "id": "L13",
   "name": "飛鳳山步道",
   "zone": "cross",
   "town": "芎林鄉",
   "lon": 121.083,
   "lat": 24.786
  },
  {
   "id": "L14",
   "name": "香山濕地賞蟹步道",
   "zone": "cross",
   "town": "新竹市香山區",
   "lon": 120.917,
   "lat": 24.772
  },
  {
   "id": "L15",
   "name": "青蛙石天空步道",
   "zone": "cross",
   "town": "尖石鄉",
   "lon": 121.255,
   "lat": 24.676
  }
 ],
 "cards": [
  {
   "id": "C01",
   "zone": "mist",
   "quick": true,
   "title": "天空的顏色",
   "guide": "抬頭看天空，今天的天空像什麼心情？用一個心情臉回答。"
  },
  {
   "id": "C02",
   "zone": "mist",
   "quick": false,
   "title": "五種聲音",
   "guide": "站著不動，閉上眼睛，一起數出聽到的五種聲音。哪一種讓你最舒服？"
  },
  {
   "id": "C03",
   "zone": "mist",
   "quick": true,
   "title": "身體天氣",
   "guide": "摸摸肩膀、肚子、手心。身體現在是晴天、陰天，還是下雨？"
  },
  {
   "id": "C04",
   "zone": "fire",
   "quick": true,
   "title": "紅燈停一停",
   "guide": "過馬路等紅燈時，一起慢慢吸氣、吐氣，數到綠燈亮。"
  },
  {
   "id": "C05",
   "zone": "fire",
   "quick": false,
   "title": "慢慢走一條街",
   "guide": "用比平常慢一倍的速度走一小段路。慢慢走時，你發現了什麼平常沒看到的東西？"
  },
  {
   "id": "C06",
   "zone": "fire",
   "quick": false,
   "title": "生氣溫度計",
   "guide": "說一件最近讓你有點生氣的事，用0到10說說有多生氣，再一起深呼吸三次。"
  },
  {
   "id": "C07",
   "zone": "moss",
   "quick": true,
   "title": "找一張笑臉",
   "guide": "在附近找一個在笑的人（或海報上的人），猜猜他為什麼開心。"
  },
  {
   "id": "C08",
   "zone": "moss",
   "quick": false,
   "title": "小狗小貓的心情",
   "guide": "找一隻路上的小動物，看牠的耳朵和尾巴，猜猜牠現在是什麼心情。"
  },
  {
   "id": "C09",
   "zone": "moss",
   "quick": false,
   "title": "誰需要幫忙",
   "guide": "走一小段路，找找看有沒有人看起來需要幫忙。我們可以怎麼做？"
  },
  {
   "id": "C10",
   "zone": "vine",
   "quick": true,
   "title": "打招呼",
   "guide": "對一位鄰居或店員微笑說「你好」。他有回應你嗎？你的感覺是什麼？"
  },
  {
   "id": "C11",
   "zone": "vine",
   "quick": false,
   "title": "一起做一件事",
   "guide": "和照顧你的人一起完成一件小事，例如撿起一片垃圾或幫植物澆水。"
  },
  {
   "id": "C12",
   "zone": "vine",
   "quick": false,
   "title": "說謝謝",
   "guide": "想一個今天幫過你的人，一起說出要謝謝他的一件事。"
  },
  {
   "id": "C13",
   "zone": "cross",
   "quick": true,
   "title": "左邊還是右邊",
   "guide": "走到路口，讓小旅人決定往哪走，再說說為什麼這樣選。"
  },
  {
   "id": "C14",
   "zone": "cross",
   "quick": false,
   "title": "安全小隊長",
   "guide": "走一段路，請小旅人當隊長，找出三個要小心的地方。"
  },
  {
   "id": "C15",
   "zone": "cross",
   "quick": false,
   "title": "兩個選擇",
   "guide": "今天想做兩件事但只能選一件，一起說說選了哪一件、放下了什麼。"
  }
 ],
 "creatures": {
  "dragon": {
   "name": "生氣火龍",
   "zone": "fire",
   "mood": "angry",
   "idle": "assets/creatures/dragon-idle.svg",
   "calm": "assets/creatures/dragon-calm.svg",
   "appear": "吼！排好久的隊，還有人插隊！我的尾巴都冒火了！",
   "right": "對！我在生氣。被說中了，好像沒那麼燙了。",
   "wrong": "其實我是在生氣啦……肚子裡熱熱的，好想大叫。",
   "calmed": "呼……火變小了，變成暖暖的小燈。謝謝你們陪我。",
   "night": "今天玩得好累，火龍要縮成一團睡覺囉。"
  },
  "giant": {
   "name": "孤單小巨人",
   "zone": "moss",
   "mood": "sad",
   "idle": "assets/creatures/giant-idle.svg",
   "calm": "assets/creatures/giant-calm.svg",
   "appear": "大家都好忙，走來走去……都沒有人看見我。",
   "right": "嗯，我有點難過。你們看見我了，真好。",
   "wrong": "其實我是有點難過，因為覺得只有自己一個。",
   "calmed": "原來有人願意陪我，我的石頭心變得軟軟的。",
   "night": "小巨人要靠著大石頭休息了，明天見。"
  },
  "ghost": {
   "name": "迷霧幽靈",
   "zone": "mist",
   "mood": "scared",
   "idle": "assets/creatures/ghost-idle.svg",
   "calm": "assets/creatures/ghost-calm.svg",
   "appear": "霧好大……我看不清楚自己在哪裡，心怦怦跳。",
   "right": "對，我有點害怕。說出來以後，霧好像淡了一點。",
   "wrong": "其實我是有點害怕，看不清楚的時候會這樣。",
   "calmed": "霧散開了！我看見天空，也看見你們了。",
   "night": "霧要回到山上睡覺了，晚安。"
  }
 }
};

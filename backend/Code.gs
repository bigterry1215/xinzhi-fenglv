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
  unlocks:   ['解鎖',   ['時間', '旅隊代碼', '據點編號', '結果', '方式']],
  cards2:    ['密語卡', ['旅隊代碼', '密語', '已使用', '使用時間', '使用據點']],
  audio:     ['錄音',   ['時間', '旅隊代碼', '錄音編號', '檔案ID']],
  facility:  ['設施回報', ['時間', '旅隊代碼', '隊名', '據點編號', '據點名稱', '廁所', '尿布台或哺乳室', '停車', '嬰兒車', '下雨天', '補充', '社工確認', '不採用']],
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
function isTrue(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function sha(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
/* 每隊固定的鹽：用隊伍代碼和試算表的 SALT 算出來，不用另外存 */
function teamSalt(t) { return sha(setting('SALT', 'xfl') + '|team|' + t.v[0]).slice(0, 24); }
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
        sh('unlocks').appendRow([now(), t.v[0], req.locationId, '成功', '密語卡']);
        return { ok: true, via: 'card' };
      }
      const ok = String(data[i][1]).trim() === code;
      sh('unlocks').appendRow([now(), t.v[0], req.locationId, ok ? '成功' : '失敗', '密語']);
      if (!ok) { const left = fail(key); throw new Error('密語不對喔（還可以試 ' + Math.max(0, left) + ' 次）'); }
      const rotate = data[i][2] === true || String(data[i][2]).toUpperCase() === 'TRUE';
      s.getRange(i + 2, 2, 1, 4).setValues([[rotate ? newCode() : data[i][1], data[i][2], now(), Number(data[i][4] || 0) + 1]]);
      return { ok: true };
    } finally { lock.releaseLock(); }
  },

  /* v1.2.0 離線密語：只給手機「加鹽雜湊」，不給密語本身。每隊的鹽不同，別隊手機上的資料對不上 */
  offlineKeys(req) {
    const t = auth(req), salt = teamSalt(t), loc = {};
    rows('codes').forEach(r => { if (r[0] && String(r[1]).trim()) loc[String(r[0])] = sha(salt + '|loc|' + String(r[0]) + '|' + String(r[1]).trim()); });
    const cards = rows('cards2').filter(r => r[0] === t.v[0] && String(r[1]).trim() && !(r[2] === true || String(r[2]).toUpperCase() === 'TRUE')).map(r => sha(salt + '|card|' + String(r[1]).trim()));
    return { salt, loc, cards, at: Date.now() };
  },

  /* 離線時輸入的密語，有網路後補傳：對得上目前密語或沒用過的密語卡就照常記一次；
     對不上（多半是一次一碼已被別隊換新）也記下來給社工看，手機那邊已經解鎖了 */
  unlockOffline(req) {
    const t = auth(req), salt = teamSalt(t), h = String(req.h || ''), when = req.at ? new Date(Number(req.at)) : now();
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const cards = rows('cards2');
      const ci = cards.findIndex(r => r[0] === t.v[0] && !(r[2] === true || String(r[2]).toUpperCase() === 'TRUE') && sha(salt + '|card|' + String(r[1]).trim()) === h);
      if (ci >= 0) {
        sh('cards2').getRange(ci + 2, 3, 1, 3).setValues([[true, when, req.locationId]]);
        sh('unlocks').appendRow([when, t.v[0], req.locationId, '成功', '密語卡（離線）']);
        return { ok: true };
      }
      const data = rows('codes'), i = data.findIndex(r => String(r[0]) === String(req.locationId));
      const ok = i >= 0 && sha(salt + '|loc|' + String(data[i][0]) + '|' + String(data[i][1]).trim()) === h;
      sh('unlocks').appendRow([when, t.v[0], req.locationId, '成功', ok ? '密語（離線）' : '密語（離線，密語已換新，請社工確認）']);
      if (ok) {
        const rotate = data[i][2] === true || String(data[i][2]).toUpperCase() === 'TRUE';
        sh('codes').getRange(i + 2, 2, 1, 4).setValues([[rotate ? newCode() : data[i][1], data[i][2], now(), Number(data[i][4] || 0) + 1]]);
      }
      return { ok: true };
    } finally { lock.releaseLock(); }
  },

  /* GPS 解鎖：手機判斷在據點 300 公尺內，這裡只做紀錄（方式欄寫 GPS、距離與誤差） */
  unlockGps(req) {
    const t = auth(req);
    sh('unlocks').appendRow([now(), t.v[0], req.locationId, '成功', 'GPS ' + Number(req.dist || 0) + 'm ±' + Number(req.acc || 0) + 'm']);
    return { ok: true };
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

  /* 家長須知（v0.8.3）：家長回報進「設施回報」分頁；社工勾「社工確認」（可以先改內容）後才顯示 */
  facReport(req) {
    const t = auth(req), it = req.items || {}, cut = v => String(v || '').slice(0, 20);
    if (!sh('facility')) setup();
    const loc = rows('locations').find(r => String(r[0]) === String(req.locationId)) || [];
    sh('facility').appendRow([now(), t.v[0], t.v[1], String(req.locationId || ''), loc[3] || '', cut(it.wc), cut(it.baby), cut(it.park), cut(it.stroller), cut(it.rain), String(req.note || '').slice(0, 60), false, false]);
    return { ok: true };
  },
  facInfo(req) {
    auth(req);
    if (!sh('facility')) return { info: {} };
    const info = {}, keys = ['wc', 'baby', 'park', 'stroller', 'rain'];
    rows('facility').forEach(r => {
      if (!isTrue(r[11]) || isTrue(r[12])) return;
      const id = String(r[3]); const d = info[id] = info[id] || {};
      keys.forEach((k, i) => { if (r[5 + i]) d[k] = String(r[5 + i]); });
      if (r[10]) d.note = String(r[10]);
    });
    return { info };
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
  /* 設施回報（v0.8.4）：社工在遊戲的「社工管理」看家長回報、修改、確認或不採用 */
  adminFacility(req) {
    admin(req);
    if (!sh('facility')) return { list: [] };
    const keys = ['wc', 'baby', 'park', 'stroller', 'rain'];
    const list = rows('facility').map((r, i) => {
      if (!r[3]) return null;
      const items = {}; keys.forEach((k, j) => { if (r[5 + j]) items[k] = String(r[5 + j]); });
      return { row: i + 2, at: new Date(r[0]).getTime(), team: String(r[2] || r[1] || ''), locationId: String(r[3]), place: String(r[4] || r[3]), items, note: String(r[10] || ''), ok: isTrue(r[11]), no: isTrue(r[12]) };
    }).filter(Boolean).reverse();
    return { list };
  },
  adminFacSet(req) {
    admin(req);
    const s = sh('facility'), row = Number(req.row);
    if (!s || !(row >= 2) || row > s.getLastRow()) throw new Error('找不到這筆回報，請按重新整理');
    if (req.items) { const it = req.items, cut = v => String(v || '').slice(0, 20); s.getRange(row, 6, 1, 6).setValues([[cut(it.wc), cut(it.baby), cut(it.park), cut(it.stroller), cut(it.rain), String(req.note || '').slice(0, 60)]]); }
    if (req.ok !== undefined || req.no !== undefined) s.getRange(row, 12, 1, 2).setValues([[!!req.ok, !!req.no]]);
    return { ok: true };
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
  { const f = sh('facility'); if (f) f.getRange(2, 12, Math.max(1, f.getMaxRows() - 1), 2).insertCheckboxes(); }
  const seedIfEmpty = (k, data) => { const s = sh(k); if (s.getLastRow() < 2 && data.length) s.getRange(2, 1, data.length, data[0].length).setValues(data); };
  /* 和遊戲的據點、心風獸、社區卡對齊：編號不一樣（舊版資料）就整張重寫；密語只補缺的據點，原本的密語不動 */
  const sameIds = (k, ids) => { const have = rows(k).map(r => String(r[0])).filter(Boolean); return have.length === ids.length && ids.every(id => have.indexOf(String(id)) >= 0); };
  const resync = (k, ids) => { const s = sh(k); if (s.getLastRow() >= 2 && !sameIds(k, ids)) s.getRange(2, 1, s.getLastRow() - 1, SHEETS[k][1].length).clearContent(); };
  resync('locations', SEED.locations.map(l => l.id));
  resync('cards', SEED.cards.map(c => c.id));
  resync('creatures', Object.keys(SEED.creatures));
  const seedIds = SEED.locations.map(l => String(l.id));
  { const cs = sh('codes'), cd = rows('codes'); for (let i = cd.length - 1; i >= 0; i--) if (cd[i][0] && seedIds.indexOf(String(cd[i][0])) < 0) cs.deleteRow(i + 2); }
  const haveCodes = rows('codes').map(r => String(r[0]));
  const missing = SEED.locations.filter(l => haveCodes.indexOf(String(l.id)) < 0).map(l => [l.id, newCode(), true, now(), 0]);
  if (missing.length) { const cs = sh('codes'); const start = Math.max(2, rows('codes').filter(r => r[0]).length + 2); cs.getRange(start, 1, missing.length, 5).setValues(missing); }
  seedIfEmpty('locations', SEED.locations.map(l => {
    const t = l.tasks || [];
    return [l.id, l.stage || '', !!l.active, l.name, ZONE_NAMES[l.zone], l.town || '', l.lon, l.lat, l.address || '', l.fee || '', l.hours || '', l.note || '',
      (t[0] || {}).title || '', (t[0] || {}).guide || '', (t[1] || {}).title || '', (t[1] || {}).guide || '', (t[2] || {}).title || '', (t[2] || {}).guide || ''];
  }));
  seedIfEmpty('cards', SEED.cards.map(c => [c.id, ZONE_NAMES[c.zone], !!c.quick, c.title, c.guide]));
  seedIfEmpty('creatures', Object.keys(SEED.creatures).map(k => { const c = SEED.creatures[k]; return [k, c.name, ZONE_NAMES[c.zone], c.mood, c.idle, c.calm, c.appear, c.right, c.wrong, c.calmed, c.night]; }));
  seedIfEmpty('settings', [
    ['ADMIN_PIN', String(Math.floor(100000 + Math.random() * 900000)), '社工管理頁的密碼，可自行修改'],
    ['SALT', Utilities.getUuid(), '密碼加密用，設定後請勿修改，否則所有人要重設密碼'],
    ['VILLAGE_TARGET', 100, '全村足跡目標章數']
  ]);
  /* 不用 alert：試算表沒開著時 alert 會一直等，執行到逾時 */
  try { ss.toast('社工管理密碼在「設定」分頁的 ADMIN_PIN。', '心之風旅分頁建立完成', 10); } catch (e) {}
  Logger.log('心之風旅分頁建立完成！社工管理密碼在「設定」分頁的 ADMIN_PIN。');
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
   "lon": 121.093607,
   "lat": 24.728773,
   "address": "新竹縣竹東鎮東寧路一段（國光客運竹東站對面）",
   "fee": "免費",
   "hours": "24 小時",
   "note": "3 座大滑梯加大沙坑",
   "tasks": []
  },
  {
   "id": "L01",
   "stage": 1,
   "active": true,
   "name": "竹東鐵道親子公園",
   "zone": "fire",
   "town": "竹東鎮",
   "lon": 121.093,
   "lat": 24.744,
   "address": "新竹縣竹東鎮北興路一段（沛納海社區旁）",
   "fee": "免費",
   "hours": "全日",
   "note": "攀爬山丘、隧道、滾輪溜滑梯、鳥巢鞦韆；沒有附設停車場",
   "tasks": []
  },
  {
   "id": "L02",
   "stage": 1,
   "active": true,
   "name": "竹東生態河濱公園",
   "zone": "fire",
   "town": "竹東鎮",
   "lon": 121.088264,
   "lat": 24.746904,
   "address": "新竹縣竹東鎮頭前溪畔",
   "fee": "免費",
   "hours": "24 小時",
   "note": "河邊步道，2 月中到 3 月初有櫻花",
   "tasks": []
  },
  {
   "id": "L20",
   "stage": 1,
   "active": true,
   "name": "竹東鎮立圖書館",
   "zone": "fire",
   "town": "竹東鎮",
   "lon": 121.0905,
   "lat": 24.7325,
   "address": "新竹縣竹東鎮環山路 1 號",
   "fee": "免費",
   "hours": "依圖書館公告，出發前請先查",
   "note": "室內，下雨也能來；有兒童書區，可辦借書證",
   "tasks": []
  },
  {
   "id": "L09",
   "stage": 2,
   "active": true,
   "name": "新竹市立動物園",
   "zone": "moss",
   "town": "新竹市東區",
   "lon": 120.980016,
   "lat": 24.800186,
   "address": "新竹市東區食品路（新竹公園內）",
   "fee": "大人 50 元，6 歲以下免費",
   "hours": "9:00–17:00，週一休",
   "note": "竹市 12 歲以下免費；外縣市 6 到 12 歲 25 元",
   "tasks": [
    {
     "title": "動物心情猜猜看",
     "guide": "找三隻動物，看牠的臉和動作，猜猜牠現在是什麼心情。你怎麼看出來的？"
    },
    {
     "title": "落單的那一隻",
     "guide": "找一隻自己待在一旁的動物。想一想：牠是想休息，還是有點孤單？牠可能需要什麼？"
    },
    {
     "title": "說聲謝謝",
     "guide": "找一位照顧動物的工作人員或清潔人員，對他說「謝謝你」。說完看看他的表情。"
    }
   ]
  },
  {
   "id": "L25",
   "stage": 2,
   "active": true,
   "name": "南寮漁港",
   "zone": "moss",
   "town": "新竹市北區",
   "lon": 120.925,
   "lat": 24.848,
   "address": "新竹市北區南寮街 261 號",
   "fee": "免費（租腳踏車、點心自費）",
   "hours": "全日",
   "note": "大草地可以放風箏；海邊風大，記得帶外套",
   "tasks": []
  },
  {
   "id": "L27",
   "stage": 2,
   "active": true,
   "name": "新竹市消防博物館",
   "zone": "moss",
   "town": "新竹市北區",
   "lon": 120.9665,
   "lat": 24.8065,
   "address": "新竹市北區中山路 4 號",
   "fee": "免費",
   "hours": "週一休，出發前請先查",
   "note": "室內，下雨也能來；可以換裝當小小消防員",
   "tasks": []
  },
  {
   "id": "L21",
   "stage": 2,
   "active": true,
   "name": "香山親子館",
   "zone": "moss",
   "town": "新竹市香山區",
   "lon": 120.9265,
   "lat": 24.781,
   "address": "新竹市香山區育德街 188 號",
   "fee": "免費（0 到 12 歲，可能查證件）",
   "hours": "週二到週日，10:00、13:30、15:30 三個場次，可上網預約或現場登記",
   "note": "室內遊戲區、扮家家酒、繪本區，下雨也能來",
   "tasks": []
  },
  {
   "id": "L03",
   "stage": 3,
   "active": true,
   "name": "北埔冷泉",
   "zone": "mist",
   "town": "北埔鄉",
   "lon": 121.0724,
   "lat": 24.663,
   "address": "新竹縣北埔鄉外坪村",
   "fee": "免費",
   "hours": "全日，週二清池",
   "note": "水溫 10 到 20°C，適合夏天泡腳；需開車或騎車。現場沒有管理員：幼兒全程牽手，不要進深水區，溪石很滑",
   "tasks": [
    {
     "title": "冷水的感覺",
     "guide": "腳慢慢放進冷水。說出身體的感覺：冷、刺刺的、心怦怦跳？等一下，感覺有沒有變？"
    },
    {
     "title": "害怕溫度計",
     "guide": "放腳進去之前，用手比一比「有多害怕」（1 到 5）。放進去以後再比一次，變了嗎？"
    },
    {
     "title": "我做得很好",
     "guide": "說一件今天自己有點怕、但還是試了的事。嚮導也說一件。"
    }
   ]
  },
  {
   "id": "L08",
   "stage": 3,
   "active": true,
   "name": "北埔老街",
   "zone": "mist",
   "town": "北埔鄉",
   "lon": 121.0575,
   "lat": 24.6995,
   "address": "新竹縣北埔鄉（慈天宮一帶）",
   "fee": "免費",
   "hours": "全日",
   "note": "客家小吃與老屋，假日人多",
   "tasks": [
    {
     "title": "安心的東西",
     "guide": "人多的時候牽好手。找一個「讓你覺得安心」的東西，拍下來，說說為什麼。"
    },
    {
     "title": "心跳偵探",
     "guide": "走到人最多的地方，把手放在胸口：心跳快還是慢？再走到安靜的角落，比比看。"
    },
    {
     "title": "說出來",
     "guide": "小聲跟嚮導說：「我剛剛有一點……」把感覺說出來。說不出來也可以用心情臉。"
    }
   ]
  },
  {
   "id": "L16",
   "stage": 3,
   "active": true,
   "name": "綠世界生態農場",
   "zone": "mist",
   "town": "北埔鄉",
   "lon": 121.071344,
   "lat": 24.698922,
   "address": "新竹縣北埔鄉大湖村 7 鄰 20 號",
   "fee": "全票 380 元、半票 320 元，未滿 3 歲免費（2026 年資料，出發前請再查官網）",
   "hours": "依農場公告",
   "note": "羊駝、鵜鶘、樹懶，可以待一整天",
   "tasks": [
    {
     "title": "遠遠看一下",
     "guide": "遇到有點怕的動物時，先站遠一點觀察。說說看：「我有一點害怕，因為……」"
    },
    {
     "title": "慢慢靠近",
     "guide": "如果想靠近，就一步一步慢慢來，每走一步停下來呼吸一次。不想靠近也完全沒關係。"
    },
    {
     "title": "像心情的東西",
     "guide": "找一個看起來「像你今天心情」的東西，可以是葉子、雲或動物。說說為什麼像。"
    }
   ]
  },
  {
   "id": "L22",
   "stage": 3,
   "active": true,
   "name": "北埔鄉立圖書館",
   "zone": "mist",
   "town": "北埔鄉",
   "lon": 121.057,
   "lat": 24.699,
   "address": "新竹縣北埔鄉北埔街 90 號 4 樓",
   "fee": "免費",
   "hours": "依圖書館公告，出發前請先查",
   "note": "室內，下雨也能來；離北埔老街很近",
   "tasks": []
  },
  {
   "id": "L10",
   "stage": 4,
   "active": true,
   "name": "紙寮窩造紙工坊",
   "zone": "vine",
   "town": "芎林鄉",
   "lon": 121.083171,
   "lat": 24.780352,
   "address": "新竹縣芎林鄉文林村 10 鄰紙寮窩 10-3 號",
   "fee": "導覽、DIY 各約 150 元起（請先預約）",
   "hours": "8:00–17:00，建議先預約",
   "note": "古法造紙與植物拓染，可以一起動手做紙",
   "tasks": []
  },
  {
   "id": "L26",
   "stage": 4,
   "active": true,
   "name": "芎林公一方口獅公園",
   "zone": "vine",
   "town": "芎林鄉",
   "lon": 121.0925,
   "lat": 24.7745,
   "address": "新竹縣芎林鄉光明六街 119 號（文盛街、文強街口）",
   "fee": "免費",
   "hours": "全日",
   "note": "客家方口獅大遊具、共融鞦韆、沙坑（旁邊有沖洗設備）",
   "tasks": []
  },
  {
   "id": "L28",
   "stage": 4,
   "active": true,
   "name": "鄧雨賢音樂文化公園",
   "zone": "vine",
   "town": "芎林鄉",
   "lon": 121.0905,
   "lat": 24.7705,
   "address": "新竹縣芎林鄉文山路 131 巷",
   "fee": "免費",
   "hours": "全日",
   "note": "紀念〈望春風〉作曲家鄧雨賢的公園",
   "tasks": []
  },
  {
   "id": "L23",
   "stage": 4,
   "active": true,
   "name": "芎林鄉立圖書館",
   "zone": "vine",
   "town": "芎林鄉",
   "lon": 121.092,
   "lat": 24.774,
   "address": "新竹縣芎林鄉文山路 290 號",
   "fee": "免費",
   "hours": "依圖書館公告，出發前請先查",
   "note": "室內，下雨也能來；有兒童書區",
   "tasks": []
  },
  {
   "id": "L18",
   "stage": 5,
   "active": true,
   "name": "合興車站",
   "zone": "cross",
   "town": "橫山鄉",
   "lon": 121.154595,
   "lat": 24.716782,
   "address": "新竹縣橫山鄉中山街一段 17 號",
   "fee": "車站免費；迷你小火車另收小額車資",
   "hours": "9:00–17:00，小火車假日才開",
   "note": "有好幾股分岔的舊軌道",
   "tasks": []
  },
  {
   "id": "L19",
   "stage": 5,
   "active": true,
   "name": "內灣老街",
   "zone": "cross",
   "town": "橫山鄉",
   "lon": 121.1825,
   "lat": 24.7055,
   "address": "新竹縣橫山鄉內灣村（內灣車站旁）",
   "fee": "免費（點心自費）",
   "hours": "全日，假日人多",
   "note": "搭內灣線到終點站內灣站",
   "tasks": []
  },
  {
   "id": "L29",
   "stage": 5,
   "active": true,
   "name": "內灣吊橋",
   "zone": "cross",
   "town": "橫山鄉",
   "lon": 121.1835,
   "lat": 24.7045,
   "address": "新竹縣橫山鄉內灣村（內灣老街旁）",
   "fee": "免費",
   "hours": "全日",
   "note": "吊橋有人數限制，請不要搖晃；離內灣車站步行幾分鐘",
   "tasks": []
  },
  {
   "id": "L24",
   "stage": 5,
   "active": true,
   "name": "橫山鄉立圖書館",
   "zone": "cross",
   "town": "橫山鄉",
   "lon": 121.116,
   "lat": 24.72,
   "address": "新竹縣橫山鄉新興村新興街 67 巷 7 號",
   "fee": "免費",
   "hours": "依圖書館公告，出發前請先查",
   "note": "室內，下雨也能來；有兒童書區",
   "tasks": []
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
   "name": "害怕迷霧幽靈",
   "zone": "mist",
   "mood": "scared",
   "idle": "assets/creatures/ghost-idle.svg",
   "calm": "assets/creatures/ghost-calm.svg",
   "appear": "霧好大……我看不清楚自己在哪裡，心怦怦跳。一害怕，霧就變得更大了。",
   "right": "對，我好害怕。說出來以後，霧好像淡了一點。",
   "wrong": "其實我是在害怕，看不清楚的時候會這樣。",
   "calmed": "霧散開了！我看見天空，也看見你們了。",
   "night": "霧要回到山上睡覺了，晚安。"
  },
  "vine": {
   "name": "委屈藤藤",
   "zone": "vine",
   "mood": "sad",
   "idle": "assets/creatures/vine-idle.svg",
   "calm": "assets/creatures/vine-calm.svg",
   "appear": "我跟小葉吵架了，牠都不聽我說完就走掉……我好難過、好委屈，眼淚一直掉，藤蔓也跟著打結，動都動不了！",
   "right": "對，我好委屈。有人懂我，結好像鬆了一點。",
   "wrong": "其實我是又難過又委屈，因為我覺得小葉不聽我說。",
   "calmed": "結解開了！我想去找小葉，先聽牠說，再說我的想法。",
   "night": "藤藤要捲成一圈睡覺了，晚安。"
  },
  "keeper": {
   "name": "緊張貓頭鷹",
   "zone": "cross",
   "mood": "scared",
   "idle": "assets/creatures/keeper-idle.svg",
   "calm": "assets/creatures/keeper-calm.svg",
   "appear": "往左？往右？上次我選錯，風就把葉片吹散了……我好擔心再選錯，緊張到頭一直轉，連一步都不敢走。",
   "right": "對，我好緊張、好擔心。被你們說中，心比較穩了。",
   "wrong": "其實我是在擔心，怕選錯了又害大家受傷。",
   "calmed": "我想清楚了！就算走錯，也可以再回頭。謝謝你們陪我選。",
   "night": "貓頭鷹要守夜囉，你們好好睡。"
  }
 }
};

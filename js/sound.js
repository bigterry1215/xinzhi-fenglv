/* =========================================================
   心之風旅：音效與背景音樂
   ---------------------------------------------------------
   背景音樂與主要音效使用 assets/audio/ 裡的 CC0（公眾領域、免標示）音檔，
   來源與授權見 assets/audio/CREDITS.md。音檔還沒載好或載入失敗時，自動改用瀏覽器 Web Audio 即時合成的版本。
   想換音樂：把新的 mp3 放進 assets/audio/，改下面 FILES 的路徑即可。

   SND.sfx(名稱)：tap 點按、pop 火星、whoosh 風、chime 完成、stamp 蓋章、page 翻頁、
                  star 星星、breathIn 吸氣、breathOut 吐氣、hello 心風獸出現、soft 輕提示
   SND.bgm(主題)：title 開場、village 風車村、story 說故事、tense 小緊張、calm 呼吸放鬆、
                  fire 火光谷、moss 苔石原、mist 迷霧之丘、vine 藤結林、cross 岔路門；null 停止
   聲音設定：全部開 → 只有音效 → 靜音（右上角按鈕），存在這支手機上。
   App 切到背景時音樂自動暫停。
   ========================================================= */
window.SND = (() => {
  let ac = null, master, musicBus, synthBus, sfxBus, echo;
  let mode = +(localStorage.getItem('xfl-sound') || 0); // 0 全開 1 只有音效 2 靜音
  let want = null, cur = null, timer = 0, nextT = 0, step = 0, musicVol;
  /* v0.8 三種聲音各自調整（設定 ⚙️ 裡的滑桿）：m 音樂、s 音效、v 語音。預設把語音調小、音樂音效調大，三種聽起來比較平均 */
  const vol = Object.assign({ m: 0.8, s: 0.9, v: 0.6 }, (() => { try { return JSON.parse(localStorage.getItem('xfl-vol') || '{}'); } catch (e) { return {}; } })());
  const sfxLevel = () => mode < 2 ? vol.s : 0;

  /* v1.2.10 iPhone 的靜音開關：預設會連遊戲音樂一起關掉，切回有聲後音樂常常不回來（蘋果系統的已知問題）。
     所以告訴手機「這是在播音樂」，聲音只由遊戲右上角的喇叭決定。用麥克風時要先放掉，不然手機不給錄音。iOS 17 以前不支援，維持原樣。 */
  let mics = 0;
  function session() { const s = navigator.audioSession; if (!s) return; try { s.type = mics || mode >= 2 ? 'auto' : 'playback'; } catch (e) {} }
  const mic = on => { mics = Math.max(0, mics + (on ? 1 : -1)); session(); };
  if (navigator.audioSession && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    const md = navigator.mediaDevices, ask = md.getUserMedia.bind(md);
    md.getUserMedia = async o => {
      mic(true); let st, n = 0; const free = () => { if (!--n) mic(false); };
      try { st = await ask(o); } catch (e) { mic(false); throw e; }
      st.getTracks().forEach(t => { n++; let done = false; const off = () => { if (!done) { done = true; free(); } }, stop = t.stop.bind(t); t.stop = () => { stop(); off(); }; t.addEventListener('ended', off); });
      return st;
    };
  }

  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    session(); ac = new AC(); const me = ac;
    ac.onstatechange = () => { if (me === ac && ac.state === 'running') sync(); };   /* 真的開始出聲時，補上這一頁該放的音樂 */
    master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination);
    musicBus = ac.createGain(); sfxBus = ac.createGain(); musicVol = ac.createGain(); musicVol.gain.value = vol.m * 1.2;
    musicBus.gain.value = 0; sfxBus.gain.value = sfxLevel();
    // 輕輕的回聲，讓音樂聽起來比較柔
    echo = ac.createDelay(); echo.delayTime.value = 0.27;
    const fb = ac.createGain(); fb.gain.value = 0.22; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(master);
    // 合成音樂經過回聲；錄好的音檔直接出聲，不加回聲
    synthBus = ac.createGain(); synthBus.connect(musicBus); synthBus.connect(echo);
    musicBus.connect(musicVol); musicVol.connect(master); sfxBus.connect(master);
    return true;
  }
  /* v0.8.5 音樂突然消失：iPhone 去拍照、開導航、接電話、錄音之後，聲音引擎會停在 suspended 或 interrupted。
     以前只在 suspended 時叫醒，interrupted 就一直沒聲音。現在只要不是 running 就叫醒，叫醒後音樂沒在播就重新開始。 */
  const wake = () => { if (ac && ac.state !== 'running' && ac.state !== 'closed') { try { const p = ac.resume(); p && p.catch && p.catch(() => {}); } catch (e) {} } };
  function unlock() { if (!init()) return; wake(); preload(); sync(); }
  /* 讓正在放的音樂跟這一頁該放的一致；沒有在放就開始放 */
  function sync() {
    if (!ac || !want || mode !== 0) return;
    if (cur && cur !== want) { stop(); start(want); }   /* 沒聲音的時候換了場景，叫醒後換成這一頁的音樂 */
    else if (!cur || (!srcNode && !timer && !bgmLoading)) { cur = null; start(want); }
  }
  /* v1.2.8 iPhone 關過螢幕後，聲音引擎有時會說自己在播，其實時間停住、沒有聲音。
     所以點畫面後看時間有沒有在走：沒有就先重啟一次，再不行，下次點畫面時整個換新的。 */
  let checkT = 0, bad = 0;
  function check() {
    if (!ac || checkT || mode >= 2) return;
    const me = ac, t = ac.currentTime;
    checkT = setTimeout(() => {
      checkT = 0; if (me !== ac || document.hidden) return;
      if (ac.state === 'running' && ac.currentTime > t) { bad = 0; return sync(); }
      bad++;
      if (bad === 1 && ac.state === 'running') { try { ac.suspend().then(wake, wake); } catch (e) {} }
    }, 500);
  }
  function rebuild() {
    const old = ac; clearInterval(timer); timer = 0; srcNode = null; cur = null; bgmLoading = false; noiseBuf = null; bad = 0; ac = null;
    try { old.onstatechange = null; old.close().catch(() => {}); } catch (e) {}
    unlock();
  }

  /* ---------- 音檔（CC0）：載入一次後留在記憶體，離線時由 sw.js 快取提供 ---------- */
  const A = 'assets/audio/';
  const FILES = {
    bgm: {
      title: 'bgm/title.mp3', village: 'bgm/village.mp3', story: 'bgm/story.mp3', tense: 'bgm/tense.mp3', calm: 'bgm/calm.mp3',
      fire: 'bgm/fire.mp3', moss: 'bgm/moss.mp3', mist: 'bgm/mist.mp3', vine: 'bgm/vine.mp3', cross: 'bgm/cross.mp3'
    },
    // [檔案, 音量]；沒列出的（page、whoosh、breathIn、breathOut）維持合成音
    sfx: {
      tap: ['sfx/tap.mp3', 0.35], soft: ['sfx/soft.mp3', 0.35], pop: ['sfx/pop.mp3', 0.6], chime: ['sfx/chime.mp3', 0.6],
      star: ['sfx/star.mp3', 0.55], stamp: ['sfx/stamp.mp3', 0.8], hello: ['sfx/hello.mp3', 0.5],
      fanfare: ['jingles/fanfare.mp3', 0.9], cheer: ['jingles/fanfare-short.mp3', 0.8], open: ['sfx/open.mp3', 0.5], correct: ['sfx/correct.mp3', 0.55]
    }
  };
  const MUSIC_VOL = 0.7; // v0.8 調大（原本 0.42，跟語音比起來太小聲）
  const bufs = {}, loading = {};
  function load(path) {
    if (bufs[path]) return Promise.resolve(bufs[path]);
    if (!loading[path]) loading[path] = Promise.race([fetch(A + path), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 12000))]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, no) => ac.decodeAudioData(ab, ok, no)))
      .then(b => (bufs[path] = b)).catch(() => { delete loading[path]; return null; });   /* 這次沒抓到就先用合成版，下次再抓一次 */
    return loading[path];
  }
  let preloaded = false;
  function preload() { if (preloaded || !ac) return; preloaded = true; Object.values(FILES.sfx).forEach(([f]) => load(f)); }
  function playBuf(b, bus, vol, loop = false) {
    const src = ac.createBufferSource(); src.buffer = b; src.loop = loop;
    const g = ac.createGain(); g.gain.value = vol; src.connect(g); g.connect(bus); src.start(ac.currentTime + 0.01);
    return src;
  }

  /* ---------- 基本音色 ---------- */
  function tone(f, t, dur, { type = 'sine', vol = 0.2, a = 0.01, bus = sfxBus, f2 = null, q = null } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = o;
    if (q) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = q; o.connect(fl); out = fl; }
    out.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  let noiseBuf = null;
  function noise(t, dur, { vol = 0.15, from = 800, to = 800, type = 'bandpass', q = 1, a = 0.02, bus = sfxBus } = {}) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(from, t); fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.05);
  }
  const bell = (m, t, vol = 0.12, dur = 1.2, bus = sfxBus) => { tone(midi(m), t, dur, { vol, bus }); tone(midi(m + 12), t, dur * 0.5, { vol: vol * 0.3, bus }); };

  /* ---------- 音效 ---------- */
  const SFX = {
    tap: t => tone(900, t, 0.07, { vol: 0.07, f2: 700 }),
    soft: t => tone(660, t, 0.12, { vol: 0.06 }),
    page: t => noise(t, 0.28, { vol: 0.06, from: 3000, to: 1200, type: 'highpass' }),
    pop: t => { tone(500, t, 0.14, { vol: 0.16, f2: 1300, type: 'triangle' }); noise(t, 0.1, { vol: 0.08, from: 2500, to: 4000 }); },
    whoosh: t => { noise(t, 1.3, { vol: 0.18, from: 300, to: 1800, a: 0.4 }); noise(t + 0.3, 1.2, { vol: 0.1, from: 1500, to: 400, a: 0.3 }); },
    chime: t => [72, 76, 79, 84].forEach((m, i) => bell(m, t + i * 0.11, 0.11)),
    star: t => { bell(88, t, 0.08, 0.6); bell(91, t + 0.08, 0.08, 0.8); },
    stamp: t => { tone(140, t, 0.25, { vol: 0.35, f2: 50 }); noise(t, 0.08, { vol: 0.12, from: 1200, to: 600, type: 'lowpass' }); [79, 84].forEach((m, i) => bell(m, t + 0.25 + i * 0.12, 0.08)); },
    hello: t => { tone(330, t, 0.18, { vol: 0.12, f2: 520, type: 'triangle' }); tone(520, t + 0.16, 0.25, { vol: 0.1, f2: 440, type: 'triangle' }); },
    breathIn: t => noise(t, 3, { vol: 0.08, from: 300, to: 1400, a: 1.5, q: 0.7 }),
    breathOut: t => noise(t, 4, { vol: 0.08, from: 1200, to: 250, a: 0.3, q: 0.7 }),
    /* 拿到獎勵：小號般的上行琶音＋和弦＋閃亮的鈴聲 */
    fanfare: t => {
      const n = (m, d, dl, v = 0.13) => { tone(midi(m), t + dl, d, { vol: v, type: 'triangle', a: 0.01 }); tone(midi(m) * 2, t + dl, d * 0.6, { vol: v * 0.25, type: 'square', q: 2500, a: 0.01 }); };
      [[67, 0], [72, 0.12], [76, 0.24]].forEach(([m, dl]) => n(m, 0.18, dl));
      [72, 76, 79, 84].forEach(m => n(m, 1.1, 0.4, 0.09));
      tone(midi(48), t + 0.4, 1.2, { vol: 0.16, type: 'triangle', q: 700 });
      [88, 91, 96, 91, 96].forEach((m, i) => bell(m, t + 0.55 + i * 0.09, 0.05, 0.7));
      noise(t + 0.38, 0.5, { vol: 0.05, from: 6000, to: 9000, type: 'highpass' });
    }
  };
  function sfx(name) {
    if (mode >= 2 || !(SFX[name] || FILES.sfx[name])) return; if (!init()) return;
    wake();
    const f = FILES.sfx[name], b = f && bufs[f[0]];
    let len = 2;
    if (b) { playBuf(b, sfxBus, f[1]); len = b.duration; }
    else { if (f && ac.state === 'running') load(f[0]); if (SFX[name]) SFX[name](ac.currentTime + 0.01); }
    // 慶祝音樂播放時，背景音樂先讓一讓
    if ((name === 'fanfare' || name === 'cheer') && cur) { musicBus.gain.setTargetAtTime(0.08, ac.currentTime, 0.05); musicBus.gain.setTargetAtTime(0.5, ac.currentTime + len, 0.5); }
  }

  /* ---------- 背景音樂：每個主題是一段 8 小節、會循環的小曲子 ----------
     key 主音（MIDI）、scale 音階、prog 和弦（以音階第幾音為根）、bpm 速度、
     lead 主旋律音色、dens 旋律密度、bass 低音型態、seed 讓旋律每次都一樣（像同一首歌） */
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10];
  const THEMES = {
    title:   { key: 65, scale: MAJ, prog: [0, 4, 5, 3], bpm: 88,  lead: 'box',     dens: 0.55, bass: 'soft', seed: 3 },
    village: { key: 60, scale: MAJ, prog: [0, 3, 0, 4], bpm: 100, lead: 'marimba', dens: 0.6,  bass: 'bounce', seed: 7 },
    story:   { key: 62, scale: MAJ, prog: [0, 5, 3, 4], bpm: 70,  lead: 'harp',    dens: 0.35, bass: 'soft', seed: 11 },
    tense:   { key: 57, scale: MIN, prog: [0, 5, 2, 4], bpm: 128, lead: 'pluck',   dens: 0.7,  bass: 'pulse', seed: 5 },
    calm:    { key: 65, scale: MAJ, prog: [0, 3], bpm: 56,        lead: 'box',     dens: 0.18, bass: 'pad', seed: 2 },
    fire:    { key: 67, scale: MAJ, prog: [0, 3, 0, 4], bpm: 108, lead: 'marimba', dens: 0.6,  bass: 'bounce', seed: 13 },
    moss:    { key: 55, scale: MAJ, prog: [0, 5, 3, 4], bpm: 84,  lead: 'wood',    dens: 0.45, bass: 'soft', seed: 17 },
    mist:    { key: 64, scale: MIN, prog: [0, 3, 5, 4], bpm: 68,  lead: 'harp',    dens: 0.3,  bass: 'pad', seed: 19 },
    vine:    { key: 62, scale: MAJ, prog: [0, 4, 5, 3], bpm: 96,  lead: 'pluck',   dens: 0.55, bass: 'bounce', seed: 23 },
    cross:   { key: 58, scale: MAJ, prog: [0, 3, 4, 0], bpm: 90,  lead: 'box',     dens: 0.5,  bass: 'soft', seed: 29 }
  };
  const LEAD = {
    box:     (f, t, d) => { tone(f, t, Math.min(d, 0.9), { vol: 0.07, bus: synthBus }); tone(f * 2, t, 0.3, { vol: 0.02, bus: synthBus }); },
    marimba: (f, t, d) => { tone(f, t, 0.35, { vol: 0.09, bus: synthBus, a: 0.005 }); tone(f * 4, t, 0.06, { vol: 0.015, bus: synthBus }); },
    harp:    (f, t, d) => tone(f, t, Math.min(d * 1.5, 1.6), { vol: 0.07, type: 'triangle', bus: synthBus, a: 0.005, q: 2400 }),
    pluck:   (f, t, d) => tone(f, t, 0.22, { vol: 0.05, type: 'square', bus: synthBus, a: 0.004, q: 1600 }),
    wood:    (f, t, d) => tone(f, t, 0.25, { vol: 0.1, type: 'triangle', bus: synthBus, a: 0.003, q: 1200 })
  };
  function rng(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  function compose(th) {
    // 先把整首寫好：8 小節 × 8 個八分音符
    const r = rng(th.seed), notes = [], deg = n => th.key + 12 + th.scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
    let pos = 2;
    for (let bar = 0; bar < 8; bar++) {
      const root = th.prog[bar % th.prog.length];
      for (let e = 0; e < 8; e++) {
        const strong = e % 4 === 0;
        if (r() < (strong ? th.dens + 0.25 : th.dens)) {
          if (strong) pos = root + [0, 2, 4][Math.floor(r() * 3)] % 5; else pos += [-1, 1, 1, -1, 2, -2, 0][Math.floor(r() * 7)];
          pos = Math.max(-2, Math.min(8, pos));
          const len = strong && r() < 0.4 ? 2 : 1;
          notes.push({ at: bar * 8 + e, m: deg(pos), len });
        }
      }
    }
    // 最後一個音回到主音，循環時比較順
    notes.push({ at: 63, m: th.key + 12, len: 1 });
    return notes;
  }
  let srcNode = null, bgmLoading = false;
  function fadeIn() {
    musicBus.gain.cancelScheduledValues(ac.currentTime);
    musicBus.gain.setValueAtTime(0.0001, ac.currentTime); musicBus.gain.exponentialRampToValueAtTime(0.5, ac.currentTime + 1.2);
  }
  function start(name, synth) {
    if (!init() || mode !== 0) return;
    const file = FILES.bgm[name];
    if (file && !synth) {
      cur = name; clearInterval(timer); timer = 0; bgmLoading = true;
      load(file).then(b => {
        bgmLoading = false;
        if (cur !== name || mode !== 0) return;
        if (!b) return start(name, true); // 載入失敗 → 用合成版
        stopSrc(); srcNode = playBuf(b, musicBus, MUSIC_VOL, true); fadeIn();
      });
      return;
    }
    const th = THEMES[name]; if (!th) return;
    cur = name; step = 0; nextT = ac.currentTime + 0.15;
    th.notes = th.notes || compose(th);
    musicBus.gain.cancelScheduledValues(ac.currentTime);
    musicBus.gain.setValueAtTime(0.0001, ac.currentTime); musicBus.gain.exponentialRampToValueAtTime(0.5, ac.currentTime + 1.2);
    clearInterval(timer);
    timer = setInterval(() => schedule(th), 30);
  }
  function schedule(th) {
    const e8 = 30 / th.bpm;
    while (nextT < ac.currentTime + 0.2) {
      const s = step % 64, bar = Math.floor(s / 8), root = th.prog[bar % th.prog.length];
      const rootM = th.key - 12 + th.scale[root % 5];
      th.notes.filter(n => n.at === s).forEach(n => LEAD[th.lead](midi(n.m), nextT, e8 * n.len));
      if (th.bass === 'bounce' && s % 4 === 0) tone(midi(rootM + (s % 8 ? 7 : 0)), nextT, e8 * 1.6, { vol: 0.1, type: 'triangle', bus: synthBus, q: 600 });
      if (th.bass === 'soft' && s % 8 === 0) tone(midi(rootM), nextT, e8 * 7, { vol: 0.08, type: 'triangle', bus: synthBus, a: 0.08, q: 500 });
      if (th.bass === 'pulse' && s % 2 === 0) tone(midi(rootM), nextT, e8 * 0.8, { vol: 0.06, type: 'square', bus: synthBus, q: 400 });
      if ((th.bass === 'pad' || th.lead === 'harp' || th.bass === 'soft') && s % 16 === 0) {
        [0, 2, 4].forEach(k => { const m = th.key + th.scale[(root + k) % 5]; tone(midi(m), nextT, e8 * 15, { vol: 0.025, type: 'sine', bus: synthBus, a: e8 * 4 }); });
      }
      nextT += e8; step++;
    }
  }
  function stopSrc(delay = 0) { if (srcNode) { try { srcNode.stop(ac.currentTime + delay); } catch (e) {} srcNode = null; } }
  function stop() {
    clearInterval(timer); timer = 0; cur = null; if (ac) stopSrc(0.6);
    if (ac && musicBus) { musicBus.gain.cancelScheduledValues(ac.currentTime); musicBus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3); }
  }
  function bgm(name) {
    want = name || null;
    if (!want) return stop();
    if (cur === want) return;
    if (!ac || ac.state !== 'running') return; // 等第一次點畫面（unlock）再開始；引擎醒來時 sync() 也會補上
    if (cur) { stop(); setTimeout(() => { if (want === name && cur !== name) start(name); }, 600); } else start(name);
  }


  /* ---------- AI 配音：用手機內建的中文語音（免費、不用網路帳號） ----------
     每個角色用不同的音高和速度，聽起來像不同的人。
     畫面上的對話框會自動加一個 🔈，點了就念；小風和心風獸第一次開口時會自動念。
     v1.2.8 開頭的故事也自動念：以前故事頁要自己按 🔈，聽起來就像有些地方有聲音、有些地方沒有。 */
  const VOICE = {
    narr:   { pitch: 1.0,  rate: 0.8 },
    wisp:   { pitch: 1.2,  rate: 0.85 },
    dragon: { pitch: 0.8,  rate: 0.88 },
    giant:  { pitch: 0.6,  rate: 0.72 },
    ghost:  { pitch: 1.2,  rate: 0.75 },
    vine:   { pitch: 1.15, rate: 0.82 },
    keeper: { pitch: 0.95, rate: 0.78 }
  };
  let zhVoice = null;
  const pickVoice = () => {
    if (!window.speechSynthesis) return null;
    const vs = speechSynthesis.getVoices();
    zhVoice = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
    return zhVoice;
  };
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  /* queue：同一個畫面有兩句要自動念時，排隊念完，不會互相打斷 */
  let sayN = 0, primed = false, holdU = [];
  function say(text, who = 'narr', queue = false) {
    const sy = window.speechSynthesis; if (mode >= 2 || !sy || !text || vol.v <= 0) return;
    const busy = sy.speaking || sy.pending; if (!queue) sayN++;
    const n = sayN, u = new SpeechSynthesisUtterance(text.replace(/[「」『』]/g, '').replace(/…+/g, '，').replace(/～/g, ''));
    const v = VOICE[who] || VOICE.narr; u.pitch = v.pitch; u.rate = v.rate; u.lang = 'zh-TW'; u.volume = vol.v;
    if (zhVoice || pickVoice()) u.voice = zhVoice;
    holdU = queue ? [...holdU, u] : [u];   /* 留著，Safari 才不會念到一半把它收掉 */
    let began = false; u.onstart = () => { began = true; };
    u.onend = u.onerror = () => { began = true; if (!sy.pending) unduck(); };
    const speak = () => {
      if (n !== sayN) return;
      if (cur && musicBus) {
        musicBus.gain.setTargetAtTime(0.25, ac.currentTime, 0.2);
        /* iPhone 換頁取消念稿時常常不會通知「念完了」，音樂就一直壓得很小；多一個保險：預估念完的時間一到就恢復 */
        clearTimeout(duckT); duckT = setTimeout(unduck, 2500 + u.text.length * 380 / v.rate);
      }
      if (sy.paused) sy.resume();
      sy.speak(u);
      /* 有時候 iPhone 會默默漏掉一句：1.5 秒後還沒開始就再念一次 */
      setTimeout(() => { if (!began && n === sayN && !document.hidden && !sy.speaking) { sy.cancel(); sy.speak(u); } }, 1500);
    };
    /* 剛取消就馬上念，iPhone 會整句不見，所以隔一下下 */
    if (busy && !queue) { sy.cancel(); setTimeout(speak, 80); } else speak();
  }
  /* 手機規定第一次出聲要在手指點下去的時候：先念一句空的，之後才能自動念 */
  function prime() { if (primed || !window.speechSynthesis) return; primed = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'zh-TW'; speechSynthesis.speak(u); } catch (e) {} }
  let duckT = 0;
  function unduck() { clearTimeout(duckT); if (cur && ac && musicBus) musicBus.gain.setTargetAtTime(0.5, ac.currentTime, 0.4); }
  const hush = () => { sayN++; if (window.speechSynthesis) { const was = speechSynthesis.speaking || speechSynthesis.pending; speechSynthesis.cancel(); if (was) unduck(); } };
  const whoOf = el => el.dataset.who || (el.closest('[data-who]') || {}).dataset?.who
    || (el.classList.contains('wisp-bubble') ? 'wisp' : el.classList.contains('story-text') ? 'narr' : document.body.dataset.who || 'narr');
  const textOf = el => { const c = el.cloneNode(true); c.querySelectorAll('.say').forEach(x => x.parentNode.removeChild(x)); return c.textContent.trim(); };
  function decorate(root) {
    if (!root.querySelectorAll) return;
    const list = [...root.querySelectorAll('.bubble, .wisp-bubble, .story-text, .speak')];
    if (root.matches && root.matches('.bubble, .wisp-bubble, .story-text, .speak')) list.push(root);
    list.forEach(el => {
      if (el.querySelector(':scope > .say')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'say'; b.textContent = '🔈'; b.setAttribute('aria-label', '念給我聽');
      b.onclick = e => { e.stopPropagation(); e.preventDefault(); say(textOf(el), whoOf(el)); };
      el.appendChild(b);
      if (el.dataset.auto !== undefined && !el.dataset.said) { el.dataset.said = '1'; const go = () => { if (!document.body.contains(el) || document.querySelector('.back-pop') || (!el.closest('.overlay') && document.querySelector('.overlay'))) return; if (document.body.classList.contains('shot-q')) return setTimeout(go, 150); auto(el); }; setTimeout(go, 350); /* 運鏡中先不念，等文字出現 */ }
    });
  }
  let lastEl = null;
  function auto(el) {
    const same = lastEl && lastEl !== el && lastEl.isConnected && lastEl.closest('.overlay') === el.closest('.overlay');
    lastEl = el; say(textOf(el), whoOf(el), !!same);
  }
  /* 打開聲音、或離開一下再回來：把畫面上這一句念一次 */
  function readNow() {
    const os = document.querySelectorAll('.overlay'), root = os.length ? os[os.length - 1] : document.getElementById('app');
    const el = root && root.querySelector('[data-auto]'); if (el) { lastEl = null; auto(el); }
  }
  new MutationObserver(ms => ms.forEach(m => {
    m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.classList.contains('say')) decorate(n); });
    if (m.type === 'childList' && m.target.nodeType === 1 && m.target.matches('.bubble, .wisp-bubble, .story-text, .speak') && ![...m.addedNodes].some(n => n.classList && n.classList.contains('say'))) { delete m.target.dataset.said; decorate(m.target); }
  })).observe(document.documentElement, { childList: true, subtree: true });

  function setMode(m) {
    const was = mode;
    mode = m; localStorage.setItem('xfl-sound', String(m)); session();
    if (ac) sfxBus.gain.value = sfxLevel();
    if (m === 2) hush();
    if (m === 0) { unlock(); check(); if (was === 2) readNow(); } else stop();
    paintBtn();
  }
  const LABEL = ['🔊', '🎵̸', '🔇'], TITLE = ['聲音：全部開', '聲音：只有音效', '聲音：靜音'];
  function paintBtn() { const b = document.getElementById('snd'); if (b) { b.textContent = mode === 1 ? '🔉' : LABEL[mode]; b.title = TITLE[mode]; b.setAttribute('aria-label', TITLE[mode]); } }
  function mountBtn() {
    if (document.getElementById('snd')) return;
    const b = document.createElement('button'); b.id = 'snd'; b.className = 'snd-btn';
    b.onclick = e => { e.stopPropagation(); setMode((mode + 1) % 3); const tip = document.createElement('div'); tip.className = 'toast'; tip.textContent = TITLE[mode]; document.body.appendChild(tip); setTimeout(() => tip.remove(), 1600); };
    document.body.appendChild(b); paintBtn();
  }

  // 第一次點畫面才能出聲（手機規定）；所有按鈕都有輕輕的點按聲
  document.addEventListener('pointerdown', e => {
    unlock();
    const btn = e.target.closest && e.target.closest('button');
    if (btn && btn.id !== 'snd' && !btn.classList.contains('spark')) sfx('tap');
  }, true);
  /* iPhone 的「手指剛碰到」不算點擊，叫不醒聲音；放開、點擊時要再叫一次，不然會像沒開聲音 */
  ['touchend', 'click'].forEach(k => document.addEventListener(k, () => { if (bad >= 2 && ac) rebuild(); else unlock(); prime(); check(); }, true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush();
    if (!ac) return;
    if (document.hidden) { try { ac.suspend(); } catch (e) {} } else wake();
  });
  /* 從別的 app 回來：iPhone 有時候要等手指點一下才肯出聲，下一次點畫面時 unlock() 會補上 */
  window.addEventListener('pageshow', wake);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountBtn); else mountBtn();

  function setVol(k, x) {
    vol[k] = Math.max(0, Math.min(1, +x || 0)); localStorage.setItem('xfl-vol', JSON.stringify(vol));
    if (!ac) return;
    if (k === 'm') musicVol.gain.setTargetAtTime(vol.m * 1.2, ac.currentTime, 0.05);
    if (k === 's') sfxBus.gain.value = sfxLevel();
  }
  /* 從別的 app 回來、按了「繼續」以後 */
  const back = () => { unlock(); check(); setTimeout(readNow, 300); };
  return { sfx, bgm, say, hush, back, mic, setMode, setVol, vol, get mode() { return mode; }, get info() { return { state: ac && ac.state, want, cur, playing: !!(srcNode || timer), gain: musicBus && musicBus.gain.value }; } };
})();

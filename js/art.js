/* 心之風旅：程式繪製的暫代美術（之後可換成正式圖檔） */
window.ART = (() => {
  const s = (vb, body) => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;

  /* 五區圖示 */
  /* v0.6.2 水彩圖示（assets/ic），鍵名不變 */
  const zoneIcon = { cloud: '<img src="assets/ic/cloud.webp" alt="" class="ic-img">', flame: '<img src="assets/ic/flame.webp" alt="" class="ic-img">', leaf: '<img src="assets/ic/leaf.webp" alt="" class="ic-img">', knot: '<img src="assets/ic/knot.webp" alt="" class="ic-img">', compass: '<img src="assets/ic/compass.webp" alt="" class="ic-img">' };

  /* 底部導覽：捲軸地圖、背袋、小屋、信、風車村 */
  const nav = { go: '<img src="assets/ic/scroll.webp" alt="" class="ic-img">', pass: '<img src="assets/ic/passport.webp" alt="" class="ic-img">', bag: '<img src="assets/ic/bag.webp" alt="" class="ic-img">', home: '<img src="assets/ic/house.webp" alt="" class="ic-img">', mail: '<img src="assets/ic/mail.webp" alt="" class="ic-img">', vill: '<img src="assets/ic/village.webp" alt="" class="ic-img">' };

  /* 心情臉：v0.6.4 水彩圖 assets/mood/<id>.webp（color 參數保留相容） */
  function mood(id, color) {
    return `<img src="assets/mood/${id}.webp" alt="" class="mood-img">`;
  }


  /* 配飾：每個部位一件。舊存檔只有一個 acc 編號，就換算成新的部位 */
  const C = () => (window.CONTENT && window.CONTENT.AVATAR) || {};
  function wearOf(a) {
    if (a && a.wear) return a.wear;
    const id = a && a.acc != null ? (C().accOld || [])[a.acc] : null, it = id && (C().accItems || {})[id];
    return it ? { [it.slot]: id } : {};
  }

  /* 角色：kid=小旅人、guide=嚮導 */
  /* v0.7 水彩分層人物（Canva 畫）：膚色、衣服、頭髮用 feColorMatrix 染色，保留筆觸 */
  const PAINT = { kid: { dir: 'assets/av/kid/', cw: 320, ch: 680, x: 14.7, w: 70.6, h: 150, H: 150, feet: [39.8, 61.3, 147], shoeY: 124 },
    guide: { dir: 'assets/av/guide/', cw: 288, ch: 720, x: 10, w: 80, h: 200, H: 200, headY: 4.5, headOff: [[0, 0], [0, 0], [-1.6, -3], [0, 0], [0, 0]], shoulder: 'M30.9 73.5 L31.2 71.6 C33 68.4 37.5 66.6 43.5 65.9 Q50 65.4 56.5 65.9 C62.5 66.6 67 68.4 68.8 71.6 L69.1 73.5 L63.5 68.6 L36.5 68.6 Z', shoulderUp: 4.6, feet: [40.5, 64, 197], shoeY: 168 } };
  const ACC = { kid: {
    hat: [22, -4, 56], star: [58, 14, 18], leafcrown: [24, -1.5, 52, 'ring', .5], glasses: [0, 0, 0, 'eyes'], scarf: [29.5, 47.5, 41, 'neck'], knot: [37, 60, 26],
    bracelet: [71.6, 92.6, 0, 'wrist'], lantern: [63, 91.5, 28, 'grip'], cloudcape: [24.3, 44.6, 51, 'cape'], pouch: [46.5, 78.4, 24, 'waist'],
    boots: [0, 0, 27, 'feet', 119.6], owlboots: [0, 0, 28, 'feet', 122.2], windpal: [72, 10, 26] },
    guide: {   /* v0.8.2 卡通大頭版嚮導（約 3.7 頭身，比小旅人高 1.3 倍） */
    hat: [29.5, -1, 48], star: [60, 18, 14], leafcrown: [31, 0, 44, 'ring', .5], glasses: [0, 0, 0, 'eyes'], scarf: [31, 55, 38, 'neck'], knot: [38.5, 62, 22],
    bracelet: [73.8, 114.6, 0, 'wrist', -16, 2.6], lantern: [61, 116, 26, 'grip'], cloudcape: [18.5, 49.5, 63, 'cape'], pouch: [45.5, 92.2, 22, 'waist'],
    boots: [0, 0, 31, 'feet', 164.8], owlboots: [0, 0, 34, 'feet', 165.8], windpal: [72, 10, 24] } };
  /* 穿在身上用的圖（v0.7.2）：圖示是「拿在手上看」的樣子，穿上身要換成合理的樣子。
     feet：<id>-1.webp 是單隻鞋（右腳），左腳鏡像；原本的鞋子會被遮掉。
     pack：背包放在身體正後方（從正面只看到兩側和提把），前面畫兩條肩帶。
     有 Canva 畫好的整雙穿戴圖時放 assets/acc/<id>-worn-<kid|guide>.webp（跟 assets/av/<kind> 同一張畫布），在 WORN 列出來就會改用它；第 5 個數字是原本鞋子要遮掉的高度（剛好在新鞋上緣）。 */
  const WORN = new Set(['boots', 'owlboots']);   /* Canva 畫好的整雙穿戴圖（每種身形一張：<id>-worn-kid / -guide） */
  /* 穿上鞋子：鞋口（橢圓）的位置，畫布像素 [中心 y, 半高, [[左腳中心 x, 半寬], [右腳…]]]。
     畫法：整雙鞋 → 身體（小腿伸到鞋口底）→ 再畫一次鞋口前緣以下的部分（扣掉鞋口裡面）。
     所以鞋口後緣被小腿擋住、前緣蓋在小腿前面，看起來是穿進去的。 */
  const RIM = {   /* 鞋子已經對準兩條腿的中心（kid 117／206、guide 112.5／193） */
    'boots-kid': [545, 7, [[117, 20], [206, 20]]], 'owlboots-kid': [555, 5, [[117, 18], [206, 18]]],
    'boots-guide': [567, 6.7, [[112.5, 22], [193, 22]]], 'owlboots-guide': [572, 5.5, [[112.5, 22], [193, 22]]] };
  /* 每種髮型的臉不完全在同一個位置（嚮導尤其明顯）：兩眼中心 [x, y] 與兩眼距離，眼鏡照這個對準 */
  const EYES = { kid: [[50, 42.2, 16.2], [50.4, 42.1, 16.1], [50.1, 42.1, 16.6], [50.1, 42.1, 16.3], [49.9, 42.2, 16.1]],
    guide: [[49.2, 41.3, 15], [52.5, 41.3, 15.8], [50, 46.3, 14.2], [48.3, 44.6, 15.9], [48.1, 42.9, 16.3]] };
  /* v0.8.7 眼鏡用：重新量過嚮導每個髮型的眼睛中心（舊的 EYES 還留給帽子對位用，帽子不會跟著跑掉） */
  const GLS = { guide: [[51.6, 41.0, 15.3], [54.4, 41.0, 16.0], [52.1, 45.8, 13.8], [50.5, 43.2, 16.4], [50.8, 42.1, 17.3]] };
  let SEQ = 0;
  const STRAP = {};
  function tintF(id, hex) {
    const h = (hex || '#888888').replace('#', ''), c = [0, 2, 4].map(i => (parseInt(h.substr(i, 2), 16) / 255 * 2).toFixed(3));
    return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${c[0]} 0 0 0 0 0 ${c[1]} 0 0 0 0 0 ${c[2]} 0 0 0 0 0 1 0"/></filter>`;
  }
  function painted(a, kind) {
    const P = PAINT[kind], d = P.dir, hi = Math.max(0, Math.min(4, a.hair | 0));
    const hc = a.hc === '#cfc8bd' ? '#b0a99e' : (a.hc || '#4a3426');
    const k = 'p' + (a.skin + hc + a.outfit).replace(/#/g, '');
    /* v0.8.7 嚮導的頭往下移一點，接上身體的脖子（原本兩層脖子中間露出一段淡色，看起來脖子很長、頭像浮著） */
    /* v0.8.8 捲捲頭的頭在原圖裡偏右下，單獨往左上挪，對齊身體中線 */
    const HO = (P.headOff || [])[hi] || [0, 0], HX = HO[0];
    const HY = (P.headY || 0) + HO[1], mk = HY ? 'xn' + (++SEQ) : '', sc = P.shoulder ? 'xs' + (++SEQ) : '';
    /* 馬尾的髮尾垂在肩膀後面（用同一個衣服遮罩），不會有一條白線壓在衣服上。
       v0.8.8 嚮導的衣服上緣原本是一條平平的橫線，肩膀上半部是空的。用同一件衣服往上挪一點，只露出脖子到肩膀那段圓弧，把肩膀補回來 */
    const im = (n, f, y = 0, x = 0) => `<image href="${d}${n}.webp" x="${P.x + x}" y="${y}" width="${P.w}" height="${P.h}"${f ? ` filter="url(#${k}${f})"` : ''}/>`;
    const w = wearOf(a), A = ACC[kind]; let back = '', waist = '', front = '', neck = '', strap = '', shoes = false, shoeY = P.shoeY, feetBack = '', defs = '', ringFront = '';
    (C().accSlots || []).forEach(([slot]) => {
      const id = w[slot]; let g = id && A[id]; if (!g) return;
      if (WORN.has(id)) {
        const img = `<image href="assets/acc/${id}-worn-${kind}.webp" x="${P.x}" y="0" width="${P.w}" height="${P.h}"/>`, r = g[3] === 'feet' && RIM[id + '-' + kind];
        if (!r) { front += img; if (g[3] === 'feet') { shoes = true; if (g[4]) shoeY = g[4]; } return; }
        const sx = P.w / P.cw, sy = P.h / P.ch, X = v => (P.x + v * sx).toFixed(2), Y = v => (v * sy).toFixed(2), [cy, ry, feet] = r, u = 'xr' + (++SEQ);
        const lips = feet.map(([cx, rx]) => `M${X(cx - rx)} ${Y(cy)} A${(rx * sx).toFixed(2)} ${(ry * sy).toFixed(2)} 0 0 0 ${X(cx + rx)} ${Y(cy)} Z`).join(' ');
        defs += `<clipPath id="${u}"><path clip-rule="evenodd" d="M-20 ${Y(cy)} H120 V${P.H + 20} H-20 Z ${lips}"/></clipPath>`;
        feetBack += img; front = `<g clip-path="url(#${u})">${img}</g>` + front;
        shoes = true; shoeY = +Y(cy + ry); return;
      }
      if (g[3] === 'eyes') {   /* 眼鏡：鏡片中心距 = 圖寬一半，對準兩隻眼睛 */
        const [ex, ey, sp] = (GLS[kind] || EYES[kind])[hi], sz = sp * 2.02;
        front += `<image href="assets/acc/${id}-worn.webp" x="${(ex + HX - sz / 2).toFixed(2)}" y="${(ey + HY - sz * .497).toFixed(2)}" width="${sz.toFixed(2)}" height="${sz.toFixed(2)}"/>`; return;
      }
      /* 頭上的東西（帽子、髮夾、皇冠）跟著這個髮型的臉位置移動；座標是照 1 號髮型調的 */
      const onHead = slot === 'head', E = (GLS[kind] || EYES[kind]), hx = onHead ? E[hi][0] - E[1][0] : 0, hy = onHead ? E[hi][1] - E[1][1] : 0;
      if ((onHead || slot === 'neck') && (hx || hy || HY || HX)) g = [g[0] + hx + HX, g[1] + hy + HY, ...g.slice(2)];
      const t = `<image href="assets/acc/${id}.webp" x="${g[0]}" y="${g[1]}" width="${g[2]}" height="${g[2]}"/>`;
      if (g[3] === 'back') back += t;
      else if (g[3] === 'cape') neck += t.replace(`${id}.webp`, `${id}-worn.webp`);   /* -worn：中間內裡挖空，露出身上的衣服 */   /* v0.8.6 雲朵披風：從正面包住肩膀和上手臂，畫在身體和頭之間（下巴蓋住領子），手上的東西照樣畫在最前面 */
      else if (g[3] === 'pack') {   /* 背在背上：本體在身體後面，前面兩條肩帶 */
        const [c1, c2] = STRAP[id] || ['#8a6a4a', '#5a4030'];   /* 背包本體完全在身體後面，從正面看不到，只畫兩條背帶 */
        const sp = ([x0, y0, x1, y1]) => `M${x0} ${y0} Q${x0 + (x1 - x0) * .2} ${(y0 + y1) / 2} ${x1} ${y1}`;   /* 肩帶：從肩膀上緣沿著胸前往下 */
        strap += `<g fill="none" stroke-linecap="round">${[g[4], g[5]].map(l => `<path d="${sp(l)}" stroke="${c2}" stroke-width="3.6"/><path d="${sp(l)}" stroke="${c1}" stroke-width="2.2"/>`).join('')}</g>`;
      }
      else if (g[3] === 'wrist') {   /* 手環：在手腕上畫一圈彩色珠子（前半圈），看起來是戴在手上 */
        const cols = ['#C9614A', '#E0A93F', '#6E9A5A', '#5B86A8', '#C9614A', '#E0A93F', '#6E9A5A'];
        const rx = g[5] || 3;   /* g[4]：跟著手臂斜度轉；g[5]：手腕半寬 */
        front += `<g stroke="#5a3a24" stroke-width=".25"${g[4] ? ` transform="rotate(${g[4]} ${g[0]} ${g[1]})"` : ''}>${cols.map((c, i) => { const t = Math.PI * (i / (cols.length - 1)); return `<circle cx="${(g[0] - Math.cos(t) * rx).toFixed(2)}" cy="${(g[1] + Math.sin(t) * 1).toFixed(2)}" r="1.05" fill="${c}"/>`; }).join('')}</g>`;
      }
      else if (g[3] === 'grip') {   /* 提在手上：整個先畫在身體後面（手指蓋住提把），提把以下再畫一次在前面，不會被腿擋住 */
        const u = 'xg' + (++SEQ);
        defs += `<clipPath id="${u}"><rect x="-20" y="${(g[1] + g[2] * .3).toFixed(2)}" width="140" height="${P.H}"/></clipPath>`;
        back += t; front = `<g clip-path="url(#${u})">${t}</g>` + front;
      }
      else if (g[3] === 'ring') {   /* 戴在頭上一圈（葉子皇冠）：後半圈被頭擋住，前半圈蓋在額頭前面 */
        const mid = g[1] + g[2] * g[4], u = 'xc' + (++SEQ);
        defs += `<clipPath id="${u}"><rect x="-20" y="${mid.toFixed(2)}" width="140" height="${P.H}"/></clipPath>`;
        neck += t; ringFront += `<g clip-path="url(#${u})">${t}</g>`;
      }
      else if (g[3] === 'waist') {   /* 腰包：只留包包本體掛在皮帶下面（圖上自己的細帶子剪掉，不會變成兩條皮帶、也不會蓋到手臂），畫在身體上、披風和手上東西的後面 */
        const u = 'xw' + (++SEQ), S = g[2];
        defs += `<clipPath id="${u}"><rect x="${(g[0] + S * .338).toFixed(2)}" y="${(g[1] + S * .385).toFixed(2)}" width="${(S * .415).toFixed(2)}" height="${(S * .36).toFixed(2)}"/></clipPath>`;
        waist += `<g clip-path="url(#${u})">${t}</g>`;
      }
      else if (g[3] === 'neck') neck += t;   /* 圍巾畫在身體和頭之間：下巴蓋住圍巾上緣，看起來是圍在脖子上 */
      else if (g[3] === 'feet') {   /* 單隻鞋的圖，原本的鞋子遮掉（整雙換掉）。feet 是兩條腿的中心 */
        shoes = true;
        const H = g[2], W = H * .724, y = P.feet[2] - H + 1, u = `assets/acc/${id}-1.webp`;
        /* 單隻鞋的原圖鞋尖朝左：左腳照原圖、右腳鏡像，兩隻鞋尖都朝外，跟原本的鞋子一樣 */
        front += `<image href="${u}" x="${(P.feet[0] - .58 * W).toFixed(1)}" y="${y.toFixed(1)}" width="${W.toFixed(1)}" height="${H}"/>`
               + `<g transform="translate(${(P.feet[1] * 2).toFixed(1)} 0) scale(-1 1)"><image href="${u}" x="${(P.feet[1] - .58 * W).toFixed(1)}" y="${y.toFixed(1)}" width="${W.toFixed(1)}" height="${H}"/></g>`;
      }
      else front += t;
    });
    /* v0.9.3 補縫：hb／sb 是每個頭的「底色」（用程式量出來：頭髮、皮膚、五官三層合起來之間的透明縫和小洞），頭髮色、膚色各一張，墊在最下面，背景就不會從縫裡透出來 */
    /* v0.9.2 眨眼：眼皮是兩個膚色橢圓加一條睫毛線，平常收起來（scaleY 0），CSS 偶爾讓它闔上一下。位置照眼鏡用的兩眼中心（GLS／EYES），跟著頭的位移 */
    const [lx, ly, lsp] = (GLS[kind] || EYES[kind])[hi], lr = lsp * (kind === 'guide' ? .26 : .3), lh = lsp * (kind === 'guide' ? .22 : .27), ldy = lsp * (kind === 'guide' ? .01 : .09);
    const lum = [1, 3, 5].reduce((t, i) => t + parseInt(a.skin.substr(i, 2), 16), 0) / 765, lw = Math.max(0, (lum - .55) * .9);
    const lsk = '#' + [1, 3, 5].map(i => Math.round(parseInt(a.skin.substr(i, 2), 16) * (1 - lw) + 255 * lw).toString(16).padStart(2, '0')).join('');
    const lids = `<g class="lids">${[-1, 1].map(sd => { const cx = (lx + HX + sd * lsp / 2).toFixed(2), cy = (ly + HY + ldy).toFixed(2);
      return `<g class="lid" style="transform-origin:${cx}px ${(ly + HY + ldy - lh).toFixed(2)}px"><ellipse cx="${cx}" cy="${cy}" rx="${lr.toFixed(2)}" ry="${lh.toFixed(2)}" fill="${lsk}"/><path d="M${(+cx - lr * .95).toFixed(2)} ${(+cy + lh * .55).toFixed(2)} q${(lr * .95).toFixed(2)} ${(lh * .5).toFixed(2)} ${(lr * 1.9).toFixed(2)} 0" fill="none" stroke="#3b2a20" stroke-width="${(lr * .16).toFixed(2)}" stroke-linecap="round"/></g>`; }).join('')}</g>`;
    /* aspect-ratio：iPhone Safari 在自動寬度的容器裡會把沒有寬度的 SVG 縮成一個小點（v0.8.5） */
    return `<svg viewBox="0 0 100 ${P.H}" class="person ${kind} painted" style="overflow:visible;aspect-ratio:100/${P.H}" aria-hidden="true">
      <g class="gnd"><defs><radialGradient id="gndp"><stop offset="0" stop-color="#2F3A10" stop-opacity=".6"/><stop offset=".6" stop-color="#2F3A10" stop-opacity=".3"/><stop offset="1" stop-color="#2F3A10" stop-opacity="0"/></radialGradient></defs><ellipse cx="60" cy="${P.H - 4}" rx="42" ry="7" fill="url(#gndp)"/><ellipse cx="51" cy="${P.H - 3}" rx="27" ry="4.5" fill="url(#gndp)"/></g>
      <defs>${tintF(k + 's', a.skin)}${tintF(k + 'c', a.outfit)}${tintF(k + 'h', hc)}${sc ? `<clipPath id="${sc}"><path d="${P.shoulder}"/></clipPath>` : ''}${HY ? `<filter id="${k}k"><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter><mask id="${mk}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="${P.H + 40}"><rect x="-20" y="-20" width="140" height="${P.H + 40}" fill="#fff"/><image href="${d}b-shirt.webp" x="${P.x}" y="0" width="${P.w}" height="${P.h}" filter="url(#${k}k)"/></mask><mask id="${mk}h" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="${P.H + 40}"><rect x="-20" y="-20" width="140" height="${P.H + 40}" fill="#fff"/><image href="${d}b-shirt.webp" x="${P.x}" y="0" width="${P.w}" height="${P.h}" filter="url(#${k}k)"/>${sc ? `<image href="${d}b-shirt.webp" x="${P.x}" y="${-P.shoulderUp}" width="${P.w}" height="${P.h}" filter="url(#${k}k)" clip-path="url(#${sc})"/>` : ''}</mask>` : ''}</defs>
      <ellipse cx="50" cy="${P.H - 4}" rx="24" ry="4.5" fill="#5a403022"/>
      ${shoes ? `<clipPath id="xns${++SEQ}"><rect x="-20" y="-20" width="140" height="${shoeY + 20}"/></clipPath>` : ''}${defs}
      ${back}${feetBack}<g${shoes ? ` clip-path="url(#xns${SEQ})"` : ''}>${im('b-fix')}${im('b-skin', 's')}${im('b-shirt', 'c')}${sc ? `<g clip-path="url(#${sc})">${im('b-shirt', 'c', -P.shoulderUp)}</g>` : ''}</g>${waist}${strap}${neck}${HY ? `<g mask="url(#${mk}${hi === 1 ? 'h' : ''})">` : ''}${im('h' + hi + '-hb', 'h', HY, HX)}${HY ? '</g>' : ''}${HY ? `<g mask="url(#${mk})">` : ''}${im('h' + hi + '-sb', 's', HY, HX)}${im('h' + hi + '-fix', '', HY, HX)}${im('h' + hi + '-skin', 's', HY, HX)}${HY ? '</g>' : ''}${HY && hi === 1 ? `<g mask="url(#${mk}h)">${im('h1-hair', 'h', HY, HX)}</g>` : im('h' + hi + '-hair', 'h', HY, HX)}${lids}${ringFront}${front}<image class="gnd gnd-g" href="assets/fx/grass-meadow.webp" x="13" y="${P.H - 10}" width="76" height="11.4"/></svg>`;
  }

  function person(a, kind) {
    if (PAINT[kind]) return painted(a, kind);
    const tall = kind === 'guide';
    const H = tall ? 200 : 150, headR = tall ? 30 : 32, headY = tall ? 46 : 52;
    const skin = a.skin, cloth = a.outfit, hairC = a.hc || '#4a3426';
    const hair = [
      `<path d="M${50 - headR} ${headY} q0-${headR + 6} ${headR} -${headR + 6} q${headR} 0 ${headR} ${headR + 6} q-10-14-${headR} -14 q-${headR - 10} 0-${headR} 14z" fill="${hairC}"/>`,
      `<path d="M${50 - headR} ${headY} q0-${headR + 6} ${headR} -${headR + 6} q${headR} 0 ${headR} ${headR + 6} q-10-14-${headR} -14 q-${headR - 10} 0-${headR} 14z" fill="${hairC}"/><path d="M${50 + headR - 4} ${headY - 10} q22 8 14 34 q-6-18-16-22z" fill="${hairC}"/>`,
      `<g fill="${hairC}">${[...Array(7)].map((_, i) => `<circle cx="${50 - headR + 4 + i * (headR * 2 - 8) / 6}" cy="${headY - headR + 6 + (i % 2) * 4}" r="${headR / 3.2}"/>`).join('')}</g>`,
      `<path d="M${50 - headR} ${headY} q0-${headR + 6} ${headR} -${headR + 6} q${headR} 0 ${headR} ${headR + 6} q-10-14-${headR} -14 q-${headR - 10} 0-${headR} 14z" fill="${hairC}"/><circle cx="50" cy="${headY - headR - 8}" r="${headR / 2.4}" fill="${hairC}"/>`,
      `<path d="M${50 - headR - 4} ${headY + headR + 6} V${headY} q0-${headR + 8} ${headR + 4} -${headR + 8} q${headR + 4} 0 ${headR + 4} ${headR + 8} V${headY + headR + 6} h-10 V${headY} q-4-12-${headR - 6} -12 q-${headR - 2} 0-${headR - 6} 12 V${headY + headR + 6}z" fill="${hairC}"/>`
    ][a.hair] || '';
    const bodyTop = headY + headR - 4;
    const armL = tall ? 60 : 46, handY = bodyTop + 18 + armL * 0.985;   /* 手腕大約的位置（手臂斜 10 度） */
    const w = wearOf(a), legTop = H - 40, torsoBot = H - 40;
    /* 每個部位一件，可以同時戴。back 畫在身體後面，其他畫在前面 */
    const DRAW = {
      hat:       () => `<path d="M${50 - headR - 6} ${headY - headR + 10} h${headR * 2 + 12} l-8-8 q-${headR - 8}-${headR - 4}-${headR * 2 - 8} 0z" fill="#E0833F"/>`,
      star:      () => `<path d="M${50 + headR - 12} ${headY - headR + 8} l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#F2C14E"/>`,
      leafcrown: () => `<g fill="#86A367" stroke="#5E7D45" stroke-width="1.5">${[-2, -1, 0, 1, 2].map(k => `<path d="M${50 + k * headR / 2.6} ${headY - headR + 6} q-6-12 0-20 q6 8 0 20z" transform="rotate(${k * 14} ${50 + k * headR / 2.6} ${headY - headR + 6})"/>`).join('')}</g>`,
      glasses:   () => `<g fill="none" stroke="#3b2a20" stroke-width="2.2"><circle cx="${50 - headR / 2.6}" cy="${headY + 4}" r="8"/><circle cx="${50 + headR / 2.6}" cy="${headY + 4}" r="8"/><path d="M${50 - headR / 2.6 + 8} ${headY + 3} h${headR / 1.3 - 16}"/></g>`,
      scarf:     () => `<path d="M${50 - headR + 6} ${headY + headR - 2} q${headR - 6} 12 ${headR * 2 - 12} 0 l-2 10 q-${headR - 8} 10-${headR * 2 - 16} 0z" fill="#B8643E"/><rect x="${50 + 6}" y="${headY + headR + 4}" width="9" height="22" rx="3" fill="#B8643E"/>`,
      knot:      () => `<path d="M${50 - 16} ${bodyTop + 6} q16 22 32 0" fill="none" stroke="#6E8F4E" stroke-width="2.5"/><g transform="translate(50 ${bodyTop + 19})"><path d="M-9 0c0-6 6-6 9 0s9 6 9 0-6-6-9 0-9 6-9 0z" fill="none" stroke="#C97B9A" stroke-width="3" stroke-linecap="round"/><circle r="2.6" fill="#E96A4A"/></g>`,
      bracelet:  () => `<g transform="rotate(10 17 ${bodyTop + 18})">${['#E96A4A', '#F2C14E', '#86A367', '#8FB0C4'].map((c, k) => `<rect x="${9 + k * 4}" y="${bodyTop + 18 + armL - 14}" width="4" height="6" fill="${c}"/>`).join('')}</g>`,
      lantern:   () => `<g transform="translate(${tall ? 86 : 88} ${handY - 6}) scale(1.3)"><path d="M0 -4v6" stroke="#5b4a3e" stroke-width="2"/><rect x="-7" y="2" width="14" height="16" rx="4" fill="#F3EBDA" stroke="#B8643E" stroke-width="2"/><path d="M0 6c3 3 3 7 0 9-3-2-3-6 0-9z" fill="#E0833F"/><path d="M-8 2h16" stroke="#B8643E" stroke-width="2.5" stroke-linecap="round"/></g>`,
      cloudcape: () => ({ back: `<path d="M22 ${bodyTop + 10} q28-16 56 0 l14 ${torsoBot - bodyTop + 4} ${[...Array(6)].map(() => 'q-7 9 -14 0').join(' ')}z" fill="#EEF4F8" stroke="#8FB0C4" stroke-width="2.5"/>`, front: `<path d="M${50 - 12} ${bodyTop + 10} q12 9 24 0" fill="none" stroke="#8FB0C4" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="${bodyTop + 16}" r="3.5" fill="#8FB0C4"/>` }),
      pouch:     () => `<path d="M24 ${torsoBot - 10} h52" stroke="#6E4A30" stroke-width="4" stroke-linecap="round"/><rect x="56" y="${torsoBot - 12}" width="16" height="13" rx="4" fill="#C97B9A" stroke="#6E4A30" stroke-width="1.5"/><circle cx="64" cy="${torsoBot - 6}" r="1.8" fill="#F2C14E"/>`,
      windpal:   () => `<g transform="translate(11 ${bodyTop - 8})"><path d="M-8 4q-4-10 4-12q4-6 9 0q8 0 6 10z" fill="#EEF4F8" stroke="#8FB0C4" stroke-width="1.8"/><circle cx="-2" cy="-1" r="1.4" fill="#3b2a20"/><circle cx="4" cy="-1" r="1.4" fill="#3b2a20"/><path d="M-1 2q2 2 4 0" stroke="#3b2a20" stroke-width="1.2" fill="none"/><path d="M8 -6q6-2 7 3" stroke="#8FB0C4" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>`,
      boots:     () => `<g fill="#F2C14E" stroke="#B8643E" stroke-width="1.5"><path d="M32 ${H - 22} h16 v14 h-18 q-2-6 2-8z"/><path d="M52 ${H - 22} h16 v6 q4 2 2 8 h-18z"/></g>`,
      owlboots:  () => `<g fill="#B8643E" stroke="#6E4A30" stroke-width="1.5"><path d="M32 ${H - 20} h16 v12 h-18 q-2-6 2-8z"/><path d="M52 ${H - 20} h16 v4 q4 2 2 8 h-18z"/></g><g fill="#F3EBDA" stroke="#6E4A30" stroke-width="1">${[[33, -1], [67, 1]].map(([x, d]) => `<path d="M${x} ${H - 20} q${-6 * d} -6 ${-2 * d} -12 q${4 * d} 6 ${2 * d} 12z"/>`).join('')}</g>`
    };
    let accBack = '', acc = '';
    (C().accSlots || []).forEach(([slot]) => {
      const f = DRAW[w[slot]]; if (!f) return;
      const r = f(); if (typeof r === 'string') acc += r; else { accBack += r.back; acc = r.front + acc; }
    });
    /* v0.5.7 水彩風：柔和描邊、漸層陰影、紙紋抖動邊緣；幾何位置不變，配飾照舊對得上 */
    const ln = sh(skin, .72), lc = sh(cloth, .7), uid = (kind + skin + cloth).replace(/#/g, '');
    const L = tall ? 60 : 46, hy = bodyTop + 18 + L * 0.985 - 2;
    const eye = x => `<ellipse cx="${x}" cy="${headY + 4}" rx="3" ry="3.8" fill="#3b2a20"/><circle cx="${x + 1}" cy="${headY + 2.6}" r="1.1" fill="#fff"/>`;
    const brow = x => `<path d="M${x - 4} ${headY - 4} q4 -3 8 0" stroke="${sh(hairC, .9)}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8"/>`;
    return `<svg viewBox="0 0 100 ${H}" class="person ${kind}" style="aspect-ratio:100/${H}" aria-hidden="true">
      <defs>
        <filter id="xflwc" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>
        <radialGradient id="sk${uid}" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="${sh(skin, 1.07)}"/><stop offset=".7" stop-color="${skin}"/><stop offset="1" stop-color="${sh(skin, .88)}"/></radialGradient>
        <linearGradient id="cl${uid}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${sh(cloth, 1.12)}"/><stop offset="1" stop-color="${sh(cloth, .84)}"/></linearGradient>
      </defs>
      <ellipse cx="50" cy="${H - 6}" rx="30" ry="6" fill="#5a403022"/>
      <g filter="url(#xflwc)">
      ${accBack}
      <g stroke="#3e3128" stroke-width="1.4" stroke-opacity=".55"><rect x="34" y="${H - 40}" width="12" height="32" rx="6" fill="#5b4a3e"/><rect x="54" y="${H - 40}" width="12" height="32" rx="6" fill="#5b4a3e"/>
      <path d="M31 ${H - 10} q0 -6 9 -6 q8 0 8 6 v3 h-17z" fill="#6E4A30"/><path d="M52 ${H - 10} q0 -6 8 -6 q9 0 9 6 v3 h-17z" fill="#6E4A30"/></g>
      <path d="M22 ${bodyTop + 20} q28-24 56 0 l6 ${H - bodyTop - 60} q-34 10-68 0z" fill="url(#cl${uid})" stroke="${lc}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M40 ${bodyTop + 9} q10 9 20 0" fill="none" stroke="${lc}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
      <path d="M30 ${H - 46} q20 6 40 0" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>
      <g transform="rotate(10 17 ${bodyTop + 18})"><rect x="10" y="${bodyTop + 18}" width="14" height="${L}" rx="7" fill="url(#cl${uid})" stroke="${lc}" stroke-width="1.5"/><circle cx="17" cy="${bodyTop + 18 + L - 1}" r="6.2" fill="${skin}" stroke="${ln}" stroke-width="1.3"/></g>
      <g transform="rotate(-10 83 ${bodyTop + 18})"><rect x="76" y="${bodyTop + 18}" width="14" height="${L}" rx="7" fill="url(#cl${uid})" stroke="${lc}" stroke-width="1.5"/><circle cx="83" cy="${bodyTop + 18 + L - 1}" r="6.2" fill="${skin}" stroke="${ln}" stroke-width="1.3"/></g>
      <circle cx="50" cy="${headY}" r="${headR}" fill="url(#sk${uid})" stroke="${ln}" stroke-width="1.6"/>
      <g stroke="${sh(hairC, .62)}" stroke-width="1.5" stroke-linejoin="round">${hair}</g>
      <path d="M${50 - headR * .55} ${headY - headR + 3} q${headR * .45} -7 ${headR * .95} -2" stroke="#fff" stroke-opacity=".28" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${brow(50 - headR / 2.6)}${brow(50 + headR / 2.6)}${eye(50 - headR / 2.6)}${eye(50 + headR / 2.6)}
      <path d="M${50 - 1.5} ${headY + 9} q1.5 1.6 3 0" stroke="${ln}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path d="M${50 - 6} ${headY + 14} q6 6 12 0" stroke="#7a3a28" stroke-width="2.3" fill="#C9614A55" stroke-linecap="round"/>
      <ellipse cx="${50 - headR / 1.6}" cy="${headY + 12}" rx="5.5" ry="3.2" fill="#E96A4A" opacity=".32"/><ellipse cx="${50 + headR / 1.6}" cy="${headY + 12}" rx="5.5" ry="3.2" fill="#E96A4A" opacity=".32"/>
      ${acc}
      </g>
    </svg>`;
  }
  /* 顏色加深 / 調亮：f < 1 變深，f > 1 變亮 */
  function sh(hex, f) {
    const h = (hex || '#888888').replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) * 2 : v * f))));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }

  /* 主畫面三層背景（遠景山、中景丘陵、近景草地與風車） */
  const layers = {
    far: s('0 0 400 200', '<path d="M0 140 L60 70 L110 120 L170 50 L240 125 L300 75 L400 140 V200 H0z" fill="#9DB7C6"/><path d="M150 72 L170 50 L188 70 L176 66 L168 74z" fill="#fff" opacity=".7"/>'),
    mid: s('0 0 400 200', '<path d="M0 150 Q80 90 170 140 T400 120 V200 H0z" fill="#A7BE86"/><g fill="#6f8f5c"><path d="M60 128l10-26 10 26z"/><path d="M78 132l8-20 8 20z"/><path d="M300 118l10-28 10 28z"/></g>'),
    near: s('0 0 400 200', '<path d="M0 160 Q120 130 220 155 T400 150 V200 H0z" fill="#86A367"/><g class="mill-small" transform="translate(330 80)"><path d="M0 0 L6 75 H-6z" fill="#B8643E"/><g class="spin"><path d="M0 0 L7.0 -40.0 L-7.0 -40.0z" fill="#E0833F" stroke="#F3EBDA" stroke-width="2"/><path d="M0 0 L40.2 -5.7 L35.9 -19.0z" fill="#86A367" stroke="#F3EBDA" stroke-width="2"/><path d="M0 0 L17.8 36.5 L29.2 28.2z" fill="#8FB0C4" stroke="#F3EBDA" stroke-width="2"/><path d="M0 0 L-29.2 28.2 L-17.8 36.5z" fill="#B8643E" stroke="#F3EBDA" stroke-width="2"/><path d="M0 0 L-35.9 -19.0 L-40.2 -5.7z" fill="#4F6D8A" stroke="#F3EBDA" stroke-width="2"/></g><circle r="4" fill="#E0833F"/></g><g fill="#F2C14E"><circle cx="40" cy="175" r="4"/><circle cx="90" cy="182" r="3"/><circle cx="160" cy="176" r="4"/></g>')
  };

  /* 大風車：五片葉片，每片分 3 格（3 根風之羽）。blades：[{ color, n }]，n 為 0 到 3 */
  function windmill(blades, fresh) {
    /* v0.7.1 葉片改成主視覺風格的水彩帆布（assets/mill/sail-cloth 灰階可上色、sail-frame 木框）。
       每片帆沿半徑切成 3 格：集到的格子染上領地色，還沒集到的是淡米色半透明空帆。 */
    const T = 'assets/mill-tower.webp', sc = .338, tw = 480 * sc, th = 721 * sc, tx = -240 * sc, ty = -194 * sc;
    const SW = 170, SH = 228, ss = 84 / SH, sx = -82 * ss, R1 = 98, BAND = [[14, 42], [42, 70], [70, 102]];
    const hx = c => c.replace('#', '').toLowerCase();
    const ff = c => { const h = hx(c), n = i => (parseInt(h.slice(i, i + 2), 16) / 255 * 2).toFixed(3);
      return `<filter id="xfls${h}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${n(0)} 0 0 0 0 0 ${n(2)} 0 0 0 0 0 ${n(4)} 0 0 0 0 0 1 0"/></filter>`; };
    const img = (f, x) => `<image href="assets/mill/sail-${f}.webp" x="${sx.toFixed(1)}" y="${-R1}" width="${(SW * ss).toFixed(1)}" height="${(SH * ss).toFixed(1)}"${x || ''}/>`;
    const blade = k => {
      const b = blades[k], on = j => b.on ? !!b.on[j] : j < b.n;
      const segs = [0, 1, 2].map(j => on(j) ? `<g class="${fresh && fresh.k === k && fresh.j === j ? 'seg-new' : ''}" clip-path="url(#xflband${j})">${img('cloth', ` filter="url(#xfls${hx(b.color)})"`)}</g>` : '').join('');
      return `<g transform="rotate(${k * 72})"><path d="M0 0 V${-R1 + 4}" stroke="#7A4A30" stroke-width="3.2" stroke-linecap="round"/>${img('cloth', ' filter="url(#xflsefe6d2)" opacity=".5"')}${segs}${img('frame')}</g>`;
    };
    const cols = [...new Set(['#efe6d2', ...blades.map(b => b.color)])];
    return `<svg viewBox="-100 -100 200 280" class="windmill" aria-hidden="true">
      <defs>${cols.map(ff).join('')}${BAND.map(([r0, r1], j) => `<clipPath id="xflband${j}"><rect x="-40" y="${-r1}" width="80" height="${r1 - r0}"/></clipPath>`).join('')}
        <clipPath id="xflhub"><circle r="12.6"/></clipPath>
        <radialGradient id="gndsh"><stop offset="0" stop-color="#2F3A10" stop-opacity=".62"/><stop offset=".55" stop-color="#2F3A10" stop-opacity=".34"/><stop offset="1" stop-color="#2F3A10" stop-opacity="0"/></radialGradient></defs>
      <g class="gnd"><ellipse cx="22" cy="170" rx="104" ry="13" fill="url(#gndsh)"/><ellipse cx="3" cy="171" rx="84" ry="8" fill="url(#gndsh)"/></g>
      <image href="${T}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" width="${tw.toFixed(1)}" height="${th.toFixed(1)}"/>
      <image class="gnd" href="assets/fx/grass-meadow.webp" x="-98" y="156" width="196" height="29.4"/>
      <g class="wm-rot">${blades.map((_, k) => blade(k)).join('')}
      <g clip-path="url(#xflhub)"><image href="${T}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" width="${tw.toFixed(1)}" height="${th.toFixed(1)}"/></g><circle r="12.6" fill="none" stroke="#5A3A24" stroke-width="1.4" opacity=".6"/></g></svg>`;
  }

  return { wearOf, zoneIcon, nav, mood, person, layers, windmill };
})();

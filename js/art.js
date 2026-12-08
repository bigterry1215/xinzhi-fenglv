/* 心之風旅：程式繪製的暫代美術（之後可換成正式圖檔） */
window.ART = (() => {
  const s = (vb, body) => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;

  /* 五區圖示 */
  const zoneIcon = {
    cloud:   s('0 0 48 48', '<path d="M14 34h22a8 8 0 0 0 0-16 11 11 0 0 0-21-2 9 9 0 0 0-1 18z" fill="currentColor"/>'),
    flame:   s('0 0 48 48', '<path d="M24 6c2 8 12 12 12 24a12 12 0 0 1-24 0c0-7 4-10 6-14 1 4 3 6 5 6-1-6 0-11 1-16z" fill="currentColor"/>'),
    leaf:    s('0 0 48 48', '<path d="M10 38C10 18 22 8 40 8c0 20-10 30-28 30z" fill="currentColor"/><path d="M12 36L32 16" stroke="#fff8" stroke-width="2.5"/>'),
    knot:    s('0 0 48 48', '<path d="M10 24c0-8 10-8 14 0s14 8 14 0-10-8-14 0-14 8-14 0z" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'),
    compass: s('0 0 48 48', '<circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="4"/><path d="M24 12l5 12-5 12-5-12z" fill="currentColor"/>')
  };

  /* 底部導覽四圖示：提燈、背袋、小屋、風車村 */
  const nav = {
    go:   s('0 0 48 48', '<path d="M24 4v6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M16 12h16l-2 4H18z" fill="currentColor"/><rect x="15" y="16" width="18" height="22" rx="5" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2.5"/><path d="M24 22c3 4 3 8 0 10-3-2-3-6 0-10z" fill="#F2B04A"/><path d="M16 40h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
    pass: s('0 0 48 48', '<path d="M10 18h28l-2 22H12z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M17 18c0-8 14-8 14 0" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="29" r="4" fill="currentColor"/>'),
    home: s('0 0 48 48', '<path d="M6 24L24 9l18 15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 21v18h26V21" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2.5"/><rect x="20" y="28" width="8" height="11" fill="currentColor"/>'),
    mail: s('0 0 48 48', '<rect x="7" y="13" width="34" height="24" rx="4" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2.5"/><path d="M8 15l16 12 16-12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>'),
    vill: s('0 0 48 48', '<path d="M24 22L24 42" stroke="currentColor" stroke-width="3"/><g transform="translate(24 22)"><path d="M0 0 L3.5 -14.0 L-3.5 -14.0z" fill="currentColor"/><path d="M0 0 L14.4 -1.0 L12.2 -7.7z" fill="currentColor"/><path d="M0 0 L5.4 13.4 L11.1 9.3z" fill="currentColor"/><path d="M0 0 L-11.1 9.3 L-5.4 13.4z" fill="currentColor"/><path d="M0 0 L-12.2 -7.7 L-14.4 -1.0z" fill="currentColor"/></g><circle cx="24" cy="22" r="3" fill="#F2B04A"/><path d="M8 42h32" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>')
  };

  /* 心情臉 */
  function mood(id, color) {
    const eyes = {
      happy: '<path d="M17 26q4-5 8 0M39 26q4-5 8 0" stroke="#3b2a20" stroke-width="3" fill="none" stroke-linecap="round"/>',
      angry: '<path d="M15 21l10 4M49 21l-10 4" stroke="#3b2a20" stroke-width="3" stroke-linecap="round"/><circle cx="21" cy="29" r="3" fill="#3b2a20"/><circle cx="43" cy="29" r="3" fill="#3b2a20"/>',
      sad:   '<path d="M15 24l10-3M49 24l-10-3" stroke="#3b2a20" stroke-width="3" stroke-linecap="round"/><circle cx="21" cy="29" r="3" fill="#3b2a20"/><circle cx="43" cy="29" r="3" fill="#3b2a20"/><path d="M19 34q-2 4 0 6 2-2 0-6z" fill="#4F86A8"/>',
      scared:'<circle cx="21" cy="27" r="5" fill="#fff" stroke="#3b2a20" stroke-width="2"/><circle cx="43" cy="27" r="5" fill="#fff" stroke="#3b2a20" stroke-width="2"/><circle cx="21" cy="27" r="2" fill="#3b2a20"/><circle cx="43" cy="27" r="2" fill="#3b2a20"/>',
      surprised:'<circle cx="21" cy="26" r="4" fill="#3b2a20"/><circle cx="43" cy="26" r="4" fill="#3b2a20"/><path d="M16 18q5-4 10 0M38 18q5-4 10 0" stroke="#3b2a20" stroke-width="2.5" fill="none"/>',
      calm:  '<path d="M16 28q5 4 10 0M38 28q5 4 10 0" stroke="#3b2a20" stroke-width="3" fill="none" stroke-linecap="round"/>'
    }[id];
    const mouth = {
      happy: '<path d="M22 40q10 10 20 0z" fill="#7a2a18"/>',
      angry: '<path d="M24 45q8-6 16 0" stroke="#3b2a20" stroke-width="3" fill="none" stroke-linecap="round"/>',
      sad:   '<path d="M24 46q8-7 16 0" stroke="#3b2a20" stroke-width="3" fill="none" stroke-linecap="round"/>',
      scared:'<path d="M23 44q3-3 6 0t6 0t6 0" stroke="#3b2a20" stroke-width="3" fill="none" stroke-linecap="round"/>',
      surprised:'<ellipse cx="32" cy="43" rx="5" ry="6" fill="#7a2a18"/>',
      calm:  '<path d="M25 42q7 5 14 0" stroke="#3b2a20" stroke-width="3" fill="none" stroke-linecap="round"/>'
    }[id];
    return s('0 0 64 64', `<circle cx="32" cy="32" r="28" fill="${color}"/><circle cx="32" cy="32" r="28" fill="url(#none)" stroke="#fff6" stroke-width="3"/><ellipse cx="14" cy="38" rx="5" ry="3" fill="#E96A4A55"/><ellipse cx="50" cy="38" rx="5" ry="3" fill="#E96A4A55"/>${eyes}${mouth}`);
  }

  /* 配飾：每個部位一件。舊存檔只有一個 acc 編號，就換算成新的部位 */
  const C = () => (window.CONTENT && window.CONTENT.AVATAR) || {};
  function wearOf(a) {
    if (a && a.wear) return a.wear;
    const id = a && a.acc != null ? (C().accOld || [])[a.acc] : null, it = id && (C().accItems || {})[id];
    return it ? { [it.slot]: id } : {};
  }

  /* 角色：kid=小旅人、guide=嚮導 */
  function person(a, kind) {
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
      bag:       () => ({ back: `<rect x="26" y="${bodyTop + 2}" width="48" height="${torsoBot - bodyTop - 4}" rx="12" fill="#8FB0C4" stroke="#4F6D8A" stroke-width="2.5"/><rect x="16" y="${bodyTop + 30}" width="12" height="18" rx="4" fill="#8FB0C4" stroke="#4F6D8A" stroke-width="2"/><rect x="72" y="${bodyTop + 30}" width="12" height="18" rx="4" fill="#8FB0C4" stroke="#4F6D8A" stroke-width="2"/>`, front: `<g stroke="#4F6D8A" stroke-width="4" stroke-linecap="round" fill="none"><path d="M34 ${bodyTop + 12} q-2 ${(torsoBot - bodyTop) / 2} 2 ${torsoBot - bodyTop - 26}"/><path d="M66 ${bodyTop + 12} q2 ${(torsoBot - bodyTop) / 2} -2 ${torsoBot - bodyTop - 26}"/></g>` }),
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
    return `<svg viewBox="0 0 100 ${H}" class="person ${kind}" aria-hidden="true">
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
    const seg = (k, j) => {
      const a = k * 72 - 90, r0 = 16 + j * 26, r1 = r0 + 24, w = 13 + j * 3;
      const rad = d => d * Math.PI / 180, p = (r, d) => `${(Math.cos(rad(a + d)) * r).toFixed(1)} ${(Math.sin(rad(a + d)) * r).toFixed(1)}`;
      const dw = Math.atan2(w, r0) * 180 / Math.PI, dw1 = Math.atan2(w, r1) * 180 / Math.PI;
      const b = blades[k], on = b.on ? !!b.on[j] : j < b.n, isNew = fresh && fresh.k === k && fresh.j === j;
      const quad = `M${p(r0, -dw)} L${p(r1, -dw1)} L${p(r1, dw1)} L${p(r0, dw)}z`, rm = (r0 + r1) / 2, dm = Math.atan2(w, rm) * 180 / Math.PI;
      /* v0.5.8 還沒集到的格子是「空的木頭框」，集到了就掛上水彩帆布，不再用白色虛線 */
      if (!on) return `<g class="${isNew ? 'seg-new' : ''}"><path d="${quad}" fill="#F3E6C255" stroke="#8A5A3A" stroke-width="2.4" stroke-linejoin="round"/><path d="M${p(rm, -dm)} L${p(rm, dm)}" stroke="#8A5A3A" stroke-width="1.6" opacity=".8"/></g>`;
      return `<g class="${isNew ? 'seg-new' : ''}"><path d="${quad}" fill="${b.color}" stroke="${sh(b.color, -.35)}" stroke-width="2" stroke-linejoin="round"/><path d="M${p(r0 + 3, -dw * .35)} L${p(r1 - 3, -dw1 * .35)}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".28"/><path d="M${p(rm, -dm)} L${p(rm, dm)}" stroke="${sh(b.color, -.35)}" stroke-width="1.2" opacity=".5"/></g>`;
    };
    /* v0.5.7 水彩風：木頭塔身、石頭底座、紙紋邊緣；葉片格子的規則不變 */
    return `<svg viewBox="-100 -100 200 280" class="windmill" aria-hidden="true">
      <defs><filter id="xflwm" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
        <linearGradient id="xflwood" x1="0" x2="1"><stop offset="0" stop-color="#9C5A38"/><stop offset=".45" stop-color="#C47A4E"/><stop offset="1" stop-color="#8A4D2F"/></linearGradient></defs>
      <g filter="url(#xflwm)">
      <path d="M-14 0 L-26 175 H26 L14 0z" fill="url(#xflwood)" stroke="#6E3F26" stroke-width="2" stroke-linejoin="round"/>
      <g stroke="#6E3F26" stroke-width="1.2" opacity=".45">${[30, 60, 90, 120, 150].map(y => `<path d="M${-14 - y * 12 / 175} ${y} H${14 + y * 12 / 175}"/>`).join('')}</g>
      <path d="M-18 6 L0 -10 L18 6z" fill="#7A4A30" stroke="#5A3220" stroke-width="2" stroke-linejoin="round"/>
      <rect x="-10" y="120" width="20" height="55" rx="10" fill="#5E4432" stroke="#3E2B1F" stroke-width="1.6"/><circle cx="5" cy="150" r="1.8" fill="#F2C14E"/>
      <rect x="-6" y="62" width="12" height="14" rx="6" fill="#F3E6C2" stroke="#6E3F26" stroke-width="1.6"/>
      <path d="M-34 175 q34 -14 68 0 v5 h-68z" fill="#A8A08E" stroke="#6F6858" stroke-width="1.5"/>
      </g>
      <g class="wm-rot" filter="url(#xflwm)">${blades.map((_, k) => `<path d="M0 0 L${(Math.cos((k * 72 - 90) * Math.PI / 180) * 94).toFixed(1)} ${(Math.sin((k * 72 - 90) * Math.PI / 180) * 94).toFixed(1)}" stroke="#7A4A30" stroke-width="3.2" stroke-linecap="round"/>`).join('')}${blades.map((_, k) => [0, 1, 2].map(j => seg(k, j)).join('')).join('')}<circle r="15" fill="#F3EBDA" stroke="#8A4D2F" stroke-width="4"/><circle r="6" fill="#C47A4E"/><circle cx="-3" cy="-3" r="2.4" fill="#fff" opacity=".7"/></g></svg>`;
  }

  return { wearOf, zoneIcon, nav, mood, person, layers, windmill };
})();

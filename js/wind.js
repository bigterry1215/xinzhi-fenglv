/* 心之風旅：會動的背景（v1.2.5）
   一張畫布鋪在 #app 最底層，把原本的水彩背景重畫一次：雲慢慢飄、草和花隨風搖、霧流動、岩漿和河水發亮、林子裡的光點。
   心風獸還沒平靜時背景偏灰，平靜下來就從牠身邊暈開、變回彩色。
   - assets/bg/live/<名稱>-mask.webp：紅＝天空、綠＝草（越亮擺越多）、藍＝霧／岩漿／水／光。
   - assets/bg/live/<名稱>-sky.webp：拿掉山和樹、補滿的天空，雲才能從山後面飄過去。
   - 開啟「減少動態效果」、手機太慢或不支援 WebGL 時不會動，畫面跟原本的背景一樣。 */
const WIND = (() => {
  /* kind：藍色範圍的效果。pos：跟 style.css 的 background-position 一致。veil：跟 style.css 的米白漸層一致 */
  const SCENES = {
    title: { sky: 1, kind: 2 }, home: { img: 'meadow', sky: 1, kind: 0, pos: .7, veil: 2 }, meadow: { sky: 1, kind: 0, veil: 1 },
    mist: { sky: 1, kind: 1, veil: 1 }, fire: { kind: 3, veil: 1 }, moss: { sky: 1, kind: 2, veil: 1 }, vine: { kind: 4, veil: 1 }, cross: { sky: 1, kind: 0, veil: 1 }
  };
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D uImg,uSky,uMask;
uniform vec2 uSize,uOff,uScale,uView;
uniform float uT,uAmp,uSkyH,uGrey,uReveal;
uniform int uKind,uVeil;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float motes(vec2 p,float cell,float r){vec2 q=p/cell,i=floor(q),f=fract(q);float a=h(i),b=h(i+7.3);
  vec2 c=vec2(.25+.5*a+.12*sin(uT*.7+a*6.28),.25+.5*b);
  return step(.55,h(i+3.1))*smoothstep(r,0.,distance(f,c)*cell)*(.5+.5*sin(uT*(.8+a)+b*6.28));}
void main(){
  vec2 uv=uOff+v*uScale,p=uv*uSize;
  vec3 m=texture2D(uMask,uv).rgb;
  float gust=n(vec2(p.x*.0075-uT*.55,p.y*.011+uT*.06));
  float dx=m.g*uAmp*((gust-.35)*9.+sin(p.x*.045+p.y*.03-uT*2.1)*1.1);
  float dy=0.;
  if(uKind==2)dx+=m.b*uAmp*sin(p.y*.4+uT*1.6)*1.6;
  if(uKind==3)dy+=m.b*uAmp*sin(p.x*.12-uT*1.3)*1.2;
  vec2 w=clamp(uv-vec2(dx,dy)/uSize,0.,1.);
  vec3 c=texture2D(uImg,w).rgb;
  if(uSkyH>0.){
    float s=texture2D(uMask,w).r;
    float x=abs(mod(uv.x-uT*.0065+1.,2.)-1.);
    c=mix(c,texture2D(uSky,vec2(x,min(uv.y/uSkyH,1.))).rgb,s*step(uv.y,uSkyH));
  }
  c*=1.+m.g*uAmp*.2*(gust-.45);
  if(uKind==1){
    vec2 q=p*vec2(.0045,.009);
    float f=n(q+vec2(-uT*.075,uT*.012))*.6+n(q*2.3+vec2(-uT*.13,uT*.03))*.4;
    float low=smoothstep(.98,.6,uv.y)*smoothstep(.4,.62,uv.y)*.45;
    c=mix(c,vec3(.93,.955,.97),max(m.b,low)*uAmp*.8*smoothstep(.36,.78,f));
  }else if(uKind==2){
    c+=m.b*uAmp*.22*smoothstep(.55,.95,n(vec2(p.x*.05-uT*.5,p.y*.22+uT*.4)));
  }else if(uKind==3){
    c+=m.b*uAmp*vec3(.26,.13,.02)*(n(p*.028+vec2(uT*.35,-uT*.22))-.4);
    c+=uAmp*vec3(1.,.62,.2)*.75*motes(p+vec2(sin(uT*.3)*8.,uT*22.),95.,4.5)*smoothstep(.12,.4,uv.y);
  }else if(uKind==4){
    c*=1.+m.b*uAmp*.34*(n(vec2((p.x+p.y*.45)*.014+uT*.05,uT*.16))-.5);
    c+=uAmp*vec3(1.,.95,.6)*.6*motes(p+vec2(-uT*7.,uT*5.),105.,4.)*smoothstep(.1,.3,uv.y);
  }
  if(uGrey>0.){
    float d=distance(v*uView,vec2(.5,.58)*uView)/uView.y+(n(v*uView*.018)-.5)*.16;
    float k=uGrey*smoothstep(uReveal-.22,uReveal,d);
    float l=dot(c,vec3(.3,.59,.11));
    c=mix(c,vec3(.95,.965,1.)*(l*.88+.07),k);
  }
  float a=0.;
  if(uVeil==1)a=v.y<.4?mix(.78,.5,v.y/.4):v.y<.75?mix(.5,.1,(v.y-.4)/.35):mix(.1,0.,(v.y-.75)/.25);
  else if(uVeil==2)a=.55*max(0.,1.-v.y/.22);
  gl_FragColor=vec4(mix(c,vec3(.984,.965,.918),a),1.);
}`;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const cv = document.createElement('canvas'); cv.className = 'wind'; cv.setAttribute('aria-hidden', 'true');
  let gl = null, U = null, dead = false, host = null, key = '', cur = null, raf = 0;
  let t = 0, last = 0, seen = 0, slow = 0, cnt = 0, level = 0;   /* level：0 正常、1 降解析度、2 停住不動 */
  let grey = 0, reveal = -1;
  const REVEAL_MS = 4500, FRAME_MS = 32, SKIP = 6, cache = new Map();

  function init() {
    if (gl || dead) return !dead;
    gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) { dead = true; return false; }
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { dead = true; return false; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; ['uImg', 'uSky', 'uMask', 'uSize', 'uOff', 'uScale', 'uView', 'uT', 'uAmp', 'uSkyH', 'uGrey', 'uReveal', 'uKind', 'uVeil'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uSky, 1); gl.uniform1i(U.uMask, 2);
    return true;
  }
  /* 手機把畫布收回時，退回原本的靜態背景 */
  cv.addEventListener('webglcontextlost', () => { dead = true; stop(); cv.classList.remove('on'); });

  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function texture(im) {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    return x;
  }
  /* 同一張圖只留最近 3 個場景在記憶體 */
  async function load(name, sky) {
    const hit = cache.get(name); if (hit) { cache.delete(name); cache.set(name, hit); return hit; }
    const [im, mk, sk] = await Promise.all([image(`assets/bg/${name}.webp`), image(`assets/bg/live/${name}-mask.webp`), sky ? image(`assets/bg/live/${name}-sky.webp`) : null]);
    if (dead) throw 0;
    if (cache.has(name)) return cache.get(name);
    const s = { w: im.naturalWidth, h: im.naturalHeight, img: texture(im), mask: texture(mk), sky: sk && texture(sk), skyH: sk ? sk.naturalHeight / im.naturalHeight : 0 };
    cache.set(name, s);
    if (cache.size > 3) { const [k, o] = cache.entries().next().value; cache.delete(k); [o.img, o.mask, o.sky].forEach(x => x && gl.deleteTexture(x)); }
    return s;
  }

  function draw() {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H || !cur) return;
    const r = level ? 1 : Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(W * r), ch = Math.round(H * r);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    gl.viewport(0, 0, cw, ch);
    const o = cur.o, s = cur.s, k = Math.max(W / s.w, H / s.h), sx = W / (s.w * k), sy = H / (s.h * k);
    [s.img, s.sky || s.img, s.mask].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    gl.uniform2f(U.uSize, s.w, s.h); gl.uniform2f(U.uScale, sx, sy); gl.uniform2f(U.uOff, (1 - sx) / 2, (1 - sy) * (o.pos == null ? 1 : o.pos)); gl.uniform2f(U.uView, W, H);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uAmp, still() ? 0 : Math.min(1, t / 3)); gl.uniform1f(U.uSkyH, s.skyH);
    gl.uniform1f(U.uGrey, grey); gl.uniform1f(U.uReveal, reveal < 0 ? 0 : reveal * 1.1);
    gl.uniform1i(U.uKind, o.kind); gl.uniform1i(U.uVeil, o.veil || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const still = () => reduce.matches || level >= 2;
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  /* 連續 45 格平均慢於每秒 22 格，就先降解析度，再不行就停住 */
  function watch(gap) {
    if (gap > 400) return;
    if (seen++ < SKIP) return;
    slow += gap; if (++cnt < 45) return;
    if (slow / cnt > 45 && !api.keep) level++;
    slow = cnt = seen = 0;
  }
  let prev = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (prev) watch(now - prev);
    prev = now;
    if (now - last < FRAME_MS - 4) return;
    step(Math.min(100, last ? now - last : 0)); last = now;
    if (still() && reveal < 0) stop();
  }
  function step(ms) {
    if (!still()) t += ms / 1000;
    if (reveal >= 0) { reveal += ms / REVEAL_MS; if (reveal >= 1) { grey = 0; reveal = -1; } }
    draw();
  }
  function run() { if (!cur) return; draw(); cv.classList.add('on'); if (!raf && !still()) { last = prev = 0; seen = 0; raf = requestAnimationFrame(tick); } }

  const api = {
    keep: false,
    /* 換畫面時呼叫：k 是背景名稱（空字串＝紙張，不用畫），g 是灰的程度 0～1 */
    async scene(app, k, g = 0) {
      host = app; const o = SCENES[k];
      if (!o || dead || !init()) { key = ''; cur = null; stop(); cv.classList.remove('on'); cv.remove(); return; }
      if (cv.parentNode !== app) app.prepend(cv);
      if (key === k && cur) { if (reveal < 0 || g > 0) { grey = g; reveal = -1; } return run(); }
      key = k; cur = null; stop(); cv.classList.remove('on'); grey = g; reveal = -1;
      try { const s = await load(o.img || k, o.sky); if (key !== k) return; cur = { o, s }; run(); } catch (e) { /* 圖抓不到就維持原本的靜態背景 */ }
    },
    /* 心風獸平靜了：顏色從畫面中間暈開 */
    color() {
      if (!cur) { grey = 0; return; }
      if (!grey || reveal >= 0) return;
      if (still()) { grey = 0; return draw(); }
      reveal = 0; run();
    },
    /* 檢查和錄影用 */
    step, stop, get info() { return { key, t, grey, reveal, level, on: !!cur, running: !!raf }; }
  };
  reduce.addEventListener && reduce.addEventListener('change', () => { if (cur) { stop(); run(); } });
  window.addEventListener('resize', () => { if (cur) draw(); });
  return api;
})();

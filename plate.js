/* Engraved steel plates: a painting layer that becomes a plate of brushed steel with a real
   engraving cut into it.

   The steel is a photograph of real brushed steel (Gordeonbleu, Wikimedia Commons, public domain),
   its grain levelled and its own light taken out so the page can light it. The engraving's lines
   are burin cuts: narrow V-grooves whose walls catch the light when it falls across them, so the
   picture shows dark in the steel and flashes line by line as the light passes. Brushed steel
   does what it does under a lamp: one soft streak across the grain, following the light.

   Each plate is a .paint layer with data-engraving (the cut map: 1 where the burin cut), and
   data-aspect (the picture's
   width / height; the map itself is stored 1024 x 2048 so it can mip), and optionally data-gold (gold
   leaf laid into the cuts, damascened), data-x (where the picture's centre sits across a wide screen,
   0..1) and data-h (its height as a share of the screen), or data-cover (the picture is the whole
   plate, edge to edge; data-y picks which part of a tall picture shows, 0 top .. 1 bottom).
     Hackathons: Martin Schongauer, The Angel Gabriel (c. 1490, The Met, CC0).
     Systems: NVIDIA's RIVA 128ZX die (1998; photograph by Fritzchens Fritz, CC0): the floor plan's
     outlines and buses cut, its memory banks in gold.
     (The end is earth.js.)

   The light is the pointer (on a phone it wanders and follows the scroll). Each canvas sits
   inside its .paint layer, so it crossfades and drifts with it.
   Hooks: ?plate=N (show the Nth painting layer from the start), ?lx=.4&ly=.3 (hold the light). */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const Q = new URLSearchParams(location.search);
const STEEL = new URL('ornaments/plate/brushed-steel.webp', import.meta.url).href;
const layers = [...document.querySelectorAll('.canvas .paint')];

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * .5 + .5; vUv.y = 1. - vUv.y; gl_Position = vec4(aPos, 0., 1.); }`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uSteel;   // brushed steel, grain running across, mean .5
uniform sampler2D uCut;     // the engraving: r = 1 where the burin cut; g = where gold is laid in (grey maps: the cut)
uniform vec4 uCrop;         // the steel photo, cropped to cover
uniform vec4 uRect;         // the engraving on the plate, css px: x, y, w, h
uniform vec2 uTexel;        // one texel of the engraving
uniform vec2 uSize;
uniform vec3 uCandle;
uniform vec3 uEye;
uniform float uRun;
uniform float uGold;        // gold leaf laid into the cuts
varying vec2 vUv;

float lobe(vec3 N, vec3 H, float w2) { return exp(-(1. - max(dot(N, H), 0.)) * 2. / w2); }
float cut(vec2 a) { return (a.x < 0. || a.y < 0. || a.x > 1. || a.y > 1.) ? 0. : texture2D(uCut, a).r; }

void main() {
  vec2 P = vUv * uSize;
  // the photo's grain, drawn finer (mirrored, so it never shows a seam) and kept quiet
  float g = texture2D(uSteel, (uCrop.xy + vUv * uCrop.zw) * vec2(1.6, 2.2)).r;
  float grain = (g - .5) * .75;

  // the engraving: a groove's walls lean across the cut
  vec2 a = (P - uRect.xy) / uRect.zw;
  float m = cut(a);
  float inGold = (a.x < 0. || a.y < 0. || a.x > 1. || a.y > 1.) ? 0. : texture2D(uCut, a).g;
  vec2 dm = vec2(cut(a + vec2(uTexel.x, 0.)) - cut(a - vec2(uTexel.x, 0.)),
                 cut(a + vec2(0., uTexel.y)) - cut(a - vec2(0., uTexel.y)));
  vec3 N = normalize(vec3(-dm * 1.4, 1.));

  vec3 Pp = vec3(P, 0.);
  vec3 L = normalize(uCandle - Pp);
  vec3 V = normalize(uEye - Pp);
  vec3 H = normalize(L + V);
  float d = length(uCandle.xy - P) / max(uSize.x, uSize.y);
  float fall = 1. / (1. + d * d * 9.);

  // brushed steel: the light is drawn out across the grain into one soft streak
  vec3 T = vec3(1., 0., 0.);
  float th = dot(T, H);
  float streak = pow(sqrt(max(0., 1. - th * th)), 26.) * fall;
  float sheen = lobe(vec3(0., 0., 1.), H, .12) * fall;
  vec3 tint = vec3(.84, .87, .9);
  vec3 steel = tint * (.15 + .12 * fall) * (1. + grain * .7)
             + tint * streak * (.5 + grain * .9) * .85
             + tint * sheen * .16;

  // a cut is the same steel, shadowed in its floor, with a bright wall wherever it faces the light
  float wall = length(dm);
  float glint = lobe(N, H, .03) * smoothstep(.12, .5, wall);
  vec3 groove = steel * .42 + tint * glint * (.25 + 1.5 * fall);
  // or gold beaten into it: deep where the light isn't, flaring where it is, a dark keyline at its edge
  vec3 gold = vec3(1., .8, .47);
  vec3 leaf = gold * (.3 + .32 * fall) * (1. + grain * .3)
            + gold * lobe(vec3(0., 0., 1.), H, .05) * fall * 1.1;
  groove = mix(groove, leaf, uGold * smoothstep(.1, .6, inGold));
  m = max(m, inGold * uGold);
  vec3 c = mix(steel, groove, smoothstep(.1, .7, m));

  c *= mix(.3, 1., uRun);
  vec3 hi = max(c - .82, 0.);
  c = min(c, .82) + .18 * (1. - exp(-hi / .18));
  gl_FragColor = vec4(c, 1.);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function start(host, steel, art, opts) {
  const cv = document.createElement('canvas');
  cv.className = 'gild';
  const gl = cv.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('plate:', e); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ['uSteel', 'uCut', 'uCrop', 'uRect', 'uTexel', 'uSize', 'uCandle', 'uEye', 'uRun', 'uGold']) U[n] = gl.getUniformLocation(prog, n);
  const tex = (unit, source, mirror, mip) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    const f = mirror ? gl.LUMINANCE : gl.RGB;
    gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, source);
    // power-of-two sizes, so the GPU can average fine hatching instead of aliasing it into blotches
    if (mirror || mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mirror || mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mirror ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
  };
  // phones get the cut map at 2048 at most: a 4096 map with mips is ~90 MB of GPU memory
  let cutSrc = art, cw = art.naturalWidth, ch = art.naturalHeight;
  if (coarse && cw > 2048) {
    const c2 = document.createElement('canvas'); c2.width = 2048; c2.height = Math.round(2048 * ch / cw);
    c2.getContext('2d').drawImage(art, 0, 0, c2.width, c2.height);
    cutSrc = c2; cw = c2.width; ch = c2.height;
  }
  tex(0, steel, true);
  tex(1, cutSrc, false, true);   // the cut maps are stored 1024 x 2048 (stretched; the rect undoes it) so they mip
  gl.uniform1i(U.uSteel, 0);
  gl.uniform1i(U.uCut, 1);
  gl.uniform1f(U.uGold, opts.gold);
  gl.uniform2f(U.uTexel, 1.6 / cw, 1.6 / ch);
  host.appendChild(cv);

  let W = 0, H = 0;
  function resize() {
    W = host.offsetWidth; H = host.offsetHeight;
    const dpr = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uSize, W, H);
    // the steel covers the layer
    const iw = steel.naturalWidth, ih = steel.naturalHeight, s = Math.max(W / iw, H / ih);
    const zw = W / (iw * s), zh = H / (ih * s);
    gl.uniform4f(U.uCrop, (1 - zw) / 2, (1 - zh) / 2, zw, zh);
    // the picture stands most of the plate's height; on a wide screen at data-x, on a phone centred
    if (opts.cover) {
      // the picture is the whole plate: it covers the layer, centred
      const k = Math.max(W / opts.aspect, H), cw = k * opts.aspect, ch = k;
      gl.uniform4f(U.uRect, (W - cw) / 2, (H - ch) * opts.y, cw, ch);
    } else {
      const ah = H * (W > H ? opts.h : opts.h * .86), aw = ah * opts.aspect;
      const ax = W > H ? W * opts.x - aw / 2 : (W - aw) / 2;
      gl.uniform4f(U.uRect, ax, (H - ah) / 2, aw, ah);
    }
  }
  resize();
  addEventListener('resize', resize);

  const LX = Q.get('lx'), LY = Q.get('ly');
  let px = -1, py = -1, lastMove = -1e9, lx = 0, ly = 0, have = false;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; lastMove = performance.now(); } }, { passive: true });
  const t0 = performance.now();
  const forced = Q.get('plate') === String(layers.indexOf(host));
  let onAt = host.classList.contains('is-on') || forced ? t0 : -1, visible = onAt > 0, running = true;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = (now - t0) / 1000;
    const r = host.getBoundingClientRect();
    const kx = W / r.width, ky = H / r.height;
    const sy = scrollY / Math.max(1, innerHeight);
    const tw = calm ? 4 : t;
    const wx = W * (.5 + .3 * Math.sin(tw * .11 + sy * .9)), wy = H * (.42 + .18 * Math.sin(tw * .17 + 1.1 + sy * .6));
    const idle = calm ? 1 : Math.min(1, Math.max(0, (now - lastMove - 2500) / 2500));
    const mx = (px - r.left) * kx, my = (py - r.top) * ky;
    const tx = px < 0 ? wx : wx * idle + mx * (1 - idle), ty = px < 0 ? wy : wy * idle + my * (1 - idle);
    if (!have) { lx = tx; ly = ty; have = true; }
    lx += (tx - lx) * .08; ly += (ty - ly) * .08;
    if (LX) { lx = W * +LX; ly = H * +LY; }
    // on arrival the light comes in from the left edge and the steel comes up under it
    const since = (now - onAt) / 1000;
    const arrive = calm || forced ? 1 : Math.min(1, Math.max(0, since / 2.6));
    const ea = 1 - Math.pow(1 - arrive, 3);
    const cx = -W * .25 + (lx + W * .25) * ea, cy = ly;
    gl.uniform3f(U.uCandle, cx, cy, Math.min(W, H) * .35);
    gl.uniform3f(U.uEye, W * .5, H * .5, Math.max(W, H) * 1.2);
    gl.uniform1f(U.uRun, Math.min(1, .2 + ea * .8));
    // the swallows are lit by the same light while this plate is showing
    if (host.classList.contains('is-on')) window.__candle = { x: r.left + cx / kx, y: r.top + cy / ky, on: true };
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!cv.classList.contains('on')) cv.classList.add('on');
  }
  requestAnimationFrame(frame);

  let offT = 0;
  const watch = () => {
    const on = host.classList.contains('is-on') && !document.hidden;
    clearTimeout(offT);
    if (on) { if (!visible) onAt = performance.now(); visible = true; }
    else offT = setTimeout(() => { visible = false; }, 2600);
  };
  new MutationObserver(watch).observe(host, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', watch);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; cv.remove(); });
  if (forced) layers.forEach((p) => p.classList.toggle('is-on', p === host));
}

for (const host of layers.filter((p) => p.dataset.engraving)) {
  const opts = { gold: +(host.dataset.gold || 0), x: +(host.dataset.x || .5), h: +(host.dataset.h || .9), aspect: +(host.dataset.aspect || .5), cover: 'cover' in host.dataset, y: +(host.dataset.y || .5) };
  let went = false;
  const go = () => {
    if (went) return; went = true;
    const a = new Image(), b = new Image(); a.src = STEEL; b.src = new URL(host.dataset.engraving, location.href).href;
    Promise.all([a.decode(), b.decode()]).then(() => start(host, a, b, opts)).catch((e) => console.warn('plate:', e));
  };
  if (Q.get('plate') === String(layers.indexOf(host))) go();
  else if (document.readyState === 'complete') setTimeout(go, 1500);
  else { const t = setTimeout(go, 5000); addEventListener('load', () => { clearTimeout(t); setTimeout(go, 1500); }, { once: true }); }
}

/* more: owned by the more section's agent (module)

   Night comes down over Turner's Venice while his last line is read.
   - The painting (J. M. W. Turner, San Giorgio, sunset; public domain) keeps its own light through
     the windows. From the middle line on, dusk comes over it: the sky darkens first, the glow on
     the water last, then a plain dark that meets the End's night. Turner's own crescent moon, high
     in his sky, is cut from the painting's pixels and laid back over the dark, so it is the last
     thing lit.
   - The last line rises to the middle of the screen and holds there; its words light as it is
     read, and it lets go as the End arrives. The route's line breaks around it, as it does around
     every label, and its pen keeps out of the words.
   - The three windows float at slightly different depths as they pass.
   Under reduced motion none of this runs: the line is simply there and the painting stays as it is. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 960px)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const docTop = (el) => { let y = 0, e = el; while (e) { y += e.offsetTop; e = e.offsetParent; } return y; };

const section = document.getElementById('more');
const layer = [...document.querySelectorAll('.canvas .paint')].find((p) => /turner-san-giorgio/.test(p.dataset.src || ''));
const close = section?.querySelector('.more-close');
const last = section?.querySelector('.more-last');
const mid = section?.querySelector('.say-mid');

if (!calm && section && layer && close && last) {
  // the painting's own size, where Turner put the moon (a box around it, in its pixels) and the horizon
  const IMG = { w: 1920, h: 1625 }, MOON = { x: 450, y: 215, w: 112, h: 150 }, HORIZON = 0.64;
  const DIM = 0.2;

  const dusk = document.createElement('div'); dusk.className = 'more-dusk';
  const night = document.createElement('div'); night.className = 'more-night';
  const moon = document.createElement('canvas'); moon.className = 'more-moon';
  moon.width = MOON.w; moon.height = MOON.h; moon.style.opacity = '0';
  layer.append(dusk, night, moon);

  // the crescent: the painting's own pixels, kept only where they are lighter than the sky round them
  const src = new Image(); src.src = layer.dataset.src;
  (src.decode ? src.decode() : new Promise((r) => { src.onload = r; })).then(() => {
    const g = moon.getContext('2d', { willReadFrequently: true });
    g.drawImage(src, MOON.x, MOON.y, MOON.w, MOON.h, 0, 0, MOON.w, MOON.h);
    const im = g.getImageData(0, 0, MOON.w, MOON.h), d = im.data, W = MOON.w, H = MOON.h;
    // brightness, softened over a few pixels so the paper's grain doesn't count as moon
    let L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) L[i] = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
    const blur = (a, R) => {
      const o = new Float32Array(W * H), t = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const xx = x + k; if (xx >= 0 && xx < W) { s += a[y * W + xx]; n++; } } t[y * W + x] = s / n; }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const yy = y + k; if (yy >= 0 && yy < H) { s += t[yy * W + x]; n++; } } o[y * W + x] = s / n; }
      return o;
    };
    L = blur(blur(L, 2), 2);
    // the sky: the median brightness along the edge of the box
    const edge = [];
    for (let x = 0; x < W; x++) edge.push(L[x], L[(H - 1) * W + x]);
    for (let y = 0; y < H; y++) edge.push(L[y * W], L[y * W + W - 1]);
    edge.sort((a, b) => a - b);
    const sky = edge[edge.length >> 1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      // only what is clearly lighter than the sky, and nothing near the edge of the box
      const e = Math.hypot((x / W - 0.5) * 2, (y / H - 0.5) * 2);
      const t = clamp((L[i] - sky - 7) / 20) * clamp((1 - e) / 0.35);
      d[i * 4 + 3] = Math.round(255 * t * t * (3 - 2 * t));
    }
    g.putImageData(im, 0, 0);
    moon.style.opacity = '';
  }).catch(() => {});

  // the last line, word by word (the aside keeps its own span around its words)
  const words = [];
  (function walk(n) {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(t); return; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = t; frag.append(w);
          words.push({ el: w, o: -1 });
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    }
  })(last);

  // the route's gap round the held line: route.js draws gaps where labels sit when it lays out,
  // but this line moves down the page while it holds, so its gap is kept here, every frame
  const gaps = document.querySelector('.route .gaps');
  const gap = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  gap.setAttribute('rx', '8');
  const range = document.createRange(); range.selectNodeContents(last);
  const root = document.documentElement;

  const pieces = [
    ['.more-sfn', -0.03], ['.more-wp', 0.07], ['.more-thesis', 0.13],
  ].map(([s, d]) => ({ el: section.querySelector(s), d, y: NaN })).filter((p) => p.el);

  let vh = innerHeight, top = 0, closeTop = 0, closeSpan = 1, midTop = 0, raf = 0;
  let oD = -1, oN = -1, holding = false;

  function layout() {
    vh = innerHeight;
    top = docTop(section);
    closeTop = docTop(close);
    closeSpan = Math.max(1, close.offsetHeight - vh);
    midTop = mid ? docTop(mid) : closeTop - vh;
    // the moon and the horizon in the layer's own box (the drift moves the layer, the dark with it)
    const W = layer.offsetWidth, H = layer.offsetHeight;
    const cs = getComputedStyle(layer);
    const px = parseFloat(cs.backgroundPositionX) / 100, py = parseFloat(cs.backgroundPositionY) / 100;
    const s = Math.max(W / IMG.w, H / IMG.h), iw = IMG.w * s, ih = IMG.h * s;
    const ox = (W - iw) * (isNaN(px) ? 0.5 : px), oy = (H - ih) * (isNaN(py) ? 0.5 : py);
    moon.style.width = `${(MOON.w * s).toFixed(1)}px`; moon.style.height = `${(MOON.h * s).toFixed(1)}px`;
    moon.style.transform = `translate3d(${(ox + MOON.x * s).toFixed(1)}px, ${(oy + MOON.y * s).toFixed(1)}px, 0)`;
    layer.style.setProperty('--hz', `${(((oy + HORIZON * ih) / H) * 100).toFixed(1)}%`);
    pieces.forEach((p) => { p.y = NaN; });
  }

  function frame() {
    raf = 0;
    const sy = scrollY;
    // where things are now (other parts of the page grow and shrink above this one)
    const cr = close.getBoundingClientRect();
    closeTop = sy + cr.top; top = sy + section.getBoundingClientRect().top;
    if (mid) midTop = sy + mid.getBoundingClientRect().top;
    if (sy < top - vh * 1.5) {
      if (oD) { dusk.style.opacity = night.style.opacity = '0'; oD = oN = 0; }
      if (gap.parentNode) gap.remove();
      return;
    }
    // dusk: from the middle line reaching the middle of the screen, until the last line lets go
    const d = smooth(midTop - vh * 0.55, closeTop + closeSpan * 0.8, sy);
    const n = smooth(closeTop + closeSpan * 0.45, closeTop + closeSpan + vh * 0.3, sy) * 0.62;
    if (Math.abs(d - oD) > 0.003) { oD = d; dusk.style.opacity = d.toFixed(3); }
    if (Math.abs(n - oN) > 0.003) { oN = n; night.style.opacity = n.toFixed(3); }
    // the words, as the line rises and holds (t: screens since it stuck)
    const t = (sy - closeTop) / vh;
    const f = clamp((t + 0.32) / (0.32 + 0.45 * closeSpan / vh)) * (words.length + 1);
    for (let k = 0; k < words.length; k++) {
      const w = words[k], o = DIM + (1 - DIM) * clamp(f - k);
      if (Math.abs(o - w.o) > 0.004) { w.o = o; w.el.style.opacity = o.toFixed(3); }
    }
    // the route's gap where the line is now, and no pen in the words while it holds
    if (gaps) {
      const r = range.getBoundingClientRect();
      if (r.bottom > -40 && r.top < vh + 40) {
        if (gap.parentNode !== gaps) gaps.appendChild(gap);
        gap.setAttribute('x', (r.left - 22).toFixed(1)); gap.setAttribute('y', (r.top + sy - 14).toFixed(1));
        gap.setAttribute('width', (r.width + 44).toFixed(1)); gap.setAttribute('height', (r.height + 28).toFixed(1));
      } else if (gap.parentNode) gap.remove();
    }
    const h = t > -0.6 && t < closeSpan / vh + 0.4;
    if (h !== holding) { holding = h; root.classList.toggle('more-holding', h); }
    // the windows at their depths
    if (wide.matches) {
      const c = vh / 2;
      for (const p of pieces) {
        const r = p.el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const y = Math.round((r.top + r.height / 2 - c) * p.d);
        if (y === p.y) continue;
        p.y = y; p.el.style.setProperty('--py', `${y}px`);
      }
    } else if (pieces.some((p) => p.y)) pieces.forEach((p) => { p.y = 0; p.el.style.removeProperty('--py'); });
  }

  const request = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const relayout = () => { layout(); request(); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', relayout);
  document.fonts?.ready.then(relayout);
  addEventListener('load', relayout, { once: true });
  new ResizeObserver(relayout).observe(document.querySelector('main'));
  // route.js rebuilds its gaps on a relayout (120 ms after one): put this one back straight after
  if (gaps) new MutationObserver(() => { if (!gap.parentNode && gap.hasAttribute('y')) request(); }).observe(gaps, { childList: true });
  layout(); frame();
}

// under reduced motion the last line simply sits in the page: the route breaks round it there
if (calm && last) {
  const gaps = document.querySelector('.route .gaps');
  const gap = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  gap.setAttribute('rx', '8');
  const range = document.createRange(); range.selectNodeContents(last);
  const place = () => {
    if (!gaps) return;
    const r = range.getBoundingClientRect();
    gap.setAttribute('x', (r.left - 22).toFixed(1)); gap.setAttribute('y', (r.top + scrollY - 14).toFixed(1));
    gap.setAttribute('width', (r.width + 44).toFixed(1)); gap.setAttribute('height', (r.height + 28).toFixed(1));
    if (gap.parentNode !== gaps) gaps.appendChild(gap);
  };
  if (gaps) new MutationObserver(() => { if (gap.parentNode !== gaps) place(); }).observe(gaps, { childList: true });
  addEventListener('resize', place); addEventListener('load', place, { once: true }); document.fonts?.ready.then(place);
  place();
}

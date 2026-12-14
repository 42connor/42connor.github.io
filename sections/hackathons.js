/* hackathons: owned by the hackathons section's agent (module).

   1. Where the angel stands. The plate (plate.js) cuts Schongauer's Gabriel into its layer at
      data-x / data-h; the layer is 4% larger than the screen and drifts (scale 1.04 to 1.14, style.css).
      From that, the column the work lies in (--hk-col) stops short of him at his widest.
   2. Shadows from the plate's light. plate.js publishes its light as window.__candle (screen px;
      it stands min(W, H) * .35 above the plate). Each print throws its soft shadow away from it,
      as far as a print lifted a few px off the steel would; the Common Ground screen, set into the
      plate, is shaded inside the wall nearest the light. Transform only, so nothing repaints. */
const sec = document.getElementById('hackathons');
const layer = document.querySelector('.canvas .paint[data-engraving*="schongauer"]');
if (sec && layer) {
  const wide = matchMedia('(min-width: 960px)');

  /* ---------- 1. the column ---------- */
  function column() {
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    if (!wide.matches || vw <= vh) { sec.style.removeProperty('--hk-col'); return; }
    const x = +layer.dataset.x || .5, h = +layer.dataset.h || .9, a = +layer.dataset.aspect || .6;
    const W = vw * 1.04, H = vh * 1.04;               // .paint is inset -2%
    const aw = H * h * a, ax = W * x - aw / 2;        // the picture's left edge, in the layer
    // on screen: scaled about the layer's centre (which is the screen's), at both ends of the drift
    const left = Math.min(...[[1.04, 0], [1.14, -0.012 * W]].map(([s, t]) => vw / 2 + s * (ax - W / 2 + t)));
    const cs = getComputedStyle(sec), pad = parseFloat(cs.paddingLeft) || 0;
    const inner = sec.clientWidth - pad * 2, xoff = Math.max(0, (inner - 1320) / 2);
    const colLeft = pad + xoff;
    const gap = Math.min(64, Math.max(32, vw * 0.03));
    const col = Math.max(520, Math.min(1000, left - gap - colLeft));
    sec.style.setProperty('--hk-col', `${Math.round(Math.min(col, inner))}px`);
  }

  /* ---------- 2. shadows ---------- */
  const prints = [...sec.querySelectorAll('.hk-print')].map((win) => {
    const s = document.createElement('span');
    s.className = 'hk-shadow'; s.setAttribute('aria-hidden', 'true');
    win.before(s);
    return { win, el: s, lift: 3.5, max: 11, x: 0, y: 0, k: '' };
  });
  const screens = [...sec.querySelectorAll('.hk-inset')].map((win) => {
    const s = document.createElement('span');
    s.className = 'hk-recess'; s.setAttribute('aria-hidden', 'true');
    win.prepend(s);
    return { win, el: s, lift: 3, max: 6, x: 0, y: 0, k: '' };
  });
  const all = [...prints, ...screens];
  const sizes = () => prints.forEach((p) => p.el.style.setProperty('--h', `${p.win.offsetHeight}px`));
  new ResizeObserver(sizes).observe(sec);

  let near = false, raf = 0, first = true;
  function frame() {
    raf = 0;
    if (!near) return;
    const vw = innerWidth, vh = innerHeight;
    const c = window.__candle;
    // the plate's own light while it shows; otherwise a lamp above the top of the screen
    const lit = c && c.on && layer.classList.contains('is-on');
    const lx = lit ? c.x : vw * 0.45, ly = lit ? c.y : -vh * 0.25;
    const lz = Math.min(vw, vh) * 0.35;
    for (const p of all) {
      const r = p.win.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      // a point lifted `lift` px under a light lz above the plate throws its shadow lift * d / lz along the plate
      let dx = (r.left + r.width / 2 - lx) * p.lift / lz, dy = (r.top + r.height / 2 - ly) * p.lift / lz;
      const m = Math.hypot(dx, dy);
      if (m > p.max) { dx *= p.max / m; dy *= p.max / m; }
      const e = first ? 1 : 0.12;
      p.x += (dx - p.x) * e; p.y += (dy - p.y) * e;
      const k = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      if (k !== p.k) { p.el.style.transform = k; p.k = k; }
    }
    first = false;
    raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near && !raf) { first = true; sizes(); raf = requestAnimationFrame(frame); }
  }, { rootMargin: '50% 0px' }).observe(sec);

  column();
  sizes();
  addEventListener('resize', () => { column(); sizes(); });
  wide.addEventListener?.('change', column);
}

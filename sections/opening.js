/* opening: owned by the opening section's agent (module)

   The Monet Shot hand, carried on from the opening take into his lines (#hello).
   At the top the cursor clicks his name and the view zooms (hero.js). Down here the same
   recorded hand presses each sticker of him onto the painting as the reading reaches it: it
   glides in, the sticker lands under it (stickers.js slaps it, a beat later, see opening.css),
   the click ripples, and when there is nothing more to press the hand leaves the frame.
   Under reduced motion there is no hand: the stickers are simply there. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hello = document.getElementById('hello');

if (!calm && hello) {
  const CURSOR = '<svg class="mc-cursor" viewBox="0 0 28 28" width="28" height="28"><path d="M6 3.5v19.2l4.9-4.6 3.1 7.1 3.4-1.5-3.1-6.9h6.6z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg><i class="mc-ripple"></i>';
  const rec = document.createElement('div');
  rec.className = 'mc'; rec.setAttribute('aria-hidden', 'true'); rec.innerHTML = CURSOR;
  document.body.append(rec);
  const cur = rec.querySelector('.mc-cursor'), rip = rec.querySelector('.mc-ripple');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  let x = innerWidth + 40, y = innerHeight * .7, shown = false, busy = false, leaveT = 0;
  const put = () => { cur.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; };
  put();

  // where the hand presses: a little below and left of the sticker's middle, the way a thumb would
  const spot = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width * .44, r.top + r.height * .56]; };

  // a glide to a target that may itself be moving (the writing rolls up as it is read)
  function glide(el, ms) {
    return new Promise((done) => {
      const x0 = x, y0 = y, t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = ease(k);
        const [tx, ty] = spot(el);
        const bend = (tx - x0) * .12;
        x = x0 + (tx - x0) * e; y = y0 + (ty - y0) * e - Math.sin(Math.PI * e) * bend;
        put();
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }
  // after the press the hand stays on the sticker for a moment, riding with it
  function ride(el, ms) {
    return new Promise((done) => {
      const t0 = performance.now();
      const step = (t) => { [x, y] = spot(el); put(); if (t - t0 < ms) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step);
    });
  }
  async function press() {
    rip.style.translate = `${(x + 6).toFixed(1)}px ${(y + 3).toFixed(1)}px`;
    rip.classList.remove('is-on'); void rip.offsetWidth; rip.classList.add('is-on');
    cur.classList.add('is-down'); await wait(140); cur.classList.remove('is-down');
  }
  function leave() {
    // out of the frame to the right, unhurried, then gone
    const x0 = x, y0 = y, t0 = performance.now(), tx = innerWidth + 50, ty = y0 + innerHeight * .12;
    const step = (t) => {
      if (busy) return;
      const k = Math.min(1, (t - t0) / 1100), e = ease(k);
      x = x0 + (tx - x0) * e; y = y0 + (ty - y0) * e; put();
      if (k < 1) requestAnimationFrame(step); else { rec.classList.remove('is-on'); shown = false; }
    };
    requestAnimationFrame(step);
  }

  const queue = [];
  async function run() {
    if (busy) return;
    busy = true; clearTimeout(leaveT);
    while (queue.length) {
      const el = queue.shift();
      if (!el.classList.contains('is-on')) continue;          // scrolled back off before its turn
      if (!shown) {
        // the hand comes in from the right edge, level with the sticker
        const [, ty] = spot(el);
        x = innerWidth + 40; y = Math.min(innerHeight * .9, ty + 80); put();
        rec.classList.add('is-on'); shown = true;
      }
      await glide(el, 380);
      await press();
      await ride(el, 420);
    }
    busy = false;
    leaveT = setTimeout(() => { if (!busy) leave(); }, 650);
  }

  // stickers.js adds .is-on when the reading reaches a sticker (says.js fades it in)
  const stickers = [...hello.querySelectorAll('.stk')];
  const mo = new MutationObserver((ms) => {
    for (const m of ms) {
      const el = m.target;
      const on = el.classList.contains('is-on');
      if (on && !el._mcOn) {
        el._mcOn = true;
        // only while the reading is on screen and the page is moving forward
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) { queue.push(el); run(); }
      } else if (!on) el._mcOn = false;
    }
  });
  stickers.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['class'] }));
  // the hand belongs to this section: away from it, it is never seen
  new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) { queue.length = 0; rec.classList.remove('is-on'); shown = false; }
  })).observe(hello);
}

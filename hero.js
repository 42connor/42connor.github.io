/* 3 · The take. Only plays while the page sits at the top, and stops for good once you scroll. */
const rec = document.querySelector('.hx-rec');
const cur = rec?.querySelector('.hx-cursor');
const rip = rec?.querySelector('.hx-ripple');
const target = document.querySelector('.hx-target');
const canvas = document.querySelector('.canvas');
const name = document.querySelector('.name');
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let x = innerWidth + 40, y = innerHeight * 0.8, stopped = false;

function glide(tx, ty, ms) {
  return new Promise((done) => {
    const x0 = x, y0 = y, t0 = performance.now();
    // a soft arc, the way the recorder smooths a real hand
    const bend = (tx - x0) * 0.18;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      x = x0 + (tx - x0) * e; y = y0 + (ty - y0) * e - Math.sin(Math.PI * e) * bend * 0.35;
      cur.style.setProperty('--cx', `${x.toFixed(1)}px`); cur.style.setProperty('--cy', `${y.toFixed(1)}px`);
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
}
async function click() {
  cur.style.setProperty('--cs', '.82'); rip.style.setProperty('--rx', `${x + 6}px`); rip.style.setProperty('--ry', `${y + 3}px`);
  rip.classList.remove('is-on'); void rip.offsetWidth; rip.classList.add('is-on');
  await wait(140); cur.style.setProperty('--cs', '1');
}
function zoomAt(px, py, on) {
  if (on) {
    const c = canvas.getBoundingClientRect(), n = name.getBoundingClientRect();
    canvas.style.transformOrigin = `${px - c.left}px ${py - c.top}px`;
    name.style.transformOrigin = `${px - n.left}px ${py - n.top}px`;
  }
  root.classList.toggle('hx-zoomed', on);
}
async function take() {
  while (!stopped) {
    const r = target.getBoundingClientRect();
    const tx = r.left + r.width * 0.42, ty = r.top + r.height * 0.55;
    await glide(tx, ty, 1300); if (stopped) break;
    await wait(250); zoomAt(tx, ty, true); await click();
    // once the zoom has settled nothing moves for a moment: the page uses it to start the live pieces
    await wait(1300); dispatchEvent(new Event('take:still'));
    await wait(600);
    zoomAt(tx, ty, false); await wait(900); if (stopped) break;
    // one click, one zoom: then the hand leaves the frame the way it came
    await glide(innerWidth + 60, innerHeight * 0.9, 1500);
    await wait(3600);
  }
}
if (rec && !calm) {
  addEventListener('scroll', () => {
    // the page has started moving: the take ends (the hand fades rather than vanishing mid-glide)
    if (scrollY > 30 && !stopped) {
      stopped = true; root.classList.remove('hx-zoomed');
      cur.style.transition = 'opacity .45s ease'; cur.style.opacity = '0';
      setTimeout(() => { rec.style.display = 'none'; }, 500);
    }
  }, { passive: true });
  // the take begins when the site does (with the music: sound.js fires 'site:start')
  const begin = () => setTimeout(() => { if (scrollY < 30) take(); else stopped = true; }, 1600);
  if (window.siteStarted) begin(); else addEventListener('site:start', begin, { once: true });
}

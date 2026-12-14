/* The end: the last take (markup in index.html, styles in sections/end.css).

   After the credits, one window of Connor's own footage rises from below with his name under it.
   When the page comes to rest there, the Monet Shot cursor from the opening glides in and clicks
   the window, timed for the song's last breath if the song is still playing, and the window opens
   to fill the screen: the same zoom as the opening's click (clip-path and transform in step, so
   the picture always covers the window). The footage plays once with its own sound (through
   sound.js, so the music dips under it and nobody who switched the music off hears it), then
   holds on its last frame, and the email takes its gold line. Leaving and coming back plays it
   again; clicking the window or the open footage plays it too.

   The footage is the one <video class="end-film"> (or <img class="end-film">) line in index.html. */
const take = document.querySelector('#end .end-take');
if (take) init();

function init() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screenEl = take.querySelector('.end-screen');
  const film = take.querySelector('.end-film');
  const frame = take.querySelector('.end-frame');
  const mail = take.querySelector('.end-mail');
  const cur = take.querySelector('.end-rec .hx-cursor');
  const rip = take.querySelector('.end-rec .hx-ripple');
  const roll = document.querySelector('#end .end-roll');
  const isVideo = film instanceof HTMLVideoElement;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let state = 'idle', token = 0, x = 0, y = 0, watchRaf = 0, strikeT = 0;

  /* the window, as a clip of the full-screen footage with the picture scaled down to fill it */
  function fit() {
    if (take.classList.contains('is-open')) return;
    const S = screenEl.getBoundingClientRect(), F = frame.getBoundingClientRect();
    if (!S.width || !F.width) return;
    const set = (n, v) => take.style.setProperty(n, v);
    set('--ct', `${(F.top - S.top).toFixed(1)}px`); set('--cr', `${(S.right - F.right).toFixed(1)}px`);
    set('--cb', `${(S.bottom - F.bottom).toFixed(1)}px`); set('--cl', `${(F.left - S.left).toFixed(1)}px`);
    set('--cR', getComputedStyle(frame).borderTopLeftRadius);
    set('--dx', `${(F.left + F.width / 2 - (S.left + S.width / 2)).toFixed(1)}px`);
    set('--dy', `${(F.top + F.height / 2 - (S.top + S.height / 2)).toFixed(1)}px`);
    set('--k', Math.max(F.width / S.width, F.height / S.height).toFixed(4));
  }

  /* the footage loads while the credits roll */
  let loaded = !isVideo;
  const load = () => { if (loaded) return; loaded = true; film.preload = 'auto'; film.load(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '0px 0px 120% 0px' }).observe(roll || take);

  /* playing it: once, with its own sound, then hold the last frame */
  function strike(ms) { clearTimeout(strikeT); strikeT = setTimeout(() => mail.classList.add('is-struck'), ms); }
  function hold() {
    cancelAnimationFrame(watchRaf);
    const tick = () => {
      if (state !== 'open') return;
      const d = film.duration;
      // stop a beat before the end, so nothing can loop it back to the start
      if ((isFinite(d) && film.currentTime >= d - 0.1) || film.ended) { film.pause(); strike(250); return; }
      watchRaf = requestAnimationFrame(tick);
    };
    watchRaf = requestAnimationFrame(tick);
  }
  function play() {
    if (!isVideo) { strike(2000); return; }
    film.loop = false;
    const go = () => {
      if (state !== 'open') return;
      const voiced = window.siteVoice ? window.siteVoice(film) : false;
      if (!voiced) { film.muted = true; film.currentTime = 0; film.play().catch(() => {}); }
      hold();
    };
    // sound.js times the sound by the clip's length, so wait until that's known
    if (film.readyState >= 1) go(); else { load(); film.addEventListener('loadedmetadata', go, { once: true }); }
  }
  function open() {
    fit(); void take.offsetWidth;
    state = 'open'; take.classList.add('is-open');
    play();
  }
  function reset() {
    token++; state = 'idle';
    cancelAnimationFrame(watchRaf); clearTimeout(strikeT);
    take.classList.remove('is-open'); mail.classList.remove('is-struck');
    if (isVideo) { if (!film.paused) film.pause(); if (film.currentTime) film.currentTime = 0; }
    away();
    fit();
  }

  /* the Monet Shot cursor, as at the opening */
  const place = () => { cur.style.setProperty('--cx', `${x.toFixed(1)}px`); cur.style.setProperty('--cy', `${y.toFixed(1)}px`); };
  const away = () => { if (!cur) return; x = take.clientWidth + 60; y = take.clientHeight * 0.9; place(); };
  function glide(tx, ty, ms) {
    return new Promise((done) => {
      const x0 = x, y0 = y, t0 = performance.now(), bend = (tx - x0) * 0.18;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        x = x0 + (tx - x0) * e; y = y0 + (ty - y0) * e - Math.sin(Math.PI * e) * bend * 0.35;
        place();
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }
  async function click() {
    cur.style.setProperty('--cs', '.82');
    rip.style.setProperty('--rx', `${x + 6}px`); rip.style.setProperty('--ry', `${y + 3}px`);
    rip.classList.remove('is-on'); void rip.offsetWidth; rip.classList.add('is-on');
    await wait(140); cur.style.setProperty('--cs', '1');
  }
  // seconds of the song still to play (0 when it isn't playing)
  const songLeft = () => { const m = window.siteMusic; return m && !m.paused && isFinite(m.duration) ? m.duration - m.currentTime : 0; };
  const BREATH = 1.4;   // click this long before the song's end: the window opens as its last note rings out
  async function run() {
    state = 'take'; const my = ++token;
    const GLIDE = 1700, HOVER = 450;
    away();
    const left = songLeft();
    await wait(left > 0 && left < 20 ? Math.max(900, (left - BREATH) * 1000 - GLIDE - HOVER) : 900);
    if (my !== token) return;
    fit();
    const b = take.getBoundingClientRect(), f = frame.getBoundingClientRect();
    await glide(f.left - b.left + f.width * 0.54, f.top - b.top + f.height * 0.56, GLIDE);
    if (my !== token) return;
    const l2 = songLeft();
    await wait(l2 > 0 && l2 < 8 ? Math.max(HOVER, (l2 - BREATH) * 1000) : HOVER);
    if (my !== token) return;
    await click();
    if (my !== token) return;
    open();
    await wait(1100);
    if (my === token) glide(b.width + 60, b.height * 0.96, 1600);
  }

  take.addEventListener('click', (e) => {
    if (e.target.closest('a, button:not(.end-frame), .end-card')) return;
    if (state === 'open') { if (isVideo) play(); return; }
    if (!e.target.closest('.end-frame')) return;
    token++; away(); open();
  });

  if (calm) { state = 'open'; take.classList.add('is-open'); mail.classList.add('is-struck'); return; }

  /* arriving and leaving */
  let near = false, ticking = false;
  function check() {
    ticking = false;
    const r = take.getBoundingClientRect(), vh = innerHeight;
    if (state === 'idle') {
      if (r.top < vh * 1.3) fit();
      if (r.top <= Math.max(vh * 0.15, vh - r.height + 8) && window.siteStarted) run();
    } else if (r.top > vh * 0.55) reset();
  }
  const request = () => { if (near && !ticking) { ticking = true; requestAnimationFrame(check); } };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; request(); }, { rootMargin: '50% 0px 50% 0px' }).observe(take);
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => { fit(); request(); });
  addEventListener('site:start', request);

  away(); fit();
}

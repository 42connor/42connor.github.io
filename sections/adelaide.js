/* adelaide: owned by the adelaide section's agent (module).
   Whistler's Ocean (painting layer 7) is the last layer main.js warms up, a few seconds after
   load; by then a quick reader can already be at Adelaide and would see bare canvas. Decode it
   as soon as the reading nears #hello, and hand it to the layer the way main.js does (main.js
   skips a layer that already has its picture). */
const layer = document.querySelector('.canvas .paint-ocean');
const near = document.querySelector('#hello') || document.querySelector('#adelaide');

function warm() {
  if (!layer || layer.style.backgroundImage || layer._loading) return;
  layer._loading = true;
  const im = new Image();
  im.src = layer.dataset.src;
  (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => {
    layer.style.backgroundImage = `url(${layer.dataset.src})`;
    layer._im = im;
  });
}

if (layer && near) {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { warm(); io.disconnect(); }
  }, { rootMargin: '100% 0px 100% 0px' });
  io.observe(near);
}

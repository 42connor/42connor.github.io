// The page's one motion: each clip plays while it is on screen, and pauses when it leaves.
// With reduced motion the clips stay on their poster frame.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips = [...document.querySelectorAll('video[data-play]')];
  if (!calm && 'IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target;
        if (e.isIntersecting) {
          if (v.preload === 'none') v.preload = 'auto';
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      }
    }, { threshold: 0.35 });
    clips.forEach((v) => watch.observe(v));
  }
}

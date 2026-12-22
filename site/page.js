// Page motion, and loading the footer game only when somebody scrolls near it.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!calm && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const rise = new IntersectionObserver((seen) => {
      for (const s of seen) if (s.isIntersecting) { s.target.classList.add('in'); rise.unobserve(s.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rise').forEach((el) => rise.observe(el));

    // the hero terminal types its question once
    const typed = document.querySelector('[data-type]');
    const text = typed.textContent;
    let n = 0;
    typed.textContent = '';
    const tick = () => { typed.textContent = text.slice(0, ++n); if (n < text.length) setTimeout(tick, 55); };
    setTimeout(tick, 500);
  }

  const near = new IntersectionObserver((seen) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    near.disconnect();
    const script = document.createElement('script');
    script.src = 'game/game.js';
    document.body.appendChild(script);
  }, { rootMargin: '800px 0px' });
  near.observe(document.getElementById('arena'));
})();

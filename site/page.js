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

  // templates: the list changes what is on the one screen; a clip downloads only when it is played
  const video = document.querySelector('.screen video');
  const play = document.querySelector('.play');
  const channels = [...document.querySelectorAll('[data-template]')];
  const start = () => video.play().catch(() => {});
  video.controls = false;
  play.hidden = false;
  play.addEventListener('click', start);
  video.addEventListener('play', () => { play.hidden = true; video.controls = true; });
  for (const channel of channels) channel.addEventListener('click', () => {
    const id = channel.dataset.template;
    const playing = !video.paused;
    for (const other of channels) other.setAttribute('aria-pressed', String(other === channel));
    video.src = `templates/${id}.mp4`;
    video.poster = `templates/${id}.jpg`;
    video.setAttribute('aria-label', `Preview of the ${channel.querySelector('b').textContent} template`);
    document.querySelector('[data-command]').textContent = `/oldguy:templates ${id}`;
    document.querySelector('[data-about]').textContent = channel.dataset.line;
    video.controls = false;
    play.hidden = false;
    if (playing) start();
  });
  new IntersectionObserver(([seen]) => { if (!seen.isIntersecting) video.pause(); }).observe(video);

  const near = new IntersectionObserver((seen) => {
    if (!seen.some((s) => s.isIntersecting)) return;
    near.disconnect();
    const script = document.createElement('script');
    script.src = 'game/game.js';
    document.body.appendChild(script);
  }, { rootMargin: '800px 0px' });
  near.observe(document.getElementById('arena'));
})();

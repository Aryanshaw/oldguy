// The footer game: walk the old guy to the ship button. Loaded by page.js when the footer comes near.
// ponytail: one hand-built level, rectangles for collision, sprites and synth sounds; no engine.
// To move a platform, bug or pickup, edit the level tables below (units are 32px tiles).
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'), arena = $('arena');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ART = {"hero":[{"src":"game/hero0.webp","ax":77.8,"w":155,"h":264},{"src":"game/hero1.webp","ax":103.5,"w":209,"h":264},{"src":"game/hero2.webp","ax":97.2,"w":193,"h":264},{"src":"game/hero3.webp","ax":105.9,"w":211,"h":264},{"src":"game/hero4.webp","ax":112.5,"w":224,"h":250},{"src":"game/hero5.webp","ax":95.3,"w":189,"h":287},{"src":"game/hero6.webp","ax":141.2,"w":277,"h":252},{"src":"game/hero7.webp","ax":91.3,"w":182,"h":274}],"todo1":{"src":"game/todo1.webp","ax":92,"w":184,"h":178},"todo2":{"src":"game/todo2.webp","ax":92,"w":184,"h":181},"call1":{"src":"game/call1.webp","ax":90.5,"w":181,"h":182},"call2":{"src":"game/call2.webp","ax":90,"w":180,"h":163},"mug":{"src":"game/mug.webp","ax":97,"w":194,"h":191},"receipt":{"src":"game/receipt.webp","ax":81.7,"w":163,"h":184},"duck":{"src":"game/duck.webp","ax":90,"w":180,"h":173},"button":{"src":"game/button.webp","ax":85,"w":170,"h":150},"spikes":{"src":"game/spikes.webp","ax":80,"w":160,"h":103},"coffeeOff":{"src":"game/coffeeOff.webp","ax":84.0,"w":168,"h":180},"coffeeOn":{"src":"game/coffeeOn.webp","ax":89.2,"w":178,"h":180},"sun":{"src":"game/sun.webp","ax":79.7,"w":159,"h":160},"ground":{"src":"game/ground.webp","ax":298.3,"w":597,"h":256},"codeBar":{"src":"game/codeBar.webp","ax":298.9,"w":598,"h":80},"loadBar":{"src":"game/loadBar.webp","ax":377.5,"w":755,"h":80},"paper":{"src":"game/paper.webp","ax":380.9,"w":762,"h":80},"bg":{"src":"game/bg.webp","ax":688.0,"w":1376,"h":768},"sky":"#b1dcfc"};
const TAU = Math.PI * 2, T = 32, VH = 384, FLOOR = 10 * T;
const Y = '#F6C945', O = '#FF8A1F', K = '#14110A', C = '#FFF1CC', R = '#FF6B57', GRN = '#6FD08C', BLU = '#8CC8FF', PNK = '#FF9EC4';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

// ---- level (in tiles) ----
const ZONES = [[0, 'SCOPE'], [42, 'VERIFY'], [86, 'NARRATE'], [126, 'RENDER'], [170, 'WATCH']];
const END = 214, GOAL = 206;
const GROUND = [[-4, 40], [43, 58], [70, 100], [103, 130], [148, END + 14]];
const BLOCKS = [[178, 9, 3, 1], [181, 8, 3, 2], [184, 7, 3, 3]];               // solid stairs
const LEDGES = [[20, 7.5, 5], [28, 5.5, 3], [46, 7.5, 3], [50.5, 5, 4], [78, 7.5, 4], [100.5, 4.5, 9], [112, 7.5, 4], [156, 7.5, 3], [160.5, 5.5, 3], [190, 7, 3], [195, 5, 3]];
const CRUMBLE = [[59, 9, 4.5], [64.8, 8.6, 4.2]];                   // unverified claims
const MOVERS = [[131, 9, 3.5, 5, 1.6, 0], [140.5, 8.4, 3.5, 4, 1.6, Math.PI]];                // x, y, w, range, speed, phase
const DUCKS = [97, 117, 192];
const SPIKES = [[76, 1.2], [153, 1.5], [173, 1.5], [200, 1.2]];                  // merge conflicts
const BUGS = [['todo', 16, 12, 22], ['todo', 30, 27, 35], ['todo', 52, 47, 57], ['call', 82, 79, 86], ['todo', 92, 88, 95], ['call', 108, 105, 114], ['todo', 121, 118, 128], ['todo', 159, 157, 162], ['call', 167, 166, 169], ['todo', 188, 187, 191], ['call', 196, 193, 199]];
const CHECKS = [43.5, 86.5, 126, 149.5, 171];
const RECEIPTS = [[52.5, 3.8, 'cart.ts:12-40'], [105, 1.6, 'create.ts:55-71'], [196.5, 2.6, 'charge.ts:20-48']];
const MUGS = [];
const row = (x, y, n, step = 1.3, arc = 0) => { for (let i = 0; i < n; i++) MUGS.push([x + i * step, y - Math.sin(i / Math.max(1, n - 1) * Math.PI) * arc]); };
row(5, 9, 5, 1.2, 1.6); row(20.8, 6.6, 3); row(28.6, 4.6, 2); row(40.3, 7.8, 3, 1, 1.2); row(60, 7.6, 2); row(66, 7, 2);
row(71.5, 9, 3); MUGS.push([97, 7.4], [97, 6.2], [97, 5]); row(101.6, 3.6, 4, 1.8); row(133, 7.2, 3, 1); row(142, 6.6, 3, 1); row(157, 6.6, 2); row(179, 8, 1); row(182, 7, 1); row(185, 6, 1); row(190.5, 6, 2); row(201.5, 8.6, 3, 1);

// ---- sound ----
let ac = null, muted = false;
function beep(f, to, dur, type = 'square', vol = 0.04, at = 0) {
  if (muted || !ac) return;
  const o = ac.createOscillator(), a = ac.createGain(), n = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + dur);
  a.gain.setValueAtTime(vol, n); a.gain.exponentialRampToValueAtTime(0.001, n + dur);
  o.connect(a).connect(ac.destination); o.start(n); o.stop(n + dur);
}
const sfx = {
  jump: () => beep(230, 520, 0.14, 'square', 0.03),
  mug: n => beep(620 + (n % 8) * 70, 1300 + (n % 8) * 90, 0.09, 'triangle', 0.08),
  stomp: () => { beep(200, 60, 0.13, 'square', 0.09); beep(420, 840, 0.1, 'triangle', 0.07, 0.06); },
  duck: () => { beep(180, 900, 0.28, 'sawtooth', 0.06); },
  crack: () => beep(130, 50, 0.2, 'sawtooth', 0.07),
  die: () => beep(420, 60, 0.5, 'sawtooth', 0.1),
  check: () => [523, 659, 784].forEach((f, i) => beep(f, f, 0.12, 'triangle', 0.08, i * 0.08)),
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => beep(f, f, 0.16, 'square', 0.05, i * 0.11))
};
$('mute').onclick = e => { muted = !muted; e.target.textContent = muted ? 'Sound off' : 'Sound on'; e.target.blur(); };

// ---- state ----
let st = 'demo', p, mugs, bugs, crumbs, movers, bits, texts, receipts, check, time, deaths, got, cam, shake, banner, bannerT, zone, deadT, quip, quipT, demoDir = 1;
let keys = { l: false, r: false, j: false };
let best = +localStorage.getItem('oldguy-ship-best') || 0;

function spawnAt(x) { p = { x, y: FLOOR, vx: 0, vy: 0, w: 20, h: 50, on: true, face: 1, coyote: 0, buffer: 0, walk: 0, squash: 0, ride: null, held: false }; }
function reset() {
  spawnAt(3 * T); check = 3 * T; time = 0; deaths = 0; got = 0; zone = -1; cam = 0; shake = 0; bannerT = 0; deadT = 0; quipT = 0;
  mugs = MUGS.map(m => ({ x: m[0] * T, y: m[1] * T }));
  receipts = RECEIPTS.map(r => ({ x: r[0] * T, y: r[1] * T, text: r[2], got: false }));
  bits = []; texts = []; resetWorld();
}
function resetWorld() {
  bugs = BUGS.map(([type, x, a, b]) => ({ type, x: x * T, y: FLOOR, a: a * T, b: b * T, dir: -1, dead: 0, t: rnd(0, 6) }));
  crumbs = CRUMBLE.map(c => ({ x: c[0] * T, y: c[1] * T, w: c[2] * T, h: 14, t: -1, gone: 0, dy: 0 }));
  movers = MOVERS.map(m => ({ x: m[0] * T, x0: m[0] * T, y: m[1] * T, w: m[2] * T, h: 16, range: m[3] * T, sp: m[4], ph: m[5], dx: 0 }));
}
function start() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  reset(); st = 'play'; arena.classList.add('playing'); banner = '1  SCOPE'; bannerT = 1.4; zone = 0;
}
const say = (text, x, y, color = K, size = 14, life = 1) => texts.push({ text, x, y, color, size, life });
const talk = t => { quip = t; quipT = 1.6; };
function burst(x, y, color, n) { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rnd(-150, 150), vy: rnd(-260, 40), life: rnd(.3, .7), s: rnd(3, 7), color }); }

function die() {
  if (st !== 'play') return;
  deaths++; sfx.die(); shake = 10; burst(p.x, p.y - 30, Y, 24); st = 'dead'; deadT = 0.7;
  talk(pick(['I meant to do that.', 'Works on my machine.', 'That was the intern.', 'Flaky test. Again.']));
}
function win() {
  st = 'won'; arena.classList.remove('playing'); sfx.win(); shake = 8;
  const score = Math.round(time * 10) / 10, all = got === 3;
  if (!best || score < best) { best = score; localStorage.setItem('oldguy-ship-best', best); }
  for (let i = 0; i < 90; i++) bits.push({ x: GOAL * T + rnd(-60, 60), y: FLOOR - 60, vx: rnd(-260, 260), vy: rnd(-520, -120), life: rnd(.8, 1.8), s: rnd(4, 8), color: pick([Y, O, R, GRN, BLU, PNK]) });
  talk(all ? 'All receipts. Ship it.' : 'Shipped. Probably fine.');
}

// ---- physics, fixed step ----
function solids() {
  const out = GROUND.map(([a, b]) => ({ x: a * T, y: FLOOR, w: (b - a) * T, h: 200 }));
  for (const [x, y, w, h] of BLOCKS) out.push({ x: x * T, y: y * T, w: w * T, h: h * T });
  return out;
}
const SOLID = solids();
function platforms() { // one-way: land from above, jump through from below
  return LEDGES.map(([x, y, w]) => ({ x: x * T, y: y * T, w: w * T })).concat(crumbs.filter(c => !c.gone), movers);
}
function step(dt) {
  if (st === 'demo') { // he paces and talks until somebody takes over
    if (calm) return;
    p.vx = demoDir * 55; p.x += p.vx * dt; p.face = demoDir; p.walk += dt * 8; p.on = true;
    if (p.x > 8 * T) demoDir = -1; if (p.x < 2 * T) demoDir = 1;
    if (quipT <= 0 && Math.random() < dt * 0.5) talk(pick(['Well, actually...', 'Press space, kid.', 'Back in 2011...', 'This ships itself.']));
    quipT -= dt; return;
  }
  quipT -= dt; bannerT -= dt; shake = Math.max(0, shake - 30 * dt);
  for (const b of bits) { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  bits = bits.filter(b => b.life > 0);
  for (const t of texts) { t.y -= 30 * dt; t.life -= dt; }
  texts = texts.filter(t => t.life > 0);
  if (st === 'dead') { if ((deadT -= dt) <= 0) { resetWorld(); spawnAt(check); st = 'play'; } return; }
  if (st === 'won') return;
  time += dt;

  for (const m of movers) { const nx = m.x0 + (Math.sin(time * m.sp + m.ph) + 1) / 2 * m.range; m.dx = nx - m.x; m.x = nx; }
  if (p.ride) p.x += p.ride.dx || 0;

  // walking: quick to start, quick to stop, a little less grip in the air
  const want = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  const rate = (want ? (p.on ? 1500 : 1100) : (p.on ? 1900 : 500)) * dt, goal = want * 215;
  p.vx += Math.max(-rate, Math.min(rate, goal - p.vx));
  if (want) p.face = want;
  p.walk += Math.abs(p.vx) * dt * 0.09;

  // jumping: buffer, coyote time, short hop on early release, heavier fall
  p.buffer -= dt; p.coyote = p.on ? 0.1 : p.coyote - dt;
  if (keys.j && !p.held) p.buffer = 0.12;
  if (p.buffer > 0 && p.coyote > 0) { p.vy = -610; p.buffer = 0; p.coyote = 0; p.on = false; p.ride = null; sfx.jump(); burst(p.x, p.y, '#C9BFA3', 5); }
  if (!keys.j && p.held && p.vy < -220 && !p.bounced) p.vy = -220;
  p.held = keys.j;
  p.vy = Math.min(720, p.vy + (p.vy < 0 ? 1500 : 2300) * dt);

  const half = p.w / 2;
  p.x = Math.max(half, p.x + p.vx * dt);
  for (const s of SOLID) if (p.x + half > s.x && p.x - half < s.x + s.w && p.y > s.y + 0.5 && p.y - p.h < s.y + s.h) { p.x = p.vx > 0 ? s.x - half : s.x + s.w + half; p.vx = 0; }

  const was = p.y, fell = p.vy; p.y += p.vy * dt; const wasOn = p.on; p.on = false; p.ride = null;
  for (const s of SOLID) if (p.x + half > s.x && p.x - half < s.x + s.w && p.y > s.y && p.y - p.h < s.y + s.h) {
    if (p.vy >= 0 && was <= s.y + 1) { p.y = s.y; p.vy = 0; p.on = true; } else if (p.vy < 0) { p.y = s.y + s.h + p.h; p.vy = 0; }
  }
  if (p.vy >= 0) for (const s of platforms()) if (p.x + half > s.x && p.x - half < s.x + s.w && was <= s.y + 2 && p.y >= s.y) {
    p.y = s.y; p.vy = 0; p.on = true;
    if (s.range) p.ride = s;
    if (s.t === -1) { s.t = 0.6; sfx.crack(); talk('Is that claim verified?'); }
  }
  if (p.on) { p.bounced = false; if (!wasOn && fell > 300) { p.squash = 1; burst(p.x, p.y, '#C9BFA3', 7); } }
  p.squash = Math.max(0, p.squash - dt * 6);

  for (const c of crumbs) {
    if (c.gone) { if ((c.gone -= dt) <= 0) { c.gone = 0; c.t = -1; c.y -= c.dy; c.dy = 0; } continue; }
    if (c.t >= 0 && (c.t -= dt) <= 0) { c.gone = 2.5; c.t = -1; burst(c.x + c.w / 2, c.y, R, 16); }
  }

  for (const d of DUCKS) if (Math.abs(p.x - d * T) < 26 && p.y > FLOOR - 24 && p.y <= FLOOR && p.vy >= 0) {
    p.vy = -860; p.on = false; p.bounced = true; p.squash = 1; sfx.duck(); say('QUACK', d * T, FLOOR - 50, O, 20);
  }

  for (const b of bugs) {
    if (b.dead) { b.dead += dt; continue; }
    b.t += dt;
    b.x += b.dir * (b.type === 'call' ? 46 : 58) * dt; if (b.x < b.a) b.dir = 1; if (b.x > b.b) b.dir = -1;
    b.y = FLOOR - (b.type === 'call' ? Math.abs(Math.sin(b.t * 2.6)) * 40 : 0);
    if (Math.abs(p.x - b.x) < half + 17 && p.y > b.y - 28 && p.y - p.h < b.y) {
      if (p.vy > 60 && was <= b.y - 12) { b.dead = dt; p.vy = keys.j ? -600 : -420; p.bounced = true; p.y = b.y - 28; sfx.stomp(); shake = 5; burst(b.x, b.y - 16, b.type === 'call' ? BLU : Y, 14); say(b.type === 'call' ? 'Declined.' : 'Done.', b.x, b.y - 36, K, 16); }
      else return die();
    }
  }
  for (const [x, w] of SPIKES) if (p.x + half > x * T + 4 && p.x - half < (x + w) * T - 4 && p.y > FLOOR - 14) return die();
  if (p.y > VH + 90) return die();

  for (const m of mugs) if (!m.got && Math.abs(p.x - m.x) < 26 && p.y > m.y - 10 && p.y - 62 < m.y + 10) { m.got = true; const n = mugs.filter(q => q.got).length; sfx.mug(n); burst(m.x, m.y, Y, 6); if (n % 10 === 0) talk(n + ' coffees. I can see sounds.'); }
  for (const r of receipts) if (!r.got && Math.abs(p.x - r.x) < 32 && p.y > r.y - 14 && p.y - 62 < r.y + 14) { r.got = true; got++; sfx.check(); say('RECEIPT ' + got + '/3', r.x, r.y - 20, O, 20, 1.4); talk('Got it in writing.'); }
  for (const c of CHECKS) if (check < c * T && p.x > c * T && p.on) { check = c * T; sfx.check(); say('saved', c * T, FLOOR - 70, K, 16); }
  let z = 0; ZONES.forEach(([x], i) => { if (p.x >= x * T) z = i; });
  if (z > zone) { zone = z; banner = (z + 1) + '  ' + ZONES[z][1]; bannerT = 1.4; }
  if (p.x > GOAL * T - 34 && p.y >= FLOOR - 40) win();
}

// ---- drawing ----
let VW = 1200, VHV = VH, S = 1, D = 1;
function resize() {
  const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1);
  S = Math.min(r.height / VH, r.width / 470);
  VW = r.width / S; VHV = r.height / S;
  cv.width = r.width * D; cv.height = r.height * D;
}
addEventListener('resize', resize);
function box(x, y, w, h, r, fill, lw = 2.5) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = K; g.stroke(); } }
function label(t, x, y, size, color = K, align = 'center') { g.font = `900 ${size}px Archivo, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y); }

const IMG = {};
for (const [k, v] of Object.entries(ART)) { if (k === 'sky') continue; IMG[k] = [].concat(v).map(a => { const i = new Image(); i.src = a.src; return { i, ax: a.ax, w: a.w, h: a.h }; }); }
const art = (k, n = 0) => IMG[k][n];
// draw a sprite standing on (x, bottom) at a given height
function put(a, x, bottom, h, flip = 1, sx = 1, sy = 1) {
  const k = h / a.h; g.save(); g.translate(x, bottom); g.scale(flip * sx, sy); g.drawImage(a.i, -a.ax * k, -h, a.w * k, h); g.restore();
}
function stretch(k, x, y, w, h) { g.drawImage(art(k).i, x, y, w, h); }
function slice3(k, x, y, w, h) { // rounded ends stay round however long the platform is
  const a = art(k), s = a.h, e = Math.min(h, w / 2);
  g.drawImage(a.i, 0, 0, s, a.h, x, y, e, h); g.drawImage(a.i, a.w - s, 0, s, a.h, x + w - e, y, e, h);
  g.drawImage(a.i, s, 0, a.w - 2 * s, a.h, x + e - .5, y, w - 2 * e + 1, h);
}
function backdrop() {
  const a = art('bg'), top = VH - VHV, h = FLOOR + 26 - top, w = a.w / a.h * h, off = -cam * 0.22;
  for (let i = Math.floor(-off / w) - 1; i * w + off < VW; i++) { // every other copy is mirrored, so there is no seam
    g.save(); g.translate(i * w + off + (i & 1 ? w : 0), 0); g.scale(i & 1 ? -1 : 1, 1); g.drawImage(a.i, 0, top, w + 1, h); g.restore();
  }
  const haze = g.createLinearGradient(0, FLOOR - 190, 0, FLOOR); haze.addColorStop(0, 'rgba(255,241,204,0)'); haze.addColorStop(1, 'rgba(255,241,204,.5)');
  g.fillStyle = haze; g.fillRect(0, FLOOR - 190, VW, 216);      // push the scenery back, so only real things look touchable
}
const HERO_H = 62 / 240; // world px per art px, so every pose keeps one scale
function hero() {
  const moving = Math.abs(p.vx) > 12, air = !p.on && st !== 'demo';
  const n = st === 'won' ? 7 : air ? (p.vy > 260 ? 6 : 5) : moving ? 1 + (Math.floor(p.walk / 1.6) & 3) : quipT > 0 ? 7 : 0;
  const a = art('hero', n), sq = p.squash * 0.2;
  put(a, p.x, p.y + 2, a.h * HERO_H, p.face, 1 + sq, 1 - sq);
  if (quipT > 0 && quip) { g.font = '900 12px Archivo, sans-serif'; const w = g.measureText(quip).width + 18, x = Math.max(cam + 6, p.x + 12), y = p.y - 96; box(x, y, w, 24, 9, '#fff', 2); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + 8, y + 23); g.lineTo(x + 6, y + 31); g.lineTo(x + 18, y + 23); g.fill(); label(quip, x + w / 2, y + 13, 12); }
}
function bug(b) {
  if (b.dead > 0.35) return;
  g.globalAlpha = b.dead ? Math.max(0, 1 - b.dead * 2.5) : 1;
  const call = b.type === 'call', a = art(call ? (b.y < FLOOR - 9 ? 'call1' : 'call2') : (b.t * 7 & 1 ? 'todo1' : 'todo2'));
  put(a, b.x, b.y + 2, call ? 44 : 42, 1, b.dead ? 1.3 : 1, b.dead ? 0.25 : 1);
  g.globalAlpha = 1;
}
function mugArt(x, y) { put(art('mug'), x, y + 14, 28); }
function glow(x, y, r, rgb, alpha) { const h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${rgb},${alpha})`); h.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = h; g.fillRect(x - r, y - r, r * 2, r * 2); }
function world() {
  for (let i = 0; i < GROUND.length - 1; i++) { // the pits are spaghetti code
    const x = GROUND[i][1] * T, w = GROUND[i + 1][0] * T - x;
    g.fillStyle = '#3A1C0C'; g.fillRect(x, FLOOR + 6, w, VH - FLOOR);
    g.lineWidth = 3; g.lineCap = 'round';
    for (let n = 0; n < 4; n++) { g.strokeStyle = n % 2 ? O : Y; g.beginPath(); for (let k = 0; k <= w; k += 8) g[k ? 'lineTo' : 'moveTo'](x + k, FLOOR + 22 + n * 11 + Math.sin(k / 13 + n * 2 + performance.now() / 400) * 6); g.stroke(); }
  }
  const gr = art('ground'), gh = 88, gw = gr.w / gr.h * gh;
  for (const [a, b] of GROUND) {
    const x = a * T, w = (b - a) * T;
    if (x > cam + VW || x + w < cam) continue;
    g.save(); g.beginPath(); g.rect(x, FLOOR - 8, w, VH - FLOOR + 30); g.clip();
    for (let k = Math.floor(Math.max(x, cam) / gw) - 1; k * gw < Math.min(x + w, cam + VW); k++) g.drawImage(gr.i, k * gw, FLOOR - 4, gw + .5, gh);
    g.restore();
    g.fillStyle = K; g.fillRect(x, FLOOR - 3, 3, VH); g.fillRect(x + w - 3, FLOOR - 3, 3, VH);
  }
  for (const [x, y, w, h] of BLOCKS) for (let i = 0; i < h; i++) slice3('codeBar', x * T, (y + i) * T, w * T, T);
  for (const [x, y, w] of LEDGES) slice3('codeBar', x * T, y * T - 1, w * T, 22);
  for (const c of crumbs) if (!c.gone) { const j = c.t >= 0 ? rnd(-2, 2) : 0; stretch('paper', c.x + j, c.y - 1, c.w, 22); label('unverified', c.x + c.w / 2 + j, c.y + 10, 11); }
  for (const m of movers) stretch('loadBar', m.x, m.y - 1, m.w, 22);
  for (const [x, w] of SPIKES) { glow((x + w / 2) * T, FLOOR - 12, w * T, '255,40,40', .55 + Math.sin(performance.now() / 180) * .2); stretch('spikes', x * T - 5, FLOOR - 32, w * T + 10, 35); }
  DUCKS.forEach(d => put(art('duck'), d * T, FLOOR + 3, 44));
  for (const c of CHECKS) { const on = check >= c * T, x = c * T + 10; glow(x, FLOOR - 26, 44, on ? '50,220,110' : '255,255,255', .9); put(art(on ? 'coffeeOn' : 'coffeeOff'), x, FLOOR + 3, 52); box(x - 24, FLOOR - 76, 48, 18, 6, on ? GRN : '#fff', 2); label(on ? 'SAVED' : 'SAVE', x, FLOOR - 66.5, 10); }
  const bt = performance.now() / 1000;
  for (const m of mugs) if (!m.got && m.x > cam - 20 && m.x < cam + VW + 20) { const y = m.y + Math.sin(bt * 4 + m.x / 40) * 2.5; glow(m.x, y, 26, '255,196,0', .95); mugArt(m.x, y); }
  for (const r of receipts) if (!r.got) { const y = r.y + Math.sin(bt * 3) * 4; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(r.x, y, 28 + Math.sin(bt * 6) * 3, 0, TAU); g.fill(); put(art('receipt'), r.x, y + 20, 42); g.font = '900 10px Archivo, sans-serif'; const w = g.measureText(r.text).width + 12; box(r.x - w / 2, y + 20, w, 18, 6, '#fff', 2); label(r.text, r.x, y + 30, 10); }
  const b = art('button'), bh = 96 * b.h / b.w;
  put(b, GOAL * T, FLOOR + 3, bh, 1, 1, st === 'won' ? 0.82 : 1);
  bugs.forEach(bug);
  for (const f of bits) { g.fillStyle = f.color; g.globalAlpha = Math.min(1, f.life * 3); g.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); }
  g.globalAlpha = 1;
}
function hud() {
  // the progress bar is the player's chapter timeline: one chapter per step of how oldguy works
  const pad = 12, top = VH - VHV + 10, w = VW - pad * 2;
  let x = pad;
  ZONES.forEach(([a, name], i) => {
    const b = ZONES[i + 1] ? ZONES[i + 1][0] : GOAL, sw = (b - a) / GOAL * w - 4, f = Math.max(0, Math.min(1, (p.x / T - a) / (b - a)));
    box(x, top, sw, 18, 6, '#fff', 2); if (f > 0.03) box(x, top, sw * f, 18, 6, Y, 2);
    if (sw > 46) label(name, x + 8, top + 10, 9, K, 'left');
    x += sw + 4;
  });
  const y = top + 34;
  mugArt(pad + 9, y); label(mugs.filter(m => m.got).length + ' / ' + mugs.length, pad + 26, y + 1, 14, K, 'left');
  label('receipts ' + got + ' / 3', pad + 100, y + 1, 14, K, 'left');
  label(time.toFixed(1) + 's' + (best ? '   best ' + best.toFixed(1) + 's' : ''), pad + 210, y + 1, 14, K, 'left');
}
function panel(title, lines) {
  const w = Math.min(380, VW - 30), h = 62 + lines.length * 20, x = VW / 2 - w / 2, y = VH - VHV + Math.max(16, VHV * 0.22);
  box(x + 6, y + 6, w, h, 14, K, 0); box(x, y, w, h, 14, '#fff', 3);
  label(title, VW / 2, y + 28, 21);
  lines.forEach((l, i) => label(l, VW / 2, y + 56 + i * 20, 13));
}
function draw() {
  const want = Math.max(0, Math.min((END + 4) * T - VW, p.x - VW * 0.36 + p.face * 40));
  cam = st === 'demo' ? 0 : cam + (want - cam) * 0.12;
  g.setTransform(D * S, 0, 0, D * S, 0, 0);
  g.fillStyle = ART.sky; g.fillRect(0, 0, VW, VHV);
  const jolt = calm ? 0 : shake;
  g.translate(rnd(-jolt, jolt) * 0.3, VHV - VH + rnd(-jolt, jolt) * 0.3);
  backdrop();
  g.save(); g.translate(-cam, 0);
  world();
  if (st !== 'dead') hero();
  for (const t of texts) { g.globalAlpha = Math.min(1, t.life * 2); label(t.text, t.x, t.y, t.size, t.color); }
  g.globalAlpha = 1;
  g.restore();
  if (st !== 'demo') hud();
  if (bannerT > 0 && st === 'play') { const w = 200; box(VW / 2 - w / 2, 108, w, 36, 10, K, 0); label(banner, VW / 2, 127, 18, Y); }
  if (st === 'demo') panel(matchMedia('(pointer: coarse)').matches ? 'Tap to take over' : 'Click to take over', ['Walk him to the ship button.', 'Three receipts are hidden along the way.']);
  if (st === 'won') panel('Shipped in ' + time.toFixed(1) + 's', [`${mugs.filter(m => m.got).length} of ${mugs.length} coffees, ${got} of 3 receipts, ${deaths} excuses`, best ? 'Best ' + best.toFixed(1) + 's' : '', 'Press R or tap to run it again']);
}

// ---- loop: fixed 120 Hz steps so jumps feel the same on every screen ----
let last = performance.now(), acc = 0, visible = true;
new IntersectionObserver(e => { visible = e[0].isIntersecting; if (!visible) release(); }, { threshold: 0.3 }).observe(arena);
function loop(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  if (visible) { while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } draw(); } else acc = 0;
  requestAnimationFrame(loop);
}

// ---- input ----
let captured = false; // keys belong to the page until the player takes the game over
const release = () => { keys = { l: false, r: false, j: false }; captured = false; arena.classList.remove('playing'); };
const MAP = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'j', w: 'j', ' ': 'j' };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'escape') return release();
  if (!visible) return;
  if ((st === 'demo' || st === 'won') && e.target === cv && (k === ' ' || k === 'enter')) { e.preventDefault(); captured = true; return start(); }
  if (!captured) return;
  if (k === 'r') return start();
  if (MAP[k]) { e.preventDefault(); keys[MAP[k]] = true; }
});
addEventListener('keyup', e => { const k = MAP[e.key.toLowerCase()]; if (k) keys[k] = false; });
addEventListener('blur', release);
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && !arena.classList.contains('touch')) { arena.classList.add('touch'); resize(); }
  cv.focus({ preventScroll: true });
  captured = true;
  if (st === 'demo' || st === 'won') start();
});
addEventListener('pointerdown', e => { if (!arena.contains(e.target)) release(); });
for (const [id, k] of [['bl', 'l'], ['br', 'r'], ['jump', 'j']]) {
  const b = $(id), up = () => keys[k] = false;
  b.addEventListener('pointerdown', e => { e.preventDefault(); captured = true; if (st === 'demo' || st === 'won') start(); keys[k] = true; });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
}
if (matchMedia('(pointer: coarse)').matches) arena.classList.add('touch');

arena.style.background = ART.sky;
resize(); reset(); document.fonts.load('900 12px Archivo'); requestAnimationFrame(loop);

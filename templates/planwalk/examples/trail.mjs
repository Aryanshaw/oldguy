// The trail of a planwalk video: the plan's steps as stops along the bottom of the left side. Finished stops are mint,
// the one being explained is coral, the ones not explained yet are dashed. Names sit outside the zigzag, so the path
// never crosses them.
//
//   import { trail } from '<plugin root>/templates/planwalk/examples/trail.mjs';
//   const t = trail({ stops: ['Find a farm', 'Take orders', 'Pack boxes'], done: 1, current: 1 });
//   scene = `<style>${t.css}</style> ... ${t.html} ...`   // map chapter: done 0, current null
const fail = (msg) => { throw new Error(`planwalk: ${msg}`); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LEFT = 120;
const RIGHT = 1030;
const HIGH = 840;
const LOW = 920;
const LINE_CHARS = 14;

// A stop's name on one or two lines.
function wrap(name) {
  const words = name.split(' ');
  let first = words.shift();
  while (words.length && `${first} ${words[0]}`.length <= LINE_CHARS) first += ` ${words.shift()}`;
  return words.length ? [first, words.join(' ')] : [first];
}

function trail({ stops, done, current }) {
  if (!Array.isArray(stops) || stops.length < 2 || stops.length > 7) fail('a trail has 2 to 7 stops: group more steps into stages');
  const long = stops.find((s) => s.length > 24);
  if (long) fail(`a stop's name is at most 24 characters: "${long}"`);
  const points = stops.map((_, i) => ({ x: Math.round(LEFT + (i * (RIGHT - LEFT)) / (stops.length - 1)), y: i % 2 ? HIGH : LOW }));
  const reached = current ?? done - 1;
  const path = (from, to) => points.slice(from, to + 1).map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  const lines = `${reached > 0 ? `<path class="solid" d="${path(0, reached)}"/>` : ''}${reached < stops.length - 1 ? `<path class="ahead" d="${path(Math.max(0, reached), stops.length - 1)}"/>` : ''}`;
  const marks = stops.map((name, i) => {
    const { x, y } = points[i];
    const state = i === current ? 'now' : i < done ? 'done' : 'later';
    const rows = wrap(name);
    const top = y === HIGH ? y - 58 - (rows.length - 1) * 28 : y + 68;
    const label = rows.map((row, k) => `<text class="name" x="${x}" y="${top + k * 28}">${esc(row)}</text>`).join('');
    const halo = state === 'now' ? `<circle class="halo" cx="${x}" cy="${y}" r="48"/>` : '';
    return `<g class="pw-stop ${state}">${halo}<circle class="dot" cx="${x}" cy="${y}" r="32"/><text class="no" x="${x}" y="${y + 10}">${i + 1}</text>${label}</g>`;
  }).join('');
  const css = `
.pw-trail { position: absolute; left: 0; top: 0; }
.pw-trail path { fill: none; stroke-linecap: round; stroke-linejoin: round; } .pw-trail .solid { stroke: var(--pw-ink); stroke-width: 14; } .pw-trail .ahead { stroke: var(--pw-later); stroke-width: 10; stroke-dasharray: 4 24; }
.pw-trail text { text-anchor: middle; font-family: var(--og-font); } .pw-trail .name { font-size: 24px; font-weight: 700; fill: var(--pw-ink); } .pw-trail .no { font-size: 30px; font-weight: 800; fill: var(--pw-ground); }
.pw-trail .dot { fill: var(--pw-mint); stroke: var(--pw-ink); stroke-width: 7; } .pw-trail .now .dot { fill: var(--pw-coral); } .pw-trail .halo { fill: none; stroke: var(--pw-coral); stroke-width: 6; }
.pw-trail .later .dot { fill: var(--pw-ground); stroke: var(--pw-later); } .pw-trail .later .no, .pw-trail .later .name { fill: var(--pw-later); }`;
  return { css, js: '', html: `<svg class="pw-trail" width="1170" height="1080" viewBox="0 0 1170 1080">${lines}${marks}</svg>` };
}

export { trail };

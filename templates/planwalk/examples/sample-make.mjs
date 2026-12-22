// Writes script.md, specs/<id>.json, scenes/<id>.html and order.json for the planwalk sample: the made-up plan in
// vegbox-plan.md, walked from its problem to its recap. Each picture on the left is drawn here by hand; the trail and
// the plan page come from the template's builders. Line numbers are looked up, so nobody types them. sample.mp4 is the
// step 3 chapter. Read it for how a chapter fits together; draw your own pictures, don't copy these.
//   node templates/planwalk/examples/sample-make.mjs [video dir relative to the repo]   (default: .oldguy/sample-planwalk)
import fs from 'node:fs';
import path from 'node:path';
import { planPane } from './plan-pane.mjs';
import { trail } from './trail.mjs';

const ROOT = path.join(import.meta.dirname, '..', '..', '..');
const DIR = path.resolve(ROOT, process.argv[2] ?? '.oldguy/sample-planwalk');
const FILE = 'templates/planwalk/examples/vegbox-plan.md';
const LINES = fs.readFileSync(path.join(ROOT, FILE), 'utf8').split('\n');
const at = (text) => { const n = LINES.findIndex((l) => l.includes(text)) + 1; if (!n) throw new Error(`${FILE} no longer has: ${text}`); return n; };

// A claim citing one line, or the lines from `text` to `last`; its source is built from the plan itself.
const claim = (text, from, last = from) => ({ text, kind: 'claim', quote: from, range: [at(from), at(last)] });
const basics = (text) => ({ text, kind: 'basics', source_ids: [] });
const framing = (text) => ({ text, kind: 'framing', source_ids: [] });

const STOPS = ['Find a farm', 'Take 20 orders', 'Pack 20 boxes', 'Deliver Saturday', 'Grow to 60'];

// ---- small drawings, each placed by its centre
const g = (id, x, y, body) => `<g id="${id}"><g transform="translate(${x} ${y})">${body}</g></g>`;
const word = (x, y, text, cls = '') => `<text x="${x}" y="${y}" class="${cls}">${text}</text>`;
const box = (s = 1) => `<g transform="scale(${s})"><circle cx="-44" cy="-22" r="30" class="v1"/><circle cx="8" cy="-36" r="36" class="v2"/><circle cx="50" cy="-20" r="28" class="v3"/><rect x="-92" y="-8" width="184" height="30" rx="5" class="wood"/><rect x="-92" y="26" width="184" height="30" rx="5" class="wood"/><rect x="-92" y="60" width="184" height="30" rx="5" class="wood"/></g>`;
const house = `<path d="M-80 -10 L0 -80 L80 -10 V80 H-80 Z" class="paper"/><rect x="-20" y="20" width="40" height="60" class="dark"/>`;
const stall = `<rect x="-90" y="-20" width="180" height="100" class="paper"/><path d="M-110 -20 L-80 -70 H80 L110 -20 Z" class="coral"/>`;
const barn = `<path d="M-100 -20 L-60 -80 H60 L100 -20 V90 H-100 Z" class="coral"/><rect x="-34" y="20" width="68" height="70" class="paper"/>`;
const slips = Array.from({ length: 20 }, (_, i) => `<g transform="translate(${(i % 5) * 52 - 104} ${Math.floor(i / 5) * 48 - 72})"><rect x="-21" y="-19" width="42" height="38" rx="6" class="paper"/><path d="M-11 0 l8 8 14 -16" class="tick"/></g>`).join('');
const clock = `<circle r="66" class="paper"/><path d="M0 0 V-42 M0 0 L30 16" class="hand"/>`;
const rider = `<circle cx="-52" cy="50" r="34" class="wheel"/><circle cx="52" cy="50" r="34" class="wheel"/><path d="M-52 50 L-10 0 H30 L52 50 M-10 0 L10 50 H-52" class="frame"/><circle cx="8" cy="-52" r="20" class="paper"/>`;

const CSS = `
#pic { position: absolute; left: 0; top: 0; } #pic text { font: 700 30px var(--og-font); fill: var(--pw-ink); text-anchor: middle; } #pic text.big { font-size: 40px; font-weight: 800; } #pic text.note { fill: var(--pw-mint); }
#pic .paper { fill: var(--pw-ink); stroke: var(--pw-text); stroke-width: 7; stroke-linejoin: round; } #pic .dark { fill: var(--pw-text); } #pic .coral { fill: var(--pw-coral); stroke: var(--pw-text); stroke-width: 7; stroke-linejoin: round; }
#pic .wood { fill: var(--og-orange); stroke: var(--pw-text); stroke-width: 6; } #pic .v1 { fill: var(--og-pink); stroke: var(--pw-text); stroke-width: 6; } #pic .v2 { fill: var(--pw-mint); stroke: var(--pw-text); stroke-width: 6; } #pic .v3 { fill: var(--og-blue); stroke: var(--pw-text); stroke-width: 6; }
#pic .tick { fill: none; stroke: var(--pw-text); stroke-width: 6; stroke-linecap: round; } #pic .hand { fill: none; stroke: var(--pw-text); stroke-width: 9; stroke-linecap: round; }
#pic .wheel { fill: none; stroke: var(--pw-ink); stroke-width: 9; } #pic .frame { fill: none; stroke: var(--pw-coral); stroke-width: 9; stroke-linejoin: round; }
#pic .way { fill: none; stroke: var(--pw-later); stroke-width: 10; stroke-dasharray: 6 24; stroke-linecap: round; } #pic .arrow { fill: none; stroke: var(--pw-coral); stroke-width: 12; stroke-linecap: round; stroke-linejoin: round; }`;
const arrow = (x1, x2, y) => `M${x1} ${y} H${x2} m-24 -22 l24 22 -24 22`;

// Each chapter: its words, its picture, and [element ids, sentence] pairs for when each part of the picture appears.
const CHAPTERS = [
  {
    id: 'the-problem', part: 'problem', kicker: 'Mill Street', title: 'Fresh food is far away',
    sentences: [
      framing('We follow one vegetable box, from an idea on paper to a doorstep.'),
      claim('People here want fresh vegetables, but the market is far away.', 'People on Mill Street want fresh vegetables'),
      claim('Shop vegetables are often several days old.', 'Shop vegetables are often several days old.'),
      claim('The plan is to sell a weekly vegetable box to this one street.', 'The plan: sell a weekly vegetable box'),
      framing('So the whole plan is about getting that box to a door.'),
    ],
    picture: `<path class="way" d="M330 500 H830"/>${g('p-home', 230, 480, house)}${word(230, 640, 'Mill Street')}${g('p-market', 940, 480, stall)}${word(940, 640, 'the market: far')}${g('p-old', 580, 400, `${word(0, 0, 'shop food: days old', 'note')}`)}${g('p-box', 580, 565, box(0.8))}${word(580, 700, 'one vegetable box', 'big')}`,
    show: [['p-market', 1], ['p-old', 2], ['p-box', 3]],
  },
  {
    id: 'three-ideas', part: 'basics', kicker: 'Before the plan', title: 'Three ideas to know',
    sentences: [
      framing('Three ideas make the vegetable box plan easy to follow.'),
      basics('A subscription means a customer agrees to buy again and again.'),
      basics('Paid up front means the money arrives before the goods do.'),
      basics('A packing round is one session of filling all the boxes.'),
      framing('So with those three ideas, the vegetable box plan reads simply.'),
    ],
    picture: `${g('p-sub', 250, 450, '<path class="arrow" d="M60 -40 A72 72 0 1 0 72 20 m-30 -6 l32 -14 16 30"/>')}${word(250, 600, 'subscription')}${g('p-pay', 600, 450, '<circle cx="-30" r="52" class="coral"/><circle cx="30" cy="12" r="52" class="paper"/>')}${word(600, 600, 'paid up front')}${g('p-round', 950, 440, `${box(0.55)}<g transform="translate(-40 80)">${box(0.55)}</g><g transform="translate(70 80)">${box(0.55)}</g>`)}${word(950, 620, 'packing round')}${word(600, 700, 'one vegetable box', 'big')}`,
    show: [['p-sub', 1], ['p-pay', 2], ['p-round', 3]],
  },
  {
    id: 'the-whole-plan', part: 'map', kicker: 'The whole plan', title: 'Five steps on one trail', done: 0, current: null,
    sentences: [
      framing('Here is the whole vegetable box plan on one trail.'),
      claim('First find a farm, then take 20 orders.', '## Step 1 · Find a farm', '## Step 2 · Take 20 orders'),
      claim('Then pack 20 boxes and deliver them on Saturday.', '## Step 3 · Pack the first 20 boxes', '## Step 4 · Deliver on Saturday'),
      claim('Last, grow to 60 boxes a week.', '## Step 5 · Grow to 60 boxes'),
      claim('Nothing is running yet, so this is a plan on paper.', 'nothing is running yet'),
      framing('So each step for the vegetable box stands on the one before it.'),
    ],
    picture: `${g('p-farm', 240, 470, barn)}${g('p-box', 590, 470, box(1.3))}${g('p-home', 940, 480, house)}<path class="arrow" d="${arrow(370, 440, 500)}"/><path class="arrow" d="${arrow(740, 830, 500)}"/>${word(590, 660, 'one vegetable box', 'big')}`,
    show: [['p-farm', 1], ['p-home', 2]],
  },
  {
    id: 'farm-and-orders', part: 'step', kicker: 'Steps 1 and 2 of 5', title: 'A farm, then paid orders', done: 1, current: 1, progress: { at: 2, of: 5 },
    sentences: [
      framing('Every vegetable box starts with somebody who grows the food.'),
      claim('We ask two farms within an hour of us for a weekly price.', "Ask two farms within an hour's drive"),
      claim('One farm agrees to supply crates every Friday.', 'One farm agrees to supply crates every Friday.'),
      claim('Then neighbours order, and every order is paid up front.', 'Neighbours order, and every order is paid up front.'),
      claim('We stop at 20 orders.', 'Stop at 20 orders.'),
      framing('So the money for each vegetable box is in before any packing.'),
    ],
    picture: `${g('p-farm', 250, 460, barn)}${word(250, 620, 'the farm')}<path class="arrow" d="${arrow(400, 520, 470)}"/>${g('p-orders', 700, 460, slips)}${word(700, 620, '20 paid orders')}${g('p-box', 1010, 450, box(0.8))}${word(600, 700, 'one vegetable box each', 'note')}`,
    show: [['p-farm', 1], ['p-orders', 3]],
  },
  {
    id: 'pack-the-boxes', part: 'step', kicker: 'Step 3 of 5', title: 'Pack the first boxes', done: 2, current: 2, progress: { at: 3, of: 5 },
    sentences: [
      framing('Now the orders are in, and each one needs its vegetable box.'),
      claim('Step three packs the first 20 boxes.', '## Step 3 · Pack the first 20 boxes'),
      claim('The goal is to prove one packing round works before taking more orders.', 'Goal: prove one packing round works'),
      claim('It needs the 20 paid orders from step two.', 'Needs the 20 paid orders from step 2.'),
      claim("The farm's crates are used on Friday night.", "Use the farm's crates on Friday night."),
      claim('A phone times the round.', 'Time the round with a phone.'),
      claim('It is done when all 20 are packed within two hours.', 'Done when all 20 are packed within two hours.'),
      framing('So we learn how long a round takes before we promise more.'),
    ],
    picture: `${g('p-orders', 230, 460, slips)}${word(230, 620, '20 paid orders', 'note')}<path id="p-go" class="arrow" d="${arrow(400, 520, 460)}"/>${g('p-box', 680, 450, box(1.4))}${word(680, 640, 'vegetable boxes')}${g('p-clock', 970, 430, clock)}${word(970, 560, 'two hours')}${word(600, 710, 'one packing round', 'big')}`,
    show: [['p-orders', 3], ['p-go', 3], ['p-clock', 5]],
  },
  {
    id: 'deliver-and-grow', part: 'step', kicker: 'Steps 4 and 5 of 5', title: 'Deliver, then grow', done: 4, current: 4, progress: { at: 5, of: 5 },
    sentences: [
      claim('Each vegetable box goes out on Saturday with one of two riders.', '## Step 4 · Deliver on Saturday', 'Two riders take the boxes out.'),
      claim('Each rider carries 10 boxes.', 'Each rider carries 10 boxes.'),
      claim('Growth starts only after four Saturdays with no late box.', 'Grow only after four Saturdays with no late box.'),
      claim('The target is 60 boxes a week.', 'The target is 60 boxes a week.'),
      framing('So the plan grows only after delivery has proved itself.'),
    ],
    picture: `${g('p-r1', 220, 450, rider)}${g('p-r2', 440, 450, rider)}${word(330, 610, '10 boxes each', 'note')}<path id="p-go" class="arrow" d="${arrow(560, 660, 460)}"/>${g('p-grow', 880, 430, `<g transform="translate(-110 60)">${box(0.7)}</g><g transform="translate(60 60)">${box(0.7)}</g><g transform="translate(-24 -70)">${box(0.7)}</g>`)}${word(880, 610, '60 a week')}${word(600, 710, 'vegetable boxes on Saturday', 'big')}`,
    show: [['p-r1', 0], ['p-r2', 0], ['p-go', 2], ['p-grow', 3]],
  },
  {
    id: 'what-done-means', part: 'done', kicker: 'Done', title: 'What success looks like', done: 5, current: null,
    sentences: [
      framing('What does a working vegetable box plan look like?'),
      claim('Done means 60 boxes a week, paid, and delivered on Saturday.', '60 boxes a week, paid, and delivered'),
      claim('The plan names one risk, a single farm failing to supply.', 'Risk: a single farm could fail to supply.'),
      claim('It leaves one question open, what a box should cost the customer.', 'Open: what a box should cost the customer.'),
      claim('So the first step is to find the farm.', '## Step 1 · Find a farm'),
      claim('Farm, orders, boxes, delivery, then growth.', '## Step 1 · Find a farm', '## Step 5 · Grow to 60 boxes'),
    ],
    picture: `${g('p-box', 250, 470, box(1.3))}${word(250, 640, '60 a week', 'note')}${g('p-farm', 600, 460, barn)}${word(600, 620, 'risk: one farm')}${g('p-open', 950, 450, '<circle r="80" class="coral"/><text y="28" class="big" style="font-size:84px;fill:var(--pw-text)">?</text>')}${word(950, 620, 'open: the charge')}${word(600, 710, 'one vegetable box', 'big')}`,
    show: [['p-box', 1], ['p-farm', 2], ['p-open', 3]],
  },
];

// The spec and scene of one chapter.
function build(ch) {
  const sources = [];
  const sentences = ch.sentences.map((s) => {
    if (s.kind !== 'claim') return s;
    const [from, to] = s.range;
    const id = `s${sources.length + 1}`;
    sources.push({ id, file: FILE, lines: [from, to], quote: s.quote });
    return { text: s.text, kind: 'claim', source_ids: [id] };
  });
  const pane = planPane(ROOT, { file: FILE, sentences, sources, progress: ch.progress });
  const road = ch.done === undefined ? { css: '', html: '' } : trail({ stops: STOPS, done: ch.done, current: ch.current });
  const hide = ch.show.map(([id]) => `#${id}`).join(', ');
  const moves = [`tl.set("${hide}", {opacity: 0}, startS);`, ...ch.show.map(([id, n]) => `tl.to("#${id}", {opacity: 1, duration: 0.5}, beat(${n}) + 0.3);`)];
  const scene = `<style>${pane.css}${road.css}${CSS}</style>
<div data-og-part="${ch.part}"></div>
<div class="og-kicker">${ch.kicker}</div><div class="og-title">${ch.title}</div>
<svg id="pic" width="1170" height="1080" viewBox="0 0 1170 1080">${ch.picture}</svg>
${road.html}
${pane.html}
<script data-oldguy-timeline>
${pane.js}
${moves.join('\n')}
</script>`;
  return { scene, spec: { id: ch.id, title: ch.title, sources, sentences, scene: [{ piece: 'design', params: { file: `scenes/${ch.id}.html` }, beat: 0 }] } };
}

for (const sub of ['scenes', 'specs']) fs.mkdirSync(path.join(DIR, sub), { recursive: true });
fs.writeFileSync(path.join(DIR, 'video.json'), `${JSON.stringify({ template: 'planwalk' })}\n`);
fs.writeFileSync(path.join(DIR, 'script.md'), `# Walk through the vegetable box plan\n\nplan: ${FILE}\nexample: one vegetable box\n`);
for (const ch of CHAPTERS) {
  const { scene, spec } = build(ch);
  fs.writeFileSync(path.join(DIR, 'scenes', `${ch.id}.html`), scene);
  fs.writeFileSync(path.join(DIR, 'specs', `${ch.id}.json`), `${JSON.stringify(spec, null, 1)}\n`);
}
fs.writeFileSync(path.join(DIR, 'order.json'), `${JSON.stringify({ chapters: CHAPTERS.map((c) => c.id) })}\n`);
console.log(`wrote ${path.relative(ROOT, DIR)}: ${CHAPTERS.map((c) => c.id).join(', ')}`);

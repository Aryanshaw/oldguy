// The codewalk scene: the real parts of the running system side by side (the lanes), and one example travelling
// through them. Every chapter draws the same lanes, so the viewer always knows where they are. Writes a `design` scene.
//
//   import { systemScene } from '<repo>/templates/codewalk/examples/system.mjs';
//   fs.writeFileSync('scenes/<id>.html', systemScene(SYSTEM, { kicker, title, sentences, items, hops }, repoRoot));
//
// SYSTEM, shared by every chapter of the video:
//   { lanes: [{ id, label, kind, icon?, note?, w? }] }   2 to 6 lanes, left to right in the order the example first meets
//   them. A lane is a thing that RUNS or HOLDS DATA (kind: client, service, worker, queue, cache, db, file, memory,
//   model, external), never a topic or a chapter name. `w` widens a lane (default 1). `note` is shown under the
//   name (a route, a process, a path). `icon` names one of templates/codewalk/icons ("redis", "aws-ec2",
//   "generic-server"): the real service the lane runs on.
//
// A chapter:
//   part              'walkthrough': the lane view of the deep dive, for a stretch with many stores and memory to
//                     show. It needs at least one code item, in the lane that runs it, and an icon on every lane.
//   kicker, title     the header ("Chat · asking a question", "A question goes to disk")
//   sentences         how many sentences the chapter has (every `at` must be below it)
//   laneNotes?        { <lane id>: "idle: waits on the queue" } a dim line in place of the lane's note this chapter
//   widths?           { <lane id>: 2.2 } this chapter's lane weights: widen the lane where the work happens now
//                     (the API in one chapter, the worker in the next); lanes keep their place and order
//   items: [...]      stacked top to bottom in their lane in the order listed; each appears on sentence `at`
//                     (`after` seconds into it) and stays. The newest gets the yellow frame; older ones dim a little.
//                     `done: true` marks a thing an earlier chapter made (the saved row the worker now reads): it is
//                     on screen, dimmed, from the first frame, so the chapter can start where the example is.
//     { type: 'step', id, lane, at, label, call?, tone? }   a numbered thing the code does (numbers follow `at`);
//                     `call` is the real function or route, in mono; tone 'ok' | 'fail' | 'commit' | 'ui'
//     { type: 'data', id, lane, at, name, where, op?, fields: [[key, value] | { k, v, at? }] }  what is held or
//                     saved: a row, a file line, an object in memory, a cache key, a queue item. `where` is
//                     db | file | memory | cache | queue | value; `op` is READ | INSERT | UPDATE | APPEND | SET |
//                     DELETE | GET. At least one field, with the real field names (and real or example values).
//     { type: 'code', id, lane, at, file, from, to, key? }   2 to 6 whole lines read from the repository (never
//                     typed); `key` (a string or a list) is lit on its sentence.
//     { type: 'note', id, lane, at, text }                  a short dim note (a reason, a limit)
//   hops: [...]       at least one: the example (or a piece of it) moving from one item to another.
//     { from, to, at, after?, payload, tone? }   `payload` is what travels, in its real shape ("{ type, text }",
//                     "evt_7", "POST /api/message"). A dot runs the arrow, and the target item gains an
//                     "in ▸ <payload>" row: every step shows what it was handed.
//   lights?: [{ at, after?, ids }]   frame items again later (a failure's cause, the recap)
import fs from 'node:fs';
import path from 'node:path';
import { icon } from './icons.mjs';

const W = 1920;
const TOP = 196;          // lanes start under the header
const BOTTOM = 892;       // the caption plate sits below this
const LEFT = 40;
const RIGHT = 1880;
const GAP = 34;           // between lanes: arrows run here
const LANE_HEAD = 108;    // lane name and note
const PAD = 14;
const ITEM_GAP = 12;
// Brand colours only: the scene kit's --og-* variables (scene-kit/theme.css), the same as every oldguy video.
const KINDS = { client: 'var(--og-text)', service: 'var(--og-yellow)', worker: 'var(--og-green)', queue: 'var(--og-red)', cache: 'var(--og-red)', db: 'var(--og-blue)', file: 'var(--og-blue)', memory: 'var(--og-pink)', model: 'var(--og-orange)', external: 'var(--og-dim)' };
const WHERE = ['db', 'file', 'memory', 'cache', 'queue', 'value'];
const OPS = ['READ', 'INSERT', 'UPDATE', 'APPEND', 'SET', 'DELETE', 'GET'];
const TONES = ['', 'ok', 'fail', 'commit', 'ui'];
const TONE_COLOUR = { '': 'var(--og-yellow)', ok: 'var(--og-green)', fail: 'var(--og-red)', commit: 'var(--og-blue)', ui: 'var(--og-text)' };
const ID = /^[a-z][a-z0-9-]*$/;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fail = (msg) => { throw new Error(`codewalk: ${msg}`); };
const sec = (n) => Number(n.toFixed(3));

// Lines of text a box of this width needs, wrapping word by word as the browser does (a word longer than a line
// breaks inside itself). Character widths are a little generous, so a box is never shorter than its text.
function lines(text, widthPx, fontPx, mono = false) {
  const per = Math.max(6, Math.floor(widthPx / (fontPx * (mono ? 0.7 : 0.62))));
  let n = 0;
  for (const para of String(text).split('\n')) {
    let cur = 0;
    n += 1;
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (cur > 0 && cur + 1 + word.length <= per) { cur += 1 + word.length; continue; }
      if (cur > 0) n += 1;
      cur = word.length;
      while (cur > per) { n += 1; cur -= per; }
    }
  }
  return n;
}

function checkSystem(system) {
  const lanes = system?.lanes;
  if (!Array.isArray(lanes) || lanes.length < 2 || lanes.length > 6) fail('SYSTEM.lanes needs 2 to 6 lanes');
  const seen = new Set();
  for (const l of lanes) {
    if (!ID.test(l.id ?? '') || seen.has(l.id)) fail(`lane id "${l.id}" must be unique lower-case words and dashes`);
    seen.add(l.id);
    if (l.icon !== undefined) icon(l.icon, 1);
    if (!(l.kind in KINDS)) fail(`lane ${l.id}: kind must be one of ${Object.keys(KINDS).join(', ')} (a lane is a part that runs or holds data, never a topic)`);
    if (!l.label) fail(`lane ${l.id} needs a label`);
    if (l.note && l.note.length > 28) fail(`lane ${l.id}: note "${l.note}" is over 28 characters`);
  }
}

// Where each lane sits: widths split by weight.
function laneBoxes(lanes, widths = {}) {
  const wt = (l) => widths[l.id] ?? l.w ?? 1;
  const total = lanes.reduce((s, l) => s + wt(l), 0);
  const free = RIGHT - LEFT - GAP * (lanes.length - 1);
  let x = LEFT;
  return Object.fromEntries(lanes.map((l) => {
    const w = Math.floor((free * wt(l)) / total);
    const box = { x, y: TOP, w, h: BOTTOM - TOP };
    x += w + GAP;
    return [l.id, box];
  }));
}

// The repository lines a code item shows, read from the file, so code on screen is always real.
function readCode(root, it) {
  if (!root) fail(`code ${it.id}: pass the repository root to systemScene so code is read, never typed`);
  const file = path.join(root, it.file);
  if (!fs.existsSync(file)) fail(`code ${it.id}: ${it.file} does not exist`);
  const all = fs.readFileSync(file, 'utf8').split('\n');
  if (!(Number.isInteger(it.from) && Number.isInteger(it.to) && it.from >= 1 && it.to >= it.from && it.to <= all.length)) fail(`code ${it.id}: from/to must be a line range inside ${it.file}`);
  if (it.to - it.from > 5) fail(`code ${it.id}: show 2 to 6 lines; pick the ones the sentence talks about`);
  const out = all.slice(it.from - 1, it.to);
  const indent = Math.min(...out.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
  const keys = [].concat(it.key ?? []);
  for (const k of keys) if (!out.some((l) => l.includes(k))) fail(`code ${it.id}: key "${k}" is not in ${it.file} lines ${it.from}-${it.to}`);
  return { text: out.map((l) => l.slice(indent).trimEnd()), keys };
}

// One code line with its keys wrapped so they can light up.
function codeLineHtml(line, keys, id) {
  let html = '';
  let rest = line;
  let n = 0;
  while (rest.length) {
    const hits = keys.map((k) => [k, rest.indexOf(k)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]);
    if (!hits.length) { html += esc(rest); break; }
    const [k, i] = hits[0];
    html += esc(rest.slice(0, i)) + `<span class="cw-key ${id}-key" data-n="${n++}">${esc(k)}</span>`;
    rest = rest.slice(i + k.length);
  }
  return html || ' ';
}

function systemScene(system, chapter, root) {
  checkSystem(system);
  const { part, kicker, title, sentences, items = [], hops = [], lights = [], laneNotes = {}, widths = {} } = chapter ?? {};
  if (!kicker || !title) fail('a chapter needs a kicker and a title');
  if (part !== 'walkthrough') fail(`systemScene draws walkthrough chapters; draw '${part}' with flowScene (flow.mjs)`);
  if (!items.some((i) => i.type === 'code')) fail('a walkthrough chapter shows the code that makes its hops: add a code item in the lane that runs it');
  for (const l of system.lanes) if (!l.icon) fail(`lane ${l.id} needs an icon: the service it runs on (templates/codewalk/icons)`);
  if (!Number.isInteger(sentences) || sentences < 1) fail('pass `sentences`: how many sentences the chapter has');
  const lanes = system.lanes;
  for (const id of Object.keys(widths)) if (!lanes.some((l) => l.id === id) || !(widths[id] > 0)) fail(`widths: ${id} must be a lane id with a weight above 0`);
  const boxes = laneBoxes(lanes, widths);
  const byId = new Map();
  const atOk = (v, what) => { if (!Number.isInteger(v) || v < 0 || v >= sentences) fail(`${what}: at ${v} must be a sentence index from 0 to ${sentences - 1}`); };

  // ---- check and measure the items, stacking each lane top to bottom ----
  const fill = Object.fromEntries(lanes.map((l) => [l.id, boxes[l.id].y + LANE_HEAD]));
  for (const l of lanes) if (l.label.length * 21 + (l.icon ? 84 : 60) > boxes[l.id].w) fail(`lane ${l.id}: "${l.label}" does not fit its lane; shorten it or widen the lane (widths)`);
  for (const l of lanes) { const note = laneNotes[l.id] ?? l.note ?? ''; if (note.length * 24 * 0.62 + 34 > boxes[l.id].w) fail(`lane ${l.id}: note "${note}" does not fit its lane; shorten it or widen the lane (widths)`); }
  const incoming = new Map();
  for (const [i, h] of hops.entries()) { if (!incoming.has(h.to)) incoming.set(h.to, []); incoming.get(h.to).push(i); }
  // How tall an item is at a width, checking what depends on the width (a card's name, a field's value).
  function measure(it, w) {
    let h;
    if (it.type === 'step') {
      if (!it.label) fail(`step ${it.id} needs a label`);
      if (!TONES.includes(it.tone ?? '')) fail(`step ${it.id}: tone must be one of ${TONES.filter(Boolean).join(', ')}`);
      // a label wraps between words only, so one word wider than the label is cut off
      const longest = it.label.split(/\s+/).reduce((m, x) => (x.length > m.length ? x : m), '');
      if (longest.length * 32 * 0.62 > w - 82) fail(`step ${it.id}: the word "${longest}" is wider than its lane; widen the lane (widths) or use a shorter word`);
      h = 18 + lines(it.label, w - 70, 32) * 38 + (it.call ? lines(it.call, w - 70, 24, true) * 32 : 0) + 16;
    } else if (it.type === 'data') {
      if (!it.name) fail(`data ${it.id} needs a name (the table, file, key or object)`);
      if (!WHERE.includes(it.where)) fail(`data ${it.id}: where must be one of ${WHERE.join(', ')}`);
      if (it.op !== undefined && !OPS.includes(it.op)) fail(`data ${it.id}: op must be one of ${OPS.join(', ')}`);
      if (!Array.isArray(it.fields) || it.fields.length === 0) fail(`data ${it.id}: show its fields, with their real names (a store with no fields teaches nothing)`);
      it.rows = it.fields.map((f) => (Array.isArray(f) ? { k: f[0], v: f[1] } : f));
      const fit = Math.floor((w - 28) / (24 * 0.64));
      if (it.name.length * 28 * 0.66 + 30 > w) fail(`data ${it.id}: "${it.name}" does not fit the card; widen the lane (w)`);
      it.stack = Boolean(it.op) && it.name.length * 28 * 0.66 + it.op.length * 24 * 0.66 + 70 > w;
      for (const r of it.rows) {
        if (r.at !== undefined) atOk(r.at, `data ${it.id} field ${r.k}`);
        if (String(r.k).length + String(r.v).length + 2 > fit) fail(`data ${it.id}: "${r.k}: ${r.v}" is too long for its lane (at most ${fit} characters); shorten the value or widen the lane`);
      }
      h = (it.stack ? 92 : 56) + it.rows.length * 42 + 10;
    } else if (it.type === 'code') {
      it.code ??= readCode(root, it);
      h = 48 + it.code.text.reduce((n, l) => n + lines(l, w - 32, 24, true), 0) * 34 + 18;
    } else if (it.type === 'note') {
      if (!it.text) fail(`note ${it.id} needs text`);
      h = 16 + lines(it.text, w - 24, 26) * 34 + 12;
    } else fail(`item ${it.id}: type must be step, data, code or note`);
    for (const hp of it.ins) h += lines(`in ▸ ${hp.payload}`, w - 28, 24, true) * 32 + 8;
    if (it.ins.length) h += 8;
    return h;
  }
  if (!items.some((i) => i.type === 'step')) fail('a chapter needs at least one step: what the code does');
  for (const it of items) {
    if (!ID.test(it.id ?? '') || byId.has(it.id)) fail(`item id "${it.id}" must be unique lower-case words and dashes`);
    if (!boxes[it.lane]) fail(`item ${it.id}: lane "${it.lane}" is not in SYSTEM`);
    if (it.done) { if (it.at !== undefined && it.at !== 0) fail(`item ${it.id}: a done item is there from the start; leave out at`); it.at = 0; }
    atOk(it.at, `item ${it.id}`);
    it.ins = (incoming.get(it.id) ?? []).map((i) => hops[i]);
    it.h = measure(it, boxes[it.lane].w - PAD * 2);
    byId.set(it.id, it);
  }
  // stack each lane top to bottom; a lane wide enough for two columns (the busy lane, widened with `widths`) flows
  // into a second column when the first is full, in the order listed
  for (const l of lanes) {
    const box = boxes[l.id];
    const mine = items.filter((it) => it.lane === l.id);
    const top = box.y + LANE_HEAD;
    const bottom = box.y + box.h - PAD;
    const oneCol = mine.reduce((y, it) => y + it.h + ITEM_GAP, top) - ITEM_GAP <= bottom;
    const two = !oneCol && box.w >= 2 * 280 + PAD * 3;
    const colW = two ? Math.floor((box.w - PAD * 3) / 2) : box.w - PAD * 2;
    let col = 0;
    let y = top;
    for (const it of mine) {
      if (two) it.h = measure(it, colW);
      if (two && col === 0 && y + it.h > bottom && y > top) { col = 1; y = top; }
      if (y + it.h > bottom) fail(`lane ${l.id} overflows at item ${it.id}: widen the lane for this chapter (widths, about 2 for two columns), show fewer lines, or split the chapter`);
      it.box = { x: box.x + PAD + col * (colW + PAD), y, w: colW, h: it.h };
      y += it.h + ITEM_GAP;
    }
  }
  if (hops.length === 0) fail('a chapter needs at least one hop: show what moves from where to where');
  for (const [i, h] of hops.entries()) {
    const a = byId.get(h.from); const b = byId.get(h.to);
    if (!a || !b || a === b) fail(`hops[${i}]: from and to must be two different item ids`);
    if (!h.payload || !String(h.payload).trim()) fail(`hops[${i}]: say what travels (payload), in its real shape`);
    atOk(h.at, `hops[${i}]`);
    if (a.at > h.at || b.at > h.at) fail(`hops[${i}]: both ends must be on screen by sentence ${h.at}`);
    if (!TONES.includes(h.tone ?? '')) fail(`hops[${i}]: tone must be one of ${TONES.filter(Boolean).join(', ')}`);
  }
  for (const l of lights) { atOk(l.at, 'lights'); for (const id of l.ids ?? []) if (!byId.has(id)) fail(`lights: unknown item ${id}`); }

  // steps are numbered in the order they appear
  [...items].filter((i) => i.type === 'step').sort((a, b) => a.at - b.at || (a.after ?? 0) - (b.after ?? 0)).forEach((s, n) => { s.n = n + 1; });

  // ---- markup ----
  const css = `<style>
#cw { position: absolute; inset: 0; font-family: var(--og-font); color: var(--og-text); }
#cw .cw-kicker { position: absolute; left: ${LEFT}px; top: 40px; font: 700 26px var(--og-font); letter-spacing: 0.16em; color: var(--og-yellow); text-transform: uppercase; }
#cw .cw-title { position: absolute; left: ${LEFT}px; top: 80px; max-width: 1060px; font: 800 56px/1.12 var(--og-font); color: var(--og-text); }
#cw .cw-lane { position: absolute; box-sizing: border-box; border: 3px solid var(--og-line); background: var(--og-step-bg); }
#cw .cw-lane-name { position: absolute; left: 20px; right: 12px; top: 20px; font: 800 28px var(--og-font); letter-spacing: 0.06em; text-transform: uppercase; white-space: nowrap; }
#cw .cw-lane-name i { display: inline-block; width: 16px; height: 16px; margin-right: 12px; vertical-align: 3px; }
#cw .cw-lane-name svg { position: static; display: inline-block; margin-right: 10px; vertical-align: -6px; }
#cw .cw-lane-note { position: absolute; left: 20px; right: 12px; top: 64px; font: 400 24px/1.25 var(--og-font-mono); color: var(--og-dim); white-space: nowrap; }
#cw .cw-item { position: absolute; box-sizing: border-box; background: var(--og-panel); border: 3px solid var(--og-line); }
#cw .cw-hl { position: absolute; inset: -7px; border: 5px solid var(--og-yellow); opacity: 0; }
#cw .cw-step .cw-n { position: absolute; left: 12px; top: 14px; width: 44px; height: 44px; background: var(--og-yellow); color: var(--og-black); font: 800 26px/44px var(--og-font); text-align: center; }
#cw .cw-step .cw-label { margin: 12px 12px 0 70px; font: 700 30px/38px var(--og-font); }
#cw .cw-step > code { display: block; margin: 0 12px 0 70px; font: 400 24px/32px var(--og-font-mono); color: var(--og-dim); overflow-wrap: break-word; }
#cw .cw-step.fail { border-color: var(--og-red); } #cw .cw-step.fail .cw-n { background: var(--og-red); }
#cw .cw-step.ok { border-color: var(--og-green); } #cw .cw-step.ok .cw-n { background: var(--og-green); }
#cw .cw-step.commit { border-color: var(--og-blue); } #cw .cw-step.commit .cw-n { background: var(--og-blue); }
#cw .cw-step.ui { background: var(--og-text); border-color: var(--og-text); color: var(--og-black); } #cw .cw-step.ui > code { color: var(--og-panel); }
#cw .cw-in { margin: 8px 12px 0; padding-top: 8px; border-top: 2px dashed var(--og-line); font: 600 24px/32px var(--og-font-mono); overflow-wrap: break-word; }
#cw .cw-in code { font: inherit; }
#cw .cw-data-head { height: 54px; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid var(--og-line); }
#cw .cw-data-head.stack { height: 90px; flex-direction: column; align-items: flex-start; justify-content: center; gap: 4px; }
#cw .cw-data-head code { font: 700 28px var(--og-font-mono); color: var(--og-text); white-space: nowrap; }
#cw .cw-op { padding: 0 8px; border: 2px solid var(--og-blue); color: var(--og-blue); font: 800 24px/32px var(--og-font-mono); }
#cw .cw-data.memory { border-style: dashed; border-color: var(--og-pink); } #cw .cw-data.memory .cw-op { border-color: var(--og-pink); color: var(--og-pink); }
#cw .cw-data.queue, #cw .cw-data.cache { border-color: var(--og-red); } #cw .cw-data.queue .cw-op, #cw .cw-data.cache .cw-op { border-color: var(--og-red); color: var(--og-red); }
#cw .cw-row { height: 42px; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; font: 400 24px var(--og-font-mono); white-space: nowrap; }
#cw .cw-row code { font: inherit; } #cw .cw-row .k { color: var(--og-dim); } #cw .cw-row .v { color: var(--og-text); }
#cw .cw-code { background: var(--og-black); border-color: var(--og-orange); }
#cw .cw-code-head { height: 44px; padding: 0 14px; font: 700 24px/44px var(--og-font-mono); color: var(--og-orange); border-bottom: 3px solid var(--og-line); white-space: nowrap; }
#cw .cw-code pre { margin: 10px 14px 0; font: 400 24px/34px var(--og-font-mono); color: var(--og-dim); white-space: pre-wrap; overflow-wrap: break-word; font-variant-ligatures: none; }
#cw .cw-note { background: transparent; border: none; padding: 8px 10px; font: 400 26px/34px var(--og-font); color: var(--og-dim); }
#cw svg { position: absolute; left: 0; top: 0; overflow: visible; }
#cw .cw-dot { position: absolute; width: 24px; height: 24px; margin: -12px 0 0 -12px; border-radius: 50%; border: 3px solid var(--og-black); }
</style>`;

  const out = [css, `<div id="cw" data-og-part="${part}">`, `<div class="cw-kicker">${esc(kicker)}</div>`, `<div class="cw-title">${esc(title)}</div>`];
  for (const l of lanes) {
    const b = boxes[l.id];
    const note = laneNotes[l.id] ?? l.note ?? '';
    out.push(`<div class="cw-lane" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><div class="cw-lane-name" style="color:${KINDS[l.kind]}">${l.icon ? icon(l.icon, 34) : `<i style="background:${KINDS[l.kind]}"></i>`}${esc(l.label)}</div>${note ? `<div class="cw-lane-note">${esc(note)}</div>` : ''}</div>`);
  }

  // arrows: a right-angled path through the gap beside the target lane, under the items
  const paths = [];
  for (const [i, h] of hops.entries()) {
    const a = byId.get(h.from).box; const b = byId.get(h.to).box;
    const c = TONE_COLOUR[h.tone ?? ''];
    let pts;
    if (b.x > a.x + a.w) { const x1 = a.x + a.w, y1 = a.y + Math.min(a.h / 2, 40), x2 = b.x, y2 = b.y + Math.min(b.h / 2, 40), mx = x2 - GAP / 2 - PAD; pts = [[x1, y1], [mx, y1], [mx, y2], [x2, y2]]; }
    else if (b.x + b.w < a.x) { const x1 = a.x, y1 = a.y + Math.min(a.h / 2, 40), x2 = b.x + b.w, y2 = b.y + Math.min(b.h / 2, 40), mx = x2 + GAP / 2 + PAD; pts = [[x1, y1], [mx, y1], [mx, y2], [x2, y2]]; }
    else { const x = a.x + a.w / 2; pts = b.y > a.y ? [[x, a.y + a.h], [x, b.y]] : [[x, a.y], [x, b.y + b.h]]; }
    h.pts = pts;
    const [ex, ey] = pts[pts.length - 1]; const [px, py] = pts[pts.length - 2];
    const dx = Math.sign(ex - px); const dy = Math.sign(ey - py);
    const head = dx ? `${ex},${ey} ${ex - 18 * dx},${ey - 11} ${ex - 18 * dx},${ey + 11}` : `${ex},${ey} ${ex - 11},${ey - 18 * dy} ${ex + 11},${ey - 18 * dy}`;
    paths.push(`<g id="cw-hop-${i}"><polyline points="${pts.map((p) => p.join(',')).join(' ')}" style="fill:none;stroke:${c};stroke-width:5;stroke-linejoin:round"/><polygon points="${head}" style="fill:${c}"/></g>`);
  }
  out.push(`<svg width="${W}" height="1080" viewBox="0 0 ${W} 1080">${paths.join('')}</svg>`);

  for (const it of items) {
    const { x, y, w, h } = it.box;
    const pos = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    let body;
    if (it.type === 'step') {
      body = `<div id="cw-${it.id}" class="cw-item cw-step ${it.tone ?? ''}" style="${pos}"><div class="cw-n">${it.n}</div><div class="cw-label">${esc(it.label)}</div>${it.call ? `<code>${esc(it.call)}</code>` : ''}`;
    } else if (it.type === 'data') {
      const rows = it.rows.map((r, j) => `<div class="cw-row"><code class="k">${esc(r.k)}</code><code class="v" id="cw-${it.id}-v${j}">${esc(r.v)}</code></div>`).join('');
      body = `<div id="cw-${it.id}" class="cw-item cw-data ${it.where}" style="${pos}"><div class="cw-data-head${it.stack ? ' stack' : ''}"><code>${esc(it.name)}</code>${it.op ? `<code class="cw-op">${it.op}</code>` : ''}</div>${rows}`;
    } else if (it.type === 'code') {
      const range = it.from === it.to ? `line ${it.from}` : `lines ${it.from}–${it.to}`;
      body = `<div id="cw-${it.id}" class="cw-item cw-code" style="${pos}"><div class="cw-code-head">${esc(path.basename(it.file))} · ${range}</div><pre>${it.code.text.map((l) => codeLineHtml(l, it.code.keys, `cw-${it.id}`)).join('\n')}</pre>`;
    } else {
      body = `<div id="cw-${it.id}" class="cw-item cw-note" style="${pos}">${esc(it.text)}`;
    }
    const ins = it.ins.map((hp) => `<div class="cw-in" id="cw-in-${hops.indexOf(hp)}" style="color:${hp.tone === 'ui' ? 'var(--og-black)' : TONE_COLOUR[hp.tone ?? '']}"><code>in ▸ ${esc(hp.payload)}</code></div>`).join('');
    out.push(`${body}${ins}<div class="cw-hl" id="cw-${it.id}-hl"></div></div>`);
  }
  for (const [i, h] of hops.entries()) {
    const c = TONE_COLOUR[h.tone ?? ''];
    const [x0, y0] = h.pts[0];
    out.push(`<div class="cw-dot" id="cw-dot-${i}" style="left:${x0}px;top:${y0}px;background:${c}"></div>`);
  }
  out.push('</div>');

  // ---- timeline ----
  const t = [];
  const when = (at, after = 0) => `beat(${at}) + ${sec(0.25 + after)}`;
  const carried = items.filter((it) => it.done).map((it) => `#cw-${it.id}`);
  if (carried.length) t.push(`tl.set(${JSON.stringify(carried.join(', '))}, {opacity: 0.8}, startS);`);
  const later = [...items.filter((it) => !it.done).map((it) => `#cw-${it.id}`), ...hops.flatMap((_, i) => [`#cw-hop-${i}`, `#cw-dot-${i}`, `#cw-in-${i}`]), '#cw .cw-hl'];
  t.push(`tl.set(${JSON.stringify(later.join(', '))}, {opacity: 0}, startS);`);
  t.push(`tl.from("#cw .cw-kicker, #cw .cw-title", {opacity: 0, y: -16, duration: 0.5, stagger: 0.12}, startS + 0.1);`);
  t.push(`tl.from("#cw .cw-lane", {opacity: 0, y: 24, duration: 0.45, stagger: 0.08}, startS + 0.3);`);
  // each sentence: what came before dims a little and loses its frame; the new things come in framed
  const frames = new Map();
  const mark = (at, after, id) => { const k = `${at}|${after}`; if (!frames.has(k)) frames.set(k, { at, after, ids: [] }); frames.get(k).ids.push(id); };
  for (const it of items) if (!it.done) mark(it.at, it.after ?? 0, it.id);
  for (const l of lights) for (const id of l.ids) mark(l.at, l.after ?? 0, id);
  const beats = [...new Set([...items.map((i) => i.at), ...hops.map((h) => h.at), ...lights.map((l) => l.at)])].sort((a, b) => a - b);
  for (const b of beats) {
    if (b === 0) continue;
    const prior = items.filter((it) => it.at < b).map((it) => `#cw-${it.id}`);
    if (prior.length) t.push(`tl.to(${JSON.stringify(prior.join(', '))}, {opacity: 0.8, duration: 0.3}, beat(${b}));`);
    t.push(`tl.to("#cw .cw-hl", {opacity: 0, duration: 0.25}, beat(${b}));`);
    const old = hops.map((h, i) => [h, i]).filter(([h]) => h.at < b);
    if (old.length) {
      t.push(`tl.to(${JSON.stringify(old.map(([, i]) => `#cw-hop-${i}`).join(', '))}, {opacity: 0.35, duration: 0.3}, beat(${b}));`);
    }
  }
  for (const { at, after, ids } of [...frames.values()].sort((a, b) => a.at - b.at || a.after - b.after)) {
    const sel = ids.map((id) => `#cw-${id}`).join(', ');
    t.push(`tl.to(${JSON.stringify(sel)}, {opacity: 1, duration: 0.4}, ${when(at, after)});`);
    t.push(`tl.to(${JSON.stringify(ids.map((id) => `#cw-${id}-hl`).join(', '))}, {opacity: 1, duration: 0.3}, ${when(at, after + 0.1)});`);
  }
  for (const it of items) {
    if (it.type === 'data') it.rows.forEach((r, j) => { if (r.at !== undefined && r.at > it.at) { t.push(`tl.set("#cw-${it.id}-v${j}", {opacity: 0}, startS);`); t.push(`tl.to("#cw-${it.id}-v${j}", {opacity: 1, duration: 0.4}, ${when(r.at)});`); } });
    if (it.type === 'code' && it.code.keys.length) t.push(`tl.to(".cw-${it.id}-key", {backgroundColor: "#F6C945", color: "#14110A", duration: 0.3}, ${when(it.at, (it.after ?? 0) + 0.6)});`);
  }
  for (const [i, h] of hops.entries()) {
    const start = when(h.at, h.after ?? 0);
    t.push(`tl.to("#cw-hop-${i}", {opacity: 1, duration: 0.3}, ${start});`);
    t.push(`tl.to("#cw-dot-${i}", {opacity: 1, duration: 0.1}, ${start});`);
    const [x0, y0] = h.pts[0];
    const segs = h.pts.slice(1);
    const each = sec(1.0 / segs.length);
    segs.forEach(([x, y], j) => t.push(`tl.to("#cw-dot-${i}", {x: ${sec(x - x0)}, y: ${sec(y - y0)}, duration: ${each}, ease: "none"}, ${start} + ${sec(j * each)});`));
    t.push(`tl.to("#cw-dot-${i}", {opacity: 0, duration: 0.2}, ${start} + 1);`);
    t.push(`tl.to("#cw-in-${i}", {opacity: 1, duration: 0.3}, ${start} + 0.9);`);
  }
  return `${out.join('\n')}\n<script data-oldguy-timeline>\n${t.join('\n')}\n</script>\n`;
}

export { systemScene, KINDS, TONES, TONE_COLOUR, ID, esc, fail, sec, lines, readCode, codeLineHtml };

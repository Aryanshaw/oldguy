// The codewalk flowchart: the parts of a feature as boxes with their real service icons, in fixed places, joined by
// arrows that carry the example. Draws every part of a codewalk video: what the feature does today ('today'), how it
// works ('how'), the walkthrough, where each hop is shown with the code that makes it and the service it runs on or
// touches ('walkthrough'), and the closing picture of what each service is for ('recap'). Writes a `design` scene.
//
//   import { flowScene } from '<repo>/templates/codewalk/examples/flow.mjs';
//   fs.writeFileSync('scenes/<id>.html', flowScene(FLOW, { part, kicker, title, sentences, nodes, edges }, repoRoot));
//
// FLOW, shared by every flowchart chapter of the video, so each part keeps its place:
//   { nodes: [{ id, label, icon, kind, col, row, note? }] }   on a grid of up to 4 columns and 3 rows (col, row from 0).
//   `icon` is one of templates/codewalk/icons ("redis", "aws-ec2", "generic-phone"); `kind` is a systemScene lane kind
//   (client, service, worker, queue, cache, db, file, memory, model, external) and sets the colour.
//
// A chapter:
//   part              'today' | 'how' | 'walkthrough' (needs `code`) | 'zoom' (architecture mode, needs `code` and
//                     `inside`) | 'recap'
//   inside?           zoom only: { map: <the overview FLOW>, node: <the service this chapter opens>, col, row }. FLOW
//                     is then that service's own parts; the overview sits small in that free cell, the service lit.
//   kicker, title, sentences   as in systemScene
//   nodes             { <node id>: at }   the nodes this chapter shows and the sentence each comes in on (0 = from
//                     the start). Every other node is left out; `dim: [ids]` shows nodes faded (a part this design
//                     no longer needs).
//   rows?             [{ node, at, k, v }]  a line inside a node: what it holds ("7f3a9c" → "John"), a field, a setting
//                     [{ node, at, check, tone }]  a check it makes, ticked (tone 'ok') or crossed (tone 'fail')
//   marks?            [{ node, at, tone }]  turn a node's border red ('fail'), green ('ok') or blue ('commit') on a
//                     sentence: the bottleneck, the part that saves the day
//   edges             at least one: [{ from, to, at, after?, payload, tone? }]. A chip with the payload in its real
//                     shape ("session id", "{ user, exp }") runs the arrow, and the target gains "in ▸ <payload>".
//   stat?             { at, col, row, big, small }  one big number in a free cell ("1 million", "requests a second");
//                     the voice says it first, and it needs a source like every claim
//   code?             { at, on, col, row, span?, file, from, to, key? }  2 to 6 real lines read from the repository,
//                     in a free cell (`span` cells wide). `on` is the node that runs them: the panel takes its colour
//                     and says "runs on <node>", so the code and the service it runs on are one picture.
import path from 'node:path';
import { KINDS, TONES, TONE_COLOUR, ID, esc, fail, sec, lines, readCode, codeLineHtml } from './system.mjs';
import { icon } from './icons.mjs';

const W = 1920;
const TOP = 196;
const BOTTOM = 892;
const LEFT = 40;
const RIGHT = 1880;
const GX = 90;         // between columns: arrows run here
const GY = 56;
const HEAD = 96;       // icon, name and note
const ROW = 44;
const PARTS = ['today', 'how', 'walkthrough', 'zoom', 'recap'];
// The overview map a zoom chapter keeps in a free cell: where in the system this chapter is.
const MAP = { head: 38, gap: 8, pad: 12 };

function checkFlow(flow) {
  const nodes = flow?.nodes;
  if (!Array.isArray(nodes) || nodes.length < 2) fail('FLOW.nodes needs at least 2 nodes');
  const seen = new Set();
  const cells = new Set();
  for (const n of nodes) {
    if (!ID.test(n.id ?? '') || seen.has(n.id)) fail(`node id "${n.id}" must be unique lower-case words and dashes`);
    seen.add(n.id);
    if (!(n.kind in KINDS)) fail(`node ${n.id}: kind must be one of ${Object.keys(KINDS).join(', ')} (a node is a part that runs or holds data, never a topic)`);
    if (!n.label) fail(`node ${n.id} needs a label`);
    if (!n.icon) fail(`node ${n.id} needs an icon: the real service it runs on (templates/codewalk/icons)`);
    icon(n.icon, 1);
    if (!(Number.isInteger(n.col) && n.col >= 0 && n.col < 4 && Number.isInteger(n.row) && n.row >= 0 && n.row < 3)) fail(`node ${n.id}: col must be 0 to 3 and row 0 to 2`);
    if (cells.has(`${n.col},${n.row}`)) fail(`node ${n.id}: another node is already at col ${n.col}, row ${n.row}`);
    cells.add(`${n.col},${n.row}`);
  }
}

// Where the line between two boxes leaves the first and meets the second (the centre-to-centre line, cut at the borders).
function clip(a, b) {
  const ca = [a.x + a.w / 2, a.y + a.h / 2];
  const cb = [b.x + b.w / 2, b.y + b.h / 2];
  const cut = (c, box, toward) => {
    const dx = toward[0] - c[0]; const dy = toward[1] - c[1];
    const t = Math.min(dx ? (box.w / 2) / Math.abs(dx) : Infinity, dy ? (box.h / 2) / Math.abs(dy) : Infinity);
    return [c[0] + dx * t, c[1] + dy * t];
  };
  return [cut(ca, a, cb), cut(cb, b, ca)];
}

// The small overview map: every service of the system as an icon in its place, the one this chapter opens lit in its colour.
function mapHtml({ map, node }, box) {
  const cols = Math.max(...map.nodes.map((n) => n.col)) + 1;
  const rowsN = Math.max(...map.nodes.map((n) => n.row)) + 1;
  const iw = box.w - 2 * MAP.pad; const ih = box.h - 2 * MAP.pad - MAP.head;
  const bw = Math.floor((iw - MAP.gap * (cols - 1)) / cols);
  const bh = Math.min(64, Math.floor((ih - MAP.gap * (rowsN - 1)) / rowsN));
  if (bh < 26) fail('inside: the overview map does not fit its cell; use fewer grid rows in this chapter');
  const here = map.nodes.find((n) => n.id === node);
  const size = Math.min(36, bh - 10, bw - 10);
  const top = MAP.pad + MAP.head + Math.round((ih - (bh * rowsN + MAP.gap * (rowsN - 1))) / 2);
  const boxes = map.nodes.map((n) => `<div class="cw-map-box${n === here ? ' here' : ''}" style="left:${MAP.pad + n.col * (bw + MAP.gap)}px;top:${top + n.row * (bh + MAP.gap)}px;width:${bw}px;height:${bh}px;color:${KINDS[n.kind]}${n === here ? `;border-color:${KINDS[n.kind]}` : ''}">${icon(n.icon, size)}</div>`);
  return `<div class="cw-map" id="cw-map" style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px"><div class="cw-map-head" style="color:${KINDS[here.kind]}">inside ${esc(here.label)}</div>${boxes.join('')}</div>`;
}

function flowScene(flow, chapter, root) {
  checkFlow(flow);
  const { part, kicker, title, sentences, nodes: shown = {}, dim = [], rows = [], marks = [], edges = [], stat, code, inside } = chapter ?? {};
  if (!PARTS.includes(part)) fail(`part must be one of ${PARTS.join(', ')}`);
  if (part === 'walkthrough' && !code) fail('a walkthrough chapter shows the code that makes its hops: give it a code panel, `on` the node that runs it');
  if (part === 'zoom') {
    if (!inside) fail('a zoom chapter opens one service of the overview: pass `inside: { map: <the overview FLOW>, node: <its id>, col, row }`');
    if (!code) fail('a zoom chapter shows the code or config that runs inside the service: give it a code panel');
    checkFlow(inside.map);
    if (!inside.map.nodes.some((n) => n.id === inside.node)) fail(`inside: ${inside.node} is not a node of the overview map`);
  } else if (inside) fail('`inside` is for zoom chapters only');
  if (!kicker || !title) fail('a chapter needs a kicker and a title');
  if (!Number.isInteger(sentences) || sentences < 1) fail('pass `sentences`: how many sentences the chapter has');
  const atOk = (v, what) => { if (!Number.isInteger(v) || v < 0 || v >= sentences) fail(`${what}: at ${v} must be a sentence index from 0 to ${sentences - 1}`); };
  const all = new Map(flow.nodes.map((n) => [n.id, n]));
  const cols = Math.max(...flow.nodes.map((n) => n.col), stat?.col ?? 0, (code?.col ?? 0) + (code?.span ?? 1) - 1, inside?.col ?? 0) + 1;
  const rowsN = Math.max(...flow.nodes.map((n) => n.row), stat?.row ?? 0, code?.row ?? 0, inside?.row ?? 0) + 1;
  if (cols > 4 || rowsN > 3) fail('the grid is at most 4 columns and 3 rows');
  const cellW = Math.floor((RIGHT - LEFT - GX * (cols - 1)) / cols);
  const cellH = Math.floor((BOTTOM - TOP - GY * (rowsN - 1)) / rowsN);
  const cell = (c, r, span = 1) => ({ x: LEFT + c * (cellW + GX), y: TOP + r * (cellH + GY), w: cellW * span + GX * (span - 1), h: cellH });

  // ---- what this chapter shows ----
  const used = [];
  for (const [id, at] of Object.entries(shown)) {
    if (!all.has(id)) fail(`nodes: ${id} is not in FLOW`);
    atOk(at, `node ${id}`);
    used.push({ ...all.get(id), at, dim: false, rows: [], ins: [] });
  }
  for (const id of dim) {
    if (!all.has(id)) fail(`dim: ${id} is not in FLOW`);
    if (id in shown) fail(`dim: ${id} is also in nodes; a node is shown or faded, not both`);
    used.push({ ...all.get(id), at: 0, dim: true, rows: [], ins: [] });
  }
  if (used.filter((n) => !n.dim).length < 2) fail('a chapter shows at least 2 nodes');
  const byId = new Map(used.map((n) => [n.id, n]));
  for (const r of rows) {
    const n = byId.get(r.node);
    if (!n || n.dim) fail(`rows: ${r.node} is not a shown node`);
    atOk(r.at, `row in ${r.node}`);
    if (r.at < n.at) fail(`rows: a row in ${r.node} comes in before its node`);
    if (r.check !== undefined) { if (!r.check || !['ok', 'fail'].includes(r.tone)) fail(`rows: a check in ${r.node} needs text and tone 'ok' or 'fail'`); }
    else if (r.k === undefined || r.v === undefined) fail(`rows: a row in ${r.node} needs k and v (or check and tone)`);
    n.rows.push(r);
  }
  for (const m of marks) { if (!byId.has(m.node)) fail(`marks: ${m.node} is not a shown node`); atOk(m.at, `mark on ${m.node}`); if (!['ok', 'fail', 'commit'].includes(m.tone)) fail(`marks: tone must be ok, fail or commit`); }
  if (edges.length === 0) fail('a chapter needs at least one edge: show what moves from where to where');
  for (const [i, e] of edges.entries()) {
    const a = byId.get(e.from); const b = byId.get(e.to);
    if (!a || !b || a === b || a.dim || b.dim) fail(`edges[${i}]: from and to must be two different shown nodes`);
    if (!e.payload || !String(e.payload).trim()) fail(`edges[${i}]: say what travels (payload), in its real shape`);
    if (String(e.payload).length > 26) fail(`edges[${i}]: payload "${e.payload}" is over 26 characters; show its shape, the voice says the rest`);
    atOk(e.at, `edges[${i}]`);
    if (a.at > e.at || b.at > e.at) fail(`edges[${i}]: both ends must be on screen by sentence ${e.at}`);
    if (!TONES.includes(e.tone ?? '')) fail(`edges[${i}]: tone must be one of ${TONES.filter(Boolean).join(', ')}`);
    b.ins.push(i);
  }
  const taken = new Set(used.map((n) => `${n.col},${n.row}`));
  const free = (c, r, span, what) => { for (let k = 0; k < span; k += 1) if (taken.has(`${c + k},${r}`)) fail(`${what}: col ${c + k}, row ${r} has a node; pick a free cell`); };
  if (stat) {
    atOk(stat.at, 'stat');
    free(stat.col, stat.row, 1, 'stat');
    if (!stat.big || String(stat.big).length > 12 || (stat.small && String(stat.small).length > 28)) fail('stat: big is at most 12 characters, small at most 28');
  }
  if (inside) {
    if (!(Number.isInteger(inside.col) && Number.isInteger(inside.row))) fail('inside: give the map a free cell (col, row)');
    free(inside.col, inside.row, 1, 'inside');
    if (stat && stat.col === inside.col && stat.row === inside.row) fail('inside: the map and the stat share a cell');
    taken.add(`${inside.col},${inside.row}`);
  }
  if (code) {
    atOk(code.at, 'code');
    free(code.col, code.row, code.span ?? 1, 'code');
    if (!byId.has(code.on) || byId.get(code.on).dim) fail('code: `on` must be a shown node, the one that runs these lines');
    code.code = readCode(root, { id: 'code', ...code });
  }

  // ---- measure: every node fits its cell ----
  for (const n of used) {
    const c = cell(n.col, n.row);
    const w = c.w;
    if (n.label.length * 30 * 0.62 + 120 > w) fail(`node ${n.id}: "${n.label}" does not fit its box; shorten it or use fewer columns`);
    if (n.note && n.note.length * 22 * 0.66 + 120 > w) fail(`node ${n.id}: note "${n.note}" does not fit its box; shorten it`);
    const fit = Math.floor((w - 28) / (22 * 0.62));
    for (const r of n.rows) {
      const len = r.check !== undefined ? String(r.check).length + 3 : String(r.k).length + String(r.v).length + 2;
      if (len > fit) fail(`node ${n.id}: row "${r.check ?? `${r.k}: ${r.v}`}" is too long for its box (at most ${fit} characters)`);
    }
    let h = HEAD + n.rows.length * ROW + (n.rows.length ? 14 : 0);
    for (const i of n.ins) h += lines(`in ▸ ${edges[i].payload}`, w - 28, 24, true) * 32 + 20;
    if (n.ins.length) h += 10;
    if (h > c.h) fail(`node ${n.id} is ${h}px tall and its cell is ${c.h}px; show fewer rows, or use fewer grid rows`);
    n.box = { x: c.x, y: c.y + Math.round((c.h - h) / 2), w, h };
  }
  let codeBox = null;
  if (code) {
    const c = cell(code.col, code.row, code.span ?? 1);
    const h = 48 + code.code.text.reduce((k, l) => k + lines(l, c.w - 32, 22, true), 0) * 31 + 18;
    if (h > c.h) fail(`code: ${h}px of code does not fit its ${c.h}px cell; show fewer lines or widen it (span)`);
    codeBox = { x: c.x, y: c.y + Math.round((c.h - h) / 2), w: c.w, h };
  }

  // ---- an arrow never runs behind another box: that hides it, and the box's text with it ----
  const crosses = ([p, q], b) => {
    // the part of the segment p→q inside box b (shrunk 4 px, so touching a corner is fine)
    let t0 = 0; let t1 = 1;
    const d = [q[0] - p[0], q[1] - p[1]];
    for (const [k, lo, hi] of [[0, b.x + 4, b.x + b.w - 4], [1, b.y + 4, b.y + b.h - 4]]) {
      if (d[k] === 0) { if (p[k] < lo || p[k] > hi) return false; continue; }
      let a1 = (lo - p[k]) / d[k]; let a2 = (hi - p[k]) / d[k];
      if (a1 > a2) [a1, a2] = [a2, a1];
      t0 = Math.max(t0, a1); t1 = Math.min(t1, a2);
      if (t0 > t1) return false;
    }
    return true;
  };
  const obstacles = [...used.map((n) => ({ id: n.id, box: n.box })), ...(codeBox ? [{ id: 'the code panel', box: codeBox }] : []), ...(stat ? [{ id: 'the stat', box: cell(stat.col, stat.row) }] : []),
    ...(inside ? [{ id: 'the overview map', box: cell(inside.col, inside.row) }] : [])];
  for (const [i, e] of edges.entries()) {
    const seg = clip(byId.get(e.from).box, byId.get(e.to).box);
    const hit = obstacles.find((o) => o.id !== e.from && o.id !== e.to && crosses(seg, o.box));
    if (hit) fail(`edges[${i}] (${e.from} → ${e.to}) runs behind ${hit.id}; move a node in FLOW, or put the code panel in another cell`);
  }

  // ---- markup ----
  const css = `<style>
#cw { position: absolute; inset: 0; font-family: var(--og-font); color: var(--og-text); }
#cw .cw-kicker { position: absolute; left: ${LEFT}px; top: 40px; font: 700 26px var(--og-font); letter-spacing: 0.16em; color: var(--og-yellow); text-transform: uppercase; }
#cw .cw-title { position: absolute; left: ${LEFT}px; top: 80px; max-width: 1500px; font: 800 56px/1.12 var(--og-font); color: var(--og-text); }
#cw .cw-node { position: absolute; box-sizing: border-box; background: var(--og-panel); border: 3px solid var(--og-line); }
#cw .cw-node-head { height: ${HEAD}px; display: flex; align-items: center; gap: 16px; padding: 0 16px; box-sizing: border-box; }
#cw .cw-tile { flex: none; width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; background: var(--og-black); border: 2px solid var(--og-line); }
#cw .cw-tile svg { position: static; }
#cw .cw-name { font: 800 30px/1.1 var(--og-font); white-space: nowrap; }
#cw .cw-node-note { font: 400 22px/1.3 var(--og-font-mono); color: var(--og-dim); white-space: nowrap; }
#cw .cw-row { height: ${ROW}px; margin: 0 14px; display: flex; align-items: center; justify-content: space-between; border-top: 2px solid var(--og-line); font: 400 22px var(--og-font-mono); white-space: nowrap; }
#cw .cw-row .k { color: var(--og-dim); } #cw .cw-row .v { color: var(--og-text); }
#cw .cw-row.check { justify-content: flex-start; gap: 12px; color: var(--og-text); }
#cw .cw-row.check b { font: 800 26px var(--og-font); } #cw .cw-row.ok b { color: var(--og-green); } #cw .cw-row.fail b { color: var(--og-red); }
#cw .cw-in { margin: 10px 14px 10px; padding-top: 8px; border-top: 2px dashed var(--og-line); font: 600 24px/32px var(--og-font-mono); overflow-wrap: break-word; }
#cw .cw-hl { position: absolute; inset: -7px; border: 5px solid var(--og-yellow); opacity: 0; }
#cw .cw-chip { position: absolute; transform: translate(-50%, -50%); padding: 4px 14px; border-radius: 22px; border: 3px solid var(--og-black); color: var(--og-black); font: 700 24px/32px var(--og-font-mono); white-space: nowrap; }
#cw .cw-dot { position: absolute; width: 24px; height: 24px; margin: -12px 0 0 -12px; border-radius: 50%; border: 3px solid var(--og-black); }
#cw .cw-stat { position: absolute; display: flex; flex-direction: column; justify-content: center; }
#cw .cw-stat b { font: 800 96px/1 var(--og-font-mono); color: var(--og-text); }
#cw .cw-stat span { margin-top: 12px; font: 700 26px var(--og-font); letter-spacing: 0.08em; text-transform: uppercase; color: var(--og-dim); }
#cw .cw-code { position: absolute; box-sizing: border-box; background: var(--og-black); border: 3px solid var(--og-orange); }
#cw .cw-code-head { height: 44px; padding: 0 14px; display: flex; justify-content: space-between; font: 700 24px/44px var(--og-font-mono); color: var(--og-orange); border-bottom: 3px solid var(--og-line); white-space: nowrap; }
#cw .cw-on { font: 700 22px/44px var(--og-font); letter-spacing: 0.06em; text-transform: uppercase; }
#cw .cw-code pre { margin: 10px 14px 0; font: 400 22px/31px var(--og-font-mono); color: var(--og-dim); white-space: pre-wrap; overflow-wrap: break-word; font-variant-ligatures: none; }
#cw .cw-map { position: absolute; box-sizing: border-box; border: 2px dashed var(--og-line); }
#cw .cw-map-head { position: absolute; left: ${MAP.pad}px; top: ${MAP.pad}px; height: ${MAP.head}px; font: 700 22px/${MAP.head}px var(--og-font); letter-spacing: 0.12em; text-transform: uppercase; white-space: nowrap; }
#cw .cw-map-box { position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: var(--og-panel); border: 2px solid var(--og-line); opacity: 0.4; }
#cw .cw-map-box.here { opacity: 1; border-width: 4px; }
#cw .cw-map-box svg { position: static; }
#cw svg.cw-lines { position: absolute; left: 0; top: 0; overflow: visible; }
</style>`;
  const out = [css, `<div id="cw" data-og-part="${part}">`, `<div class="cw-kicker">${esc(kicker)}</div>`, `<div class="cw-title">${esc(title)}</div>`];
  if (inside) out.push(mapHtml(inside, cell(inside.col, inside.row)));

  const paths = edges.map((e, i) => {
    const [p, q] = clip(byId.get(e.from).box, byId.get(e.to).box);
    e.pts = [p, q];
    const c = TONE_COLOUR[e.tone ?? ''];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const ux = (q[0] - p[0]) / len; const uy = (q[1] - p[1]) / len;
    const head = `${q[0]},${q[1]} ${q[0] - 20 * ux - 11 * uy},${q[1] - 20 * uy + 11 * ux} ${q[0] - 20 * ux + 11 * uy},${q[1] - 20 * uy - 11 * ux}`;
    return `<g id="cw-edge-${i}"><line x1="${sec(p[0])}" y1="${sec(p[1])}" x2="${sec(q[0])}" y2="${sec(q[1])}" style="stroke:${c};stroke-width:5"/><polygon points="${head}" style="fill:${c}"/></g>`;
  });
  out.push(`<svg class="cw-lines" width="${W}" height="1080" viewBox="0 0 ${W} 1080">${paths.join('')}</svg>`);

  for (const n of used) {
    const { x, y, w, h } = n.box;
    const colour = KINDS[n.kind];
    const rowsHtml = n.rows.map((r) => (r.check !== undefined
      ? `<div class="cw-row check ${r.tone}" id="cw-${n.id}-r${n.rows.indexOf(r)}"><b>${r.tone === 'ok' ? '✓' : '✗'}</b>${esc(r.check)}</div>`
      : `<div class="cw-row" id="cw-${n.id}-r${n.rows.indexOf(r)}"><span class="k">${esc(r.k)}</span><span class="v">${esc(r.v)}</span></div>`)).join('');
    const ins = n.ins.map((i) => `<div class="cw-in" id="cw-in-${i}" style="color:${edges[i].tone === 'ui' ? 'var(--og-text)' : TONE_COLOUR[edges[i].tone ?? '']}">in ▸ ${esc(edges[i].payload)}</div>`).join('');
    out.push(`<div id="cw-${n.id}" class="cw-node" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div class="cw-node-head"><div class="cw-tile" style="color:${colour}">${icon(n.icon, 44)}</div><div><div class="cw-name" style="color:${colour}">${esc(n.label)}</div>${n.note ? `<div class="cw-node-note">${esc(n.note)}</div>` : ''}</div></div>${rowsHtml}${ins}<div class="cw-hl" id="cw-${n.id}-hl"></div></div>`);
  }
  if (stat) {
    const c = cell(stat.col, stat.row);
    out.push(`<div class="cw-stat" id="cw-stat" style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px"><b>${esc(stat.big)}</b>${stat.small ? `<span>${esc(stat.small)}</span>` : ''}</div>`);
  }
  if (code) {
    const { x, y, w, h } = codeBox;
    const range = code.from === code.to ? `line ${code.from}` : `lines ${code.from}–${code.to}`;
    const on = byId.get(code.on);
    out.push(`<div class="cw-code" id="cw-code" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-color:${KINDS[on.kind]}"><div class="cw-code-head"><span>${esc(path.basename(code.file))} · ${range}</span><span class="cw-on" style="color:${KINDS[on.kind]}">runs on ${esc(on.label)}</span></div><pre>${code.code.text.map((l) => codeLineHtml(l, code.code.keys, 'cw-code')).join('\n')}</pre></div>`);
  }
  // The chip carries the payload's name along the stretch of the arrow between the boxes, never over a box's text.
  // Where that stretch is shorter than the chip, a dot runs the arrow instead and the payload shows in the target.
  for (const [i, e] of edges.entries()) {
    const [p, q] = e.pts;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const chipW = String(e.payload).length * 24 * 0.62 + 40;
    const reach = Math.abs(u[0]) * chipW / 2 + Math.abs(u[1]) * 22 + 8;
    e.label = len - 2 * reach >= 24;
    e.run = e.label ? [[p[0] + u[0] * reach, p[1] + u[1] * reach], [q[0] - u[0] * reach, q[1] - u[1] * reach]] : [p, q];
    const [x0, y0] = e.run[0];
    out.push(e.label
      ? `<div class="cw-chip" id="cw-chip-${i}" style="left:${sec(x0)}px;top:${sec(y0)}px;background:${TONE_COLOUR[e.tone ?? '']}">${esc(e.payload)}</div>`
      : `<div class="cw-dot" id="cw-chip-${i}" style="left:${sec(x0)}px;top:${sec(y0)}px;background:${TONE_COLOUR[e.tone ?? '']}"></div>`);
  }
  out.push('</div>');

  // ---- timeline ----
  const t = [];
  const when = (at, after = 0) => `beat(${at}) + ${sec(0.25 + after)}`;
  const dimmed = used.filter((n) => n.dim).map((n) => `#cw-${n.id}`);
  if (dimmed.length) t.push(`tl.set(${JSON.stringify(dimmed.join(', '))}, {opacity: 0.3}, startS);`);
  const later = [...used.filter((n) => !n.dim && n.at > 0).map((n) => `#cw-${n.id}`), ...edges.flatMap((_, i) => [`#cw-edge-${i}`, `#cw-chip-${i}`, `#cw-in-${i}`]),
    ...used.flatMap((n) => n.rows.map((_, j) => `#cw-${n.id}-r${j}`)), ...(stat ? ['#cw-stat'] : []), ...(code ? ['#cw-code'] : []), '#cw .cw-hl'];
  t.push(`tl.set(${JSON.stringify(later.join(', '))}, {opacity: 0}, startS);`);
  t.push(`tl.from("#cw .cw-kicker, #cw .cw-title", {opacity: 0, y: -16, duration: 0.5, stagger: 0.12}, startS + 0.1);`);
  if (inside) t.push(`tl.from("#cw-map", {opacity: 0, x: 24, duration: 0.5}, startS + 0.2);`);
  const first = used.filter((n) => !n.dim && n.at === 0).map((n) => `#cw-${n.id}`);
  t.push(`tl.from(${JSON.stringify(first.join(', '))}, {opacity: 0, scale: 0.94, duration: 0.45, stagger: 0.1}, startS + 0.3);`);
  // each sentence: older edges dim, the frame moves to what is new
  const beats = [...new Set([...used.map((n) => n.at), ...edges.map((e) => e.at), ...rows.map((r) => r.at), ...marks.map((m) => m.at), stat?.at ?? 0, code?.at ?? 0])].sort((a, b) => a - b);
  for (const b of beats) {
    if (b === 0) continue;
    t.push(`tl.to("#cw .cw-hl", {opacity: 0, duration: 0.25}, beat(${b}));`);
    const old = edges.map((e, i) => [e, i]).filter(([e]) => e.at < b).map(([, i]) => `#cw-edge-${i}`);
    if (old.length) t.push(`tl.to(${JSON.stringify(old.join(', '))}, {opacity: 0.35, duration: 0.3}, beat(${b}));`);
  }
  for (const n of used) if (!n.dim && n.at > 0) {
    t.push(`tl.to("#cw-${n.id}", {opacity: 1, duration: 0.4}, ${when(n.at)});`);
    t.push(`tl.to("#cw-${n.id}-hl", {opacity: 1, duration: 0.3}, ${when(n.at, 0.1)});`);
  }
  for (const n of used) n.rows.forEach((r, j) => {
    t.push(`tl.to("#cw-${n.id}-r${j}", {opacity: 1, duration: 0.35}, ${when(r.at, 0.3 + j * 0.05)});`);
    if (r.at > 0) t.push(`tl.to("#cw-${n.id}-hl", {opacity: 1, duration: 0.3}, ${when(r.at, 0.3)});`);
  });
  // a mark is a tween, not a class change, so a render that seeks to any frame shows it (hex: GSAP tweens colours by value)
  const MARK = { fail: '#FF6B5E', ok: '#6FD08C', commit: '#6CB8FF' };
  for (const m of marks) t.push(`tl.to("#cw-${m.node}", {borderColor: "${MARK[m.tone]}", duration: 0.3}, ${when(m.at, 0.2)});`);
  for (const [i, e] of edges.entries()) {
    const start = when(e.at, e.after ?? 0);
    const [p, q] = e.run;
    t.push(`tl.to("#cw-edge-${i}", {opacity: 1, duration: 0.3}, ${start});`);
    t.push(`tl.to("#cw-chip-${i}", {opacity: 1, duration: 0.15}, ${start});`);
    t.push(`tl.to("#cw-chip-${i}", {x: ${sec(q[0] - p[0])}, y: ${sec(q[1] - p[1])}, duration: 1.1, ease: "power1.inOut"}, ${start});`);
    t.push(`tl.to("#cw-chip-${i}", {opacity: 0, duration: 0.2}, ${start} + 1.1);`);
    t.push(`tl.to("#cw-in-${i}", {opacity: 1, duration: 0.3}, ${start} + 1.0);`);
    t.push(`tl.to("#cw-${e.to}-hl", {opacity: 1, duration: 0.3}, ${start} + 1.0);`);
  }
  if (stat) t.push(`tl.fromTo("#cw-stat", {opacity: 0, scale: 0.8}, {opacity: 1, scale: 1, duration: 0.5}, ${when(stat.at)});`);
  if (code) {
    t.push(`tl.to("#cw-code", {opacity: 1, duration: 0.4}, ${when(code.at)});`);
    if (code.code.keys.length) t.push(`tl.to(".cw-code-key", {backgroundColor: "#F6C945", color: "#14110A", duration: 0.3}, ${when(code.at, 0.6)});`);
  }
  return `${out.join('\n')}\n<script data-oldguy-timeline>\n${t.join('\n')}\n</script>\n`;
}

export { flowScene };

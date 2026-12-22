'use strict';
// The codewalk template's scene builder refuses the chapters that made the old walkthroughs useless: no movement, no
// payload, stores with no fields, lanes that are topics instead of running parts, typed code, and text that would be
// clipped. These refusals are the template; this file keeps them.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const load = () => import(path.join(ROOT, 'templates', 'codewalk', 'examples', 'system.mjs'));

const SYSTEM = { lanes: [
  { id: 'page', label: 'Browser', kind: 'client', icon: 'generic/browser' },
  { id: 'api', label: 'API', kind: 'service', icon: 'brand/python' },
  { id: 'db', label: 'Postgres', kind: 'db', icon: 'brand/postgresql' },
] };
// A chapter that passes; each test breaks one thing.
function chapter() {
  return {
    part: 'walkthrough', kicker: 'jobs · starting one', title: 'A click becomes a row', sentences: 3,
    items: [
      { type: 'step', id: 'click', lane: 'page', at: 0, tone: 'ui', label: 'Run analysis' },
      { type: 'step', id: 'plan', lane: 'api', at: 1, label: 'Check the request', call: 'plan()' },
      { type: 'data', id: 'jobs', lane: 'db', at: 2, name: 'jobs', where: 'db', op: 'INSERT', fields: [['status', 'pending']] },
      { type: 'code', id: 'code', lane: 'api', at: 1, file: 'lib/hyperframes.mts', from: 1, to: 2 },
    ],
    hops: [
      { from: 'click', to: 'plan', at: 1, payload: '{ kind }' },
      { from: 'plan', to: 'jobs', at: 2, payload: 'row' },
    ],
  };
}

test('a whole chapter builds a design scene with one timeline', async () => {
  const { systemScene } = await load();
  const html = systemScene(SYSTEM, chapter(), ROOT);
  assert.equal(html.match(/<script data-oldguy-timeline>/g).length, 1);
  assert.match(html, /in ▸ \{ kind \}/, 'the target shows what it was handed');
  const style = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
  assert.doesNotMatch(style, /#[0-9A-Fa-f]{3,8}\b(?![\w-])/, 'colours come from the brand variables (--og-*), never a hex of its own');
});

test('a walkthrough lane chapter needs code and an icon on every lane', async () => {
  const { systemScene } = await load();
  const c = chapter();
  c.items = c.items.filter((it) => it.type !== 'code');
  assert.throws(() => systemScene(SYSTEM, c, ROOT), /shows the code that makes its hops/);
  const bare = { lanes: SYSTEM.lanes.map((l, i) => (i === 1 ? { ...l, icon: undefined } : l)) };
  assert.throws(() => systemScene(bare, chapter(), ROOT), /lane api needs an icon/);
});

test('a walkthrough flowchart shows its code panel on the node that runs it', async () => {
  const { flowScene } = await loadFlow();
  const html = flowScene(FLOW, { ...flowChapter(), part: 'walkthrough', code: { at: 1, on: 'api', col: 0, row: 1, span: 2, file: 'lib/hyperframes.mts', from: 1, to: 2 } }, ROOT);
  assert.match(html, /runs on API gateway/);
});

test('refuses a chapter with no hop, or a hop with no payload', async () => {
  const { systemScene } = await load();
  assert.throws(() => systemScene(SYSTEM, { ...chapter(), hops: [] }, ROOT), /at least one hop/);
  const c = chapter();
  c.hops[0].payload = ' ';
  assert.throws(() => systemScene(SYSTEM, c, ROOT), /say what travels/);
});

test('refuses a chapter with no step, and a store with no fields', async () => {
  const { systemScene } = await load();
  const noStep = chapter();
  noStep.items = noStep.items.map((it) => (it.type === 'step' ? { ...it, type: 'note', text: it.label } : it));
  assert.throws(() => systemScene(SYSTEM, noStep, ROOT), /at least one step/);
  const c = chapter();
  c.items[2].fields = [];
  assert.throws(() => systemScene(SYSTEM, c, ROOT), /show its fields/);
});

test('refuses a lane that is a topic, not a running part', async () => {
  const { systemScene } = await load();
  const topics = { lanes: [{ id: 'exam', label: 'Exam', kind: 'topic' }, ...SYSTEM.lanes] };
  assert.throws(() => systemScene(topics, chapter(), ROOT), /runs or holds data/);
});

test('reads code from the repository and refuses a key that is not on those lines', async () => {
  const { systemScene } = await load();
  const c = chapter();
  c.items[3] = { ...c.items[3], key: 'no such text here' };
  assert.throws(() => systemScene(SYSTEM, c, ROOT), /is not in lib\/hyperframes\.mts/);
  c.items[3] = { ...c.items[3], key: undefined };
  assert.throws(() => systemScene(SYSTEM, c, undefined), /never typed/);
});

test('refuses text that would be clipped, and a lane that overflows', async () => {
  const { systemScene } = await load();
  const c = chapter();
  c.items[2].fields = [['queue_job_id', 'a-very-long-value-that-cannot-fit-in-a-narrow-card']];
  assert.throws(() => systemScene(SYSTEM, c, ROOT), /too long for its lane/);
  const full = chapter();
  for (let i = 0; i < 12; i += 1) full.items.push({ type: 'step', id: `s${i}`, lane: 'page', at: 2, label: 'One more step here' });
  assert.throws(() => systemScene(SYSTEM, full, ROOT), /overflows/);
});

test('a done item is on screen from the first frame, and widths move the lanes', async () => {
  const { systemScene } = await load();
  const c = chapter();
  c.items.push({ type: 'data', id: 'old', lane: 'db', done: true, name: 'matters', where: 'db', op: 'READ', fields: [['id', '7']] });
  c.widths = { api: 3 };
  const html = systemScene(SYSTEM, c, ROOT);
  assert.match(html, /tl\.set\("#cw-old", \{opacity: 0\.8\}, startS\)/);
  const left = (id) => Number(new RegExp(`id="cw-${id}"[^>]*left:(\\d+)px`).exec(html)[1]);
  assert.ok(left('jobs') > 1500, 'the database lane is pushed right by the wide API lane');
});

// ---- the flowchart, the icons and the five parts ----
const loadFlow = () => import(path.join(ROOT, 'templates', 'codewalk', 'examples', 'flow.mjs'));
const loadIcons = () => import(path.join(ROOT, 'templates', 'codewalk', 'examples', 'icons.mjs'));
const FLOW = { nodes: [
  { id: 'phone', label: 'Phone', kind: 'client', icon: 'generic/phone', col: 0, row: 0 },
  { id: 'api', label: 'API gateway', kind: 'service', icon: 'aws/api-gateway', col: 1, row: 0 },
  { id: 'redis', label: 'Redis', kind: 'cache', icon: 'brand/redis', col: 2, row: 0 },
] };
function flowChapter() {
  return {
    part: 'how', kicker: 'login · John', title: 'A session id', sentences: 3,
    nodes: { phone: 0, api: 0, redis: 1 },
    rows: [{ node: 'redis', at: 2, k: '7f3a9c', v: 'John' }],
    edges: [{ from: 'phone', to: 'api', at: 1, payload: 'session id' }, { from: 'api', to: 'redis', at: 2, payload: 'GET 7f3a9c' }],
  };
}

test('a flowchart builds with icons inline, a part marker, and payloads on the targets', async () => {
  const { flowScene } = await loadFlow();
  const html = flowScene(FLOW, flowChapter(), ROOT);
  assert.match(html, /data-og-part="how"/);
  assert.match(html, /in ▸ GET 7f3a9c/);
  assert.equal((html.match(/<svg width="44"/g) || []).length, 3, 'one icon per shown node');
  const style = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
  assert.doesNotMatch(style, /#[0-9A-Fa-f]{3,8}\b(?![\w-])/, 'colours come from the brand variables');
});

test('flowScene refuses no edge, no payload, an unknown icon, a shared cell, a long row, and code without a panel', async () => {
  const { flowScene } = await loadFlow();
  assert.throws(() => flowScene(FLOW, { ...flowChapter(), edges: [] }, ROOT), /at least one edge/);
  const c = flowChapter(); c.edges[0].payload = '';
  assert.throws(() => flowScene(FLOW, c, ROOT), /say what travels/);
  assert.throws(() => flowScene({ nodes: [{ ...FLOW.nodes[0], icon: 'brand/reddis' }, FLOW.nodes[1]] }, flowChapter(), ROOT), /no icon "brand\/reddis"; try .*brand\/redis/);
  assert.throws(() => flowScene({ nodes: [FLOW.nodes[0], { ...FLOW.nodes[1], col: 0 }] }, flowChapter(), ROOT), /already at col 0/);
  const long = flowChapter(); long.rows[0].v = 'a value far too long for a node in a three column grid';
  assert.throws(() => flowScene(FLOW, long, ROOT), /too long for its box/);
  assert.throws(() => flowScene(FLOW, { ...flowChapter(), part: 'walkthrough' }, ROOT), /give it a code panel/);
  const off = { ...flowChapter(), part: 'walkthrough', code: { at: 1, on: 'redis', col: 0, row: 1, file: 'lib/hyperframes.mts', from: 1, to: 2 } };
  assert.throws(() => flowScene(FLOW, { ...off, nodes: { phone: 0, api: 0 }, rows: [], edges: [flowChapter().edges[0]] }, ROOT), /`on` must be a shown node/);
  assert.throws(() => flowScene(FLOW, { ...flowChapter(), part: 'infra' }, ROOT), /part must be one of today, how, walkthrough, zoom, recap/);
});

test('every shipped icon is safe to inline in a scene, and SOURCES.md names each brand icon', async () => {
  const fs = require('node:fs');
  const { icon, iconNames } = await loadIcons();
  const names = iconNames();
  assert.ok(names.length >= 150);
  for (const g of ['brand', 'aws', 'gcp', 'azure', 'generic']) assert.ok(names.some((n) => n.startsWith(`${g}/`)), `a ${g} folder`);
  assert.ok(names.includes('aws/efs') && names.includes('gcp/cloud-run') && names.includes('azure/functions'));
  const ids = new Map();
  const sources = fs.readFileSync(path.join(ROOT, 'templates', 'codewalk', 'icons', 'SOURCES.md'), 'utf8');
  for (const n of names) {
    const svg = icon(n, 40);
    assert.doesNotMatch(svg, /<\s*\/?\s*(script|style|use|image|img|foreignobject|a)\b|\s(on[a-z]+|href|xlink:href|src|class)\s*=|<title>|<\?xml/i, n);
    assert.doesNotMatch(/^<svg[^>]*>/.exec(svg)[0], /\sid=/, `${n}: the root has no id, so one icon may be shown twice`);
    for (const [, id] of svg.matchAll(/\sid="([^"]+)"/g)) { assert.ok(!ids.has(id) || ids.get(id) === n, `${n} and ${ids.get(id)} share the id ${id}`); ids.set(id, n); }
    if (!n.startsWith('generic/')) assert.match(sources, new RegExp(`\\| ${n.replace('/', '\\/')} \\|`), `${n} has a source line`);
  }
});

test('the lesson check wants every part of the template, in order', async () => {
  const { checkLesson } = require('../lib/lesson.mts');
  const ch = (id, part) => ({ id, sentences: [{ text: 'So the todo moves.' }], scenes: [`<div data-og-part="${part}"><pre>x</pre></div>`] });
  const parts = ['today', 'how', 'flow'];
  const reasons = (chapters) => checkLesson({ example: 'todo', chapters, parts }).map((f) => f.reason).join(' | ');
  assert.doesNotMatch(reasons([ch('a', 'today'), ch('b', 'how'), ch('c', 'flow')]), /part/);
  assert.match(reasons([ch('a', 'how'), ch('b', 'today'), ch('c', 'flow')]), /part "today" comes after "how"/);
  assert.match(reasons([ch('a', 'today'), ch('c', 'flow')]), /no chapter tells how/);
  assert.match(reasons([ch('a', 'today'), { id: 'b', sentences: [{ text: 'So.' }], scenes: ['<div></div>'] }, ch('c', 'flow')]), /names no part/);
});

// ---- architecture mode: the system's map, then one zoomed chapter per service ----
function zoomChapter() {
  return {
    ...flowChapter(), part: 'zoom', inside: { map: FLOW, node: 'redis', col: 2, row: 1 },
    code: { at: 1, on: 'api', col: 0, row: 1, span: 2, file: 'lib/hyperframes.mts', from: 1, to: 2 },
  };
}

test('a zoom chapter keeps the overview map in its corner, the service it opens lit', async () => {
  const { flowScene } = await loadFlow();
  const html = flowScene(FLOW, zoomChapter(), ROOT);
  assert.match(html, /data-og-part="zoom"/);
  assert.match(html, /id="cw-map"[^>]*><div class="cw-map-head"[^>]*>inside Redis</);
  assert.equal((html.match(/class="cw-map-box/g) || []).length, 3, 'every service of the map');
  assert.equal((html.match(/class="cw-map-box here"/g) || []).length, 1, 'one lit');
  assert.match(html, /tl\.from\("#cw-map"/);
});

test('a zoom chapter needs the map, a node of it, and code; inside is for zoom only', async () => {
  const { flowScene } = await loadFlow();
  assert.throws(() => flowScene(FLOW, { ...zoomChapter(), inside: undefined }, ROOT), /pass `inside: \{ map/);
  assert.throws(() => flowScene(FLOW, { ...zoomChapter(), code: undefined }, ROOT), /zoom chapter shows the code or config/);
  assert.throws(() => flowScene(FLOW, { ...zoomChapter(), inside: { map: FLOW, node: 'kafka' } }, ROOT), /kafka is not a node of the overview map/);
  assert.throws(() => flowScene(FLOW, { ...flowChapter(), inside: { map: FLOW, node: 'redis' } }, ROOT), /for zoom chapters only/);
});

test('"mode: architecture" in script.md switches the parts and asks fewer chapters for the example', (t) => {
  const fs = require('node:fs');
  const os = require('node:os');
  const { checkLessonFolder } = require('../lib/lesson.mts');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oldguy-arch-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'specs')); fs.mkdirSync(path.join(dir, 'scenes'));
  fs.writeFileSync(path.join(dir, 'video.json'), '{"template":"codewalk","shape":"16:9"}');
  const parts = ['today', 'how', 'zoom', 'zoom', 'zoom', 'recap'];
  const ids = parts.map((p, i) => `${p}-${i}`);
  fs.writeFileSync(path.join(dir, 'order.json'), JSON.stringify({ chapters: ids }));
  ids.forEach((id, i) => {
    const says = i < 2 ? 'So the upload goes in.' : 'So this part works.';
    fs.writeFileSync(path.join(dir, 'scenes', `${id}.html`), `<div data-og-part="${parts[i]}"><div>${i < 2 ? 'upload' : 'part'}</div><pre>x</pre></div>`);
    fs.writeFileSync(path.join(dir, 'specs', `${id}.json`), JSON.stringify({ sentences: [{ text: says }, { text: 'It ends here.' }], scene: [{ piece: 'design', params: { file: `scenes/${id}.html` }, beat: 0 }] }));
  });
  const reasons = () => checkLessonFolder(dir).map((f) => f.reason).join(' | ');
  fs.writeFileSync(path.join(dir, 'script.md'), 'example: upload\n');
  assert.match(reasons(), /no breaks\.json/, 'without the mode, a feature video lists its breaks');
  assert.match(reasons(), /not named in full/, 'and the example must be in 70%');
  fs.writeFileSync(path.join(dir, 'script.md'), 'example: upload\nmode: architecture\n');
  assert.equal(reasons(), '');
  fs.writeFileSync(path.join(dir, 'script.md'), 'example: upload\nmode: tour\n');
  assert.match(reasons(), /asks for mode "tour"; this template has architecture/);
});

test('the overview map takes a free cell, and no arrow runs behind it', async () => {
  const { flowScene } = await loadFlow();
  assert.throws(() => flowScene(FLOW, { ...zoomChapter(), inside: { map: FLOW, node: 'redis' } }, ROOT), /give the map a free cell/);
  assert.throws(() => flowScene(FLOW, { ...zoomChapter(), inside: { map: FLOW, node: 'redis', col: 1, row: 0 } }, ROOT), /inside: col 1, row 0 has a node/);
  const c = zoomChapter(); c.inside = { map: FLOW, node: 'redis', col: 1, row: 1 };
  assert.throws(() => flowScene(FLOW, c, ROOT), /code: col 1, row 1 has a node/);
});

// ---- the break list and the mute check: a deep dive shows how each failure ends, and a viewer can tell without sound ----
function breaksFolder(t, breaks) {
  const fs = require('node:fs');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'oldguy-breaks-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (breaks) fs.writeFileSync(path.join(dir, 'breaks.json'), JSON.stringify(breaks));
  return dir;
}
const none = { repeat: 'x', empty: 'x', refused: 'x', outside: 'x', crash: 'x' };
const late = { id: 'too-late', kind: 'limit', q: 'What if it is late?', ends: 'marked failed', kept: 'the row', file: 'a.py', line: 3, chapter: 'send' };
const shown = [{ id: 'send', scenes: ['<div data-og-break="too-late">marked failed</div>'] }];

test('breaks.json covers every kind, is complete, and each break is drawn in its chapter', async (t) => {
  const { checkBreaks } = await import('../lib/breaks.mts');
  const why = (b, chapters = shown) => checkBreaks(breaksFolder(t, b), chapters).map((f) => f.reason).join(' | ');
  assert.equal(why({ breaks: [late], none }), '');
  assert.match(why(null), /no breaks\.json/);
  assert.match(why({ breaks: [late], none: { ...none, crash: ' ' } }), /no "crash" break/);
  assert.match(why({ breaks: [{ ...late, kept: '' }], none }), /needs kept/);
  assert.match(why({ breaks: [late], none }, [{ id: 'send', scenes: ['<div>sent</div>'] }]), /does not show how it ends/);
  assert.match(why({ breaks: [{ ...late, chapter: 'gone' }], none }), /not in the video/);
});

test('a chapter waits for the mute check of its own breaks only', async (t) => {
  const { muteReason } = await import('../lib/breaks.mts');
  const dir = breaksFolder(t, { breaks: [late], none });
  assert.match(muteReason(dir, 'send'), /too-late not yet answered/);
  assert.equal(muteReason(dir, 'open'), null);
  require('node:fs').writeFileSync(path.join(dir, 'mute.json'), '{"too-late": true}');
  assert.equal(muteReason(dir, 'send'), null);
  assert.equal(muteReason(breaksFolder(t, null), 'send'), null, 'architecture mode has no list');
});

// ---- the code editor: a dry run is exact, readable and never typed ----
const loadEditor = () => import(path.join(ROOT, 'templates', 'codewalk', 'examples', 'editor.mjs'));
const dry = () => ({ file: 'lib/hyperframes.mts', show: [[1, 2], [4, 5]], run: 'the first try', vars: ['tries'], steps: [
  { at: 0, lines: [1, 1], note: 'Look at it.', set: { tries: ['1', 'one so far'] } },
  { at: 1, lines: [4, 4], note: 'Try again.', set: { tries: '2' } },
] });

test('the editor shows real lines, lights each step and swaps the values', async () => {
  const { codeEditor } = await loadEditor();
  const ed = codeEditor(ROOT, dry());
  assert.match(ed.html, /^<pre id="ed" data-og-dry="2">/);
  assert.match(ed.html, /one so far/);
  assert.match(ed.js, /tl\.to\("#ed-b1, #ed-n1, #ed-arrow", \{opacity: 1/);
  assert.match(ed.js, /tl\.to\("#ed-v0-0", \{opacity: 0/, 'the old value goes when the new one comes');
  assert.doesNotMatch(ed.css, /#[0-9A-Fa-f]{6}\b/, 'colours come from the stage');
});

test('the editor refuses a line that is not shown, a value nobody watches, an unnamed second run and too much code', async () => {
  const { codeEditor } = await loadEditor();
  const bad = (change) => { const d = dry(); change(d); return () => codeEditor(ROOT, d); };
  assert.throws(bad((d) => { d.steps[1].lines = [3, 3]; }), /not on screen/);
  assert.throws(bad((d) => { d.steps[1].set = { other: '1' }; }), /not in `vars`/);
  assert.throws(bad((d) => { d.steps[1].reset = true; }), /name it with `run`/);
  assert.throws(bad((d) => { d.file = 'lib/render-chapters.mts'; d.show = [[1, 40]]; }), /show fewer lines/);
  assert.throws(() => codeEditor(undefined, dry()), /never typed/);
});

test('a skipped line that fills its row leaves room for the tag, and a top-level constant does not indent the rest', async () => {
  const { codeEditor } = await loadEditor();
  const fs = require('node:fs');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'og-ed-'));
  const long = `return ${'a'.repeat(39)}`; // 46 characters: it fits, with no room for the tag
  fs.writeFileSync(path.join(dir, 'a.py'), `LIMIT = 4\n\ndef f():\n    if late:\n        ${long}\n    go()\n`);
  const make = (show) => codeEditor(dir, { file: 'a.py', show, run: 'on time', steps: [
    { at: 0, lines: [4, 4], note: 'Late? No.', skip: [[5, 5]] }, { at: 1, lines: [6, 6], note: 'Go.' }] });
  const row = (ed, n) => ed.html.split(`id="ed-l${n}"`)[1].split('</b>')[1].split('</span></span>')[0].replace(/<[^>]*>/g, '');
  const ed = make([[1, 1], [4, 6]]);
  assert.match(ed.html, /not run/);
  assert.equal(row(ed, 4), 'if late:');
  assert.equal(row(ed, 6), 'go()');
  assert.equal(row(make([[3, 6]]), 6), '    go()', 'a body stays indented under its own def');
});

test('the lesson check counts drawn words and dry runs when the template asks', () => {
  const { checkLesson } = require('../lib/lesson.mts');
  const ch = (html) => [{ id: 'a', sentences: [{ text: 'So the todo moves.' }], scenes: [html] }];
  const reasons = (html, limits) => checkLesson({ example: 'todo', chapters: ch(html), limits }).map((f) => f.reason).join(' | ');
  const wordy = `<pre data-og-dry="2">x</pre><b>todo</b>${'<b>one two three</b>'.repeat(10)}`;
  assert.match(reasons(wordy, { scene_words: 20 }), /31 words drawn/);
  assert.doesNotMatch(reasons(wordy, { scene_words: 40, dry_run: true }), /drawn|by hand/);
  assert.match(reasons('<pre>x</pre><b>todo</b>', { dry_run: true }), /run by hand in 0 of 1/);
});

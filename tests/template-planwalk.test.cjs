'use strict';
// The planwalk template: the plan preview shows the plan's own text as written, follows the sentences line by line, and
// refuses a claim it cannot point at.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'templates', 'planwalk', 'examples');
const pane = () => import(path.join(DIR, 'plan-pane.mjs'));
const chapter = () => import(path.join(__dirname, '..', 'lib', 'chapter.mts'));
const tmp = (text) => { const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pane-')); fs.writeFileSync(path.join(root, 'plan.md'), text); return root; };
const source = (line, quote) => ({ id: `s${line}`, file: 'plan.md', lines: [line, line], quote });
const claim = (line) => ({ text: 'It says so.', kind: 'claim', source_ids: [`s${line}`] });

test('plan text that looks like markup still makes a chapter', async () => {
  const { planPane } = await pane();
  const { scaffoldChapter } = await chapter();
  const hostile = 'Set data = x. JavaScript: run it. <img src=x onerror=1>';
  const root = tmp(`## One\n${hostile}\n`);
  const sources = [source(2, hostile)];
  const p = planPane(root, { file: 'plan.md', sources, sentences: [claim(2)] });
  const html = `<style>${p.css}</style><div data-og-part="step">${p.html}</div><script data-oldguy-timeline>${p.js}</script>`;
  scaffoldChapter({ root, id: 'a', title: 'A', sources, sentences: [claim(2)], scene: [{ piece: 'design', params: { html }, beat: 0 }] });
  assert.doesNotMatch(p.html, /<img/);
  assert.doesNotMatch(p.css, /#[0-9A-Fa-f]{6}\b/, 'colours come from --pw-*');
});

test('a very long line wraps in the pane and scrolls to the quoted words', async () => {
  const { planPane, rowsOf, widthOf, PANE } = await pane();
  const long = `${'word '.repeat(240)}the quoted end. https://example.com/${'a'.repeat(200)}`;
  const rows = rowsOf(long, PANE.rowW);
  assert.ok(rows.every((r) => widthOf(r) <= PANE.rowW));
  assert.equal(rows.join('').replace(/\s/g, ''), long.replace(/\s/g, ''));
  const p = planPane(tmp(long), { file: 'plan.md', sources: [source(1, 'the quoted end.')], sentences: [claim(1)] });
  assert.ok(p.steps[0].scrollY > PANE.viewH / 2);
});

test('CRLF plans match, a basics sentence lights nothing, and framing adds no step', async () => {
  const { planPane } = await pane();
  const root = tmp('Sell boxes.\r\nDeliver them.\r\n');
  const p = planPane(root, {
    file: 'plan.md', sources: [source(2, 'Deliver them.')],
    sentences: [{ text: 'Hello.', kind: 'framing', source_ids: [] }, { text: 'A box is a crate.', kind: 'basics', source_ids: [] }, claim(2)],
  });
  assert.deepEqual(p.steps.map((s) => [s.sentence, s.lines]), [[1, null], [2, [2, 2]]]);
  assert.match(p.html, /background, not from the plan/);
});

test('refuses a claim that cites another file or a quote that is not there', async () => {
  const { planPane } = await pane();
  const root = tmp('Sell boxes.');
  const run = (s) => () => planPane(root, { file: 'plan.md', sources: [s], sentences: [claim(1)] });
  assert.throws(run({ ...source(1, 'Sell boxes.'), file: 'other.md' }), /sentence 0 .*cites other\.md/);
  assert.throws(run(source(1, 'Buy boxes.')), /sentence 0 .*not on line/);
});

test('a long code block shows four lines and the cited one', async () => {
  const { planPane } = await pane();
  const code = Array.from({ length: 40 }, (_, i) => `call_${i}()`);
  const root = tmp(['## A', '```', ...code, '```'].join('\n'));
  const p = planPane(root, { file: 'plan.md', sources: [source(23, 'call_20()')], sentences: [claim(23)] });
  assert.match(p.html, /call_20\(\)/);
  assert.match(p.html, /more lines/);
  assert.doesNotMatch(p.html, /call_10\(\)/);
});

test('the planwalk template loads with its parts and limits', () => {
  const { loadTemplate } = require('../lib/template.mts');
  const t = loadTemplate('planwalk');
  assert.deepEqual(t.parts, ['problem', 'basics', 'map', 'step', 'done']);
  assert.equal(t.basics, true);
  assert.deepEqual(t.lesson, { label_words: 12, scene_words: 60, sentences: 14, code_share: 0, dry_run: false });
  assert.deepEqual(t.shapes, ['16:9']);
});

test('the stage defines every colour the builders use', () => {
  const read = (f) => fs.readFileSync(path.join(DIR, '..', f), 'utf8');
  const stage = read('stage.html');
  const used = new Set([...(read('examples/plan-pane.mjs') + read('examples/trail.mjs')).matchAll(/var\((--pw-[a-z]+)\)/g)].map((m) => m[1]));
  for (const name of used) assert.match(stage, new RegExp(`${name}:`), name);
});

test('the trail draws two to seven stops', async () => {
  const { trail } = await import(path.join(DIR, 'trail.mjs'));
  const names = ['Find a farm', 'Take 20 orders', 'Pack 20 boxes', 'Deliver Saturday', 'Grow to 60'];
  const t = trail({ stops: names, done: 2, current: 2 });
  assert.equal((t.html.match(/class="pw-stop /g) ?? []).length, 5);
  assert.equal((t.html.match(/pw-stop done/g) ?? []).length, 2);
  assert.doesNotMatch(t.css, /#[0-9A-Fa-f]{6}\b/);
  assert.throws(() => trail({ stops: Array(8).fill('A'), done: 0, current: null }), /2 to 7 stops/);
  assert.throws(() => trail({ stops: ['A', 'a name far too long to fit under one stop'], done: 0, current: null }), /24 characters/);
});

test('the sample video passes the lesson check', (t) => {
  const { execFileSync } = require('node:child_process');
  const { checkLessonFolder } = require('../lib/lesson.mts');
  const root = path.join(__dirname, '..');
  fs.mkdirSync(path.join(root, '.oldguy'), { recursive: true });
  // two levels below the repo, where the plan check looks for the project root
  const dir = fs.mkdtempSync(path.join(root, '.oldguy', 't-planwalk-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  execFileSync('node', [path.join(DIR, 'sample-make.mjs'), path.relative(root, dir)], { cwd: root });
  assert.deepEqual(checkLessonFolder(dir), []);
});

// The words the pane shows: tags gone, entities back to characters.
const shown = (html) => html.replace(/<[^>]*>/g, '').replace(/&#61;/g, '=').replace(/&#58;/g, ':').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('the page shows the plan as written: stars, brackets and code spans stay', async () => {
  const { planPane } = await pane();
  const lines = ['Allow 2**10 files.', 'Match lib/**/*.mts here.', 'Call foo[0](x) twice.', 'The `player/dist/**` assets ship.', 'A **bold** word, a [link](u.md) and ![a picture](i.png).'];
  const p = planPane(tmp(lines.join('\n')), { file: 'plan.md', sources: [source(1, lines[0])], sentences: [claim(1)] });
  const text = shown(p.html);
  for (const kept of ['2**10 files', 'lib/**/*.mts', 'foo[0](x)', 'player/dist/** assets', 'A bold word, a link and a picture.']) assert.ok(text.includes(kept), kept);
});

test('a long plan still makes a chapter: lines far from the cited ones are cut', async () => {
  const { planPane } = await pane();
  const { scaffoldChapter } = await chapter();
  const lines = Array.from({ length: 700 }, (_, i) => `Line number ${i + 1} says something long enough to take a whole row of the page.`);
  const root = tmp(lines.join('\n'));
  // a claim on the whole plan, quoting a line far from its start
  const sources = [{ id: 's400', file: 'plan.md', lines: [1, 700], quote: lines[399] }];
  const p = planPane(root, { file: 'plan.md', sources, sentences: [claim(400)] });
  assert.match(shown(p.html), /Line number 400 says/);
  assert.match(p.html, /more lines/);
  assert.doesNotMatch(shown(p.html), /Line number 200 says/);
  const html = `<style>${p.css}</style>${p.html}<script data-oldguy-timeline>${p.js}</script>`;
  scaffoldChapter({ root, id: 'a', title: 'A', sources, sentences: [claim(400)], scene: [{ piece: 'design', params: { html }, beat: 0 }] });
});

test('a few lines are never folded away: only a long run is cut', async () => {
  const { planPane } = await pane();
  const lines = Array.from({ length: 60 }, (_, i) => `Row ${i + 1}.`);
  const root = tmp(lines.join('\n'));
  // claims far enough apart to leave a gap of three lines, and one of many
  const p = planPane(root, { file: 'plan.md', sources: [source(5, 'Row 5.'), source(29, 'Row 29.')], sentences: [claim(5), claim(29)] });
  const text = shown(p.html);
  for (const kept of ['Row 16.', 'Row 17.', 'Row 18.']) assert.ok(text.includes(kept), kept);
  assert.doesNotMatch(text, /Row 50\./);
  assert.match(p.html, /more lines/);
});

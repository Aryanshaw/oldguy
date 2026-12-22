'use strict';
// A plan video walks the whole plan: it cites the plan only, goes through the steps in the plan's order, and shows or
// names as skipped every `##` section.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const load = () => import(path.join(__dirname, '..', 'lib', 'plan-walk.mts'));
const PLAN = ['# Boxes', '', '## Find a farm', 'Ask two farms.', '', '## Pack', '```', '## not a section', '```', 'Pack 20 boxes.'].join('\n');

// A project with a plan and one spec per chapter; each chapter is [id, part, cited line, cited file].
function video(chapters, script = 'plan: plan.md\n', plan = PLAN) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planwalk-'));
  const dir = path.join(root, '.oldguy', 'v');
  fs.mkdirSync(path.join(dir, 'specs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'plan.md'), plan);
  fs.writeFileSync(path.join(root, 'other.md'), plan);
  fs.writeFileSync(path.join(dir, 'script.md'), script);
  const list = chapters.map(([id, part, line, file = 'plan.md']) => {
    const spec = { sources: [{ id: 's', file, lines: [line, line], quote: 'x' }], sentences: [{ text: 'A.', kind: 'claim', source_ids: ['s'] }] };
    fs.writeFileSync(path.join(dir, 'specs', `${id}.json`), JSON.stringify(spec));
    return { id, scenes: [`<i data-og-part="${part}"></i>`] };
  });
  return [dir, list];
}
const reasons = async (...args) => (await load()).checkPlanWalk(...video(...args)).map((f) => f.reason).join('\n');

test('a video that walks every section in order passes', async () => {
  assert.equal(await reasons([['a', 'step', 4], ['b', 'step', 10]]), '');
});

test('a section nobody cites is named, unless skipped', async () => {
  assert.match(await reasons([['a', 'step', 4]]), /"Pack" is never shown/);
  assert.equal(await reasons([['a', 'step', 4]], 'plan: plan.md\nskip: Pack\n'), '');
});

test('the map chapter does not count as showing a section', async () => {
  assert.match(await reasons([['m', 'map', 3], ['b', 'step', 10]]), /"Find a farm" is never shown/);
});

test('steps out of order, another file, and no plan line are named', async () => {
  assert.match(await reasons([['b', 'step', 10], ['a', 'step', 4]]), /walk the plan in order/);
  assert.match(await reasons([['a', 'step', 4, 'other.md'], ['b', 'step', 10]]), /cites other\.md/);
  assert.match(await reasons([['a', 'step', 4]], 'example: one box\n'), /names no plan file/);
});

test('a plan file outside the project is refused', async () => {
  assert.match(await reasons([['a', 'step', 4]], 'plan: ../../../etc/hosts\n'), /names no plan file/);
});

test('a plan with no headings has nothing to miss', async () => {
  assert.equal(await reasons([['a', 'step', 1]], 'plan: plan.md\n', 'Sell boxes.\nDeliver them.'), '');
});

test('subsections count, and so does the text under a later # heading', async () => {
  const plan = ['# Title', 'About.', '## A', 'a.', '# Phase B', '', '### Task B1', 'do one.', '### Task B2', 'do two.'].join('\n');
  const said = await reasons([['a', 'step', 4]], 'plan: plan.md\n', plan);
  assert.match(said, /"Task B1" is never shown/);
  assert.match(said, /"Task B2" is never shown/);
  assert.doesNotMatch(said, /"Phase B"|"Title"/, 'a heading with no text of its own, and the title, are not sections');
});

test('a range that runs across sections shows only the one it starts in', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planwalk-'));
  const dir = path.join(root, '.oldguy', 'v');
  fs.mkdirSync(path.join(dir, 'specs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'plan.md'), '## One\na.\n## Two\nb.\n');
  fs.writeFileSync(path.join(dir, 'script.md'), 'plan: plan.md\n');
  fs.writeFileSync(path.join(dir, 'specs', 'r.json'), JSON.stringify({ sources: [{ id: 's', file: 'plan.md', lines: [1, 4], quote: 'a.' }], sentences: [{ text: 'All.', kind: 'claim', source_ids: ['s'] }] }));
  const found = (await load()).checkPlanWalk(dir, [{ id: 'r', scenes: ['<i data-og-part="done"></i>'] }]).map((f) => f.reason).join('\n');
  assert.match(found, /"Two" is never shown/);
});

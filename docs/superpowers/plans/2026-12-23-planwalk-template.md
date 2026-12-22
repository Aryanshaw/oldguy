# Plan Walkthrough Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `planwalk` video template that teaches a written plan from the basics, with the plan's own text on the right, lit line by line as the voice speaks.

**Architecture:** A new folder `templates/planwalk/` holds the look and two scene builders (the plan preview and the trail). Three small shared changes let it work: a `basics` sentence kind, two lesson-check settings, and a check that the video walks the whole plan. The preview takes its highlights from the chapter's own `sources`.

**Tech Stack:** Node 22.18+, TypeScript run by Node's type stripping (`lib/`), plain `.mjs` builders (`templates/`), `node:test`, hyperframes 0.8.112 for rendering.

**Spec:** `docs/superpowers/specs/2026-12-23-planwalk-template-design.md`

## Global Constraints

- Work on branch `feat/planwalk-template`, made from `master` before the first commit.
- `npm test` passes after every task (it runs `tsc` first), with one exception: `tests/templates-shipped.test.cjs` fails from Task 4 until Task 7 Step 8, because a template folder must load and ship `sample.mp4` and `sample.jpg`. Until then every other test passes.
- No new dependencies and no new downloads. Fonts are Montserrat and JetBrains Mono.
- No `any`, no `@ts-ignore`, no top-level `await` in `lib/`, `cli/`, `server/`. Relative imports name their extension. Every function has a one-line comment above it.
- Skill files: `skills/oldguy/SKILL.md` stays at 200 lines or fewer (it has 199 today, so edit lines in place). Each reference stays at 120 or fewer. The words cost, price, pricing, token, billing, dollar and background never appear in skill text (the one line about `oldguy serve --detach` already there is the exception).
- A scene timeline may only call `tl.set`, `tl.to`, `tl.from` and `tl.fromTo`. It cannot measure the page, so all layout is worked out by the builder.
- A scene is at most 100 KB.
- Shape 16:9 only. Colours in builders are `var(--pw-*)`, never hex.
- Lesson limits: `label_words` 12, `scene_words` 60, `sentences` 14, `code_share` 0, `dry_run` false. Pace: speed 0.9, line gap 700 ms, 24 words a line, 30 to 90 seconds a chapter.

## Review Focus

- **Plan text that looks like markup** (`data = x`, `JavaScript: run`, `<img src=x onerror=1>`): the chapter still scaffolds and shows the text as written. Test in Task 4.
- **A 1,249-character line or a long URL:** it wraps inside the pane, and the page scrolls to the quoted words, not the line's start. Test in Task 4.
- **`##` inside a fenced code block:** it is not counted as a plan section. Test in Task 3.
- **A plan with no `##` headings** (pasted plain text): the coverage check passes and the preview still works. Tests in Tasks 3 and 4.
- **A plan saved with CRLF line endings:** line numbers and quotes still match. Test in Task 4.

---

### Task 1: The `basics` sentence kind

**Files:**
- Modify: `lib/template.mts` (`Template` type, `validateTemplate`), `lib/audit.mts` (`checkSentence`, `audit`), `lib/chapter.mts:16`, `lib/word-times.mts` (`TimedLine`), `cli/scaffold.mts` (help text), `skills/oldguy/references/verify.md`
- Test: `tests/audit.test.cjs`, `tests/template.test.cjs`

**Interfaces:**
- Produces: `Template.basics?: boolean`; sentence kind `'claim' | 'framing' | 'basics'`; `checkSentence(sentence, knownIds, basics: boolean)`.

- [ ] **Step 1: Make the branch**

```bash
git switch -c feat/planwalk-template
```

- [ ] **Step 2: Write the failing tests** in `tests/audit.test.cjs`

```js
test('a basics sentence passes only in a template that takes them, and cites nothing', async () => {
  const { audit } = await import(path.join(__dirname, '..', 'lib', 'audit.mts'));
  const { loadTemplate } = await import(path.join(__dirname, '..', 'lib', 'template.mts'));
  const run = (sentence, template) => audit({ root: __dirname, sources: [], sentences: [sentence], template }).failures;
  const basics = { text: 'A deposit is money paid before you get the thing.', kind: 'basics', source_ids: [] };
  const takes = { ...loadTemplate('explainer'), basics: true };
  assert.deepEqual(run(basics, takes), []);
  assert.match(run(basics, loadTemplate('explainer'))[0].reason, /takes no "basics" sentences/);
  assert.match(run(basics, undefined)[0].reason, /takes no "basics" sentences/);
  assert.match(run({ ...basics, source_ids: ['s1'] }, takes)[0].reason, /cites nothing/);
});
```

and in `tests/template.test.cjs`, beside the other validation cases: `basics: 'yes'` gives an error matching `/basics must be true or false/`.

- [ ] **Step 3: Run them and see them fail**

Run: `node --test tests/audit.test.cjs tests/template.test.cjs`
Expected: FAIL, the first reason reads `claim has no source ids`.

- [ ] **Step 4: Implement**

In `checkSentence`, handle `kind === 'basics'` before the claim rule: refuse when `!basics`, refuse a non-empty `source_ids`, otherwise return no reasons. `audit` passes `template?.basics === true`. Add `'basics'` to both types. In the scaffold help write `"kind": "claim" | "framing" | "basics" (only in a template with basics)`. In `verify.md` section 3 add one bullet: `basics` is general context the source never states, only in templates that allow it, with no sources.

- [ ] **Step 5: Run `npm test`.** Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib cli skills/oldguy/references/verify.md tests
git commit -m "feat: add the basics sentence kind for templates that teach background"
```

---

### Task 2: Lesson settings for a video about a document

**Files:**
- Modify: `lib/template.mts` (`LessonLimits`, validation), `lib/lesson.mts` (`LessonChapter`, `readChapter`, `sceneTexts`, `checkLesson`, `checkLessonFolder`)
- Test: `tests/lesson.test.cjs`, `tests/template.test.cjs`

**Interfaces:**
- Consumes: `Template.basics` (Task 1).
- Produces: `LessonLimits.code_share?: number` (0 to 1); `LessonChapter.sentences: { text: string; kind?: string }[]`; `LessonInput.basics?: boolean`; text inside `<og-doc>…</og-doc>` is ignored by `sceneTexts`.

- [ ] **Step 1: Write the failing tests** in `tests/lesson.test.cjs`

```js
test('words inside og-doc are not counted as words on screen', async () => {
  const { sceneTexts } = await load();
  assert.deepEqual(sceneTexts('<div>Step 3</div><og-doc id="p"><span>Needs the 20 paid orders from step 2.</span></og-doc>'), ['Step 3']);
});

test('code_share 0 passes a video with no code', async () => {
  const { checkLesson } = await load();
  const chapters = [{ id: 'a', sentences: [{ text: 'So one box goes out.' }], scenes: ['<b>one box</b>'] }];
  const codeFinding = (limits) => checkLesson({ example: 'one box', chapters, limits }).filter((f) => /real code/.test(f.reason));
  assert.equal(codeFinding({}).length, 1);
  assert.equal(codeFinding({ code_share: 0 }).length, 0);
});

test('a basics sentence sits in the basics part, or once in a step', async () => {
  const { checkLesson } = await load();
  const b = { text: 'A deposit is money paid first.', kind: 'basics' };
  const ch = (part, n) => ({ id: 'c1', sentences: Array(n).fill(b), scenes: [`<i data-og-part="${part}"></i>`] });
  const bad = (chapter) => checkLesson({ example: 'one box', chapters: [chapter], basics: true }).filter((f) => /basics/.test(f.reason));
  assert.equal(bad(ch('basics', 3)).length, 0);
  assert.equal(bad(ch('step', 1)).length, 0);
  assert.equal(bad(ch('step', 2)).length, 1);
  assert.equal(bad(ch('map', 1)).length, 1);
});
```

`load()` imports `lib/lesson.mts`; reuse the file's own loader if it has one. In `tests/template.test.cjs`: `lesson: { code_share: 2 }` gives an error matching `/code_share \(0 to 1\)/`.

- [ ] **Step 2: Run** `node --test tests/lesson.test.cjs tests/template.test.cjs`. Expected: FAIL.

- [ ] **Step 3: Implement**

Add `og-doc` to the tag list in `sceneTexts`. `checkLesson` uses `limits.code_share ?? CODE_SHARE` for the code rule only; the dry-run rule keeps `CODE_SHARE`. Add `checkBasics(chapters, basics)` with these rules; a chapter's part is read the way `checkParts` reads it. `readChapter` keeps each sentence's `kind`; `checkLessonFolder` passes `basics: template?.basics`.

- [ ] **Step 4: Run `npm test`.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib tests
git commit -m "feat: lesson settings for videos about a document"
```

---

### Task 3: Check that the video walks the whole plan

**Files:**
- Create: `lib/plan-walk.mts`
- Modify: `lib/lesson.mts` (`checkLessonFolder`)
- Test: `tests/plan-walk.test.cjs`

**Interfaces:**
- Consumes: `Template.basics` as the switch; chapter specs at `<slugDir>/specs/<id>.json`; `script.md` lines `plan: <path from the project root>` and `skip: <heading text>`.
- Produces: `checkPlanWalk(slugDir: string, chapters: { id: string; scenes: string[] }[]): { id: string; reason: string }[]`. The project root is `path.resolve(slugDir, '..', '..')`.

Rules:

| Rule | Finding reason |
|---|---|
| `script.md` has a `plan:` line that names a readable file inside the root | `script.md names no plan file: add "plan: <path>"` |
| Every `claim` source `file` is that plan | `sentence N cites <file>; a claim here cites the plan` |
| Across `step` chapters, the first cited line never goes back | `cites line N after <chapter> cited line M; walk the plan in order` |
| Every `##` section (outside code fences) has a cited line from a chapter other than `map`, or a `skip:` line | `plan section "<heading>" is never shown: cite it or add "skip: <heading>"` |

- [ ] **Step 1: Write the failing tests**

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const load = () => import(path.join(__dirname, '..', 'lib', 'plan-walk.mts'));
const PLAN = ['# Boxes', '', '## Find a farm', 'Ask two farms.', '', '## Pack', '```', '## not a section', '```', 'Pack 20 boxes.'].join('\n');

// A project with a plan and one spec per chapter; each chapter is [id, part, cited line].
function video(chapters, script = 'plan: plan.md\n', plan = PLAN) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planwalk-'));
  const dir = path.join(root, '.oldguy', 'v');
  fs.mkdirSync(path.join(dir, 'specs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'plan.md'), plan);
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
test('a plan with no headings has nothing to miss', async () => {
  assert.equal(await reasons([['a', 'step', 1]], 'plan: plan.md\n', 'Sell boxes.\nDeliver them.'), '');
});
```

- [ ] **Step 2: Run** `node --test tests/plan-walk.test.cjs`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement** `checkPlanWalk`, following the shape of `lib/breaks.mts`. Refuse a plan path that leaves the root by reusing `escapesRoot` from `lib/audit.mts`. In `checkLessonFolder` add its findings when `template?.basics`.

- [ ] **Step 4: Run `npm test`.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/plan-walk.mts lib/lesson.mts tests/plan-walk.test.cjs
git commit -m "feat: check that a plan video walks the whole plan in order"
```

---

### Task 4: The plan preview builder

**Files:**
- Create: `templates/planwalk/examples/plan-pane.mjs`
- Test: `tests/template-planwalk.test.cjs`

**Interfaces:**
- Produces:
  - `planPane(root: string, { file, sentences, sources, progress? }) -> { css, html, js, steps }`. `progress` is `{ at, of }`. `steps` has one entry per `claim` or `basics` sentence: `{ sentence, kind, lines: [from, to] | null, scrollY }`.
  - `rowsOf(text: string, maxPx: number) -> string[]` and `widthOf(text: string) -> number` (pixels at 28px Montserrat).
  - Constants exported as `PANE = { x: 1170, y: 36, w: 714, h: 1008, rowW: 580, viewH: 896 }`.

Behaviour:

- `html` is one `<og-doc id="plan">` element holding the file name, the progress bar, the rows with their file line numbers, and the hidden note "background, not from the plan".
- Text is escaped for `& < > " = :`, so no plan text can trip the scene checks.
- Markdown: headings, list items and paragraphs are styled; `**`, backticks and link targets are removed for display. Tables show as their own text. A fenced block shows its first four lines and any cited line, with `… N more lines` for each gap.
- Only the heading sections that hold cited lines, plus one on each side, are put on the page.
- Per sentence at `beat(n) + 0.2`: a `claim` lights its source lines, marks the rows holding the quote, dims the other sections with `--pw-faint` (a colour change, not opacity), and scrolls so the first quoted row is a third down (clamped to the page). A `basics` sentence clears the highlight and shows the note. A `framing` sentence changes nothing.
- Throws, naming the sentence, when a claim's source `file` is not the plan or its quote is not on its lines.
- Width is estimated per character class (narrow, normal, wide, capital) and errs wide; a word wider than a row is split.

- [ ] **Step 1: Write the failing tests**

```js
'use strict';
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
```

- [ ] **Step 2: Run** `node --test tests/template-planwalk.test.cjs`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement** `plan-pane.mjs`. Follow `templates/codewalk/examples/editor.mjs` for how rows get positions and how the timeline lines are written. The pane is layout only: it never reads the clock or the DOM.

- [ ] **Step 4: Run the test again.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add templates/planwalk/examples/plan-pane.mjs tests/template-planwalk.test.cjs
git commit -m "feat: plan preview that follows the voice line by line"
```

---

### Task 5: The template folder

**Files:**
- Create: `templates/planwalk/template.json`, `templates/planwalk/stage.html`, `templates/planwalk/template.md`, `templates/planwalk/examples/trail.mjs`
- Test: `tests/template-planwalk.test.cjs`

**Interfaces:**
- Consumes: `basics`, `code_share` (Tasks 1 and 2).
- Produces: template id `planwalk`; `trail({ stops: string[], done: number, current: number | null }) -> { css, html, js }`; CSS variables `--pw-ground #10362B`, `--pw-ink #FBF4E2`, `--pw-mint #7FD8A6`, `--pw-coral #FF6B4A`, `--pw-later #8FB3A5`, `--pw-paper #FBF4E2`, `--pw-text #14241D`, `--pw-faint #5F7269`, `--pw-wash #FFD9CF`.

- [ ] **Step 1: Write the failing tests** (append to `tests/template-planwalk.test.cjs`)

```js
test('the planwalk template loads with its parts and limits', async () => {
  const { loadTemplate } = await import(path.join(__dirname, '..', 'lib', 'template.mts'));
  const t = loadTemplate('planwalk');
  assert.deepEqual(t.parts, ['problem', 'basics', 'map', 'step', 'done']);
  assert.equal(t.basics, true);
  assert.deepEqual(t.lesson, { label_words: 12, scene_words: 60, sentences: 14, code_share: 0, dry_run: false });
  assert.deepEqual(t.shapes, ['16:9']);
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
```

- [ ] **Step 2: Run** `node --test tests/template-planwalk.test.cjs`. Expected: FAIL, no template `planwalk`.

- [ ] **Step 3: Write `template.json` and `stage.html`**

`template.json`: the values in Global Constraints, `parts` as above, `basics: true`, `speakers: []`, `narrator_voice: "af_heart"`, `captions: "none"`, `visual_beat: "sentence"`, `assets: []`, title "Plan Walkthrough", tags `plan`, `beginner`, `step-by-step`. Copy the structure of `templates/codewalk/stage.html`: define the variables above and the `--og-*` names the kit reads, set `.og-kicker` (coral) and `.og-title` (64px, max width 1060px) at the top left, hide `.og-chip`, and keep the slot marker.

- [ ] **Step 4: Write `trail.mjs`**

Stops spread across x 90 to 1060 at y 810 and 880 alternately, joined by a line that is solid up to the current stop and dashed after it. Classes `pw-stop done|now|later`. Names wrap to two lines.

- [ ] **Step 5: Write `template.md`**, under 120 lines, ending with a `**Gate:**` line. It must cover:

  - `script.md` lines: `plan:`, `example:` (one concrete thing from the plan, else a plainly generic one), `skip:`.
  - The five parts and what each teaches. A spec's step is each piece or decision. Over seven steps, group them into named stages.
  - The missing-part table from the spec, copied as it is.
  - `basics`: two to four ideas in the basics part; at most one more in a step chapter.
  - Say in the `map` chapter, once, that the plan is not built, and what is skipped.
  - Dashed means "not explained yet" here, not "not built yet".
  - Teach only: no verdict, no added risks. Every claim cites the plan.
  - Code names: say the plain word; the name stays on the plan page.
  - Scenes: `planPane` on the right, `trail` along the bottom, and a hand-drawn picture in x 60 to 1130, y 260 to 740 that draws and names the example and changes on the sentence about it.
  - A sentence that sums up a section cites the whole section.

- [ ] **Step 6: Run `npm test` and** `OLDGUY_TEMPLATES_DIR=$PWD/templates node bin/oldguy.cjs templates planwalk --show`. Expected: only the `planwalk` sample test fails, and the details print.

- [ ] **Step 7: Commit**

```bash
git add templates/planwalk tests/template-planwalk.test.cjs
git commit -m "feat: planwalk template with the trail look"
```

---

### Task 6: Teach the skill about plan videos

**Files:**
- Modify: `skills/oldguy/SKILL.md`, `skills/oldguy/references/scope.md`, `skills/oldguy/references/templates.md`
- Test: `tests/skill-lint.test.cjs` (existing)

**Interfaces:**
- Consumes: template id `planwalk`; `script.md` lines from Task 3.

- [ ] **Step 1: Edit the three files**

| File | Change |
|---|---|
| `SKILL.md` | Description: add "or walk through a written plan or spec". Hard rule 3: add that for a plan video the plan is what is explained; never invent what it does not say. Edit in place. |
| `scope.md` | New section "When the subject is a plan": cite a plan in the project where it is; save pasted or outside text (and a PDF as text) to `.oldguy/<slug>/plan.md`; if there is none, ask once and create no chapters; write `plan:` instead of start and end files. |
| `templates.md` | Section 1: "walk me through this plan", "explain this spec" or "teach me this proposal" mean `planwalk`. |

- [ ] **Step 2: Run `npm test`.** Expected: skill-lint passes; only the `planwalk` sample test fails.

- [ ] **Step 3: Commit**

```bash
git add skills
git commit -m "docs: the oldguy skill can explain a written plan"
```

---

### Task 7: Sample video and a real-plan check

**Files:**
- Create: `templates/planwalk/examples/vegbox-plan.md`, `templates/planwalk/examples/sample-make.mjs`, `templates/planwalk/sample.mp4`, `templates/planwalk/sample.jpg`
- Test: `tests/template-planwalk.test.cjs`

**Interfaces:**
- Consumes: everything above. Read `.claude/skills/new-template/SKILL.md` first.

- [ ] **Step 1: Write the sample plan**: a made-up vegetable-box plan with `##` sections for the problem, five steps (Find a farm, Take 20 orders, Pack 20 boxes, Deliver Saturday, Grow to 60), done, and risks.

- [ ] **Step 2: Write `sample-make.mjs`** like `templates/codewalk/examples/dry-run.mjs`. It writes `.oldguy/sample-planwalk/` with `video.json`, `script.md` (`plan: templates/planwalk/examples/vegbox-plan.md`, `example: one vegetable box`), and seven chapters: problem, basics, map, steps 1–2, step 3, steps 4–5, done. Line numbers are looked up from the plan text, never typed.

- [ ] **Step 3: Add the test** that runs it into a temporary folder inside the repo and asserts `checkLessonFolder` returns `[]` after writing `order.json`. The folder is two levels below the repo (`.oldguy/<temporary name>`), because the plan check takes the project root as `slugDir/../..`. Remove the folder afterwards.

- [ ] **Step 4: Run `npm test`.** Expected: only the `planwalk` sample test fails.

- [ ] **Step 5: Render**, one chapter at a time, following steps 5 of `skills/oldguy/SKILL.md`

```bash
node templates/planwalk/examples/sample-make.mjs
```

then `order`, `scaffold`, `audit`, `narrate` and `render` for each chapter.

- [ ] **Step 6: Check each chapter** with `npx --yes hyperframes@0.8.112 check <chapter folder>`. Expected: no overlap or contrast failures. Look at the snapshots: the lit line matches the sentence, nothing runs past the pane.

- [ ] **Step 7: Real plan.** In a scratch video (`.oldguy/real-plan`, not committed) write one step chapter for Task 1 of `docs/superpowers/plans/2026-10-07-video-templates.md`, render it, and look: the pane is readable and scrolls to each quoted line.

- [ ] **Step 8: Keep the step 3 chapter** as `templates/planwalk/sample.mp4` (at most 3 MB) and one frame of it as `sample.jpg`. Run `npm test`. Expected: PASS, all of it.

- [ ] **Step 9: Commit**

```bash
git add templates/planwalk tests/template-planwalk.test.cjs
git commit -m "feat: planwalk sample video"
```

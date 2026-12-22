// The code editor of a codewalk chapter: a dark panel, on the right by default, showing real lines of one file, and a
// dry run through them. Each step lights the line that runs, says in plain words what it does, and shows the values as
// they are after it, the way a debugger does. The picture on the left moves on the same sentences.
//
//   import { codeEditor } from '<plugin root>/templates/codewalk/examples/editor.mjs';
//   const ed = codeEditor(repoRoot, {
//     file: 'app/mail.py', show: [[88, 91], [97, 99]],          // line ranges, in order; gaps are drawn as a break
//     run: 'the dentist reminder, second try',                  // what this dry run follows
//     vars: ['tries', 'status'],                                // what the watch panel follows, at most 5
//     steps: [
//       { at: 1, lines: [88, 88], note: 'Read how often it was tried.', set: { tries: ['1', 'one failed try so far'] } },
//       { at: 2, after: 1.5, lines: [89, 89], note: '1 is under 3, so this is true.' },
//       { at: 3, lines: [97, 97], note: 'Back in the queue.', set: { status: 'queued' }, skip: [[90, 91]] },
//     ] });
//   scene = `<style>${ed.css} ...</style>${ed.html} ... <script data-oldguy-timeline>${ed.js} ...</script>`
//
// set: a value, or [value, what it means in plain words]; the meaning is shown beside it, so give one every time.
// at: the sentence; after: seconds into it (0.2). skip: lines this run does not execute, marked "not run". reset: true
// starts a second run on the same code: values and skips are cleared first, and `run` on the step renames it.
import fs from 'node:fs';
import path from 'node:path';
import { esc, fail } from './system.mjs';

const BOX = { x: 960, y: 100, w: 920, h: 920 };
const HEAD = 64;
const LINE = 44;
const GAP = 26;
const CHAR = 16.8;      // JetBrains Mono at 28px, readable when the video plays in a small window
const GUTTER = 100;
const EDGE = 20;
const NOTE = 140;
const WATCH = 48;
const NOTE_WORDS = 22;
const TAG_CHARS = 9;    // what "not run" needs at the end of a row
const KEYWORDS = /^(?:and|as|async|await|break|case|catch|class|const|continue|def|default|del|do|elif|else|except|export|extends|finally|for|from|function|go|if|import|in|interface|is|lambda|let|match|new|not|or|pass|raise|return|static|switch|throw|try|type|var|while|with|yield|None|True|False|null|undefined|true|false|self|this)$/;

// The colour class of every character of one line of code: comments, strings, numbers, keywords and calls.
// ponytail: one line at a time, so a string that spans lines is coloured as code; use a real lexer if it shows.
function kinds(line) {
  const token = /(#.*$|\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)(?=(\s*\())?/g;
  const out = Array(line.length).fill('');
  for (const m of line.matchAll(token)) out.fill(m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : KEYWORDS.test(m[4]) ? 'k' : m[5] ? 'f' : '', m.index, m.index + m[0].length);
  return out;
}

// One line of code as coloured rows that fit: a long line breaks after a space, comma, bracket or before a dot, and its
// later rows are indented under the first.
function rowsOf(line, max) {
  const cls = kinds(line);
  const pad = line.match(/^\s*/)[0].length + 4;
  const rows = [];
  let from = 0;
  while (from < line.length || !rows.length) {
    const room = rows.length ? max - pad : max;
    let to = line.length;
    if (to - from > room) {
      to = from + room;
      for (let i = to; i > from + room / 3; i -= 1) if (/[\s,([]/.test(line[i - 1]) || line[i] === '.') { to = i; break; }
    }
    let html = rows.length ? ' '.repeat(pad) : '';
    for (let i = from; i < to;) {
      let j = i;
      while (j < to && cls[j] === cls[i]) j += 1;
      const text = esc(line.slice(i, j));
      html += cls[i] ? `<i class="${cls[i]}">${text}</i>` : text;
      i = j;
    }
    rows.push(html || ' ');
    from = to;
    if (!line.length) break;
  }
  return rows;
}

function codeEditor(root, { id = 'ed', file, show, run, vars = [], steps, box = {} }) {
  const b = { ...BOX, ...box };
  if (!root) fail('codeEditor: pass the repository root, so code is read and never typed');
  const full = path.join(root, file ?? '');
  if (!file || !fs.existsSync(full)) fail(`codeEditor: ${file} does not exist`);
  if (!run) fail('codeEditor: say what the dry run follows (`run`)');
  if (!Array.isArray(show) || !show.length) fail('codeEditor: `show` needs at least one [from, to] line range');
  if (vars.length > 5) fail('codeEditor: watch at most 5 values, the ones that decide something');
  if (!Array.isArray(steps) || steps.length < 2) fail('codeEditor: a dry run needs at least 2 steps');
  const src = fs.readFileSync(full, 'utf8').split('\n');
  let last = 0;
  for (const [from, to] of show) {
    if (!(Number.isInteger(from) && Number.isInteger(to) && from > last && to >= from && to <= src.length)) fail(`codeEditor: range ${from}-${to} must be real lines of ${file}, in order`);
    last = to;
  }
  // the shared indent goes; a range that is all top level (a constant) does not hold the indented ones to the right
  const pad = (l) => l.match(/^\s*/)[0].length;
  const pads = show.map(([from, to]) => src.slice(from - 1, to).filter((l) => l.trim()).map(pad));
  const inner = pads.filter((p) => Math.max(...p) > 0);
  const indent = inner.length ? Math.min(...inner.flat()) : 0;
  // the first line of every skipped range is wrapped a little shorter, so its "not run" tag never covers code
  const tagged = new Set(steps.flatMap((s) => (s.skip ?? []).map(([from]) => from)));
  const max = Math.floor((b.w - GUTTER - EDGE) / CHAR);
  const place = new Map(); // line number -> { y, h }
  let y = HEAD + 16;
  let code = '';
  show.forEach(([from, to], i) => {
    if (i) { code += `<span class="gap" style="top:${y - 2}px">···</span>`; y += GAP; }
    for (let n = from; n <= to; n += 1) {
      const rows = rowsOf(src[n - 1].slice(Math.min(indent, pad(src[n - 1]))).trimEnd(), tagged.has(n) ? max - TAG_CHARS : max);
      place.set(n, { y, h: rows.length * LINE, free: rows.map((r) => max - r.replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/g, '.').trimEnd().length) });
      code += `<span class="ln" id="${id}-l${n}" style="top:${y}px"><b>${n}</b>${rows.map((r) => `<span class="row">${r}</span>`).join('')}</span>`;
      y += rows.length * LINE;
    }
  });
  const codeEnd = y + 16;
  const watchTop = codeEnd + NOTE;
  const height = watchTop + (vars.length ? 50 + vars.length * WATCH + 14 : 0);
  if (height > b.h) fail(`codeEditor: ${file} needs ${height}px and the panel has ${b.h}: show fewer lines, or split the chapter`);

  const when = (s) => `beat(${s.at}) + ${s.after ?? 0.2}`;
  const runs = [{ name: run, step: 0 }];
  const js = [`tl.set("#${id} .band, #${id} .note, #${id} .val, #${id} .no, #${id}-arrow, #${id} .run", {opacity: 0}, startS);`, `tl.set("#${id}-run0", {opacity: 1}, startS);`, `tl.set("#${id} .ln", {opacity: 0.8}, startS);`];
  let html = '';
  let prev = null;
  const now = new Map(vars.map((v) => [v, null])); // variable -> the element that shows its value now
  let tags = [];
  const span = (range, what) => {
    const a = place.get(range?.[0]); const z = place.get(range?.[1]);
    if (!a || !z || range[1] < range[0]) fail(`codeEditor: ${what} ${range} is not on screen`);
    return { y: a.y, h: z.y + z.h - a.y, ids: [...place.keys()].filter((n) => n >= range[0] && n <= range[1]) };
  };
  steps.forEach((s, i) => {
    if (!Number.isInteger(s.at)) fail(`codeEditor: step ${i} needs \`at\`, its sentence`);
    if (!s.note || s.note.split(/\s+/).length > NOTE_WORDS) fail(`codeEditor: step ${i} needs a note of at most ${NOTE_WORDS} plain words`);
    const p = span(s.lines, `step ${i} lines`);
    const t = when(s);
    html += `<span class="band" id="${id}-b${i}" style="top:${p.y}px;height:${p.h}px"></span><span class="note" id="${id}-n${i}" style="top:${codeEnd}px">${esc(s.note)}</span>`;
    if (s.reset) {
      if (!s.run) fail(`codeEditor: step ${i} starts a second run: name it with \`run\``);
      runs.push({ name: s.run, step: i });
      js.push(`tl.to("#${id}-run${runs.length - 2}", {opacity: 0, duration: 0.2}, ${t});`, `tl.to("#${id}-run${runs.length - 1}", {opacity: 1, duration: 0.2}, ${t});`);
      const old = [...[...now.values()].filter(Boolean), ...tags].map((e) => `#${e}`);
      if (old.length) js.push(`tl.to("${old.join(', ')}", {opacity: 0, duration: 0.2}, ${t});`);
      for (const v of vars) now.set(v, null);
      tags = [];
    }
    if (prev) js.push(`tl.to("#${id}-b${i - 1}, #${id}-n${i - 1}", {opacity: 0, duration: 0.15}, ${t});`, `tl.to("${prev.ids.map((n) => `#${id}-l${n}`).join(', ')}", {opacity: 0.8, duration: 0.2}, ${t});`);
    js.push(`tl.to("#${id}-b${i}, #${id}-n${i}, #${id}-arrow", {opacity: 1, duration: 0.2}, ${t});`, `tl.to("#${id}-arrow", {y: ${p.y}, duration: 0.3, ease: "power2.out"}, ${t});`, `tl.to("${p.ids.map((n) => `#${id}-l${n}`).join(', ')}", {opacity: 1, duration: 0.2}, ${t} + 0.05);`);
    for (const [v, given] of Object.entries(s.set ?? {})) {
      const [value, means = ''] = [].concat(given);
      const k = vars.indexOf(v);
      if (k < 0) fail(`codeEditor: step ${i} sets "${v}", which is not in \`vars\``);
      if (`${v} = ${value}  `.length * CHAR + means.length * 14 > b.w - 56) fail(`codeEditor: "${v} = ${value} ${means}" is too long for the watch panel`);
      const el = `${id}-v${k}-${i}`;
      html += `<span class="val" id="${el}" style="left:${28 + (v.length + 3) * CHAR}px;top:${watchTop + 50 + k * WATCH}px">${esc(value)}<em>${esc(means)}</em></span>`;
      if (now.get(v)) js.push(`tl.to("#${now.get(v)}", {opacity: 0, duration: 0.15}, ${t} + 0.35);`);
      js.push(`tl.fromTo("#${el}", {opacity: 0, scale: 1.35}, {opacity: 1, scale: 1, duration: 0.35, immediateRender: false}, ${t} + 0.35);`);
      now.set(v, el);
    }
    (s.skip ?? []).forEach((range, j) => {
      const q = span(range, `step ${i} skip`);
      // the tag goes on the first skipped row with room at its right, so it never covers code
      const room = q.ids.flatMap((n) => place.get(n).free.map((f, r) => ({ f, y: place.get(n).y + r * LINE }))).find((r) => r.f >= TAG_CHARS);
      html += `<span class="no" id="${id}-s${i}-${j}" style="top:${q.y}px;height:${q.h}px"><b style="top:${room.y - q.y}px">not run</b></span>`;
      js.push(`tl.to("#${id}-s${i}-${j}", {opacity: 1, duration: 0.25}, ${t} + 0.3);`);
      tags.push(`${id}-s${i}-${j}`);
    });
    prev = p;
  });
  const watch = vars.length ? `<span class="wh" style="top:${watchTop}px">Values now</span>${vars.map((v, k) => `<span class="var" style="left:28px;top:${watchTop + 50 + k * WATCH}px">${esc(v)} =</span>`).join('')}` : '';
  const css = `
#${id} { position: absolute; left: ${b.x}px; top: ${b.y}px; width: ${b.w}px; height: ${height}px; margin: 0; background: var(--cw-ed); border-radius: 16px; overflow: hidden; white-space: normal; font: 400 28px/${LINE}px var(--og-font-mono); color: var(--cw-ed-text); font-variant-ligatures: none; text-align: left; }
#${id} span { position: absolute; } #${id} b, #${id} i { font-style: normal; }
#${id} .bar { left: 0; top: 0; width: 100%; height: ${HEAD}px; background: var(--cw-ed-bar); }
#${id} .file { left: 28px; top: 10px; font-weight: 600; }
#${id} .run { right: 24px; top: 10px; font: 600 26px/${LINE}px var(--og-font); color: var(--cw-now); white-space: nowrap; }
#${id} .ln { left: ${GUTTER}px; white-space: pre; } #${id} .ln b { position: absolute; left: -${GUTTER - 30}px; width: 54px; font-size: 22px; text-align: right; font-weight: 400; color: var(--cw-ed-dim); } #${id} .ln .row { position: static; display: block; height: ${LINE}px; }
#${id} .gap { left: ${GUTTER}px; line-height: ${GAP}px; color: var(--cw-ed-dim); }
#${id} .band { left: 0; width: 100%; background: var(--cw-ed-band); box-shadow: inset 8px 0 0 var(--cw-now); }
#${id}-arrow { left: 13px; top: 0; width: 0; height: 0; margin-top: 13px; border: 9px solid transparent; border-left: 13px solid var(--cw-now); }
#${id} .note { left: 0; width: 100%; height: ${NOTE}px; box-sizing: border-box; padding: 0 28px; background: var(--cw-ed-bar); display: flex; align-items: center; font: 700 34px/44px var(--og-font); color: var(--cw-ed-text); }
#${id} .wh { left: 28px; font: 700 26px/44px var(--og-font); color: var(--cw-ed-dim); }
#${id} .var { white-space: pre; color: var(--cw-ed-dim); line-height: 44px; } #${id} .val em { margin-left: 26px; font: 500 26px/44px var(--og-font); color: var(--cw-ed-text); } #${id} .val { white-space: pre; line-height: 44px; font-weight: 700; color: var(--cw-now); transform-origin: left center; }
#${id} .no { left: 0; width: 100%; background: var(--cw-ed-veil); } #${id} .no b { position: absolute; right: 20px; font: 700 26px/${LINE}px var(--og-font); color: var(--cw-ed-no); }
#${id} .k { color: var(--cw-k); } #${id} .s { color: var(--cw-s); } #${id} .n { color: var(--cw-n); } #${id} .f { color: var(--cw-f); } #${id} .c { color: var(--cw-ed-dim); }`;
  const names = runs.map((r, i) => `<span class="run" id="${id}-run${i}">${esc(r.name)}</span>`).join('');
  // bands go under the code and veils over it, so the markup order is bar, bands and notes, code, veils
  const under = html.replace(/<span class="no".*?<\/b><\/span>/g, '');
  const over = (html.match(/<span class="no".*?<\/b><\/span>/g) ?? []).join('');
  return {
    css, js: js.join('\n'), height,
    html: `<pre id="${id}" data-og-dry="${steps.length}"><span class="bar"></span><span class="file">${esc(path.basename(file))}</span>${names}${under}<span id="${id}-arrow"></span>${code}${over}${watch}</pre>`,
  };
}

export { codeEditor };

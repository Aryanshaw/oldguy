// The plan preview of a planwalk chapter: a cream page on the right showing the plan's own text with its line numbers.
// On each claim the cited lines light up, the quoted words get a stronger mark, the other sections fade and the page
// scrolls to the words. A basics sentence lights nothing and says the background is not from the plan. The highlights
// come from the chapter's own sources, so the page cannot disagree with the fact check.
//
//   import { planPane } from '<plugin root>/templates/planwalk/examples/plan-pane.mjs';
//   const pane = planPane(repoRoot, { file: 'docs/plan.md', sentences, sources, progress: { at: 3, of: 5 } });
//   scene = `<style>${pane.css} ...</style> ... ${pane.html} <script data-oldguy-timeline>${pane.js} ...</script>`
//
// A scene's script may only call tl.*, so nothing can be measured in the page: rows are wrapped and placed here.
import fs from 'node:fs';
import path from 'node:path';

// viewH stops short of the pane's foot, so a half-shown row is cut over the page, never over the dark ground.
const PANE = { x: 1170, y: 36, w: 714, h: 1008, rowW: 580, viewH: 872 };
const HEAD = 112;
const ROW = 50;
const HEADING_ROW = 46;
const HEADING_PAD = 16;
const BLANK = 24;
const FONT = 28;
const HEADING_FONT = 33;
const CODE_FONT = 24;
const TEXT_X = 98;
const MARK_W = 30;       // room for a list marker
const INDENT = 24;
const CODE_SHOWN = 4;    // lines of a fenced block shown before it is cut short
const NEAR = 10;         // lines kept each side of where a claim starts and where its quote is
const FOLD = 4;          // a gap shorter than this is shown, since "3 more lines" saves nothing
const MAX_BYTES = 90 * 1024; // a scene takes 100 KB, and the picture and trail need the rest

const fail = (msg) => { throw new Error(`planwalk: ${msg}`); };
// Plan text as markup. "=" and ":" are escaped too, so no plan can read as an attribute or a script link.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/=/g, '&#61;').replace(/:/g, '&#58;');

// The width of one character at FONT pixels, by class, erring wide (Montserrat is a wide face).
function charWidth(c) {
  if (/[iIjl.,:;'|!`]/.test(c)) return 0.33 * FONT;
  if (c === ' ') return 0.3 * FONT;
  if (/[frt()[\]{}/\\"-]/.test(c)) return 0.46 * FONT;
  if (/[mMW@%]/.test(c)) return 1.1 * FONT;
  if (/[wA-Z]/.test(c)) return 0.86 * FONT;
  return c.codePointAt(0) > 0x2e7f ? 1.1 * FONT : 0.62 * FONT;
}

// The width of a text in pixels at the body font.
function widthOf(text) {
  return [...text].reduce((n, c) => n + charWidth(c), 0);
}

// One line of text wrapped to rows, each with its place in the text; a word wider than a row is split.
function rowSpans(text, maxPx, width = widthOf) {
  const rows = [];
  let from = 0;
  while (from < text.length) {
    let to = from;
    let used = 0;
    while (to < text.length && used + width(text[to]) <= maxPx) { used += width(text[to]); to += 1; }
    if (to < text.length) {
      const space = text.lastIndexOf(' ', to);
      if (space > from) to = space;
    }
    to = Math.max(to, from + 1);
    rows.push({ text: text.slice(from, to), from, to });
    from = to;
    while (text[from] === ' ') from += 1;
  }
  return rows;
}

// The rows' texts only.
function rowsOf(text, maxPx) {
  return rowSpans(text, maxPx).map((r) => r.text);
}

// Markdown marks inside a line, gone only where markdown would take them: code spans stay as written, and so do stars
// and brackets that are part of a word or a pattern (2**10, lib/**/*.mts, foo[0](x)).
function inline(text) {
  const code = [];
  return text.replace(/`([^`]*)`/g, (_, span) => `\u0001${code.push(span) - 1}\u0001`)
    .replace(/(?<![\w\])])!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(?<![\w*/.])\*\*(?=[^\s*/.])(.+?)(?<=[^\s*/])\*\*(?![\w*/])/g, '$1')
    .replace(/\u0001(\d+)\u0001/g, (_, i) => code[i]);
}

// A line as the page shows it: heading, quote and list markers gone, spaces collapsed.
function plain(line) {
  return inline(line.replace(/^\s*(#{1,6}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?|\d+\.\s+)/, '')).replace(/\s+/g, ' ').trim();
}

// Collapses whitespace, the way the claim audit compares a quote with its lines.
const squash = (text) => text.replace(/\s+/g, ' ').trim();

// Every line of the plan with what it is (heading, list item, paragraph, code, blank) and its section number.
function parse(src) {
  let fence = 0;   // lines into a fenced block, 0 outside one
  let section = 0;
  return src.map((raw, i) => {
    const no = i + 1;
    if (/^\s*(```|~~~)/.test(raw)) { fence = fence ? 0 : 1; return { no, kind: 'fence', section }; }
    if (fence) { fence += 1; return { no, kind: 'code', inFence: fence - 1, text: raw.replace(/\t/g, '  ').trimEnd(), section }; }
    if (/^#{1,6}\s/.test(raw)) { section += 1; return { no, kind: 'h', text: plain(raw), section }; }
    if (!raw.trim()) return { no, kind: 'blank', section };
    if (/^\s*\|?[\s|:-]+\|[\s|:-]*$/.test(raw)) return { no, kind: 'fence', section }; // a table's rule row says nothing
    const item = /^(\s*)([-*+]|\d+\.)\s+/.exec(raw);
    if (item) return { no, kind: 'li', text: plain(raw), mark: /\d/.test(item[2]) ? item[2] : '•', level: Math.min(2, Math.floor(item[1].length / 2)), section };
    return { no, kind: 'p', text: plain(raw), section };
  });
}

// What each claim or basics sentence points at; refuses a claim the page cannot show.
function cited(src, file, sentences, sources) {
  return sentences.flatMap((s, i) => {
    if (s.kind === 'basics') return [{ sentence: i, kind: 'basics', cites: [] }];
    if (s.kind !== 'claim') return [];
    const cites = (s.source_ids ?? []).map((id) => {
      const source = sources.find((x) => x.id === id) ?? fail(`sentence ${i} cites the unknown source ${id}`);
      if (path.normalize(source.file) !== path.normalize(file)) fail(`sentence ${i} (source ${id}) cites ${source.file}; a claim here cites the plan, ${file}`);
      const [from, to] = source.lines ?? [];
      const quote = squash(String(source.quote ?? ''));
      if (!quote || !squash(src.slice(from - 1, to).join('\n')).includes(quote)) fail(`sentence ${i} (source ${id}): the quote is not on line ${from}-${to} of ${file}`);
      // the line the quote starts on: the last one from which the rest of the range still holds it
      let at = to;
      while (at > from && !squash(src.slice(at - 1, to).join('\n')).includes(quote)) at -= 1;
      return { from, to, at, quote: source.quote.split('\n').map(plain).join(' ').trim() };
    });
    if (!cites.length) fail(`sentence ${i} is a claim with no source`);
    return [{ sentence: i, kind: 'claim', cites }];
  });
}

// The lines put on the page: the sections that hold cited lines and one each side. Lines far from where a claim starts
// and from its quote are cut to "… N more lines", and so are long code blocks, so a long plan still fits one scene.
function visible(lines, steps) {
  const cites = steps.flatMap((s) => s.cites);
  const lit = new Set(cites.flatMap((c) => lines.slice(c.from - 1, c.to).map((l) => l.no)));
  const sections = new Set([...lit].flatMap((no) => { const s = lines[no - 1].section; return [s - 1, s, s + 1]; }));
  if (!sections.size) [0, 1, 2].forEach((s) => sections.add(s));
  const anchors = cites.length ? cites : [{ from: 1, at: 1, to: 1 }];
  const near = (no) => anchors.some((c) => Math.abs(no - c.from) <= NEAR || Math.abs(no - c.at) <= NEAR || no === c.to);
  const out = [];
  let held = [];
  const flush = () => {
    if (held.length >= FOLD) out.push({ kind: 'more', text: `… ${held.length} more lines`, section: held[0].section });
    else out.push(...held);
    held = [];
  };
  for (const line of lines) {
    if (!sections.has(line.section) || line.kind === 'fence') continue;
    const keep = line.kind === 'code' ? line.inFence <= CODE_SHOWN || (lit.has(line.no) && near(line.no)) : line.kind === 'h' || near(line.no);
    if (!keep) { held.push(line); continue; }
    flush();
    out.push(line);
  }
  flush();
  return out;
}

// Places every line: its rows, its top and its height on the page.
function layout(lines) {
  let y = 16;
  const placed = lines.map((l) => {
    const code = l.kind === 'code';
    const x = TEXT_X + (l.kind === 'li' ? MARK_W + l.level * INDENT : 0);
    const max = TEXT_X + PANE.rowW - x;
    const scale = l.kind === 'h' ? (HEADING_FONT / FONT) * 1.08 : 1;
    const width = code ? () => CODE_FONT * 0.6 : charWidth;
    const step = l.kind === 'h' ? HEADING_ROW : ROW;
    const rows = l.text ? rowSpans(l.text, max / scale, (c) => (c.length === 1 ? width(c) : widthOf(c))) : [];
    const pad = l.kind === 'h' ? HEADING_PAD : 0;
    const h = rows.length ? rows.length * step + pad : BLANK;
    const at = { ...l, x, y: y + pad, h: h - pad, step, rows };
    y += h;
    return at;
  });
  return { placed, height: y + 16 };
}

// Where one cite's quote sits: for each of its lines, the [from, to) characters of that line's shown text.
function quoteSpans(placed, c) {
  const own = placed.filter((l) => l.no >= c.from && l.no <= c.to && l.rows.length);
  const joined = own.map((l) => l.text).join(' ');
  const found = joined.indexOf(c.quote);
  // marks inside the quote can hide it in the shown text: light the whole cited lines then
  const [a, b] = found < 0 ? [0, joined.length] : [found, found + c.quote.length];
  let off = 0;
  return own.flatMap((l) => {
    const span = { no: l.no, from: Math.max(0, a - off), to: Math.min(l.text.length, b - off) };
    off += l.text.length + 1;
    return span.to > span.from ? [span] : [];
  });
}

function planPane(root, { file, sentences, sources, progress, id = 'plan' }) {
  if (!root) fail('pass the project root, so the plan is read and never typed');
  const full = path.join(root, file ?? '');
  if (!file || !fs.existsSync(full)) fail(`${file} does not exist`);
  const src = fs.readFileSync(full, 'utf8').split(/\r?\n/);
  const spoken = cited(src, file, sentences, sources);
  const lines = parse(src);
  const { placed, height } = layout(visible(lines, spoken));
  const byNo = new Map(placed.filter((l) => l.no).map((l) => [l.no, l]));
  const spans = spoken.map((s) => s.cites.flatMap((c) => quoteSpans(placed, c)));

  // the first quoted row sits a third of the way down, as far as the page allows
  const scrollFor = (quoted) => {
    const first = quoted[0];
    const line = first && byNo.get(first.no);
    if (!line) return 0;
    const row = Math.max(0, line.rows.findIndex((r) => r.to > first.from));
    return Math.round(Math.max(0, Math.min(line.y + row * line.step - PANE.viewH / 3, height - PANE.viewH)));
  };

  // every place a quote starts or ends cuts a row into segments, so each sentence can light exactly its words
  const segments = [];
  const rowHtml = (l, r) => {
    const own = spans.flat().filter((q) => q.no === l.no);
    const cuts = [...new Set([r.from, r.to, ...own.flatMap((q) => [q.from, q.to])])].filter((n) => n >= r.from && n <= r.to).sort((a, b) => a - b);
    return cuts.slice(0, -1).map((from, i) => {
      const to = cuts[i + 1];
      const text = esc(l.text.slice(from, to));
      if (!own.some((q) => q.from < to && q.to > from)) return text;
      const seg = { id: `${id}-q${segments.length}`, no: l.no, from, to };
      segments.push(seg);
      return `<b id="${seg.id}" data-on="0">${text}</b>`;
    }).join('');
  };

  const current = (step) => new Set(step.cites.flatMap((c) => lines.slice(c.from - 1, c.to).map((l) => l.section)));
  const sections = [...new Set(placed.map((l) => l.section))];
  const first = spoken.find((s) => s.kind === 'claim');
  const lit = first ? current(first) : new Set(sections);
  const body = sections.map((n) => {
    const own = placed.filter((l) => l.section === n).map((l) => {
      const num = l.no && l.rows.length ? `<i class="no" style="top:${l.y}px">${l.no}</i>` : '';
      const mark = l.kind === 'li' ? `<i class="mk" style="top:${l.y}px;left:${l.x - MARK_W}px">${esc(l.mark)}</i>` : '';
      const rows = l.rows.map((r, i) => `<span class="row ${l.kind}" style="top:${l.y + i * l.step}px;left:${l.x}px">${rowHtml(l, r)}</span>`).join('');
      return num + mark + rows;
    }).join('');
    return `<span class="sec" id="${id}-s${n}" data-on="${lit.has(n) ? 1 : 0}">${own}</span>`;
  }).join('');

  const startScroll = first ? scrollFor(spans[spoken.indexOf(first)]) : 0;
  const js = [`tl.set("#${id}-page", {y: ${-startScroll}}, startS);`, `tl.set("#${id} .band, #${id}-note", {opacity: 0}, startS);`];
  const attr = (ids, on, t) => { if (ids.length) js.push(`tl.set("${ids.map((i) => `#${i}`).join(', ')}", {attr: {"data-on": ${on}}}, ${t});`); };
  let bands = '';
  let prevBand = null;
  let lastSegs = [];
  let lastSections = lit;
  let note = false;
  const steps = spoken.map((s, k) => {
    const t = `beat(${s.sentence}) + 0.2`;
    if (prevBand) js.push(`tl.to("#${prevBand}", {opacity: 0, duration: 0.15}, ${t});`);
    attr(lastSegs, 0, t);
    prevBand = null;
    lastSegs = [];
    if ((s.kind === 'basics') !== note) {
      note = s.kind === 'basics';
      js.push(`tl.to("#${id}-note", {opacity: ${note ? 1 : 0}, duration: 0.2}, ${t});`);
    }
    if (s.kind === 'basics') return { sentence: s.sentence, kind: s.kind, lines: null, scrollY: null };
    const own = s.cites.flatMap((c) => placed.filter((l) => l.no >= c.from && l.no <= c.to && l.rows.length));
    if (own.length) {
      prevBand = `${id}-b${k}`;
      bands += s.cites.map((c) => {
        const inside = placed.filter((l) => l.no >= c.from && l.no <= c.to && l.rows.length);
        return inside.length ? `<span class="band ${prevBand}" style="top:${inside[0].y - 4}px;height:${inside.at(-1).y + inside.at(-1).h - inside[0].y + 4}px"></span>` : '';
      }).join('');
      prevBand = `${id} .${prevBand}`;
      js.push(`tl.to("#${prevBand}", {opacity: 1, duration: 0.2}, ${t});`);
    }
    lastSegs = segments.filter((g) => spans[k].some((q) => q.no === g.no && q.from < g.to && q.to > g.from)).map((g) => g.id);
    attr(lastSegs, 1, t);
    const now = current(s);
    attr([...lastSections].filter((n) => !now.has(n)).map((n) => `${id}-s${n}`), 0, t);
    attr([...now].filter((n) => !lastSections.has(n) && sections.includes(n)).map((n) => `${id}-s${n}`), 1, t);
    lastSections = now;
    const scrollY = scrollFor(spans[k]);
    js.push(`tl.to("#${id}-page", {y: ${-scrollY}, duration: 0.5, ease: "power2.inOut"}, ${t});`);
    return { sentence: s.sentence, kind: s.kind, lines: [s.cites[0].from, s.cites[0].to], scrollY };
  });

  const bar = progress ? `<span class="step">Step ${progress.at} of ${progress.of}</span>${Array.from({ length: progress.of }, (_, i) => `<span class="pip${i < progress.at ? ' done' : ''}" style="left:${34 + i * (646 / progress.of)}px;width:${646 / progress.of - 9}px"></span>`).join('')}` : '';
  const css = `
#${id} { position: absolute; display: block; left: ${PANE.x}px; top: ${PANE.y}px; width: ${PANE.w}px; height: ${PANE.h}px; background: var(--pw-paper); border-radius: 22px; overflow: hidden; color: var(--pw-text); font: 500 ${FONT}px/${ROW}px var(--og-font); font-variant-ligatures: none; text-align: left; }
#${id} span, #${id} i { position: absolute; font-style: normal; } #${id} b { position: relative; font-weight: inherit; border-radius: 4px; }
#${id} b[data-on="1"] { background: var(--pw-mark); }
#${id} .file { left: 34px; top: 22px; font-weight: 800; } #${id} .step { right: 34px; top: 22px; font-weight: 700; font-size: 26px; color: var(--pw-faint); }
#${id} .pip { top: 80px; height: 10px; border-radius: 5px; background: var(--pw-rule); } #${id} .pip.done { background: var(--pw-coral); }
#${id} .view { left: 0; top: ${HEAD}px; width: ${PANE.w}px; height: ${PANE.viewH}px; overflow: hidden; clip-path: inset(0); }
#${id}-page { left: 0; top: 0; width: ${PANE.w}px; height: ${height}px; }
#${id} .sec { position: static; color: var(--pw-faint); } #${id} .sec[data-on="1"] { color: var(--pw-text); }
#${id} .row { white-space: pre; z-index: 1; } #${id} .row.h { font: 800 ${HEADING_FONT}px/${HEADING_ROW}px var(--og-font); } #${id} .row.code, #${id} .row.more { font: 400 ${CODE_FONT}px/${ROW}px var(--og-font-mono); }
#${id} .no { left: 20px; width: 60px; text-align: right; font: 500 22px/${ROW}px var(--og-font-mono); color: var(--pw-faint); } #${id} .mk { z-index: 1; }
#${id} .sec[data-on="1"] .no { color: var(--pw-text); }
#${id} .band { left: 14px; width: ${PANE.w - 28}px; border-radius: 10px; background: var(--pw-wash); box-shadow: inset 10px 0 0 var(--pw-coral); }
#${id}-note { left: 34px; right: 34px; bottom: 26px; z-index: 2; border-radius: 12px; background: var(--pw-text); color: var(--pw-paper); text-align: center; font-weight: 700; line-height: 66px; }`;
  const out = {
    css,
    js: js.join('\n'),
    steps,
    html: `<og-doc id="${id}"><span class="file">${esc(path.basename(file))}</span>${bar}<span class="view"><span id="${id}-page" data-layout-allow-overflow>${bands}${body}</span></span><span id="${id}-note">background, not from the plan</span></og-doc>`,
  };
  if (Buffer.byteLength(out.css + out.js + out.html) > MAX_BYTES) {
    fail(`the preview is too big for one scene (cited lines ${spoken.flatMap((s) => s.cites.map((c) => `${c.from}-${c.to}`)).join(', ')}): cite fewer places, or split the chapter`);
  }
  return out;
}

export { planPane, rowsOf, widthOf, PANE };

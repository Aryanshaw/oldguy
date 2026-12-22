// Lesson check: the rules that make a video teach instead of list, checked over a whole video folder before any
// chapter is made. A viewer follows one example through the flow, hears what each step means for them, and reads
// labels on screen while listening instead of a second copy of the narration. See skills/oldguy/references/teaching.md.
import fs from 'node:fs';
import path from 'node:path';
import { readOrder } from './chapter-scan.mts';
import { templateOfVideo } from './settings.mts';
import { checkBreaks } from './breaks.mts';
import { checkPlanWalk } from './plan-walk.mts';
import type { LessonLimits } from './template.mts';

// One thing that breaks a lesson rule: where ("video", a chapter id, "<id> sentence 2") and why.
type LessonFinding = { id: string; reason: string };

// One chapter as the lesson check reads it: its sentences, the text of each scene file it designs, the labels its
// ready pieces show, and whether it puts code on screen (a code card, or code in a designed scene).
type LessonChapter = { id: string; sentences: { text: string; kind?: string }[]; scenes: string[]; labels?: string[]; code?: boolean };

// The whole video: the running example named in script.md (null when it names none) and the chapters in story order.
// `parts`: the template's parts in order, when it has them (each scene says its part with data-og-part).
// `limits`: the template's own limits, when it sets any.
// `exampleShare`: the share of chapters that must name the example, when a mode asks for less than EXAMPLE_SHARE.
// `basics`: the template takes "basics" sentences, which have their own places.
type LessonInput = { example: string | null; chapters: LessonChapter[]; parts?: string[]; exampleShare?: number; limits?: LessonLimits; basics?: boolean };

// A sentence longer than this is two sentences.
const MAX_SENTENCE_WORDS = 25;
// A chapter's sentences average at most this many words.
const MAX_AVERAGE_WORDS = 18;
// More sentences than this is more than one idea: split the chapter.
const MAX_SENTENCES = 8;
// On-screen text longer than this is a sentence to read, not a label to glance at.
const MAX_LABEL_WORDS = 8;
// Share of chapters that must name the running example, and show it on screen.
const EXAMPLE_SHARE = 0.7;
// A chapter that names the example does so within its first sentences, so it opens on where the example is.
const EXAMPLE_OPENING = 2;
// The closing line of the video is a recap the viewer could repeat.
const MAX_RECAP_WORDS = 12;
// At least this share of chapters shows real code.
const CODE_SHARE = 0.5;
// New code names (snake_case, camelCase, dotted names) a chapter's sentences may bring in.
const MAX_NEW_TERMS = 3;
// A code name in a sentence: words joined by _ or a dot, or a lower-case word with a capital inside.
const CODE_NAME = /\b[A-Za-z]\w*(?:[_.][A-Za-z0-9]\w*)+\b|\b[a-z]+[A-Z]\w*\b/g;
// A number a viewer reads as a value: one with a decimal point or of two digits or more.
const VALUE = /\b\d+\.\d+\b|\b\d{2,}\b/g;
// A sentence that says what a step means for the viewer starts with "So".
const CONSEQUENCE = /^So\b/;
// Words that point at another chapter by its place, or at a moment by its time: a chapter may be watched alone.
const POSITION_WORDS = /\b(next|previous|last|first|earlier|later|following|prior|second|third|fourth|fifth|\d+)\s+(chapter|part|section|video)\b|\b(chapter|part|section)\s+(\d+|one|two|three|four|five)\b|\b(coming up|up next)\b|\b\d+:\d\d\b/i;
// Small words that do not identify an example.
const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'one', 'that', 'this', 'from', 'into', 'its', 'our', 'your', 'who', 'what']);

// Counts the words in a piece of text.
function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// The words that identify the running example: its words of three letters or more, minus small common ones.
function exampleWords(example: string): string[] {
  return [...new Set(example.toLowerCase().match(/[a-z0-9_]{3,}/g) ?? [])].filter((w) => !STOP_WORDS.has(w));
}

// True when a text names the example in full: every one of its words.
function namesExample(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.every((w) => new RegExp(`\\b${w}`).test(lower));
}

// Everything a viewer reads in a chapter: the designed scenes' text and the ready pieces' labels.
function screenTexts(chapter: LessonChapter): string[] {
  return [...chapter.scenes.flatMap(sceneTexts), ...(chapter.labels ?? [])];
}

// The text a viewer reads in a scene, one entry per run of text between tags; styles, scripts, code and a document
// shown as it is (<og-doc>) are left out.
function sceneTexts(html: string): string[] {
  const bare = html.replace(/<(style|script|pre|code|og-doc)\b[\s\S]*?<\/\1>/gi, ' ');
  return bare.split(/<[^>]*>/).map((t) => t.replace(/&[a-z]+;|&#\d+;/gi, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

// The sentence rules for one chapter: short sentences, a short chapter, one "So" line, no pointing by position.
function checkSentences(chapter: LessonChapter, most: number): LessonFinding[] {
  const out: LessonFinding[] = [];
  const counts = chapter.sentences.map((s) => wordCount(s.text));
  chapter.sentences.forEach((s, i) => {
    if (counts[i] > MAX_SENTENCE_WORDS) out.push({ id: `${chapter.id} sentence ${i}`, reason: `${counts[i]} words; at most ${MAX_SENTENCE_WORDS}, split it` });
    if (POSITION_WORDS.test(s.text)) out.push({ id: `${chapter.id} sentence ${i}`, reason: 'points at another chapter or a time; name the thing instead' });
  });
  if (chapter.sentences.length > most) out.push({ id: chapter.id, reason: `${chapter.sentences.length} sentences; at most ${most}, split the chapter` });
  const average = counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length);
  if (average > MAX_AVERAGE_WORDS) out.push({ id: chapter.id, reason: `sentences average ${average.toFixed(1)} words; aim for 14, at most ${MAX_AVERAGE_WORDS}` });
  if (!chapter.sentences.some((s) => CONSEQUENCE.test(s.text.trim()))) out.push({ id: chapter.id, reason: 'no sentence starts with "So": say what this step means for the viewer' });
  return out;
}

// The screen rules for one chapter: labels, not sentences, and a picture rather than a page of text.
function checkScreen(chapter: LessonChapter, { label_words: most = MAX_LABEL_WORDS, scene_words: page }: LessonLimits): LessonFinding[] {
  const long = screenTexts(chapter).filter((t) => wordCount(t) > most);
  const words = screenTexts(chapter).reduce((n, t) => n + wordCount(t), 0);
  const wordy = page !== undefined && words > page ? [{ id: chapter.id, reason: `${words} words drawn in the scene; at most ${page}: draw the thing instead of writing about it` }] : [];
  return wordy.concat(long.map((t) => ({ id: chapter.id, reason: `on-screen text "${t.slice(0, 60)}" is ${wordCount(t)} words; show a label of at most ${most}, the voice says the rest` })));
}

// The lines of code a designed scene shows, from its <pre> blocks.
function codeLines(html: string): string[] {
  return [...html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)].flatMap((m) => m[1].replace(/<[^>]*>/g, '').split('\n'));
}

// The rules that need the chapters before: no value on screen before it is said, no more than a few new code names
// per chapter, and code shown as whole lines.
function checkAcrossChapters(chapters: LessonChapter[]): LessonFinding[] {
  const out: LessonFinding[] = [];
  const said = new Set<string>();
  const named = new Set<string>();
  for (const c of chapters) {
    const text = c.sentences.map((s) => s.text).join(' ');
    for (const v of text.match(VALUE) ?? []) said.add(v);
    const fresh = [...new Set(text.match(CODE_NAME) ?? [])].filter((n) => !named.has(n));
    if (fresh.length > MAX_NEW_TERMS) out.push({ id: c.id, reason: `brings in ${fresh.length} new code names (${fresh.join(', ')}); at most ${MAX_NEW_TERMS}` });
    for (const n of fresh) named.add(n);
    // a file's line numbers ("lib/wav.mts · lines 123–126") say where the code is, not a value to explain
    const shown = screenTexts(c).join(' ').replace(/\blines? \d+(?:\s*(?:[–,-]|and)\s*\d+)*/g, '');
    const early = [...new Set(shown.match(VALUE) ?? [])].filter((v) => !said.has(v));
    if (early.length) out.push({ id: c.id, reason: `shows ${early.join(', ')} before any sentence says it` });
    const cut = c.scenes.flatMap(codeLines).filter((l) => /(…|\.\.\.)\s*$/.test(l));
    if (cut.length) out.push({ id: c.id, reason: `code cut short ("${cut[0].trim().slice(-40)}"); show whole lines, or fewer of them` });
  }
  return out;
}

// The part a chapter's scene says it tells; undefined when it names none.
function partOf(chapter: LessonChapter): string | undefined {
  return chapter.scenes.map((html) => /data-og-part="([a-z0-9-]+)"/.exec(html)?.[1]).find(Boolean);
}

// "basics" sentences are general context with no source, so they stay where a viewer expects them: the basics part,
// and one in a step that needs a term not yet explained.
function checkBasics(chapters: LessonChapter[]): LessonFinding[] {
  return chapters.flatMap((c) => {
    const n = c.sentences.filter((s) => s.kind === 'basics').length;
    const part = partOf(c);
    if (n === 0 || part === 'basics' || (part === 'step' && n === 1)) return [];
    return [{ id: c.id, reason: `${n} basics sentence${n === 1 ? '' : 's'} here; they belong in the basics part, or once in a step` }];
  });
}

// A template with parts tells all of them, in its order: each chapter's scene names one part, a part never comes
// back after a later one, and none is left out.
function checkParts(chapters: LessonChapter[], parts: string[]): LessonFinding[] {
  const out: LessonFinding[] = [];
  let last = -1;
  const seen = new Set<string>();
  for (const c of chapters) {
    const part = partOf(c);
    const at = part ? parts.indexOf(part) : -1;
    if (at < 0) { out.push({ id: c.id, reason: `its scene names no part; draw it as one of ${parts.join(', ')}` }); continue; }
    if (at < last) out.push({ id: c.id, reason: `part "${part}" comes after "${parts[last]}"; the parts go ${parts.join(' → ')}` });
    last = Math.max(last, at);
    seen.add(part as string);
  }
  const missing = parts.filter((p) => !seen.has(p));
  if (missing.length) out.push({ id: 'video', reason: `no chapter tells ${missing.join(', ')}; this template tells ${parts.join(' → ')}` });
  return out;
}

// Checks a whole video against the lesson rules and returns every finding (none means it passes).
function checkLesson({ example, chapters, parts, exampleShare = EXAMPLE_SHARE, limits = {}, basics }: LessonInput): LessonFinding[] {
  const out: LessonFinding[] = [];
  if (chapters.length === 0) return [{ id: 'video', reason: 'no chapters in order.json' }];
  if (parts) out.push(...checkParts(chapters, parts));
  if (basics) out.push(...checkBasics(chapters));
  for (const c of chapters) out.push(...checkSentences(c, limits.sentences ?? MAX_SENTENCES), ...checkScreen(c, limits));
  out.push(...checkAcrossChapters(chapters));
  const words = example ? exampleWords(example) : [];
  if (words.length === 0) {
    out.push({ id: 'video', reason: 'script.md names no running example: add a line "example: <the one thing the video follows>"' });
  } else {
    const allowed = chapters.length - Math.ceil(chapters.length * exampleShare);
    const unsaid = chapters.filter((c) => !namesExample(c.sentences.map((s) => s.text).join(' '), words));
    if (unsaid.length > allowed) out.push({ id: 'video', reason: `the example "${example}" is not named in full in ${unsaid.map((c) => c.id).join(', ')}; follow it through at least ${Math.round(exampleShare * 100)}% of chapters` });
    const unseen = chapters.filter((c) => !namesExample(screenTexts(c).join(' '), words));
    if (unseen.length > allowed) out.push({ id: 'video', reason: `the example "${example}" is not on screen in ${unseen.map((c) => c.id).join(', ')}; show it where it is` });
    for (const c of chapters) {
      const late = !unsaid.includes(c) && !namesExample(c.sentences.slice(0, EXAMPLE_OPENING).map((s) => s.text).join(' '), words);
      if (late) out.push({ id: c.id, reason: `the example is named only after sentence ${EXAMPLE_OPENING - 1}; open on where it is` });
    }
  }
  const withCode = chapters.filter((c) => c.code || c.scenes.some((html) => /<pre\b/i.test(html))).length;
  if (withCode < Math.ceil(chapters.length * (limits.code_share ?? CODE_SHARE))) out.push({ id: 'video', reason: `real code is on screen in ${withCode} of ${chapters.length} chapters; show it in at least half` });
  const dry = chapters.filter((c) => c.scenes.some((html) => html.includes('data-og-dry='))).length;
  if (limits.dry_run && dry < Math.ceil(chapters.length * CODE_SHARE)) out.push({ id: 'video', reason: `the code is run by hand in ${dry} of ${chapters.length} chapters; do a dry run in at least half` });
  const last = chapters[chapters.length - 1].sentences.at(-1);
  if (last && wordCount(last.text) > MAX_RECAP_WORDS) out.push({ id: 'video', reason: `the closing line is ${wordCount(last.text)} words; end on a recap of at most ${MAX_RECAP_WORDS}` });
  const planned = chapters.filter((c) => c.scenes.some((html) => /\bog-planned\b/.test(html)));
  if (planned.length > 1) out.push({ id: 'video', reason: `the planned badge is in ${planned.length} chapters (${planned.map((c) => c.id).join(', ')}); say it once` });
  return out;
}

// Every string inside a piece's params: what a ready piece shows on screen.
function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringsIn);
  return [];
}

// Reads a "<key>: value" line from script.md (the running example, the mode); null when the file or the line is missing.
function readScriptLine(slugDir: string, key: string): string | null {
  let text: string;
  try {
    text = fs.readFileSync(path.join(slugDir, 'script.md'), 'utf8');
  } catch {
    return null;
  }
  const m = new RegExp(`^${key}:\\s*(.+)$`, 'im').exec(text);
  return m ? m[1].trim() : null;
}

// Reads one chapter's spec and the scene files it designs; a missing or broken spec is a finding.
function readChapter(slugDir: string, id: string): LessonChapter | LessonFinding {
  let spec: { sentences?: unknown; scene?: unknown };
  try {
    spec = JSON.parse(fs.readFileSync(path.join(slugDir, 'specs', `${id}.json`), 'utf8'));
  } catch {
    return { id, reason: `specs/${id}.json is missing or not JSON` };
  }
  const sentences = (Array.isArray(spec.sentences) ? spec.sentences : [])
    .map((s: { text?: unknown; kind?: unknown }) => ({ text: typeof s?.text === 'string' ? s.text : '', kind: typeof s?.kind === 'string' ? s.kind : undefined }));
  const entries: { piece?: unknown; params?: unknown }[] = Array.isArray(spec.scene) ? spec.scene : [];
  const labels = entries.filter((e) => e?.piece !== 'design' && e?.piece !== 'code-card').flatMap((e) => stringsIn(e?.params));
  const code = entries.some((e) => e?.piece === 'code-card');
  const files = entries.flatMap((e) => {
    const file = e?.piece === 'design' ? (e.params as { file?: unknown } | undefined)?.file : undefined;
    return typeof file === 'string' ? [file] : [];
  });
  const scenes: string[] = [];
  for (const file of files) {
    const full = path.resolve(slugDir, file);
    // a scene outside the video folder is scaffold's to refuse; here it is just not read
    if (!full.startsWith(path.resolve(slugDir) + path.sep)) continue;
    try { scenes.push(fs.readFileSync(full, 'utf8')); } catch { return { id, reason: `${file} cannot be read` }; }
  }
  return { id, sentences, scenes, labels, code };
}

// Checks the video folder: the chapters in order.json, their specs and scenes, and script.md's example.
function checkLessonFolder(slugDir: string): LessonFinding[] {
  const { ids } = readOrder(slugDir);
  if (!ids) return [{ id: 'video', reason: 'no order.json: run oldguy order first' }];
  const read = ids.map((id) => readChapter(slugDir, id));
  const broken = read.filter((r): r is LessonFinding => 'reason' in r);
  const chapters = read.filter((r): r is LessonChapter => !('reason' in r));
  let template: ReturnType<typeof templateOfVideo> | undefined;
  try { template = templateOfVideo(slugDir); } catch { /* the template is the video command's to check */ }
  let parts = template?.parts;
  let exampleShare: number | undefined;
  const mode = readScriptLine(slugDir, 'mode');
  if (mode && template) {
    const m = template.modes?.[mode];
    const names = Object.keys(template.modes ?? {});
    if (!m) return [...broken, { id: 'video', reason: `script.md asks for mode "${mode}"; ${names.length ? `this template has ${names.join(', ')}` : 'this template has no modes'}` }];
    parts = m.parts;
    exampleShare = m.example_share;
  }
  // a mode draws with its own parts and builders, so only the plain video lists its breaks
  const breaks = template?.breaks && !mode ? checkBreaks(slugDir, chapters) : [];
  const walk = template?.basics && !mode ? checkPlanWalk(slugDir, chapters) : [];
  return [...broken, ...checkLesson({ example: readScriptLine(slugDir, 'example'), chapters, parts, exampleShare, limits: mode ? undefined : template?.lesson, basics: template?.basics }), ...breaks, ...walk];
}

export { checkLesson, checkLessonFolder, sceneTexts, exampleWords, MAX_SENTENCE_WORDS, MAX_SENTENCES, MAX_LABEL_WORDS, MAX_RECAP_WORDS };
export type { LessonFinding, LessonChapter, LessonInput };

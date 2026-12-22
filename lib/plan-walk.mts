// A video about a plan walks the whole plan (templates with `basics: true`): script.md names the plan file, every claim
// cites it, the step chapters go through it in its own order, and every section is either cited (by a claim that starts
// in it) or named in a "skip:" line. Without this a video can light up three lines it likes and look complete.
import fs from 'node:fs';
import path from 'node:path';
import { escapesRoot } from './audit.mts';

// One thing wrong with the walk, in the lesson check's shape.
type WalkFinding = { id: string; reason: string };
// One section of the plan: its heading and the 1-based lines it covers.
type Section = { heading: string; from: number; to: number };
// One line range a claim cites, with the sentence that cites it and the file it names.
type Cite = { sentence: number; file: string; from: number; to: number };

// The text of a file, or null when it cannot be read.
function readText(file: string): string | null {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

// The sections a video must walk: every `##` and `###` heading, and a `#` heading after the title, that has text of its
// own before the next heading. A heading inside a fenced code block is code, not a section.
function sectionsOf(plan: string): Section[] {
  const out: Section[] = [];
  let open: (Section & { text: boolean }) | null = null;
  let fence = false;
  let titled = false;
  const close = (to: number) => { if (open?.text) out.push({ heading: open.heading, from: open.from, to }); open = null; };
  const lines = plan.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const heading = fence ? null : /^(#{1,3})\s+(.*)$/.exec(line);
    if (!heading) {
      if (open && line.trim() && !/^\s*-{3,}\s*$/.test(line)) open.text = true;
      return;
    }
    close(i);
    const title = heading[1] === '#' && !titled;
    titled ||= heading[1] === '#';
    if (!title) open = { heading: heading[2].trim(), from: i + 1, to: i + 1, text: false };
  });
  close(lines.length);
  return out;
}

// Every line range the claims of one chapter's spec cite, in the order they are said.
function citesOf(slugDir: string, id: string): Cite[] {
  let spec: { sources?: unknown; sentences?: unknown };
  try {
    spec = JSON.parse(fs.readFileSync(path.join(slugDir, 'specs', `${id}.json`), 'utf8'));
  } catch {
    return []; // the lesson check already reports a missing or broken spec
  }
  const sources = (Array.isArray(spec.sources) ? spec.sources : []) as { id?: unknown; file?: unknown; lines?: unknown }[];
  const sentences = (Array.isArray(spec.sentences) ? spec.sentences : []) as { kind?: unknown; source_ids?: unknown }[];
  return sentences.flatMap((s, sentence) => {
    if (s?.kind !== 'claim' || !Array.isArray(s.source_ids)) return [];
    return s.source_ids.flatMap((sid) => {
      const source = sources.find((x) => x?.id === sid);
      const [from, to]: unknown[] = Array.isArray(source?.lines) ? source.lines : [];
      if (typeof source?.file !== 'string' || typeof from !== 'number' || typeof to !== 'number') return [];
      return [{ sentence, file: source.file, from, to }];
    });
  });
}

// Checks the walk; the project root is two levels above the video folder (<root>/.oldguy/<slug>).
function checkPlanWalk(slugDir: string, chapters: { id: string; scenes: string[] }[]): WalkFinding[] {
  const root = path.resolve(slugDir, '..', '..');
  const script = readText(path.join(slugDir, 'script.md')) ?? '';
  const named = /^plan:\s*(.+)$/im.exec(script)?.[1].trim();
  const plan = named && !escapesRoot(path.relative(root, path.resolve(root, named))) ? readText(path.resolve(root, named)) : null;
  if (!named || plan === null) return [{ id: 'video', reason: 'script.md names no plan file: add "plan: <path>" (a file inside the project)' }];
  const out: WalkFinding[] = [];
  const shown: Cite[] = [];
  let step: { id: string; line: number } | null = null;
  for (const chapter of chapters) {
    const part = chapter.scenes.map((html) => /data-og-part="([a-z0-9-]+)"/.exec(html)?.[1]).find(Boolean);
    const cites = citesOf(slugDir, chapter.id);
    const ours = cites.filter((c) => path.normalize(c.file) === path.normalize(named));
    for (const c of cites) if (!ours.includes(c)) out.push({ id: chapter.id, reason: `sentence ${c.sentence} cites ${c.file}; a claim here cites the plan (${named})` });
    // the map names every section without showing any
    if (part !== 'map') shown.push(...ours);
    if (part !== 'step' || !ours.length) continue;
    if (step && ours[0].from < step.line) out.push({ id: chapter.id, reason: `cites line ${ours[0].from} after ${step.id} cited line ${step.line}; walk the plan in order` });
    step = { id: chapter.id, line: ours[0].from };
  }
  const skipped = new Set([...script.matchAll(/^skip:\s*(.+)$/gim)].map((m) => m[1].trim().toLowerCase()));
  for (const s of sectionsOf(plan)) {
    if (skipped.has(s.heading.toLowerCase()) || shown.some((c) => c.from >= s.from && c.from <= s.to)) continue;
    out.push({ id: 'video', reason: `plan section "${s.heading}" is never shown: cite it or add "skip: ${s.heading}"` });
  }
  return out;
}

export { checkPlanWalk, sectionsOf };
export type { WalkFinding };

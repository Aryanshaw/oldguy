// The ways a feature breaks, for templates with `breaks: true`: breaks.json in the video folder lists each one with how
// it ends and what is kept, the lesson check wants every one drawn, and the render waits until a viewer with no sound
// could answer it from the picture. A deep dive that shows only the happy path leaves its viewer unable to say what
// happens on any other.
import fs from 'node:fs';
import path from 'node:path';

// The kinds of break every feature is searched for. Each needs an entry, or a `none` line saying why there is none.
const BREAK_KINDS = ['limit', 'repeat', 'empty', 'refused', 'outside', 'crash'] as const;

// One break: a what-if question, how it ends, what is kept, where the code decides it, and the chapter that shows it.
type Break = { id: string; kind: string; q: string; ends: string; kept: string; file: string; line: number; chapter: string };
// One thing wrong with the list or its pictures, in the lesson check's shape.
type BreakFinding = { id: string; reason: string };

// Reads a JSON object from the video folder; null when the file is missing or is not one.
function readObject(slugDir: string, name: string): Record<string, unknown> | null {
  try {
    const v: unknown = JSON.parse(fs.readFileSync(path.join(slugDir, name), 'utf8'));
    return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// The breaks a breaks.json object lists, as they are written (each field is checked by checkBreaks).
function listed(raw: Record<string, unknown>): Partial<Break>[] {
  return Array.isArray(raw.breaks) ? raw.breaks.filter((b): b is Partial<Break> => b !== null && typeof b === 'object') : [];
}

// Checks breaks.json: every kind is covered or ruled out with a reason, every break is complete, and its chapter's
// scene has the element that shows how it ends (data-og-break="<id>").
function checkBreaks(slugDir: string, chapters: { id: string; scenes: string[] }[]): BreakFinding[] {
  const raw = readObject(slugDir, 'breaks.json');
  if (!raw) return [{ id: 'video', reason: 'no breaks.json: list every way this feature breaks, how it ends and what is kept (see the template\'s template.md)' }];
  const out: BreakFinding[] = [];
  const breaks = listed(raw);
  const none = (raw.none ?? {}) as Record<string, unknown>;
  for (const kind of BREAK_KINDS) {
    if (!breaks.some((b) => b.kind === kind) && !(typeof none[kind] === 'string' && none[kind].trim())) out.push({ id: 'video', reason: `breaks.json has no "${kind}" break: add one, or say under "none" why the code has none` });
  }
  const seen = new Set<unknown>();
  breaks.forEach((b, i) => {
    const id = typeof b.id === 'string' && /^[a-z][a-z0-9-]*$/.test(b.id) ? b.id : `breaks[${i}]`;
    const missing = (['q', 'ends', 'kept', 'file', 'chapter'] as const).filter((k) => typeof b[k] !== 'string' || !b[k].trim());
    if (id !== b.id) out.push({ id, reason: 'needs an id of lower-case words joined by hyphens' });
    if (seen.has(b.id)) out.push({ id, reason: 'is listed twice' });
    seen.add(b.id);
    if (!(BREAK_KINDS as readonly unknown[]).includes(b.kind)) out.push({ id, reason: `kind must be one of ${BREAK_KINDS.join(', ')}` });
    if (missing.length || !Number.isInteger(b.line)) out.push({ id, reason: `needs ${[...missing, ...(Number.isInteger(b.line) ? [] : ['line'])].join(', ')}` });
    const chapter = chapters.find((c) => c.id === b.chapter);
    if (!chapter) out.push({ id, reason: `its chapter "${String(b.chapter)}" is not in the video` });
    else if (!chapter.scenes.some((html) => html.includes(`data-og-break="${id}"`))) out.push({ id, reason: `${chapter.id} does not show how it ends: mark the element that does with data-og-break="${id}"` });
  });
  return out;
}

// Says which breaks of a chapter no viewer has answered from the picture alone, or null when all were. mute.json maps
// a break id to true once a fresh viewer, given only the snapshots, said how it ends and what is kept.
// ponytail: mute.json is not tied to the build, so a redone chapter must be checked again by hand; store the build sha
// beside each id if stale passes ever slip through.
function muteReason(slugDir: string, chapterId: string): string | null {
  const raw = readObject(slugDir, 'breaks.json');
  if (!raw) return null; // the lesson check asks for the list; a mode (architecture) has none
  const passed = readObject(slugDir, 'mute.json') ?? {};
  const open = listed(raw).filter((b) => b.chapter === chapterId && passed[String(b.id)] !== true).map((b) => String(b.id));
  return open.length ? `mute check: ${open.join(', ')} not yet answered from the picture alone; show a fresh viewer the snapshots, then record it in mute.json` : null;
}

export { checkBreaks, muteReason, BREAK_KINDS };
export type { Break, BreakFinding };

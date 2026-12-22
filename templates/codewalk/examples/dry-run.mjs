// A worked example of the codewalk look: the context chapter (what goes in, what comes out, who wants it and why, no
// code) and a dry-run chapter (the drawing on the left answers the code editor on the right, and the same lines are run
// twice). It explains oldguy's own rule that a finished video is not made again. Read it for how a drawing, an editor
// and their timing fit together; draw your own idea, don't copy these shapes. sample.mp4 is made from it.
//   node templates/codewalk/examples/dry-run.mjs [video dir relative to the repo]   (default: .oldguy/sample-codewalk)
import fs from 'node:fs';
import path from 'node:path';
import { codeEditor } from './editor.mjs';

const ROOT = path.join(import.meta.dirname, '..', '..', '..');
const DIR = path.resolve(ROOT, process.argv[2] ?? '.oldguy/sample-codewalk');
const FILE = 'lib/render-chapters.mts';
const LINES = fs.readFileSync(path.join(ROOT, FILE), 'utf8').split('\n');
// Line numbers are looked up, so the example stays true when the code moves.
const at = (text) => { const n = LINES.findIndex((l) => l.includes(text)) + 1; if (!n) throw new Error(`${FILE} no longer has: ${text}`); return n; };
const source = (id, n) => ({ id, file: FILE, lines: [n, n], quote: LINES[n - 1].trim() });
const claim = (text, ...source_ids) => ({ text, kind: 'claim', source_ids });
const framing = (text) => ({ text, kind: 'framing', source_ids: [] });

const EXISTS = at("if (!fs.existsSync(path.join(chapter.dir, 'chapter.mp4'))) return false;");
const SAME = at('.build_sha256 === buildSha(chapter)');

// ---- drawings shared by both chapters: a script page, a film, a camera at work
const page = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 -46 H16 L36 -26 V46 H-34 Z" fill="#fff" stroke="var(--cw-ink)" stroke-width="7" stroke-linejoin="round"/><path d="M-18 -14 H18 M-18 4 H18 M-18 22 H4" stroke="var(--cw-blue)" stroke-width="7" stroke-linecap="round"/></g>`;
const film = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-62" y="-40" width="124" height="80" rx="8" fill="var(--cw-card)" stroke="var(--cw-ink)" stroke-width="7"/><path d="M-14 -20 L22 0 L-14 20 Z" fill="var(--cw-ink)"/></g>`;
const camera = (x, y, glow) => `<g transform="translate(${x} ${y})"><path id="${glow}" d="M-34 -132 L-90 0 H90 L34 -132 Z" fill="var(--cw-glow)"/><path d="M-26 -176 H26 L50 -130 H-50 Z" fill="var(--cw-ink)"/><rect x="-105" width="210" height="18" rx="4" fill="var(--cw-ink)"/><rect x="-86" y="18" width="14" height="60" fill="var(--cw-ink)"/><rect x="72" y="18" width="14" height="60" fill="var(--cw-ink)"/></g>`;
const CSS = `
#dr text { font: 600 30px var(--og-font); fill: var(--cw-ink); text-anchor: middle; }
#dr .big { font-weight: 800; font-size: 38px; } #dr .side { font-size: 26px; fill: var(--og-dim); }
#dr .good { fill: var(--og-green); } #dr .cost { fill: var(--og-orange); font-weight: 800; }
#dr .track { fill: none; stroke-width: 22; stroke-linecap: round; }`;
const scene = ({ title, svg, js, editor }) => `<style>${editor?.css ?? ''}${CSS}</style>
<div class="og-kicker">Making the video for the script “hello”</div><div class="og-title">${title}</div>
<svg id="dr" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0">${svg}</svg>
${editor?.html ?? ''}
<script data-oldguy-timeline>
${editor?.js ?? ''}
${js}
</script>`;

// ---- chapter 1: the context, no code
const context = {
  id: 'what-it-does', title: 'A script in, a video out', sources: [],
  sentences: [
    framing('Somebody wants to understand a piece of code by watching, not by reading.'),
    framing('So they start from a short script, and we follow one named hello.'),
    framing('A video of hello should come out, ready to watch.'),
    framing('In between, a browser draws every frame, thirty for each second.'),
    framing('That is slow, so nobody wants to wait twice for the same hello video.')],
  svg: `<path id="dr-t" class="track" d="M420 600 H1500" stroke="var(--cw-blue)"/>
<g id="dr-in"><circle cx="330" cy="600" r="96" fill="#fff" stroke="var(--cw-ink)" stroke-width="10"/>${page(330, 600, 1.1)}<text x="330" y="440" class="big">Goes in</text><text x="330" y="760">the script “hello”</text></g>
<g id="dr-mid">${camera(950, 670, 'dr-g')}<text x="950" y="440" class="big">The camera</text><text x="950" y="800">draws every frame</text><text x="950" y="846" class="cost" id="dr-slow">slow: a long wait</text></g>
<g id="dr-out">${film(1600, 600, 1.7)}<text x="1600" y="440" class="big">Comes out</text><text x="1600" y="760">a video to watch</text></g>`,
  js: `tl.set("#dr-t, #dr-in, #dr-mid, #dr-g, #dr-out, #dr-slow", {opacity: 0}, startS);
tl.to("#dr-in", {opacity: 1, duration: 0.4}, beat(1) + 0.6);
tl.to("#dr-out", {opacity: 1, duration: 0.4}, startS + 0.5);
tl.to("#dr-t", {opacity: 1, duration: 0.4}, beat(2) + 0.3);
tl.to("#dr-mid", {opacity: 1, duration: 0.4}, beat(3) + 0.2);
tl.to("#dr-g", {opacity: 1, duration: 0.4}, beat(3) + 1);
tl.to("#dr-slow", {opacity: 1, duration: 0.4}, beat(4) + 0.4);`,
};

// ---- chapter 2: the same lines, run by hand twice
const editor = codeEditor(ROOT, {
  file: FILE, show: [[EXISTS, SAME]], run: 'hello, asked again', vars: ['video file', 'script changed'],
  steps: [
    { at: 1, lines: [EXISTS, EXISTS], note: 'Is there a video already? Yes, so go on.', set: { 'video file': ['there', 'made earlier'] } },
    { at: 2, lines: [SAME, SAME], note: 'Same script as when it was made? Yes: true.', set: { 'script changed': ['no', 'the fingerprints match'] } },
    { at: 4, lines: [EXISTS, EXISTS], reset: true, run: 'hello, after an edit', note: 'The old video is still there, so go on.', set: { 'video file': ['there', 'but from the old script'] } },
    { at: 5, lines: [SAME, SAME], note: 'Same script? No: false.', set: { 'script changed': ['yes', 'the fingerprints differ'] } },
  ],
});
const dryRun = {
  id: 'never-made-twice', title: 'The same script is never filmed twice',
  sources: [source('a', EXISTS), source('b', SAME)],
  sentences: [
    framing('The script hello was filmed before, and now somebody asks for it again.'),
    claim('The first check looks for a finished video, and hello has one.', 'a'),
    claim('The second compares fingerprints: the script now, and the script that video was made from.', 'b'),
    framing('So they match, and hello comes straight off the shelf with no wait.'),
    claim('Then hello is edited, and the first check passes again, since the old video is still there.', 'a'),
    claim('But the fingerprints differ now, so the answer is no.', 'b'),
    framing('So the edited hello goes to the camera, and is filmed again.')],
  svg: `<path class="track" d="M150 640 H790" stroke="var(--cw-blue)"/><path class="track" d="M440 640 C540 640 490 400 600 400 H640" stroke="var(--cw-green)"/>
<circle cx="440" cy="640" r="36" fill="#fff" stroke="var(--cw-ink)" stroke-width="10"/><text x="440" y="730">Filmed, and</text><text x="440" y="768">not changed?</text><text x="560" y="690" class="side">no</text><text x="478" y="500" class="side">yes</text>
<text x="150" y="546" class="big">Goes in</text>
<rect x="640" y="446" width="270" height="14" fill="var(--cw-ink)"/><rect x="640" y="316" width="12" height="144" fill="var(--cw-ink)"/><rect x="898" y="316" width="12" height="144" fill="var(--cw-ink)"/>${film(775, 402, 0.9)}<text x="775" y="290" style="font-weight:800">Finished videos</text>
<g id="dr-ok"><text x="280" y="330" class="big good">Comes out: the video</text><text x="280" y="376" class="good">no wait at all</text></g>
${camera(800, 712, 'dr-g')}<text x="800" y="840" style="font-weight:800">The camera</text><text x="800" y="880" class="cost" id="dr-slow">filmed again</text>
<g id="dr-a"><circle r="58" fill="#fff" stroke="var(--cw-ink)" stroke-width="8"/>${page(0, 0, 0.7)}<text y="104" id="dr-an">hello</text></g>
<g id="dr-b"><circle r="58" fill="#fff" stroke="var(--cw-ink)" stroke-width="8"/>${page(0, 0, 0.7)}<circle cx="30" cy="30" r="15" fill="var(--cw-orange)"/><text y="104" id="dr-bn">hello, edited</text></g>`,
  js: `tl.set("#dr-ok, #dr-g, #dr-slow, #dr-b", {opacity: 0}, startS);
tl.set("#dr-a, #dr-b", {x: 150, y: 640}, startS);
tl.to("#dr-a", {x: 290, duration: 0.7, ease: "power2.inOut"}, beat(1) + 0.3);
tl.to("#dr-an", {opacity: 0, duration: 0.2}, beat(1) + 0.1);
tl.to("#dr-a", {x: 440, duration: 0.7, ease: "power2.inOut"}, beat(2) + 0.3);
tl.to("#dr-a", {x: 575, y: 402, duration: 0.9, ease: "power2.inOut"}, beat(3) + 0.3);
tl.to("#dr-ok", {opacity: 1, duration: 0.4}, beat(3) + 1.2);
tl.to("#dr-b", {opacity: 1, duration: 0.3}, beat(4) + 0.2);
tl.to("#dr-bn", {opacity: 0, duration: 0.2}, beat(5) + 0.1);
tl.to("#dr-b", {x: 440, duration: 0.8, ease: "power2.inOut"}, beat(5) + 0.3);
tl.to("#dr-b", {x: 800, duration: 1.1, ease: "power2.inOut"}, beat(6) + 0.3);
tl.to("#dr-g, #dr-slow", {opacity: 1, duration: 0.4}, beat(6) + 1.4);`,
  editor,
};

for (const sub of ['scenes', 'specs']) fs.mkdirSync(path.join(DIR, sub), { recursive: true });
fs.writeFileSync(path.join(DIR, 'video.json'), `${JSON.stringify({ template: 'codewalk' })}\n`);
for (const ch of [context, dryRun]) {
  fs.writeFileSync(path.join(DIR, 'scenes', `${ch.id}.html`), scene(ch));
  fs.writeFileSync(path.join(DIR, 'specs', `${ch.id}.json`), `${JSON.stringify({ id: ch.id, title: ch.title, sources: ch.sources, sentences: ch.sentences, scene: [{ piece: 'design', params: { file: `scenes/${ch.id}.html` }, beat: 0 }] }, null, 1)}\n`);
}
console.log(`wrote ${path.relative(ROOT, DIR)}: ${context.id}, ${dryRun.id}`);

// Writes script.md, sources.json, specs/<id>.json and scenes/<id>.html for the codewalk template's sample: a question
// typed in the player's Chat tab, followed through the real parts of this repository (the page, the oldguy server,
// the files on disk, `oldguy listen`, Claude) and back, with what travels on every arrow and what is saved where.
// Two chapters on one shared SYSTEM: the second widens the lane where the work happens now (`widths`) and starts with
// what the first one saved already on screen (`done`). Line numbers are looked up from the code, so the sample stays
// true when the code moves. The template's own look and sample.mp4 come from dry-run.mjs.
//   node templates/codewalk/examples/sample-make.mjs [video dir relative to the repo]   (default: .oldguy/sample-codewalk)
import fs from 'node:fs';
import path from 'node:path';
import { systemScene } from './system.mjs';
import { flowScene } from './flow.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
const repo = path.resolve(here, '..', '..', '..');
const video = path.join(repo, process.argv[2] ?? '.oldguy/sample-codewalk');
fs.mkdirSync(path.join(video, 'specs'), { recursive: true });
fs.mkdirSync(path.join(video, 'scenes'), { recursive: true });

const read = (file) => fs.readFileSync(path.join(repo, file), 'utf8').split('\n');
function lineOf(file, text) {
  const n = read(file).findIndex((l) => l.includes(text)) + 1;
  if (n === 0) throw new Error(`${file}: no line holds ${text}`);
  return n;
}
// a source: the quote is the text itself, found in the file, so it is copied, never typed from memory
const src = (id, file, text) => { const n = lineOf(file, text); return { id, file, lines: [n, n], quote: text }; };
const claim = (text, ...ids) => ({ text, kind: 'claim', source_ids: ids });
const framing = (text) => ({ text, kind: 'framing', source_ids: [] });

// ---- the system: the same lanes in every chapter of this video ---------------------------------------------------
const SYSTEM = {
  lanes: [
    { id: 'page', label: 'Browser', kind: 'client', icon: 'generic/browser', note: 'player · Chat tab', w: 1.15 },
    { id: 'server', label: 'oldguy server', kind: 'service', icon: 'brand/nodedotjs', note: 'POST /api/message', w: 1.55 },
    { id: 'disk', label: 'Disk', kind: 'file', icon: 'generic/file', note: '<slug>/state', w: 1.1 },
    { id: 'listen', label: 'Listener', kind: 'worker', icon: 'generic/worker', note: 'oldguy listen', w: 1.05 },
    { id: 'claude', label: 'Claude', kind: 'model', icon: 'brand/anthropic', note: 'this session', w: 0.85 },
  ],
};
// ---- the flowchart: the same parts, in fixed places, for the overview chapters ------------------------------------
const FLOW = {
  nodes: [
    { id: 'you', label: 'You', kind: 'client', icon: 'generic/user', col: 0, row: 1, note: 'the viewer' },
    { id: 'page', label: 'Chat tab', kind: 'client', icon: 'generic/browser', col: 0, row: 0, note: 'in the player' },
    { id: 'server', label: 'oldguy server', kind: 'service', icon: 'brand/nodedotjs', col: 1, row: 0, note: 'Node, local' },
    { id: 'disk', label: 'Disk', kind: 'file', icon: 'generic/file', col: 2, row: 0, note: '<slug>/state' },
    { id: 'listen', label: 'Listener', kind: 'worker', icon: 'generic/worker', col: 3, row: 0, note: 'oldguy listen' },
    { id: 'claude', label: 'Claude', kind: 'model', icon: 'brand/anthropic', col: 2, row: 1, note: 'this session' },
  ],
};
const API = 'server/api.mts';
const EV = 'lib/events.mts';

const chapters = [];

// ---- today: what the feature does, as the viewer sees it ---------------------------------------------------------
{
  const sources = [
    src('t1', 'cli/client.mts', "// Takes every `--source <value>` pair out of the arguments (the flag may repeat); returns the values and the rest."),
    src('t2', 'player/src/api/stream.ts', "listen(es, 'reply', (d) => h.onReply(d as ThreadEntry));"),
  ];
  const sentences = [
    framing('You are watching a video and ask where is the todo saved, in the Chat tab.'),
    framing('Claude, in your Claude Code session, reads the question where is the todo saved.'),
    claim('It answers with the files and lines it used, so you can check it.', 't1'),
    claim('The answer appears in the same Chat tab, under your question.', 't2'),
    framing('So you ask beside the video, and the answer cites real code.'),
  ];
  chapters.push({
    id: 'what-the-chat-does', title: 'Ask the video a question', sources, sentences, part: 'today',
    scene: {
      kicker: 'today · where is the todo saved?',
      title: 'Ask the video a question',
      nodes: { you: 0, page: 0, claude: 1 },
      rows: [
        { node: 'page', at: 3, check: 'answer + sources', tone: 'ok' },
      ],
      edges: [
        { from: 'you', to: 'page', at: 0, after: 1, payload: 'where is the todo saved?' },
        { from: 'page', to: 'claude', at: 1, payload: 'the question' },
        { from: 'claude', to: 'page', at: 3, tone: 'ok', payload: 'answer + sources' },
      ],
    },
  });
}

// ---- how: the parts it takes, before the detail ------------------------------------------------------------------
{
  const sources = [
    src('h1', 'player/src/api/client.ts', "const res = await post<{ event: StoredEvent }>('/api/message', body);"),
    src('h2', 'lib/events.mts', '// Two plain files carry the chat: events.jsonl (viewer to Claude) and thread.jsonl (Claude to viewer).'),
    src('h3', 'cli/listen.mts', "// Code's Monitor tool, every line it prints wakes Claude. It prints each open viewer event (one with no reply and no"),
    src('h4', 'player/src/api/stream.ts', "listen(es, 'reply', (d) => h.onReply(d as ThreadEntry));"),
  ];
  const sentences = [
    framing('Five parts carry the question where is the todo saved, and its answer.'),
    claim('The Chat tab sends the question where is the todo saved to the oldguy server.', 'h1'),
    claim('The server writes it into a plain file on disk, events.jsonl.', 'h2'),
    claim('The listener watches that file and wakes Claude when a new line lands.', 'h3'),
    claim('The answer goes back the same way, and the tab shows it.', 'h4'),
    framing('So a file on disk is the meeting point between the page and Claude.'),
  ];
  chapters.push({
    id: 'how-it-works', title: 'Five parts, one file between them', sources, sentences, part: 'how',
    scene: {
      kicker: 'how · where is the todo saved?',
      title: 'Five parts, one file between them',
      nodes: { page: 0, server: 0, disk: 0, listen: 0, claude: 0 },
      rows: [
        { node: 'disk', at: 2, k: 'events.jsonl', v: 'questions' },
        { node: 'disk', at: 4, k: 'thread.jsonl', v: 'answers' },
      ],
      edges: [
        { from: 'page', to: 'server', at: 1, payload: 'POST /api/message' },
        { from: 'server', to: 'disk', at: 2, payload: 'one JSON line' },
        { from: 'disk', to: 'listen', at: 3, payload: 'new line' },
        { from: 'listen', to: 'claude', at: 3, after: 1.3, payload: 'evt_7' },
        { from: 'claude', to: 'server', at: 4, tone: 'ok', payload: 'oldguy reply' },
        { from: 'server', to: 'page', at: 4, after: 1.3, tone: 'ok', payload: 'event: reply' },
      ],
    },
  });
}

// ---- 1. the question goes in --------------------------------------------------------------------------------------
{
  const sources = [
    src('s1', 'player/src/api/client.ts', "const res = await post<{ event: StoredEvent }>('/api/message', body);"),
    src('s2', API, 'const event = lib(() => appendEvent(eventsFile(state), input, { now: clockDate(state) }));'),
    src('s3', EV, "const event: ViewerEvent = { id: nextId(file, 'evt'), ts: stamp(now), type: input.type as EventType };"),
    src('s4', EV, '  appendLine(file, event, maxBytes);'),
    src('s5', 'cli/listen.mts', 'const { pollMs = 1000, heartbeatMs = 5000 } = deps;'),
    src('s6', 'cli/listen.mts', 'if (printed.has(event.id)) continue;'),
    src('s7', 'cli/listen.mts', "// Code's Monitor tool, every line it prints wakes Claude. It prints each open viewer event (one with no reply and no"),
  ];
  const sentences = [
    framing('You type the question where is the todo saved, and press Send in the Chat tab.'),
    claim('The page posts it to the oldguy server at /api/message, as a type and a text.', 's1'),
    claim('The server hands the question to one function, appendEvent.', 's2'),
    claim('There it gets the next free id, like evt_7, and a time stamp.', 's3'),
    claim('Then it is written as one line at the end of events.jsonl, a plain file on disk.', 's4'),
    claim('Meanwhile the listener, oldguy listen, reads that file every 1000 milliseconds.', 's5'),
    claim('It keeps the ids it already printed in memory, and prints only new ones, which wakes Claude.', 's6', 's7'),
    framing('So the question waits on disk until Claude reads it.'),
  ];
  const appendAt = lineOf(API, 'const event = lib(() => appendEvent(');
  chapters.push({
    id: 'a-question-reaches-claude', title: "Your question's trip to Claude", sources, sentences, part: 'walkthrough', lanes: true,
    scene: {
      kicker: 'oldguy chat · asking a question',
      title: "Your question's trip to Claude",
      laneNotes: { claude: 'waiting' },
      items: [
        { type: 'step', id: 'type', lane: 'page', at: 0, tone: 'ui', label: 'where is the todo saved?', call: 'Send' },
        { type: 'step', id: 'post', lane: 'page', at: 1, label: 'Post the question', call: 'postMessage(body)' },
        { type: 'step', id: 'handle', lane: 'server', at: 1, label: 'Take the message', call: 'handleMessage' },
        { type: 'code', id: 'append-code', lane: 'server', at: 2, file: API, from: appendAt, to: appendAt, key: 'appendEvent' },
        { type: 'step', id: 'stamp', lane: 'server', at: 3, label: 'Give it an id', call: "nextId(file, 'evt')" },
        { type: 'data', id: 'line', lane: 'disk', at: 4, name: 'events.jsonl', where: 'file', op: 'APPEND', fields: [['id', 'evt_7'], ['type', 'message'], ['text', 'where is…']] },
        { type: 'note', id: 'disk-note', lane: 'disk', at: 4, text: 'one JSON line per event, never rewritten' },
        { type: 'step', id: 'look', lane: 'listen', at: 5, label: 'Read the file', call: 'setInterval(look, pollMs)' },
        { type: 'data', id: 'printed', lane: 'listen', at: 6, name: 'printed', where: 'memory', op: 'SET', fields: [['evt_6', 'seen'], { k: 'evt_7', v: 'added', at: 6 }] },
        { type: 'step', id: 'wake', lane: 'claude', at: 6, tone: 'ok', label: 'Claude wakes up', call: 'one printed line' },
      ],
      hops: [
        { from: 'post', to: 'handle', at: 1, payload: '{ type, text }' },
        { from: 'stamp', to: 'line', at: 4, payload: '{"id":"evt_7",…}' },
        { from: 'line', to: 'look', at: 5, payload: 'open events' },
        { from: 'look', to: 'wake', at: 6, after: 1.2, payload: 'evt_7 line' },
      ],
      lights: [{ at: 7, ids: ['line', 'wake'] }],
    },
  });
}

// ---- the answer comes back: each hop with the code that makes it and the part that runs it -------------------------
{
  const check = lineOf(EV, "if (!readEntries<ViewerEvent>(eventsFile, 'evt').some((e) => e.id === input.in_reply_to)) {");
  const sources = [
    src('r1', 'cli/client.mts', "const body: ReplyBody = { in_reply_to: flags['--in-reply-to'], text: flags['--text'] };"),
    src('r6', API, "tell(state, 'reply', () => ({ ...reply, role: 'claude' }));"),
    src('c1', EV, "if (!readEntries<ViewerEvent>(eventsFile, 'evt').some((e) => e.id === input.in_reply_to)) {"),
    src('c2', EV, 'fail(`in_reply_to ${input.in_reply_to} is not a known event`);'),
    src('c3', EV, "const reply: Reply = { id: nextId(file, 'rep'), ts: stamp(now), in_reply_to: input.in_reply_to as string, text: input.text as string };"),
    src('c4', EV, '  appendLine(file, reply, maxBytes);'),
  ];
  const sentences = [
    framing('Claude now answers the question where is the todo saved.'),
    claim('It runs oldguy reply, which sends the event id evt_7 and the text.', 'r1'),
    claim('On the server, appendReply first reads events.jsonl and looks for evt_7.', 'c1'),
    claim('An unknown id stops here, with an error, and nothing is written.', 'c2'),
    claim('A known id gets a reply id from nextId, then one line in thread.jsonl.', 'c3', 'c4'),
    claim('Only then is every open tab sent the reply.', 'r6'),
    framing('So the check always comes before the write.'),
  ];
  chapters.push({
    id: 'the-answer-comes-back', title: 'The answer comes back', sources, sentences, part: 'walkthrough',
    scene: {
      kicker: 'the answer · where is the todo saved?',
      title: 'The answer comes back',
      nodes: { claude: 0, server: 0, disk: 0, page: 5 },
      rows: [
        { node: 'disk', at: 2, k: 'events.jsonl', v: 'evt_7' },
        { node: 'disk', at: 4, k: 'thread.jsonl', v: 'rep_3' },
      ],
      edges: [
        { from: 'claude', to: 'server', at: 1, payload: '{ in_reply_to, text }' },
        { from: 'server', to: 'disk', at: 2, payload: 'find evt_7' },
        { from: 'server', to: 'disk', at: 4, tone: 'commit', payload: 'one JSON line' },
        { from: 'server', to: 'page', at: 5, tone: 'ok', payload: 'event: reply' },
      ],
      code: { at: 2, on: 'server', col: 0, row: 1, span: 2, file: EV, from: check, to: check + 2, key: ['readEntries', 'fail'] },
    },
  });
}

// ---- recap: the whole path again, with what each part is for --------------------------------------------------------
{
  const sources = [
    src('i1', 'server/server.mts', "    server.listen(port, '127.0.0.1', resolve);"),
    src('i2', 'lib/events.mts', '// Two plain files carry the chat: events.jsonl (viewer to Claude) and thread.jsonl (Claude to viewer).'),
    src('i3', 'cli/listen.mts', 'const { pollMs = 1000, heartbeatMs = 5000 } = deps;'),
    src('i4', 'cli/listen.mts', "// Code's Monitor tool, every line it prints wakes Claude. It prints each open viewer event (one with no reply and no"),
  ];
  const sentences = [
    framing('Behind the question where is the todo saved, each part has one job.'),
    claim('The oldguy server is a small Node server that listens only on 127.0.0.1.', 'i1'),
    claim('Disk keeps the whole chat in two plain files, events.jsonl and thread.jsonl.', 'i2'),
    claim('The listener looks for new lines every 1000 milliseconds.', 'i3'),
    claim('Each line it prints wakes Claude, which reads the code and answers.', 'i4'),
    framing('So: a local server, two files, and one poll.'),
  ];
  chapters.push({
    id: 'what-each-part-does', title: 'What each part does', sources, sentences, part: 'recap',
    scene: {
      kicker: 'recap · where is the todo saved?',
      title: 'What each part does',
      nodes: { server: 0, disk: 0, listen: 0, claude: 0 },
      rows: [
        { node: 'server', at: 1, k: 'listens on', v: '127.0.0.1' },
        { node: 'disk', at: 2, k: 'events.jsonl', v: 'questions' },
        { node: 'disk', at: 2, k: 'thread.jsonl', v: 'answers' },
        { node: 'listen', at: 3, k: 'looks every', v: '1000 ms' },
        { node: 'claude', at: 4, check: 'reads, answers', tone: 'ok' },
      ],
      marks: [{ node: 'claude', at: 4, tone: 'ok' }],
      edges: [
        { from: 'server', to: 'disk', at: 2, payload: 'appendLine' },
        { from: 'disk', to: 'listen', at: 3, payload: 'new lines' },
        { from: 'listen', to: 'claude', at: 4, payload: 'evt_7' },
      ],
      code: { at: 1, on: 'server', col: 0, row: 1, span: 2, file: 'server/server.mts', from: lineOf('server/server.mts', "server.listen(port, '127.0.0.1', resolve);"), to: lineOf('server/server.mts', "server.listen(port, '127.0.0.1', resolve);"), key: "'127.0.0.1'" },
    },
  });
}

// ---- write the video folder ----------------------------------------------------------------------------------------
const lines = [
  '# How a chat question reaches Claude and comes back',
  'request: how does a question from the Chat tab reach Claude, and the answer come back',
  'flow: Chat tab -> POST /api/message -> events.jsonl -> oldguy listen -> Claude -> POST /api/reply -> thread.jsonl -> the tab',
  'starts: player/src/api/client.ts',
  'ends: player/src/api/stream.ts',
  `chapters: ${chapters.length}`,
  'example: the question "where is the todo saved"',
  '',
];
for (const c of chapters) {
  const scene = { ...c.scene, part: c.part, sentences: c.sentences.length };
  const html = !c.lanes ? flowScene(FLOW, scene, repo) : systemScene(SYSTEM, scene, repo);
  fs.writeFileSync(path.join(video, 'scenes', `${c.id}.html`), html);
  fs.writeFileSync(path.join(video, 'specs', `${c.id}.json`), JSON.stringify({
    id: c.id, title: c.title, sources: c.sources, sentences: c.sentences,
    scene: [{ piece: 'design', params: { file: `scenes/${c.id}.html` }, beat: 0 }],
  }, null, 2));
  const words = c.sentences.reduce((n, s) => n + s.text.split(/\s+/).length, 0);
  lines.push(`## ${c.id} — ${c.title}`,
    ...c.sources.map((s) => `sources: ${s.id} ${s.file} ${s.lines[0]}-${s.lines[1]} "${s.quote.trim()}"`),
    ...c.sentences.map((s, i) => `${i} ${s.kind}${s.source_ids.length ? ' ' + s.source_ids.join(',') : ''}  ${s.text}`),
    `part: ${c.part}`, `picture: design: ${c.lanes ? 'systemScene' : 'flowScene'}`, `words: ${words}`, '');
}
fs.writeFileSync(path.join(video, 'sources.json'), JSON.stringify(chapters.flatMap((c) => c.sources), null, 2));
fs.writeFileSync(path.join(video, 'script.md'), lines.join('\n'));
console.log(`wrote ${path.relative(repo, video)}: ${chapters.map((c) => c.id).join(', ')}`);

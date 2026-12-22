# Code Walkthrough

A deep dive for someone who wants to know how a feature really works, and what it does when something goes wrong. One
example travels through it. Each chapter has **one idea, and a picture made for that idea**. With the sound off, the
pictures alone must teach it. **On the left is the drawing, on the right a code editor**, and they move together: the
code is explained line by line and run by hand with real values, while the drawing shows what each line does to the
thing we follow. One off-screen narrator speaks; captions are a track the viewer turns on, never drawn. The cited
`file:line` shows small at the bottom left (the template draws it: keep y > 1020 free there).

The video is as long as full detail needs. Never drop a break, a line that decides something, or a second run to save
time; cut repetition instead.

Two things made earlier walkthroughs useless, and this template exists to stop both:

- **Every chapter was the same boxes and arrows, or a page of text panels.** Loading, checking and disagreeing all looked alike, and the voice
  carried the meaning. Viewers with the sound off could answer almost nothing.
- **Only the happy path was shown.** Nobody could say what happens at the time limit, on a second call, or after a
  crash, though that is most of what a deep dive is for.

## 1. The break list, before any script

After the verify step, hunt the code for every way the feature stops, refuses, repeats, runs out or dies. Read every
early return, `except`/`catch`, limit, timeout, retry, lock, transaction edge and "already done" check on the path.
Write `.oldguy/<slug>/breaks.json`:

```json
{"breaks": [
  {"id": "mail-server-down", "kind": "outside", "chapter": "the-reminder-goes-out",
   "q": "The mail server refuses the reminder on the first try. What happens to it?",
   "ends": "It goes back in the queue and is tried twice more, then marked failed.",
   "kept": "The row and its text stay; the send time is cleared.",
   "file": "app/mail.py", "line": 88}],
 "none": {"repeat": "each reminder has its own row, so nothing can arrive twice"}}
```

| Kind | Hunt for |
|---|---|
| `limit` | every cap, timeout, budget and pool: who is turned away, and what happens to work already under way |
| `repeat` | the same request twice: at the same moment, and after the first one finished |
| `empty` | nothing found, nothing sent, a field missing: is it accepted, refused or marked? Ask it of every search and list that a check reads. |
| `refused` | a check says no: who hears it, how many more tries, what is recorded |
| `outside` | a service it calls fails halfway: what was already written, and what is lost |
| `crash` | the process dies at the worst moment: what a reader sees then, and who cleans up |

- **Follow the state, not the error.** `kept` is found by reading what was saved before that line, and in what order:
  what is cleared first, what is overwritten, what survives.
- When two checks could both stop the same request, find out which one the code reaches first.
- Two rules can meet in one case (a limit during a retry). List the ones a user would really hit.
- A kind with nothing in the code goes under `none` with the reason. `oldguy lesson` refuses a list that skips a kind.
- Every break listed gets shown. If there are many, add chapters; order them by how much their ending would surprise.

## 2. The chapters

**The first chapter is the context, with no code in it.** A viewer who knows nothing about this product must be able to
say, from that one picture:

1. **What goes in**: the real thing, drawn (the reminder in the outbox), not the code's word for it.
2. **What comes out**: a real result, with its value.
3. **Who wants it and why it matters**: what a wrong or missing result costs them.
4. **What stands in between**, in one plain phrase, and why it is hard, slow or costs money.

Then show the whole route once, as one picture. Then one chapter per idea, in the order the
example meets them, and close on a recap line of at most twelve words that the pictures have earned.

- **The code's words are not the viewer's words.** "Line", "row", "task", "job" and "run" mean nothing yet. Say the plain
  word first, tie the code's word to it once on screen ("one row = one product; the code calls it a line"), and go on
  using the plain word. What travels is drawn as the thing itself, never as a tag with an internal name ("Line 1").
- **Every later chapter also shows its own "goes in" and "comes out"**, and says why this step exists before any code runs.
- A chapter's title states its idea ("A reminder is never sent twice"), not its topic ("Queue, send, mark").
- The kicker names the feature and the example, never a word from this guide ("today", "walkthrough", "recap").
- Give the most time to what is most surprising. A step that does what anyone would expect gets half a sentence.
- Tell a break inside the chapter whose idea it belongs to, right after the normal case it departs from.
- Give the running example a short name (`example: the dentist reminder`), so it is easy to say and to show.
- Lines are at most 24 words, each chapter is 30 to 100 seconds with at most fourteen sentences. Every rule of
  `references/teaching.md` holds, except those limits and that a label may have up to 12 words.
- Talk through the code as a colleague at the same screen would: what this line does, what the value is now, so what
  happens next. One or two lines of code per sentence. Never read the code aloud.
- Claims cite the code line that does the thing. A number on screen comes from the code or a real run.

## 3. The picture

For each chapter, finish this sentence before drawing: **"With the sound off, the viewer sees that ___."** If the blank
is a name ("the queue"), there is no picture yet. If it is a statement ("a second click finds the seat already taken"),
draw exactly that statement: the seat map, both clicks, the taken seat, what the second person sees.

Let the idea choose its form. A limit on how many run at once is a chart of slots over time. A row of checks is a row of
doors, each with its own way out. Something remembered is a record that fills in, and is still there after the crash.
Two orders of events are two timelines, one above the other. A choice between near-equals is the two of them side by side with
the one difference lit. These are examples of the move from idea to form, not a list to pick from, and two chapters
in a row should not have the same form.

- **Show the outcome, in words, where it happens.** When something ends, the picture says how, in a short plain
  phrase ("sent back to the shop", "seat released"), next to the thing it happened to. A colour, a cross or a
  code name alone says nothing to someone who doesn't know the system.
- **Every break in the list has its ending on screen**, in an element marked `data-og-break="<id>"`, showing both how it
  ends and what is kept. Show it on the same objects as the normal case: the same row, now after the crash.
- **Name whose it is.** Two values that disagree each carry the name of who gave them.
- **Real things, not stand-ins:** the ticket, the message, the row with its fields, the file's own words.
- **Draw it, don't write about it.** At most 60 words are drawn in a scene (the editor does not count), and `oldguy
  lesson` counts them. A row of bordered boxes with sentences inside is a page of text, not a picture.
- **Never open on empty frames.** Things that come later are absent, not outlined boxes waiting to be filled.
- **Fill the space.** With an editor the drawing has x 60 to 940; without one, the full 1920x1080. Text is at least 26 px.
- Everything stays until its idea is over; the newest is bright, older things dim to about half and stay readable. When a
  chapter needs the room, clear the finished part in one move and carry the example over.

### The look: a transit map with real objects on it

White ground, dark ink, bold flat colour. No gradients, shadows or outlined panels. Colours are the stage's variables
only, never hex values.

- **Work travels on tracks**: lines 22 px wide (`--cw-blue`, `--cw-green`, `--cw-orange`, `--cw-violet`), round stops in white
  with a
  10 px `--cw-ink` ring, and what travels as a small drawing of the real thing in a white disc with an 8 px `--cw-ink`
  ring, its plain name under it. It really moves along the track, on the sentence that says so.
- **Where it can go is a real branch.** A good end is a stop with its name. A failure is a `--cw-red` track to a dead
  stop (a thick bar across the end), with how it ended in words beside it. Waiting things are `--cw-wait` on a siding.
- **Objects for what a track can't say**, drawn flat in `--cw-ink`: a shelf for saved things, cardboard boxes
  (`--cw-card`, `--cw-card-edge`) for results, a bench under a lamp (`--cw-glow`) for a model at work, a door that shuts
  for a limit, a clock, a rubber stamp for a verdict, a ledger page for a record. Draw the domain's own things too.
- A map in every chapter is as dull as a box in every chapter: use the track where something travels, a scene of
  objects where something is kept, compared or judged, and mix them.
- Fonts are `var(--og-font)` and `var(--og-font-mono)`. The renderer silently replaces a system font.
- What is finished stays at full strength where it ended. Fading a coloured tag makes its name unreadable.

### The code editor and the dry run

At least half the chapters have one. `examples/editor.mjs` draws it and reads the code from the repository; its header lists
every option.

```js
import { codeEditor } from '<plugin root>/templates/codewalk/examples/editor.mjs';
const ed = codeEditor(repoRoot, { file: 'app/mail.py', show: [[88, 91], [97, 99]], run: 'the dentist reminder, try 2',
  vars: ['tries', 'status'], steps: [
    { at: 1, lines: [88, 88], note: 'Read how often it was tried.', set: { tries: ['1', 'one failed try so far'] } },
    { at: 2, lines: [89, 89], note: '1 is under 3, so this is true.' },
    { at: 3, lines: [97, 97], note: 'Back in the queue.', set: { status: ["'queued'", 'will be tried again'] }, skip: [[90, 91]] }] });
// in the scene: <style>${ed.css}</style> ... ${ed.html} ... and ${ed.js} first in the timeline
```

- **Few lines, large.** 3 to 8 lines that make one decision: the check, both its ways out, what is saved. Code is 28 px, so
  it can be read in a small window. Leave out logging, types and anything the drawing already says; a longer decision
  takes another chapter.
- **Every value says what it means** in plain words beside it (`'success'`, it already has a code).
- **Every line that matters gets its own step**, on the sentence about it: what it does, and the values after it. A
  condition's note says whether it is true this time, and why, with the values in it.
- **Run it twice when a check can go both ways**: the normal case, then the break, on the same code (`reset: true`). The
  lines the second run skips are marked "not run". That contrast is what makes a branch understood.
- **Values are real**: from the example, a test or a recorded run. Never invent a value the code could not produce.
- **The drawing answers the code.** On each step something on the left changes: the tag moves, the door shuts, the row
  is wiped. If nothing on the left would change, the step is a detail: fold it into the next one.
- A chapter with no decision in code (the opening, the overview, the recap) has no editor and uses the full frame.

Write each scene by hand as `scenes/<id>.html` ([visuals.md](../../skills/oldguy/references/visuals.md) section 3 has the
file rules and the timing calls). `examples/dry-run.mjs` is a whole chapter in this look, drawing, editor and motion.

**Icons.** `icons/` has one folder per source, and an icon is named `<folder>/<name>`. `icons/SOURCES.md` lists
every one; `oldguy`'s refusal names the closest when a name is wrong.

| Folder | What | Examples |
|---|---|---|
| `aws/` | AWS architecture icons | `aws/s3`, `aws/efs`, `aws/lambda`, `aws/sqs`, `aws/ecs`, `aws/rds`, `aws/api-gateway`, `aws/cloudfront` |
| `gcp/` | Google Cloud icons | `gcp/cloud-run`, `gcp/cloud-storage`, `gcp/pubsub`, `gcp/cloud-sql`, `gcp/filestore`, `gcp/gke` |
| `azure/` | Azure architecture icons | `azure/functions`, `azure/blob`, `azure/service-bus`, `azure/cosmos-db`, `azure/aks`, `azure/files` |
| `brand/` | logos of products and frameworks | `brand/redis`, `brand/postgresql`, `brand/docker`, `brand/supabase`, `brand/vercel`, `brand/fastapi`, `brand/celery`, `brand/stripe` |
| `generic/` | drawn for oldguy | `generic/server`, `generic/database`, `generic/queue`, `generic/cache`, `generic/file`, `generic/memory`, `generic/worker`, `generic/browser`, `generic/phone`, `generic/user` |

Give every node and lane the icon of what it really runs on, as the code or the config says (a Redis URL, a boto3
client, an EFS mount, a Dockerfile). A logo only names its own service; when the code does not say, use a
`generic/` icon. The cloud icons keep their vendors' colours; `brand/` and `generic/` take the scene's.

## 4. The mute check, before any render

You know the answers, so you cannot judge your own pictures. For each chapter, after narrating:

1. Take one snapshot per sentence, near its end when everything has arrived (visuals.md section 4), and look at them
   yourself for overlaps, clipped text and empty space.
2. Give a fresh subagent only the snapshot files and the `q` of each break in that chapter, plus one question of your own on the chapter's idea. For the first chapter, ask instead: what goes in, what comes out, who wants it and why, and what does
   each word on screen mean? Tell it: use only the pictures, open nothing else, answer how it ends and what is kept, say NOT
   SHOWN rather than guess. Run one subagent at a time.
3. Compare its answers with `ends` and `kept`. Anything vague, wrong or NOT SHOWN is the picture's fault: fix the
   scene (not only the voice), redo the chapter, and ask another fresh subagent.
4. Record each pass in `.oldguy/<slug>/mute.json` as `{"<break id>": true}`. `oldguy render` refuses a chapter with a
   break that is not there. After redoing a chapter, take its breaks out until they pass again.

## 5. When the idea is a route: the ready builders

`flowScene` and `systemScene` draw services and lanes with arrows. Use one when the chapter's idea is the route itself
(what calls what, what travels between services), and at most once in a feature video. Architecture mode uses them
throughout. They return a scene file's text:

```js
import { flowScene } from '<plugin root>/templates/codewalk/examples/flow.mjs';
fs.writeFileSync(`scenes/${id}.html`, flowScene(FLOW, { part: 'how', kicker, title, sentences: n, nodes, edges, rows, code }, repoRoot));
```

**`flowScene`** (FLOW: `{ nodes: [{ id, label, icon, kind, col, row, note? }] }` on a grid of up to 4 columns and
3 rows; each node keeps its place in every chapter, the way a map does). A chapter shows some nodes (`nodes:
{ id: at }`), fades the ones a design no longer needs (`dim`), and adds:

- **`edges`**: at least one, each with its `payload` in its real shape. A chip with the payload runs the arrow, and
  the target gains an `in ▸` row.
- **`rows`** inside a node: what it holds (`{ k: '7f3a9c', v: 'John' }`), a field, a setting (`{ k: 'TTL', v:
  '900 s' }`), or a check it makes (`{ check: 'signature', tone: 'ok' }`).
- **`marks`**: turn a node red on the sentence it becomes the bottleneck, green when it saves the day.
- **`stat`**: one big number in a free cell, said first and sourced ("1000 ms", "every poll").
- **`code`**: 2 to 6 real lines in free cells (`span` cells wide), with `key` lit, and `on` the node that runs them:
  the panel takes that node's colour and says "runs on <node>". Every `flowScene` walkthrough chapter has one.

`flowScene` refuses no edge, an edge with no payload, a node that is not a running part, a node with no icon, a
missing icon, two nodes in one cell, and any text that would not fit its box.

**`systemScene`** draws walkthrough chapters in lanes, as below. It needs an icon on every lane and at least one
`code` item, in the lane that runs it.

`systemScene` draws lanes for a stretch about state inside a few parts: many reads and writes, data cards, memory.
`examples/sample-make.mjs` uses both.

`systemScene` refuses a chapter that does any of these:

- has no `step` (what the code does);
- has no `hop` (what moves from where to where), or a hop with no `payload`;
- has a `data` card with no fields, or a lane that is not a running part;
- has code that is typed rather than read: `code` items take `file`, `from` and `to`, and are read from the
  repository;
- overfills a lane, or has a label, lane note or field value that does not fit. It refuses rather than clip the
  text: widen that lane for this chapter (`widths`), shorten the text, or split the chapter.

How to use the items well:

- **`step`** gives a short plain label of at most six words, plus the real `call` (`handleMessage`,
  `POST /api/message`, `arq.enqueue_job(spec.queue, id)`). Steps are numbered in the order they appear, so the
  viewer can count the path. Use `tone: 'fail'` for the failure path, `'commit'` for a transaction boundary, `'ok'`
  for the happy end, and `'ui'` for what the user sees or clicks.
- **`data`** is what is held or saved: a table row, a file line, an object in memory, a cache key or a queue item.
  Give it the real name (`jobs`, `events.jsonl`, `printed`), `where`, the `op`, and two to four fields with their
  real names. Bring in a value later with a field's `at` (the id, filled in on the sentence that assigns it). Use
  `where: 'memory'` (dashed outline) for anything that dies with the process.
- **`code`** shows 1 to 6 whole lines, with `key` set to the few characters the sentence is about, in the lane
  that runs it. Keep it to short lines; long code belongs to a `code` chapter, where it has the width. Code is on
  screen in at least half the chapters across the video.
- **`hop`** is the example moving. Its `payload` is the data in its real shape (`{ type, text }`, `job id`,
  `{"id":"evt_7",…}`). Draw a hop for every hand-off between lanes, and for every write to a store or read from one.
- **`note`** is one short reason or limit ("only the id travels; the row is the blueprint").
- **`laneNotes`** says what an idle lane is doing this chapter ("idle: waits on the queue", "not involved").
- **`lights`** frames earlier items again: the cause during a failure, and every stop during the recap.
- **`widths`** gives this chapter's lane weights. Widen the lane where the work is now (the API in one chapter, the
  worker in the next). A lane wide enough for two columns flows its items into a second column when the first column
  is full. Splitting the chapter usually reads better than filling two columns.
- **`done: true`** puts something that an earlier chapter made on screen, dimmed, from the first frame. Use it so
  that a chapter opens where the example is (the saved line that the server now reads).

**Architecture mode.** When the request is about the whole system ("walk me through our architecture", "how is
this app built", "overview and then each service"), not one feature, write `mode: architecture` in `script.md`
beside the `example:` line. The parts become:

| Part | It answers | Drawn with |
|---|---|---|
| `today` | What does the system do for its users? | `flowScene` on the overview `FLOW` |
| `how` | The overview: every service once, and the one request (the example) that crosses them. | `flowScene` on the overview `FLOW` |
| `zoom` | One chapter (or two) per service, in the order the request reaches them: what is inside it, how its parts hand off, and the code or config that runs there. | `flowScene` on that service's own `FLOW`, with `inside` and `code` |
| `recap` | The overview again, each service with its job, what it holds, and the setting that shapes it. | `flowScene` on the overview `FLOW` |

A zoom chapter draws the service's own parts (its modules, its workers, its tables) as a FLOW of their own, and
the services it talks to as nodes at the edge. `inside: { map: FLOW, node: 'api', col, row }` keeps the overview in a
free cell of the grid
(`col`, `row`), small, with that service lit, so the viewer always sees where in the system they are. Leave the
top-right band free: the template's `file:line` chip is there.

```js
const SERVER = { nodes: [/* the server's own parts, and the services it talks to at the edge */] };
flowScene(SERVER, { part: 'zoom', kicker, title, sentences: n, inside: { map: FLOW, node: 'server', col: 3, row: 1 },
  nodes, edges, code: { at, on: 'handler', col: 0, row: 1, span: 3, file, from, to } }, repoRoot);
```

Zoom into the services
in the order the example request reaches them, so the deep dives still follow one path. In this mode the example
needs to be named in only 30% of chapters (the overview, the recap, and the zooms it passes through); each zoom
names its own service instead. The overview `FLOW` is the 4 × 3 grid: group a system with more parts ("workers",
"the data stores"), and open each group in its zoom.

**Gate:** `breaks.json` covers every kind or says why not, `oldguy lesson` passes, each chapter's picture was drawn for its own idea and states each break's ending in words, and a fresh viewer with only the snapshots answered every break (`mute.json`) before its chapter was rendered.

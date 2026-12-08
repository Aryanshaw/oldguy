# Code Walkthrough

A deep dive for someone who wants to know how a feature really works, not just its list of steps. It goes from the
outside in: what the feature does today, how it works, then the walkthrough, and a recap. In the walkthrough the
code and the infrastructure are one picture: each step shows the hop (what moves, in its real shape), the lines of
code that make it, and the service they run on or touch, with its real icon and the facts that matter there (the
bucket, the expiry, "this temp dir is on EFS"). One example travels through all of it. Every move is an arrow, and
the item at its end shows what it was handed (`in ▸ {type, text}`). Every place something is saved is drawn with its real fields. One off-screen
narrator speaks. The line being said shows as a caption under the board, and the cited `file:line` shows as a chip at
the top right. The template draws both. Never draw them in the scene.

The thing this template fixes: a walkthrough that is only a pile of step boxes. A viewer can't see from that
what moves, what each step gets as input and gives as output, or where the state lives. Every chapter here answers
all of these on screen.

## 1. The four parts

Every codewalk video tells these parts, in this order (`template.json` lists them, and `oldguy lesson` refuses a
video that skips one or goes back). Each part is one or more chapters:

| Part | It answers | Drawn with |
|---|---|---|
| `today` | What does the feature do for the user right now? One real use, start to end, from outside. | `flowScene` |
| `how` | Which parts does it take, and what passes between them? The whole path once, no detail. | `flowScene` |
| `walkthrough` | Each hop, one after another: what travels, the code that sends or handles it, the service it runs on or touches, and what is read, written or kept in memory there. | `flowScene` with `code`, or `systemScene` |
| `recap` | The whole path again, with what each service is for, what it holds, and the setting that shapes it (a TTL, a poll, a mount). Ends on the recap line. | `flowScene` |

Most chapters are `walkthrough`. A walkthrough chapter follows 1 to 3 hops of the path, in order. An upload, for
example: client → API (`POST /uploads`) → S3 signs a URL (`generate_presigned_url`, expiry 900 s) → back to the
client → the client PUTs the file to S3 → 200; each hop is drawn on the services it crosses, with the line of code
that makes it beside the service that runs it.

**Which builder.** `flowScene` when the hop crosses services (client, API, a cloud service): the services keep
their places on a map, and the code panel sits beside the one that runs it. `systemScene` (lanes) when the stretch
is about state inside a few parts: many reads and writes, data cards with their fields, what is kept in memory.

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
``` Zoom into the services
in the order the example request reaches them, so the deep dives still follow one path. In this mode the example
needs to be named in only 30% of chapters (the overview, the recap, and the zooms it passes through); each zoom
names its own service instead. The overview `FLOW` is the 4 × 3 grid: group a system with more parts ("workers",
"the data stores"), and open each group in its zoom.

## 2. Before the storyboard: the walk sheet

After the verify step, write `.oldguy/<slug>/walk.md`, one row for each hop the example makes. Read the code until
you can fill every column from it. Leave nothing to guess:

```
| # | from → to | trigger | what travels (real shape) | code (file:line) | reads / writes (where, name, fields, op) | kept in memory / cache | output | if it fails |
| 1 | page → api | click Send | POST /api/message {type, text} | client.ts:65 | – | – | 200 {event} | 400, nothing saved |
| 2 | api → disk | appendEvent | {"id":"evt_7","ts",…} | events.mts:176 | events.jsonl APPEND id,type,text | – | the event | entry too large: 400 |
```

- **Lanes come from the "from → to" column, not from the story.** A lane is a process, a store or a service:
  `client, service, worker, queue, cache, db, file, memory, model, external`. A lane is never a chapter topic like
  "Exam", "Judge" or "Tests". When a part has an inner engine worth showing (a planner inside the API), give it a
  step in that lane, not a lane of its own.
- **"What travels" is the real shape:** the route and body keys, the function's arguments, the queue item, the
  event's JSON keys. Write the field names that the code uses.
- **"Reads / writes"** names the table, file, cache key or in-memory object, the fields that are touched, and the
  operation (READ, INSERT, UPDATE, APPEND, SET, DELETE, GET). Note transactions too: what commits together, and when.
- **Memory and cache count.** A `Set` of seen ids, a cached summary, a module-level registry and a lock are all
  state. Each one gets a `memory` or `cache` data card the first time it matters.
- **The failure column** gives one failure path for each chapter that has one (what catches it, what the caller sees).

Under the table, one line per service the path touches: what it really is (and its icon), its job, what it holds,
where it is mounted or reached, and each setting that shapes it, with the file and line that sets it. Read the
config as well as the code: a mount in a task definition, a bucket in an env file, a TTL in a settings module.

```
- Redis (brand/redis): sessions; holds session id -> user id; TTL 900 s (auth/session.py:41)
- EFS (aws/efs): mounted at /mnt/efs (infra/task.json:22); tempfile.mkdtemp(dir=TMP) writes there (files/tmp.py:9)
```

Each walkthrough chapter is a slice of 1 to 3 consecutive rows. The storyboard follows the walk sheet in order, and
each service's facts show on the hop where they matter, not in a list of their own.

## 3. The script

Write the usual one-narrator script (no `speaker`), with all the rules of `references/teaching.md`. Then add these:

- **A sentence follows the data, not the file.** A good sentence says what comes in, what is done to it and where
  it goes: "The server hands the question to appendEvent, which gives it the id evt_7." A bad one only reads out a
  function: "Then appendEvent is called."
- **Say each hop's payload aloud once, in plain words**, on the sentence where its arrow is drawn ("as a type and a
  text"). The arrow shows the exact shape.
- **Say where state lives** on the sentence that writes it ("one line at the end of events.jsonl, a plain file on
  disk"; "in memory, so it is gone when listen restarts").
- **Chapter order:** a chapter that writes something to a store comes before the chapter that reads it. Put the
  failure path after the happy path it branches from, and give it its own chapter when it has a recovery (a retry, a
  reaper, a rollback).
- **Open from outside, close with the recap.** The `today` chapter shows the feature as the user meets it. The
  `how` chapter names every part once while it comes in ("five parts: the page, the server, a file on disk, the
  listener, and Claude"). The `recap` chapter ends on a recap line of at most twelve words ("So: a local server,
  two files, and one poll.").
- **Say the code and the service together.** "The API calls generate_presigned_url, and S3 signs a link that
  works for 900 seconds." "The file is opened in a temp dir, and that dir is on EFS, so every worker sees it."
- **Numbers need a source.** A setting on screen (a TTL, a poll interval, a timeout) comes from a file and line,
  and the voice says it before it shows. Never show a speed or a load the code does not set.
- Lines are at most 24 words (the template's cap), and each chapter is 30 to 60 seconds. Keep to at most eight
  sentences. A long flow takes more chapters, never longer ones.
- **Claims cite code**, the file and line that does the thing. A design doc or a spec may give a framing sentence
  its words, but it never backs a claim about what runs.
- **The running example is in plain text on screen** in every chapter: in a step label, the kicker or the title.
  Values inside `call`, `code` and data fields don't count, because the lesson check reads only plain text.
## 4. The picture: `examples/flow.mjs` and `examples/system.mjs`

Draw every chapter with these two builders, by its part (section 1). Do not write your own scene generator: the
reply-scorer video that this template replaces was a home-made generator that met every written rule and still
taught nothing. `examples/sample-make.mjs` is the full sample, all four parts: its script, sources, specs and scenes.

```js
import { flowScene } from '<plugin root>/templates/codewalk/examples/flow.mjs';
import { systemScene } from '<plugin root>/templates/codewalk/examples/system.mjs';
const FLOW = { nodes: [...] };     // ONE map of the services, shared by every flowScene chapter
const SYSTEM = { lanes: [...] };   // ONE set of lanes, shared by every systemScene chapter
fs.writeFileSync(`scenes/${id}.html`, lanes
  ? systemScene(SYSTEM, { part: 'walkthrough', kicker, title, sentences: n, items, hops }, repoRoot)
  : flowScene(FLOW, { part, kicker, title, sentences: n, nodes, rows, edges, code }, repoRoot));
```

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

Put the generator script in `.oldguy/<slug>/` (hard rule 10). The spec's scene is the usual single design piece:
`{"piece": "design", "params": {"file": "scenes/<id>.html"}, "beat": 0}`.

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

The look is the oldguy brand: the scene kit's colours (`--og-*`), near-black lanes, and yellow for what is new.
Never restyle it. This template is denser than `visuals.md` allows (more than seven things on screen, 24 to 30 px
text). That is on purpose: the lanes keep it readable.

The chapter shows the same lanes every time, drawn empty first. Things come in on their sentences and stay. The
newest is framed in yellow, and older things dim a little. Each chapter starts over, with what earlier chapters
made shown again from beat 0 when this chapter needs it (the saved row that the worker now reads).

## 5. Before narrating

Run `oldguy lesson`. Then look at the snapshots, one per sentence ([visuals.md](../../skills/oldguy/references/visuals.md)
section 4), and ask the deep-dive questions of every frame. A viewer who pauses on any sentence must be able to
answer each one from the screen:

1. Which part is running right now? (the lit lane and step)
2. What did it get, and in what shape? (the item's `in ▸` row: the payload of the arrow coming in)
3. What does it do with it? (the step's call or the code's lit key)
4. What does it save, and where? (a data card: name, fields, op, and memory, file or database)
5. What leaves, and to where? (the next arrow and its payload)

If a frame can't answer its sentence's question, fix the scene. Don't fix it with more words.

**Gate:** `oldguy lesson` passes with the four parts in order (today, how, walkthrough, recap; or today, how, zoom, recap with `mode: architecture`, every zoom with `inside` on the overview `FLOW` and its code), every chapter is drawn with `flowScene` from one shared `FLOW` (plus one per zoomed service) or `systemScene` from one shared `SYSTEM`, every walkthrough chapter shows the hop, the code that makes it and the service it runs on together, every node and lane has the icon of what it really runs on, `walk.md` has a row for each hop with its payload, its reads and writes, and its failure plus one line per service with its sourced settings, every store the flow touches is drawn with its real fields, no sentence has a `speaker` or is over 24 words, and each chapter aims for 30 to 60 seconds.

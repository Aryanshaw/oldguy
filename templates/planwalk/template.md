# Plan Walkthrough

For someone who has never seen the plan and wants to understand it. Afterwards they can explain it and name the first
step. It teaches only: no verdict, no advice, no risk the plan does not state. On the left a drawing and the trail of
steps, on the right the plan's own text, lit line by line.

## 1. What goes in script.md

Besides the usual top section, three kinds of line:

- `plan: <path from the project root>`: the plan itself. A pasted plan, or one from outside the project, is saved first
  as `.oldguy/<slug>/plan.md` (a PDF or other document as a text copy) and named here. Never edit a plan already in the
  project.
- `example: <one concrete thing>`: an order, a request, a box, taken from the plan. If the plan has none, a plainly
  generic one.
- `skip: <heading>`: one line for each section the video does not show (an appendix, a change log). A section is a `##`
  or `###` heading, or a later `#`, with text of its own; a claim shows the section it starts in.

Read the whole plan before the storyboard. Every claim cites the plan and nothing else.

## 2. The chapters

| Part (`data-og-part`) | Chapters | What the viewer learns |
|---|---|---|
| `problem` | one | Who it hurts and what happens today. |
| `basics` | one | Two to four ideas needed before the plan makes sense. |
| `map` | one | The whole plan as one trail. Say once that it is not built yet, and name what is skipped. |
| `step` | one each | What it is, why, what it produces, what it depends on. |
| `done` | one | What success looks like, the risks and open questions the plan states, and a recap. |

For a spec, a step is each piece or decision, in the document's order. If you use `trail`, it holds at most seven stops, so group
small steps into named stages. Step chapters go through the plan in its own order.

When the plan leaves something out, make nothing up:

| Missing | What the video does |
|---|---|
| Who it hurts, or what happens today | `problem` opens on what the plan sets out to do. |
| A reason for a step | The chapter gives what, produces and depends on, and no reason. |
| A measure of done, risks or open questions | `done` recaps the steps and leaves that out. |

## 3. Sentences

- `claim`: says what the plan says. Its source quotes the plan exactly. A sentence that sums up a section cites the
  whole section, so the whole section lights up.
- `basics`: general background the plan never states ("A deposit is money paid before you get the thing."). No source.
  In the `basics` part, and at most one in a step chapter that needs a new term. The page says it is not from the plan.
- `framing`: a greeting or a link. The last lit lines stay lit.
- Say the plain word. A code name stays on the plan page; bring at most three new ones into a chapter's sentences.
- A number drawn on the left (also in a stop's name) must already have been said, written in digits.

## 4. The scene

One scene per chapter, a `design` piece at beat 0:

```js
import { planPane } from '<plugin root>/templates/planwalk/examples/plan-pane.mjs';
import { trail } from '<plugin root>/templates/planwalk/examples/trail.mjs';

const pane = planPane(repoRoot, { file: 'docs/plan.md', sentences, sources, progress: { at: 3, of: 5 } });
const steps = trail({ stops: ['Find a farm', 'Take orders', 'Pack boxes'], done: 2, current: 2 });
const html = `<style>${pane.css}${steps.css} /* your picture's styles */</style>
<div data-og-part="step"></div>
<div class="og-kicker">Step 3 of 5</div><div class="og-title">Pack the first boxes</div>
<!-- your picture: anything you like, left of the preview (which starts at x 1170) -->
${steps.html}
${pane.html}
<script data-oldguy-timeline>
${pane.js}
// your picture's tweens, on the sentences about them: tl.to("#id", {...}, beat(2) + 0.3);
</script>`;
```

- **The left side is yours.** Choose whatever explains this plan best: the idea, the style, the colours, the layout and
  the motion. A scene, a map, characters, a machine, a chart, anything HTML, CSS and SVG can draw. It only has to name
  the running example and change on the sentence about the change.
- **The trail is a helper, not a rule.** Use it, or show where the viewer is in your own way. If you use it, it appears
  from the `map` chapter on: `done: 0, current: null` on the map, all done in `done`, and dashed means "not explained
  yet".
- **A long section** is cut in the preview to the lines near each claim and its quote. If the builder says the preview
  is too big, cite fewer places or split the chapter.
- **The preview** takes `progress` only in step chapters. It lays out and lights everything from `sentences` and
  `sources`; write no tweens for it.
- Labels are short: the page on the right already has the words.

## 5. Before rendering

Run `oldguy lesson`. It names a section never shown, steps out of order, a claim that cites something else and a
misplaced `basics` sentence. Then look at each chapter's snapshots: the lit line matches the sentence being said, and
the picture shows what that line means.

**Gate:** `lesson ok`, and in the snapshots of every chapter the lit line matches the sentence and nothing overlaps.

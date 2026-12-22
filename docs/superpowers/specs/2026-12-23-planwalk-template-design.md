# Plan Walkthrough template (`planwalk`)

Date: 2026-12-23. Status: approved 2026-12-23.

## Goal

A video that teaches a written plan from the basics, for someone who has never seen it. Afterwards they can explain it
and name the first step. It works for implementation plans, specs, and product or business plans.

It teaches only. It gives no verdict and adds no risks of its own.

## The story

Every video has these parts, in this order (`parts` in `template.json`):

| Part | What the viewer learns |
|---|---|
| `problem` | Who it hurts and what happens today. |
| `basics` | The two to four ideas needed before the plan makes sense. |
| `map` | The whole plan as one trail. |
| `step` | One chapter per step: what it is, why, what it produces, what it depends on. |
| `done` | What success looks like, the risks and open questions the plan states, and a recap. |

For a spec, a "step" is each piece or decision, in the document's order. The trail shows at most seven stops, so a
large plan groups its steps into named stages.

**Walking the whole plan.** The `step` chapters cite the plan in document order. Every `##` and `###` section with text of its own
(and a later `#`) is cited by a claim that starts in it, in a chapter other than the map, or listed in `script.md` as `skip: <heading>`, and the map chapter says what is skipped. The lesson check
enforces both.

**When the plan leaves a part empty, nothing is made up:**

| Missing | What the video does |
|---|---|
| Who it hurts, or what happens today | `problem` opens on what the plan sets out to do. |
| A reason for a step | The chapter gives what, produces and depends on, and no reason. |
| A measure of done, risks or open questions | `done` recaps the steps and leaves that out. |

**The running example** is one concrete thing from the plan (an order, a request, a box), drawn and named in the
left-hand picture. If the plan has none, a plainly generic one is used.

**Basics.** The `basics` part explains two to four ideas. A `step` chapter may add one `basics` sentence when it needs a
term not yet explained.

A plan that is not built yet is said to be so once, in the `map` chapter.

## The screen

16:9 only. The chosen look is [Trail](2026-12-23-planwalk-trail.png).

- **Left (about 1150 px):** the step's title, a drawn picture of what the current sentence means, and the trail along
  the bottom. Finished stops are mint, the current one coral, later ones dashed. Each scene is drawn by hand for its
  plan.
- **Right:** the plan preview, a cream page showing the plan's own text with its real line numbers.
- **Colours:** ground `#10362B`, ink `#FBF4E2`, mint `#7FD8A6`, coral `#FF6B4A`. Text for later steps is `#8FB3A5`,
  lighter than in the still so that it passes the contrast check.
- **Fonts:** Montserrat and JetBrains Mono, which the renderer already uses for `codewalk`.

## How the preview follows

- On each sentence, the lines that sentence cites light up, and the quoted words get a stronger mark.
- A sentence that sums up a section cites the whole section, so the whole section lights up.
- The page scrolls so the quoted words sit about a third of the way down. Other sections are faded with a solid lighter
  colour, not opacity.
- On a greeting or linking sentence (`framing`), the last lit lines stay lit.
- A bar across the top shows which step of how many.
- On a `basics` sentence nothing lights up, and the page reads "background, not from the plan".

The highlight comes from the chapter's own `sources`, so nobody types line numbers twice and the preview cannot
disagree with the fact check.

Headings, lists and paragraphs are drawn as a readable page, and long lines wrap. The pane holds about 17 rows of 40
characters. Real plans in this project have lines up to 1,249 characters, so scrolling follows the quoted words, not
the line or section. A code block shows its first four lines and "N more lines", opening up when a sentence cites
inside it. In a long section, lines far from the cited place and its quote are cut the same way, so the scene stays
under its size limit. Tables show as plain text.

## Where the plan comes from

- A plan file inside the project is cited where it is. oldguy never edits it.
- A pasted plan, or one from outside the project, is saved first as `.oldguy/<slug>/plan.md` and cited there.
- A PDF or other document is saved as a text copy the same way.

In a `planwalk` video every `claim` cites the plan file. Where the plan gives no reason for a step, the video gives
none.

## What changes

New folder `templates/planwalk/`:

| File | Job |
|---|---|
| `template.json` | The parts above and `basics: true`. Lesson limits: `label_words` 12, `scene_words` 60, `sentences` 14, `code_share` 0, `dry_run` false. Pace: speed 0.9, 24 words a line, 30 to 90 seconds a chapter. |
| `template.md` | How to write the chapters and draw the scenes. |
| `stage.html` | Colours, fonts, title placement. Hides the source chips, since the preview shows the lines. |
| `examples/plan-pane.mjs` | Builds the preview from the plan file and the chapter's spec. Fails if a claim cites another file. |
| `examples/trail.mjs` | Draws the trail with finished, current and later stops. |
| `sample.mp4`, `sample.jpg` | A short sample made from a made-up vegetable-box plan. |

Small changes to shared code:

1. **A third sentence kind, `basics`:** general background with no source. `lib/audit.mts` accepts it only when the
   template sets `basics: true` (a new field, checked in `lib/template.mts` along with `code_share`). The lesson check
   allows it in the `basics` part, and once in a `step` chapter. The kind is also added to the types in `lib/chapter.mts` and `lib/word-times.mts`, the `scaffold` help text, and `verify.md`.
2. **`lesson.code_share`:** lets a template set the share of chapters that must show code. The default stays one half;
   `planwalk` sets 0.
3. **The preview's text is not counted** as words on screen. The lesson check skips anything inside an `<og-doc>` element.
4. **The plan coverage check** above, run for templates with `basics: true`.
5. **Skill docs:** `SKILL.md`, `scope.md` and `templates.md` learn that a plan can be the thing explained, that "walk me
   through this plan" or "explain this spec" picks `planwalk`, and that "never invent" applies to the plan's content.
   `template.md` notes that dashed means "not explained yet" here, not "not built yet".

## When something is wrong

- No plan file and nothing pasted: ask for it, once, and create no chapters.
- A claim cites a file other than the plan, or lines that do not hold the quote: the build fails and names the sentence.
- A `basics` sentence in another template or place: the audit or lesson check fails and names it.
- A plan section neither cited nor listed as skipped, or steps out of order: the lesson check names it.

## Limits

`basics` sentences are not fact-checked, because there is nothing in the plan to check them against. The on-screen note
tells the viewer this, and the lesson check limits where they can appear.

## Testing

- Audit: `basics` passes with `basics: true` and fails without it.
- Lesson: a misplaced `basics` sentence, a missed section or steps out of order fail; `code_share: 0` passes a video
  with no code; preview text is not counted.
- Template: the manifest is valid; the preview builder marks the cited lines and refuses another file.
- Sample: render it, run `hyperframes check` for overlap and contrast, and look at the snapshots.
- A real plan: render one step chapter of `docs/superpowers/plans/2026-10-07-video-templates.md` (554 lines) and check
  that the preview is readable and follows the voice.

## Not included

Stress-testing or scoring a plan, vertical and square shapes, drawn tables, and highlighted code inside the preview.

## Branch

A new branch from `master`, which holds release 0.6.0, made before the first commit.

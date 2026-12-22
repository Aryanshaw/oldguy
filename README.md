<p align="center">
  <img src="docs/assets/mascot.svg" width="180" alt="The old guy, oldguy's mascot: a scruffy ginger-and-grey bearded man in a #1 DEV trucker cap, mouth open mid-sentence">
</p>

<h1 align="center">oldguy</h1>

<p align="center">
  <strong>Ask the old guy.</strong><br>
  <em>Claude yaps. You watch.</em>
</p>

<p align="center">
  <a href="https://github.com/Aryanshaw/oldguy/stargazers"><img src="https://img.shields.io/github/stars/Aryanshaw/oldguy?style=flat&logo=github&label=stars" alt="Stars"></a>
  <a href="https://www.npmjs.com/package/oldguy"><img src="https://img.shields.io/npm/v/oldguy?style=flat&logo=npm&color=CB3837&label=npm" alt="npm"></a>
  <a href="https://github.com/Aryanshaw/oldguy/actions/workflows/player.yml"><img src="https://img.shields.io/github/actions/workflow/status/Aryanshaw/oldguy/player.yml?branch=master&style=flat&label=tests" alt="Tests"></a>
  <a href="https://claude.com/claude-code"><img src="https://img.shields.io/badge/works%20with-Claude%20Code-D97757?style=flat" alt="Works with Claude Code"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat" alt="MIT license"></a>
</p>

<p align="center">
  <strong>Explains anything &middot; every claim cites its source &middot; rendered on your machine</strong><br>
  <sub>Short narrated chapters about your code, plans and documents, checked against the real lines before a word is recorded.</sub>
</p>

<p align="center">
  <a href="https://aryanshaw.github.io/oldguy/"><strong>Website</strong></a> &middot;
  <a href="https://aryanshaw.github.io/oldguy/#templates">Watch the templates</a> &middot;
  <a href="https://aryanshaw.github.io/oldguy/#arena">Play the footer game</a>
</p>

---

You know the drill. New repo. A 40-page design doc. A Slack thread from last spring that ends in "let's hop on a
call". You open the doc, scroll, close it, and go ask someone how checkout works.

oldguy puts a narrator inside Claude Code. Ask how something works, and Claude reads the source and answers with a
short video: a few chapters, a calm voice, and on every claim, the file and lines it came from.

The source can be your codebase, or something written: a plan, a spec, a proposal, a paper as a PDF, or text you paste.

<p align="center">
  <img src="docs/assets/player.png" width="860" alt="The oldguy player: a chapter playing, a timeline of chapters, and a chat where Claude answers with the code it used">
</p>

## Install

**Terminal**, one command:

```
npx oldguy
```

**Claude Code**, as two separate prompts:

```
/plugin marketplace add Aryanshaw/oldguy
```
```
/plugin install oldguy@oldguy
```

Either way, oldguy asks before it sets anything up on your machine (mostly the local voice). To update later, run
`npx oldguy` again.

That was it. Go ask it something.

## Before / after

You want to know how checkout works.

**Before:** the design doc, a Slack search, a 30-minute call, and a diagram that was right two refactors ago.

**After:**

```
/oldguy how does checkout work
```

For something written, name the file or paste the text:

```
/oldguy walk me through docs/plan.md
```

A few minutes later your browser opens on something like this (an example; your chapters come from your code):

```
1. One click, start to finish           0:28
2. What the cart sends                  0:34    src/cart/submit.ts:12-40
3. Where the price gets checked         0:31    api/orders/create.ts:55-71
4. Paying, and what happens if it fails 0:37    api/payments/charge.ts:20-48
```

Still confused about step 3? Ask in the chat. Claude answers with the code it used, and when a picture would help,
it offers **Make this a video**: one click, one new chapter.

## Templates

Same content, multiple ways to hear it. A template sets the voices, characters, layout and pace; the fact-check is the
same under every one. [Watch a clip of each](https://aryanshaw.github.io/oldguy/#templates).

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://aryanshaw.github.io/oldguy/#templates"><img src="templates/explainer/sample.jpg" height="150" alt="A frame from the Explainer template"></a><br>
      <strong>Explainer</strong><br><sub>One calm narrator. The default.</sub><br><code>explainer</code>
    </td>
    <td align="center" width="33%">
      <a href="https://aryanshaw.github.io/oldguy/#templates"><img src="templates/tutor/sample.jpg" height="150" alt="A frame from the Old Guy Tutor template"></a><br>
      <strong>Old Guy Tutor</strong><br><sub>A two-person lesson</sub><br><code>tutor</code>
    </td>
    <td align="center" width="33%">
      <a href="https://aryanshaw.github.io/oldguy/#templates"><img src="templates/old-and-new/sample.jpg" height="150" alt="A frame from the Old Guy &amp; New Guy template"></a><br>
      <strong>Old Guy &amp; New Guy</strong><br><sub>Vertical banter over parkour</sub><br><code>old-and-new</code>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://aryanshaw.github.io/oldguy/#templates"><img src="templates/codewalk/sample.jpg" height="150" alt="A frame from the Code Walkthrough template"></a><br>
      <strong>Code Walkthrough</strong><br><sub>Code line by line, with real values</sub><br><code>codewalk</code>
    </td>
    <td align="center" width="33%">
      <a href="https://aryanshaw.github.io/oldguy/#templates"><img src="templates/planwalk/sample.jpg" height="150" alt="A frame from the Plan Walkthrough template"></a><br>
      <strong>Plan Walkthrough</strong><br><sub>Your plan, spec or document, taught</sub><br><code>planwalk</code>
    </td>
    <td align="center" width="33%">
      <a href="https://aryanshaw.github.io/oldguy/#templates"><img src="templates/real-life-analogy/sample.jpg" height="150" alt="A frame from the Real-Life Analogy template"></a><br>
      <strong>Real-Life Analogy</strong><br><sub>The flow as an everyday story</sub><br><code>real-life-analogy</code>
    </td>
  </tr>
</table>

```
/oldguy:templates
```

lists them, and `/oldguy:templates tutor` picks one for this project. Add `9:16` or `1:1` for a tall or square video,
where the template has that shape. oldguy asks before it downloads anything a template needs.

## How it works

```
1. Scope      one flow or one document from your question, for a beginner
2. Verify     every claim cites real lines; a quote that does not match is cut
3. Narrate    a local voice, with captions timed to it
4. Render     short chapters, several at once
5. Watch      a local player, with a chat back to Claude
```

Your repository is only read, never edited. If what you asked about is not there, oldguy says so instead of making
something up.

## Commands

| Command | What it does |
|---------|--------------|
| `/oldguy <question>` | Make a video about how something in this repo works, or walk through a plan or document. |
| `/oldguy:templates` | List the video templates, show one, or pick the one this project uses. |
| `/oldguy doctor` | Check this machine has what oldguy needs, and offer to set up what is missing. |
| Chat, in the player | Ask follow-up questions; Claude answers with the code it used. |
| **Make this a video** | Turn an answer into a new chapter, placed where it fits the story. |
| **Sources**, in the player | The files and lines behind the chapter you are watching. |
| **Export**, in the player | Save the whole video as one mp4, with its script and sources. |
| `npx oldguy [--yes \| --plugin-only]` | Install or update oldguy; `--yes` sets everything up without asking. |

## FAQ

**Does my code or document leave my machine?**
No more than it already does with Claude Code. The voice, the rendering and the player all run locally.

**Can it be wrong?**
It can pick a boring flow. It cannot quietly invent one: every sentence that makes a claim is checked against the
lines it cites before anything is recorded.

**Why chapters, not one video?**
So a follow-up question adds a chapter instead of remaking the whole thing.

**What does it need?**
macOS or Linux, Node 22.18+, ffmpeg and Claude Code. `npx oldguy` sets up the rest.

**Why "oldguy"?**
Every team has one: the old guy who can explain anything to anyone, at length. He rambles, but he always knows
the file and the line. Claude still does the talking; now you know who to ask.

## License

[MIT](LICENSE). Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

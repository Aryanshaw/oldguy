# Art for the footer game

The sprites in `site/game/` are cut from four source sheets that are **not** in git (4–5 MB each).

To rebuild them, generate the four sheets, put them in one folder as `hero.png`, `items.png`, `tiles.png` and
`bg.png`, then run:

```
node tools/site-art/slice.cjs <that folder>
```

It needs the player's Playwright (`cd player && npm ci && npx playwright install chromium`); set `CHROMIUM` to use another browser binary.

## How the sheets were made

SurgeGrowth, app "Image Nano Banana Pro", size 2K, with
`docs/assets/brand/oldguy-concept-body-b.webp` as the reference image every time. About 0.21 credits a sheet.

The slicer depends on the layout: flat `#FF00FF` behind everything except `bg`, and the cell order below.

| File | Aspect | Layout |
|---|---|---|
| `hero.png` | 16:9 | 4×2: idle, run, run, run / run, jump, fall, cheer. Side view, facing right, big head, same scale. |
| `items.png` | 4:3 | 4×3: TODO note walking (two frames), "call?" phone (hop, squash) / mug, receipt, rubber duck, SHIP IT button / `<<<<` spikes, coffee machine off, coffee machine on, sun. |
| `tiles.png` | 4:3 | Four full-width strips: ground (tiles sideways), code-editor bar, orange loading bar, cracked pink paper. |
| `bg.png` | 16:9 | No outlines, only pale cool colours, no mugs or machines, nothing that looks collectible. |

The background rule matters. A first, colourful background had mugs and server racks in it, and players could
not tell scenery from things to touch. The slicer also puts a white rim inside a dark edge on everything
touchable; scenery never gets one.

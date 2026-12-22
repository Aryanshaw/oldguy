# oldguy brand guide

## Name

**oldguy**: lowercase, one word, also at the start of a sentence. In running prose the character is
"the old guy".

## Lines

- **Headline:** Ask the old guy.
- **Subline:** Claude yaps. You watch.
- **One sentence:** Ask how something in your codebase works and get a short narrated video, where every claim
  cites the file and lines it came from.

## Voice

Plain and confident, a veteran who talks too much. Jokes are about how much he talks and how long he has been
there, never about his age making him wrong. Claims about the product stay literal.

## Colour

The values live in `site/brand.css` as `--og-*` variables.

| Name | Hex | Use |
|---|---|---|
| Yellow | `#F6C945` | The wordmark tag, highlights, his shirt |
| Orange | `#FF8A1F` | The main button, emphasis in headlines on dark |
| Orange ink | `#B04C09` | Orange text on cream; the bright orange is only 2.1:1 there |
| Black | `#14110A` | Dark surfaces, text on light, every border |
| Cream | `#FFF1CC` | Light surfaces, text on dark |
| Coral | `#FF6B57` | Errors, cut citations, danger |

Video scenes use their own off-white, `#FFF6DC` (`--og-text` in `scene-kit/theme.css`), because their contrast
figures are measured with it. The web page and the player use `#FFF1CC`.

## Type

Archivo. 900 for headlines and buttons, 700 for labels, 500 for body text. Headlines are tight
(`letter-spacing: -0.035em`). Code, commands and citations use the system monospace.

## Edges

3px black border, hard offset shadow (`4px 4px 0`, or `10px 10px 0` for large frames), corners of 12px or
22px. No blur, no glass, no soft shadows. A pressed button moves into its shadow.

## The old guy

Always: the ginger mop with grey streaks, the full ginger-and-grey beard, the "#1 DEV" trucker cap with
glasses, the headset mic and the too-small yellow shirt. The concept boards in this folder are the source of
truth.

| Need | Use |
|---|---|
| Large, full body | `docs/assets/oldguy-full.svg` |
| Head in the yellow disc | `docs/assets/mascot.svg` |
| 16–32px | `player/src/assets/favicon.svg` |
| In the footer game | `site/game/hero*.webp` |

He is an original character. Do not give him features or items that belong to a character from another work.

## Social card

`site/img/og.png`, 1200×630.

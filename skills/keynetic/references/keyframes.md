# Writing keyframes

Give `keyframes` what goes inside an `@keyframes` block, or the whole block to name it.

- Move with `translate`, `rotate` and `scale`, and uncover with `clip-path`. `transform` would
  replace the one the element has, and width, height, top or margin push the page around.
- Leave a property out of the last keyframe, and it ends at the element's own look.
- `easing` goes between every two keyframes. One with its own `animation-timing-function` keeps
  that until the next, which is how something settles or bounces.
- Words and buttons can move, but not from invisible: people read them first.
- A second step on the same layer, with a later `delay`, goes on from the first.
- Inside a drawing (`svg`), `%` in `translate` is a share of the whole drawing. So its figures jump
  out of one spot with `from { scale: 0; translate: 47% 72% } to { scale: 1; translate: 0 0 }`.
  Leave `transform-origin` out there: the drawing places its figures with it.
- Start with something people can see at once. A dark sheet on a dark page isn't a start.

## Examples

Project tiles are dealt like cards, then two arrows draw themselves:

```json
[
  { "targets": ["175", "188", "207"], "duration": 700, "stagger": 90,
    "easing": "cubic-bezier(.16, 1, .3, 1)",
    "keyframes": "from { translate: 90px 340px; rotate: -7deg }" },
  { "targets": ["202", "205"], "duration": 260, "delay": 720, "stagger": 120,
    "keyframes": "from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0) }" }
]
```

A blind goes up over a photo, and settles:

```css
@keyframes unroll {
  0% { clip-path: inset(100% 0 0 0); animation-timing-function: cubic-bezier(.2, .8, .2, 1) }
  80% { clip-path: inset(0); translate: 0 -4px; animation-timing-function: ease-in-out }
  100% { clip-path: inset(0); translate: 0 0 }
}
```

Something heavy is put down, for a shop that sells it:

```css
0% { translate: 0 -60px; animation-timing-function: cubic-bezier(.5, 0, .9, .6) }
70% { translate: 0 0; scale: 1.03 .97; animation-timing-function: ease-out }
100% { translate: 0 0; scale: 1 }
```

People come to a page to search, so only the field lights up, once, in the site's own colour:

```css
0% { box-shadow: 0 0 0 0 #fd0 }
35% { box-shadow: 0 0 0 7px #fd0 }
100% { box-shadow: 0 0 0 0 #fd0 }
```

## Times

| What | Duration | Easing |
|---|---|---|
| The moment's main thing | 500 to 800 ms | `cubic-bezier(.16, 1, .3, 1)` or Ease out |
| What follows it | 200 to 400 ms, 60 to 120 ms apart | Ease out |
| One small thing on a page for reading | 150 to 300 ms | Ease out |
| Leaving | 200 to 300 ms | Ease in-out |
| A loop, one at most and away from text | 2 to 4 s | Ease in-out |

All of it is in within about 1.2 s. Things that belong together start less than 120 ms apart.
Back out and bounces are only for pages that are playful themselves.

## Presets

- To enter: `fadeIn`, `slideUp`, `slideDown`, `slideLeft`, `slideRight`, `zoomIn`, `pop`, `settle`,
  `blurIn`, `elastic`, `bounceIn`, `swingIn`, `rollIn`, `flipIn`, `unfold`, `wipeIn`
- To leave: `fadeOut`, `sink`, `flyUp`, `exitLeft`, `exitRight`, `shrink`, `popOut`, `blurOut`,
  `flipOut`, `wipeOut`
- For attention, once: `bounce`, `shake`, `wobble`, `jello`, `tada`, `heartbeat`, `nod`, `flash`
- To loop: `pulse`, `float`, `spin`, `sway`, `breathe`, `glow`, `orbit`, `drift`, `blink`, `rainbow`

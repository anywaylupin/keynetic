# A page made with timeline.js, and what goes wrong

- [A small page](#a-small-page)
- [In React](#in-react)
- [From a dot in a grid, and back](#from-a-dot-in-a-grid-and-back)
- [Is it smooth?](#is-it-smooth)
- [What goes wrong](#what-goes-wrong)

## A small page

```html
<main id="track">
  <div class="stage">
    <h1 data-scene="0">Made to be sent</h1>
    <h2 data-scene="1">It folds small</h2>
    <h2 data-scene="2">And opens large</h2>
    <div id="hero"></div>
  </div>
</main>
<nav aria-label="Scenes">
  <button>Start</button>
  <button>Small</button>
  <button>Large</button>
</nav>
```

```css
.stage { position: sticky; top: 0; height: 100vh; overflow: clip }
#hero { position: absolute; top: 0; left: 0; transform-origin: 0 0; background: #1f5c4a }
[data-scene] { position: absolute; inset: 12vh 0 auto; text-align: center }
nav { position: fixed; inset: auto 0 0; display: flex; justify-content: center; gap: 2rem }
```

```js
import { lerp, share, smooth, timeline } from './timeline.js';

const [hero, words, buttons] = ['#hero', '[data-scene]', 'nav button'].map((s) => [...document.querySelectorAll(s)]);

// Where it is in each scene, in this window. Everything else follows from this.
const places = () => [
  { x: innerWidth / 2 - 300, y: innerHeight * 0.3, w: 600, h: 380, r: 16 },
  { x: innerWidth / 2 - 24, y: innerHeight / 2, w: 48, h: 48, r: 24 },
  { x: 40, y: 40, w: innerWidth - 80, h: innerHeight - 140, r: 8 }
];

const between = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

const line = timeline(document.querySelector('#track'), {
  scenes: 3,
  legs: [{ pace: 0.9 }, { pace: 1.4, ease: 'cubic-bezier(0.4, 0, 0.1, 1)' }],
  look(pos) {
    const [all, i] = [places(), Math.min(Math.floor(pos), 1)];

    return between(all[i], all[i + 1], smooth(pos - i));
  },
  draw({ x, y, w, h, r }, { pos, seen }) {
    Object.assign(hero[0].style, {
      translate: `${x}px ${y}px`,
      width: `${w}px`,
      height: `${h}px`,
      borderRadius: `${r}px`
    });
    for (const [i, el] of words.entries()) {
      // Gone before the hero gets there.
      const there = 1 - share(Math.abs(pos - i), 0.1, 0.4);

      el.style.opacity = seen * there;
      el.style.translate = `0 ${30 * (1 - there) * Math.sign(i - pos)}px`;
      el.inert = there < 0.5;
    }
  },
  onScene(scene) {
    for (const [i, b] of buttons.entries()) b.ariaCurrent = i === scene ? 'true' : null;
  }
});

for (const [i, b] of buttons.entries()) b.addEventListener('click', () => line.go(i));
```

A playhead that can be dragged: `pointerdown` on it takes the pointer (`setPointerCapture`),
`pointermove` calls `line.scrub(scene)` with a fraction, `pointerup` calls `line.drop()`. Set its
place from `at` in `draw`.

## In React

Don't put the position in state: every frame would render the whole page. Keep `look` and `draw`
outside of React, or use the motion library the project already has:

- `useScroll().scrollY` for the position, `useTransform` for `pos`, and one
  `useTransform(pos, look)` that all of the hero's styles read from.
- Only the nearest scene is state, for `aria-current` and `inert`. Set it in `startTransition`, and put
  the scenes in `memo` with functions that stay the same, so that only what changed renders.
- `layoutOf(window)` in one `useMemo`: the hero's box in every scene, for this window. Pure, so it
  can be tested without a page, and used on the server for the first scene.

## From a dot in a grid, and back

For "it shrinks into one of the dots":

1. The hero's box goes to exactly the dot's box, its corners to half of that, and what's inside
   fades out in the first half of the way, before it gets too small to read.
2. At the end of the way the real dot is shown and the hero is hidden, in the same frame. They have
   the same box and colour, so nobody sees it.
3. The other dots come in from the position itself, each with its own part of the way:
   `share(pos, 0.6 + 0.3 * i / count, 0.7 + 0.3 * i / count)`.

Where the hero comes back from another dot than it went into, the dot moves there first.

## Is it smooth?

Paste this into the browser's console, then click through the scenes for ten seconds:

```js
{
  const times = [];

  const tick = (t) => {
    times.push(t);
    if (t - times[0] < 10_000) return requestAnimationFrame(tick);

    const late = times.filter((t, i) => t - times[i - 1] > 25);

    console.log(`${late.length} of ${times.length} frames were late`);
  };

  requestAnimationFrame(tick);
}
```

Keynetic's homepage went from 50 late frames in ten quick ways to 5. The browser's performance panel
says what ran in a late one. If only the first way stutters, make what's heavy before it:

```js
// Not every browser has it.
const whenIdle = (run) => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 600));

// Your own functions, one thing each.
const heavy = [makeCards, drawCanvasOnce];

const next = () => {
  heavy.shift()?.();
  if (heavy.length) whenIdle(next);
};

whenIdle(next);
```

## What goes wrong

| What people see | Why | What helps |
|---|---|---|
| It stops between two scenes | Nothing takes the page on after the last scroll | `settle`, 100 ms after it |
| It fights with the wheel | Its own scrolling goes on while somebody scrolls | Stop it on `wheel`, `touchstart` and `keydown` |
| Scrolling is slow and rubbery | The website has `scroll-behavior: smooth` | `scrollTo({ behavior: 'instant' })`, as in timeline.js |
| Clicking a keyframe plays everything in between | It scrolls there | Mix the look now with the look there |
| The hero blinks when it goes straight to a scene | The page jumps before the picture has changed | Both in one frame: draw from the mix until it's over |
| A scene looks different on the way back | Something remembers how it got there | Take it from `pos` alone |
| Everything hops when a phone's address bar goes away | `resize` lays it out again | Leave out changes of the height alone under 120 px, as timeline.js does |
| It stutters on every way | Something is started or set with every scroll event | Once, when the nearest scene changes |
| It stutters on the first way only | A picture, a canvas or a website is made right there | `whenIdle`, while the page stands still |
| It's smooth on a computer and not on a phone | Width, height, shadows or filters on every frame | Transforms, and one blurred picture instead of a blur |
| After a reload it starts in the middle, without anything there | It waits for scrolling to draw | Draw once at the start, from wherever the page is |

CSS can do simple ones without any script: `animation-timeline: scroll()` runs keyframes along the
page's scrolling. Firefox only has it since version 159 (October 2026), so put it in
`@supports (animation-timeline: scroll())` and let the page be fine without. It can't settle, hold or
go straight to a scene, so take it for one effect along the page and not for a whole story.

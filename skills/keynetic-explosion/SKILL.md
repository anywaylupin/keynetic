---
name: keynetic-explosion
description: Use when something on a website should explode, burn, tear, shatter, turn to ash or be sucked into a black hole, or when a card, picture or hero should open into space and come back. Has ready-made code for a sheet of paper that burns from the inside, bursts into pieces, opens a black universe with a few words in it, and is pulled together again. Also when someone wants particles, embers, sparks, dust or a vacuum effect of this kind.
---

# The paper explosion

A part of the page becomes paper. A spot in its middle starts to burn, it trembles, bulges and
bursts. Behind it opens a black universe with burnt pieces, ash and dust floating in it, and your
words in the middle. To close it, a vacuum pulls in everything, the black too, like a cloth
through a hole, and the pieces find back together until the part is whole again. It's 5.3 s out
and 4.8 s back.

It's one file, `assets/explosion.js` (20 KB zipped, no libraries, WebGL2), with its types in
`assets/explosion.d.ts`. Don't write this effect again from nothing: use the file, and only
change what `references/how-it-works.md` says can be changed.

## Is it the right thing here?

It's the loudest moment a page can have, so there is one, and it belongs to something: a launch, a
reveal, a game, an event, a page about the thing itself. Not for a button people press every day,
not for a shop's basket, not on a public service. If it doesn't fit, say so and offer
what the `keynetic` skill does.

## Put it in

With the keynetic MCP server and the website's files on this computer: `open_page` with the folder,
then `add_explosion` with the part's layer. It takes the pictures, writes the files, adds the script
tag and films the result. `undo` takes all of it out.

By hand:

1. Take a picture of the part, as large as it is on the page and twice as sharp, as webp. One more
   from a phone's window, for `data-phone`. A page can't take a picture of itself, which is why this
   is needed. An `<img>` or a `<canvas>` that explodes doesn't need one.
2. Put `explosion.js` and the pictures next to the page (in a project, into `public/`), and before
   `</body>`:

```html
<div id="secret" hidden>
  <h2>The night roast</h2>
  <p>Out on Friday, for one night only.</p>
  <a href="/order">Order a bag</a>
</div>
<script type="module" src="explosion.js" data-explode="#hero" data-picture="hero.webp"
  data-phone="hero-phone.webp" data-inside="#secret"></script>
```

| Attribute | What it's for |
|---|---|
| `data-explode` | What explodes, as a selector |
| `data-picture`, `data-phone` | Its picture, and the one for windows under 720 px |
| `data-inside` | What's in the middle of the universe. It can stay `hidden` on the page |
| `data-trigger` | What starts it when pressed. Without it, the part itself |
| `data-track` | A tall part of the page: scrolling through it runs through the explosion instead |
| `data-night`, `data-fire` | The colour of the black, and of the fire, as `#rrggbb` |

From a script, as in React, Vue or Svelte:

```js
import { explode } from './explosion.js';

const boom = explode(element, { picture: '/hero.webp', inside, night: '#0d0c0b', fire: '#ff9a29' });

boom.open();   // and boom.close(), boom.seek(0 to 2), boom.remove()
```

It moves `inside` into its own dialog, so give it an element that the framework doesn't render
again, and call `remove()` when the component goes.

For scrolling, the part stands still inside of a tall track:

```html
<div id="track" style="height: 500vh">
  <div style="position: sticky; top: 10vh"><section id="hero">…</section></div>
</div>
```

## What it takes care of, so you don't have to

- Less motion, no WebGL2, a slow graphics card, or a picture that isn't there: the black fades in
  and out with the words in it. Nothing is out of reach for anybody. The console says why.
- Keyboard and screen readers: it's a real dialog. Enter opens it, Escape closes it, the focus goes
  in and comes back.
- Closing before it has burst puts the fire out again.
- No flashing: the light swells and never jumps. Keep it that way in everything you change.

## What you have to look at

- **It needs an address.** Browsers don't run module scripts in a page that's opened as a file by a
  double click. Say so, or people think it's broken.
- **The picture has to look like the part.** Take it again after every change to that part, with the
  fonts loaded, without a hover state, at the size it has in a usual window.
- **Few words inside.** A line to read, a line to explain it, one link. The pieces leave room for
  about a third of the window.
- **Colours.** `data-fire` in the brand's colour works for warm and cold ones. Keep the night close
  to black, or the dust can't be seen.
- **A policy on scripts** (`Content-Security-Policy`) needs `script-src 'self'` and
  `connect-src 'self'`.

Then watch it with `film`: a click, and `Escape` after six seconds, on a wide window and on a
phone's. The words have to be easy to read, and the part has to be exactly as it was at the end.

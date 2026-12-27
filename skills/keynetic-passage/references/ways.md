# Three ways, with code

- [Between two documents](#between-two-documents)
- [Inside one app](#inside-one-app)
- [Both pages at once](#both-pages-at-once)

## Between two documents

On both pages:

```css
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto }
}

/* The same name on both pages, and only once on each. */
.hero-picture { view-transition-name: picture }

::view-transition-group(picture) { animation-duration: 0.45s; animation-timing-function: cubic-bezier(0.4, 0, 0.1, 1); overflow: clip }
/* Or the picture is there twice on the way, when its shape isn't the same on both pages. */
::view-transition-old(picture), ::view-transition-new(picture) { height: 100%; object-fit: cover }
::view-transition-old(root) { animation-duration: 0.18s }
::view-transition-new(root) { animation-duration: 0.3s; animation-delay: 0.1s; animation-fill-mode: backwards }
```

Chrome and Edge since 126 and Safari since 18.2 do it. In Firefox it's partial or missing: the page
just opens there. Both pages have to be on the same origin, and the new one has to come within a few
seconds.

In a list, only the card that was pressed gets the name, or names would be there twice and nothing
would move. On the way back the same card gets it again:

```js
function travels(e, url) {
  const link = e.viewTransition && [...document.querySelectorAll('a')].find((a) => a.href === url);

  const card = link?.querySelector('img');

  if (!card) return;
  card.style.viewTransitionName = 'picture';
  // Back in this page from the cache, it would still have it.
  e.viewTransition.finished.then(() => (card.style.viewTransitionName = ''));
}

addEventListener('pageswap', (e) => travels(e, e.activation?.entry.url));
addEventListener('pagereveal', (e) => travels(e, navigation.activation?.from?.url));
```

`pagereveal` comes before the first paint, so this goes into the `<head>` as an ordinary script. As a
module it would be too late.

The new page has to have its picture in the first paint: put it in the HTML, not in a script, and
hold the first paint for the part that travels with
`<link rel="expect" href="#hero" blocking="render">`.

To get it ready, Chrome and Edge take this. Others ignore it:

```html
<script type="speculationrules">
  { "prerender": [{ "where": { "href_matches": "/app*" }, "eagerness": "moderate" }] }
</script>
```

Not for addresses that do something, like signing out.

## Inside one app

```js
function change(update) {
  const less = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!document.startViewTransition || less) return update();
  return document.startViewTransition(update).finished;
}
```

`update` changes the page and is done when the page has changed. In React, wrap the change of state
in `flushSync`, or use the router's own switch for it (React Router: `viewTransition` on a link).
What travels has the same `view-transition-name` before and after. All browsers have it since
October 2025.

While it runs, the page is a picture: videos stand still and clicks wait. For under half a second
nobody minds.

## Both pages at once

For what the browser's own way can't do. Both pages are in the document, the new one above the old
one, and everything follows one number.

1. `way` is 0 on the first page and 1 on the second. Animate it evenly, in `LONG * |to - way|`
   seconds, so that turning around takes only as long as it has come. Easing belongs to each part:
   `ease(share(way, from, to))`.
2. On the click: put both pages in the document, wait until the new one has drawn its main thing
   (two frames after it's there, at most 0.7 s), then measure the boxes of everything shared on the
   **old** page.
3. In the new page, each shared thing starts at the old one's box and goes to its own place:
   `lerp(old.x, own.x, ease(share(way, 0, 0.8)))`. The new page asks for its own place on every
   frame, as it can still change.
4. The old page's version is covered by the new one from the first frame, or gone. In the first 14%
   of the way the new page fades in on top, with everything shared in exactly the old places, so
   nobody sees the switch.
5. Its other parts come in from their edges, each in its own part of the way: `share(way, 0.3, 0.85)`.
6. At the end the old page is hidden, not thrown away, if people come back often. Remember where it
   was scrolled to, as it loses that when it's hidden.
7. Clicks while it runs count: a counter goes up with every start, and what waits for something gives
   up when the counter isn't its own any more.

With an address each: `history.pushState` on the click, and the same function on `popstate`, so the
Back button plays it in reverse. Set `history.scrollRestoration = 'manual'`.

```js
let turn = 0;

async function go(to) {
  const mine = ++turn;

  running?.stop();
  show(both);
  await ready(to === 1 ? second : first);
  if (mine !== turn) return;
  if (way.get() % 1 === 0) pose = measure(first);
  running = animate(way, to, { duration: 1.2 * Math.abs(to - way.get()), ease: 'linear' });
  await running;
  if (mine !== turn) return;
  show(to === 1 ? second : first);
}
```

What to look out for: menus and dialogs of the old page are often outside of it in the document and
would stay, so close them first. A camera with zoom has to be mixed in the zoom's own measure, or the
picture swims. And hold the page's scrolling (`overflow: hidden`) while it runs.

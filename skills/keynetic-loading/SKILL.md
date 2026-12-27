---
name: keynetic-loading
description: Use when a website or web app is slow to open, shows a white or empty page first, blinks, shifts while loading, or has a loading spinner or splash screen, when someone asks for a faster site, better Lighthouse, PageSpeed or Core Web Vitals scores, smaller bundles or lazy loading, or after adding heavy animation, WebGL, video or fonts to a page.
---

# Something to see right away

People don't wait for the page to be finished. They wait until something is there, and then until
what they came for is there. Work on these two moments, in this order, on a slow phone.

Keynetic's own app went from 5.4 s to 0.9 s until the first thing shows, on a slow phone, without
leaving anything out. Most of that was the first three steps here.

## Measure first

`check_loading` of the keynetic MCP server opens the page as a slow phone does (1.6 Mbit/s, 150 ms
to the server, a processor four times slower) and lists what to fix first. Without it, use the same
settings in Chrome's developer tools.

Measure the built website, never the development server. Write the numbers down before you change
anything. One change at a time, and measure again: some advice makes a particular page slower.

## Then in this order

1. **Put the first screen into the HTML.** If the page is empty until a script has run, nothing else
   you do counts for much. A page that's the same for everybody can be written once, while the site is
   built. For an app, write its empty shell: the bars, the panels, the background in the person's
   theme. See `references/first-screen.md`.
2. **Load only what the first screen needs.** Big things that come later get their own file and are
   fetched when somebody is about to need them: an editor, a chart, a game engine, a video, the next
   page. Look for one library that is half of everything.
3. **Let the browser find things early.** The main picture as an `<img>` in the HTML with
   `fetchpriority="high"`, never `loading="lazy"`. The one font of the first screen with a `preload`.
   Scripts with `defer` or `type="module"`. What a script loads by itself, the browser finds last.
4. **Make files small.** Pictures at the size they're shown (twice that for sharp screens), as avif
   or webp. Fonts as woff2 with only the letters that are used, two files at most. Text files
   compressed.
5. **Let nothing move.** `width` and `height` on pictures, room for what comes later, and a fallback
   font of the same size (`size-adjust`).
6. **Make the second visit free.** Files with a hash in their name may be kept for long. The HTML may
   not.
7. **Get the next page ready** when there's nothing else to do, or when the pointer is over the link.

## No loading animation as a cure

A spinner or a splash screen makes the wait longer: it has to load too, and it ends later than the
page would have been there. Show the real thing in its first state instead. If one part does take
time, show the page around it, and in that part something in the right size and shape.

An animation at the start must not hide what is there already. Let the headline and the main button
stand from the first frame, and animate something else.

## Say what you did

Before and after for both moments, on the slow phone, and what you didn't do. If something needs the
person, such as a download, a setting of their host or another provider for a font, say exactly what.

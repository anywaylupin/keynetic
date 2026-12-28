---
name: keynetic
description: Use when asked to recommend, suggest, write, add, change, slow down, speed up, stagger, polish or review CSS animations on an HTML page, a website or a website's folder, or to preview them, put them into the website's own files, take them out again, export or share them. Works best with the keynetic MCP tools. Also when someone gives a link or a folder and asks what could move on it.
---

# Animate an HTML page

The `keynetic` MCP server opens a page in a headless browser and changes its CSS animations.
Its answers are short and its pictures small on purpose. Ask for more (`list_layers`, or
`preview` with `large`) only when you can't go on without it. No such tools here? See the end.

Some things need more than CSS on one page. Use the skill for it then: `keynetic-timeline` when
scenes should turn into each other while someone scrolls, `keynetic-passage` when one page should
turn into the next, `keynetic-explosion` when something should burn or burst, `keynetic-loading`
when it takes long until there's anything to see, and `keynetic-review` to judge what moves already.

## Open

`open_page` with a `url`, a `path` (an .html file, or a website's folder), `html` or a `sample`.

- For a page that is part of a website on this computer, give the folder, and `page` for another
  one than `index.html`. In a project, give the project's folder: the website it was built to
  opens. Not built yet? Build it, or start it and open its localhost address. Tell the person
  about files that are `missing`.
- Pass `viewport` when the page is made for a size, such as `300x250` for a banner.
- A page from an earlier chat: take its id from `list_pages`. Opening it again starts without
  its changes.
- It needs a sign-in, or answers 401, 403 or 429: see `references/share.md`.

## Recommend

For when someone gives a website and asks what could move, or only says to make it move.

1. `suggest_animations` lists the page's parts and marks them in a picture.
2. Decide what people come to this page for, then look for its one moment.
   - **To be won over** (a shop, a product, an event, a portfolio): find the thing on the first
     screen that shows what the page offers. Tiles, a product, a drawing, a number, one word.
     Then ask what it would do if it were real. Cards are dealt, a route is drawn, a lid lifts,
     a pile is set down. Let it do that once, within a second.
   - **To read or to get something done** (an article, docs, a dashboard, a public service): one
     small move under 300 ms where it helps, or none. That a page is better left still is a
     recommendation too.

   Would the idea fit another page just as well? Then look again. Fading in one section after
   the other is that kind of idea.
3. `make_moment` with the `idea` in one sentence and its `steps`. It mostly takes keyframes of
   your own: `references/keyframes.md` has how to write them, worked examples and good times.
   When nothing on the page suggests a moment, put a ready set on it instead, with
   `suggest_animations` and `use`. A bank is quiet even when it's colourful.
4. Look at the frames and read what the checks found. Fix all of it in one go, and look once
   more. The headline and the main button have to be readable in the first frame.
5. `show_page` plays it on the real website in a window. Say that the website itself hasn't
   changed, and what `missing` lists. `show_panel` plays a copy in the chat instead, where the person
   can change the timing themselves. Not every app has panels.
6. Tell the person in a few sentences what moves, why it suits this page, and what you left
   still. Offer to put it into the website's files when they're on this computer, to export it, or
   to try another idea.

## Change

- Slower, snappier, later, looped: `retime_animation` keeps the page's own keyframes.
- Another motion: `set_animation` with a preset or your own keyframes. A selector that matches
  several elements changes all of them.
- Which layer is that? `list_layers` with `query`, or with `at` for a point in a picture.
- Below the first screen, use `when: "scroll"`. Otherwise it's over before anyone gets there.
- Then look: `preview` with times that land on the change, such as `at: [0, 150, 300, 600]`, and
  `scrollTo` for something further down.

## Deliver

The website's files are on this computer and the person wants it in there: `add_to_website`
writes it into them, checks it on the page itself, and takes it out again with `undo`. Otherwise
`export` as `css` for a developer, `standalone` for one HTML file, or `state` to go on later,
with a `path`. All of them show everything at once to visitors who ask for less motion, so nothing
has to be added for them. Read `references/share.md` before you share or hand over anything.

Close pages you're done with (`close_page`).

## Without the tools

Decide the same way, from the page's HTML and CSS and from how it looks in a browser, if you can
open one. Then write the CSS yourself, by `references/keyframes.md`:

- In the website's own stylesheet, with its own classes, and all of it inside
  `@media (prefers-reduced-motion: no-preference)`. So nothing is hidden from anybody.
- `animation: name 700ms cubic-bezier(.16, 1, .3, 1) backwards`, with a delay for what follows.
- What's further down waits for an `IntersectionObserver` that adds a class, once.
- Say what you couldn't look at. The tools come with the plugin, or as an MCP server with the
  command `npx -y keynetic`. Offer that once.

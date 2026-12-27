---
name: keynetic-passage
description: Use when one page should turn into another instead of being replaced, such as a homepage into the app, a card into its page, a list into a detail, or a landing page into a sign-up, or when someone asks for page transitions, view transitions or shared elements, or says that opening the app from the homepage feels abrupt, blinks white, or loses their place.
---

# One page turns into the next

What both pages have stays on the screen and moves to its new place, the rest comes and goes around
it. People keep looking at the same thing, so they know where they are.

## Find what they share

Write two lists: what the first page shows at the moment of leaving, and what the second one shows
when it's there. What is in both, or could be? A picture that becomes the page's header, a window
that becomes the canvas, a bar, the background, a figure. Two to four of them are enough. When there
is nothing, a plain cross-fade of 200 ms is better than an invented movement.

Then write for each where it is on both sides, and for the rest when it goes and when it comes: what
leaves is gone in the first 40%, what arrives starts after that.

## Pick how

| Situation | Take |
|---|---|
| Two pages with an address each, on the same site | View transitions between documents. CSS only |
| One app that changes its content | `document.startViewTransition` |
| Both sides have to stay alive in it (video, canvas, iframes), or it should turn around halfway | Both pages at once, with one number for the way |

Start from the top. The first two are a few lines, and browsers without them just open the page.
`references/ways.md` has the code for all three.

## What makes it good

- **0.3 to 0.5 s for a step people take often, up to 1.2 s for one they take once**, like from the
  homepage into the app. Never let anybody wait for it: a click in the middle counts.
- **It starts from what's there right now.** Measure at the moment of the click, not from the
  design: people scroll, and windows have all sizes.
- **Get the next page ready before the click**, as soon as the pointer is over the link or the focus
  is on it. A passage that waits for a download is worse than none.
- **Wait for the first real picture of the second page**, but not longer than 0.7 s. Turning into an
  empty box shows.
- **Same shape, same content.** Text that changes its size stretches: let it fade, or scale it evenly.
  A picture with another ratio needs `object-fit: cover` on both sides.
- **Back is the same way in reverse**, to the place they left, also with the browser's own Back
  button. Turned around halfway, it goes back from where it is.
- **A link stays a link**: a real address, so that opening it in a new tab, a reload and Back work
  without any of this.
- **With less motion** it's a fade of 0.2 to 0.3 s, or nothing.
- When it's there, the focus goes to the new page's heading or main part, and the title is the new
  one. The page that's left can't be focused (`inert`).

## Check it

`film` of the keynetic MCP server with a click on the link, then again with Back. Look for a white frame in between, for
anything that's there twice, and for a jump at the very end, when the real page takes over. Then the
same on a phone's window, with `calm`, and once by opening the second page's address directly.

Without that tool: slow it down to a tenth in the browser's developer tools (Animations), or take
pictures every 50 ms in a browser you can drive. When neither is possible, ask the person to look
for exactly these.

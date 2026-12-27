---
name: keynetic-timeline
description: Use when building or fixing a homepage, landing page or product story that scrolls like a film or a timeline, where one scene turns into the next, with keyframes to click, a playhead to drag, sections that morph instead of fading in, or "scrollytelling". Also when a scroll animation stutters, jumps, stops halfway, fades where it should move, or plays differently depending on where people come from.
---

# A homepage that is a timeline

The page stands still in the window, and scrolling moves a playhead along it. Each scene is a
keyframe, and one thing on the screen turns from what it is in one scene into what it is in the
next. This is how Keynetic's own homepage works.

`assets/timeline.js` has the mechanics, ready to use without any library: positions, holding,
settling, going straight to a scene, less motion. Copy it into the website and write `look` and
`draw`. `references/recipe.md` has a whole small page made with it, the same for React, and what
to do about the things that go wrong.

## Plan it before any code

1. **Find the hero, the one thing that's there from the first scene to the last.** A product, a
   window, a card. In every scene it's something else: large, small, a dot, a file, a tile in a
   grid. If you can't say what it is in each scene, there are too many scenes or the wrong hero.
2. **One scene, one thing to say**, in a few words. Five to nine scenes. Write a line for each:
   what the hero is there, what's around it, the words.
3. **Write how each scene turns into the next**, as "it shrinks into one of the dots, and that dot
   flies to the grid". "It fades out and the next one fades in" means that this part isn't found
   yet.
4. Show the person this list and get their yes. It's cheap to change now.

## The rules that make it feel like one film

- **One function from position to look.** `look(pos)` gives everything about the hero at any
  position: box, corners, how much it's a file, how open its lid is. It never asks how the page got
  there. So scrolling back is right by itself, a reload in the middle is right, and there's nothing
  to get out of step. Timers and "is it playing" flags in the scenes are what break this.
- **Only one hero in the page.** Two copies that swap by fading always show: they never sit at the
  same place at the same time. When it goes behind something or turns into something else, change its
  look, or hide it at the moment another thing covers exactly the same box.
- **Going straight to a scene mixes two looks**, the one right now and the one there, in 0.8 s. The
  hero travels, and only what's around it fades. Playing five scenes in fast forward makes people
  dizzy.
- **A scene with a story of its own always plays it from its own start**, wherever people come from.
  First the hero travels to the moment before, then the story runs.
- **Hold for a moment.** The first and last 8% of each way belong to the scene, so it stands still
  and can be read.
- **Nobody is left halfway.** 100 ms after the last scroll it goes on to where it was heading. A
  wheel, a finger or a key takes over at once, in the middle of anything.
- **Things that belong together share one number.** Lights that go out, a bar that slides away and
  the hero's corners all follow the same position with `share(pos, from, to)`, each in its part of
  the way.
- **Pace each way for itself.** 0.9 to 1.5 s for most, longer only where there's something to watch.
  Ease in and out, with more time at the end than at the start.

## The timeline people see

- A row at the bottom with one keyframe for each scene and a playhead. Each keyframe is a real
  button with the scene's name, `aria-current` on the one that's there, and at least 24 px to press.
  Show the pointer on everything that can be pressed or dragged.
- The playhead goes along with the hero, also when it travels straight to a scene.
- Put a hint, such as a small bubble, at most on one keyframe. It goes away with the first press.

## For everyone

- The words are real text in the page's order, so search engines and screen readers get all of it.
  Give scenes that aren't there `inert`.
- With less motion (`prefers-reduced-motion`) nothing travels: the scenes change by a short fade, and
  everything can still be reached. Offer a switch for it too.
- On phones: measure `innerHeight` once, not on every scroll, and check that the words don't get
  behind the timeline.

## Smooth all the way

It stutters when other work lands in the middle of a way.

- **Between two scenes it only draws.** What a scene starts or stops happens once, when the nearest
  scene changes, and never with every scroll event. On Keynetic's homepage one such call rendered
  the whole page again on every frame, and that was the stutter.
- **Only `transform`, `opacity` and what's drawn in a canvas change on every frame.** Set the width
  and height of the hero only when its inside has to lay itself out again.
- **Get heavy things ready while the page stands still**: pictures, other websites, a canvas and its
  shaders. One by one, when the browser is idle.
- **Scenes that aren't there cost nothing**: `visibility: hidden` and `content-visibility: hidden`.
  Take the second one off while the page still stands at the scene before.
- **No CSS transitions on what changes with every frame**, such as colours. Each frame would start
  them again.

"Is it smooth?" in `references/recipe.md` counts the late frames. Do it first.

## Check it

Use `film` of the keynetic MCP server when it's there: scroll through all of it, click a keyframe
that's far away, and go back. Look for anything that jumps, for the hero being there twice, and for
fading where something should travel. Do it at a phone's size and with `calm` too. Without it, take
pictures every 100 ms in a browser you can drive, or ask the person to try exactly these.

Then read `keynetic-loading`: a page like this has to show its first scene before its script is
there.

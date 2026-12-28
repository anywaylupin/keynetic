# How the paper explosion works

Read this to change something in it, or to make another effect of this kind that feels as good.

- [One number runs all of it](#one-number-runs-all-of-it)
- [What happens when](#what-happens-when)
- [How each thing is drawn](#how-each-thing-is-drawn)
- [What makes it feel right](#what-makes-it-feel-right)
- [What to change, and what not](#what-to-change-and-what-not)

## One number runs all of it

`life` goes from 0 (the whole part) to 1 (the universe) to 2 (whole again). Everything on the screen
is worked out from it, so it can be scrolled through in both directions, stopped anywhere and drawn
again from nothing. A clock only moves what's alive while `life` stands still: floating, twinkling,
embers.

The same rule holds for the pieces: where one is comes from its number and `life`, never from where
it was before. What the mouse does to a piece is the only thing with a memory. It's a push that dies
away.

## What happens when

Seconds from the click. The way out runs with `cubic-bezier(0.17, 0.3, 0.65, 0.33)`, so it's slow
while it burns and fast when it bursts, and the way back with `cubic-bezier(0.2, 0.15, 0.75, 0.9)`.

| Out | |
|---|---|
| 0 to 0.8 | It turns into paper: fibres, a slight warmth, soft creases |
| 0.1 to 1.9 | It shakes, more and more |
| 0.3 to 2.1 | A hole burns from the middle outwards: brown, then a black edge, then a thin glowing line |
| 1.6 to 1.8 | It bulges, and tears show between the pieces |
| 1.8 | It pulls itself together and holds still for a blink |
| 1.9 | It bursts, the middle first and the corners last. The pieces are thrown, and the light swells |
| 2.0 to 3.4 | The black opens behind it, with a ragged edge like smoke |
| 3.1 to 5.0 | The light goes down into dust, pieces come to rest, the words come |

| Back | |
|---|---|
| 0.6 to 1.4 | The middle falls into itself |
| from 0.9 | Dust and light flow in along spirals, faster and faster |
| 2.4 to 4.2 | The black itself is pulled in, like a towel by a vacuum: slowly at first, then all at once |
| from 0.3 | The pieces hold on: they drift, tremble and turn their edge to the middle |
| 2.4 to 4.2 | They let go, the light ones first, and fall in faster and faster until they're there |
| 4.1 to 4.4 | The last ones hit the sheet, it gives a little and closes up, with glowing seams |
| 4.2 to 4.8 | The seams cool, the paper is the part again, the canvas goes |

## How each thing is drawn

One canvas over the window with WebGL2, back to front:

1. **Fire and haze**, each in a picture of its own first. The fire is as large as the window: drawn
   smaller and scaled up, its threads turn into blocks. The haze has no sharp edges and is drawn once,
   at a quarter of the size. 16 bits each: with 8 the dark gradients have steps in them.
2. **The cloth**: the black over the whole window. For the vacuum, every point of the window is
   looked up at a place further out, the more so the nearer it is to the hole, with folds from an
   angle and the distance. Its edge gets light and shadow from the same folds.
3. **The ground**: the shadow under the paper, and the fire behind it that shows through the hole.
4. **Dust**: squares whose place comes from their number (`gl_VertexID`), so there's nothing to send
   to the graphics card on each frame.
5. **The pieces**: the part cut up by nearest points (Voronoi), so that they fill it exactly. Their
   seeds are closer together where it bursts, so those pieces are smaller. Each is a mesh of 10 by 10
   squares that can roll up. The edge is torn with noise: a paler fibre first, then brown, then
   black, then the glow. The back is paper without print.
6. **Grains and sparks**: ash that comes off the pieces' edges, and a few long sparks with gravity.

46 pieces on a wide window and 28 on a phone. 15 and 8 of them stay, the others burn to ash on the
way. A small part gets fewer. When frames take too long, it's drawn less sharp by itself, the fire first.

## What makes it feel right

- **A cause for everything.** It burns, so it gets weak, so the pressure bulges it, so it tears. A
  burst without the second before it looks like a slide change.
- **Force, not destinations.** A piece that eases from one place to another looks moved. Here it's
  pushed: a moment to get going, half of its way in 0.3 to 0.4 s, and then only the air brakes it. Its flight fades out
  over the last 1.5 s while the floating is already there, so it never stops dead when the star is born.
  Scraps are fast and large sheets slow, the spin dies down with the speed, and a few sheets fly past the eye and out
  of the window. On the way back it's the other way round: the fastest moment is the last one, and the sheet feels it.
- **From the inside outwards**, never all at once.
- **The way back is not the way out in reverse.** It's the next thing that happens: everything flows
  in, and the last thing it pulls in is the black. Playing it backwards looks like a rewind.
- **The vacuum has inertia.** 13% of the way takes the first half of the time.
- **Emptiness.** Few pieces, most of them away from the middle, at random and not in a ring.
- **No visible circle.** The light has a ragged outline and no disc in it.
- **Paper, not glass.** Pieces curl, have thickness at the edge and turn slowly, and none of them has
  a straight cut.
- **No flash.** The brightness of the window goes up and down once. Three changes in a second can
  cause seizures (WCAG 2.3.1).

## What to change, and what not

Safe: the colours (`night`, `fire`), what's inside, click or scroll, what starts it.

With care, and a film before and after: the pace of the two ways (all times above move with it, so
4 to 8 s), the number of pieces.

Leave it: the order of what happens, the shapes of the two easings, and the plain fade.

For another material, keep the order and the way `life` runs everything, and change what the pieces
are: glass doesn't curl, cracks first and has bright edges; cloth tears along its threads and
doesn't burst; metal glows and bends.

/** What people would notice in a film of a page. Pure, so it's testable without a browser. */

/**
 * What was where on one frame: id, left, top, width, height, how much it's seen, 0 to 1, and whether an animation is
 * running on it or on what it's in.
 */
export interface Sample {
  t: number;
  /** Which document it was in. Between two of them, frames are further apart. */
  page?: string;
  scroll: number;
  things: [string, number, number, number, number, number, boolean?][];
}

export interface Footage {
  /** How bright each place of a grid is in each picture, 0 to 255. */
  pictures: { t: number; light: number[] }[];
  grid: number[];
  samples: Sample[];
  names: Record<string, string>;
  viewport: { width: number; height: number };
  /** How many pictures to pick. */
  most: number;
  /** From `flashesIn`. */
  flashes: { count: number; t: number };
}

/**
 * Between two frames further apart than this, anything can have moved a lot. That's a stutter then, and only a jump if it
 * stood still before and nothing was moving it.
 */
const SLOW = 90;

/** And after this long nobody can tell any more. */
const BLIND = 400;

/** Something shows in the pictures up to this long after the page did it. Without a graphics card it's about 70 ms. */
const LATE = 120;

const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length;

const differ = (a: number[], b: number[]) => mean(a.map((v, i) => Math.abs(v - b[i])));

/** The pictures to show: evenly in time, and closer together where a lot happens. */
export function pick(pictures: Footage['pictures'], most: number) {
  if (pictures.length <= most) return [...pictures.keys()];

  const steps = pictures.map((p, i) => (i ? differ(p.light, pictures[i - 1].light) : 0));

  const [all, long] = [steps.reduce((a, b) => a + b, 0) || 1, pictures[pictures.length - 1].t - pictures[0].t || 1];

  let sum = 0;

  const along = pictures.map((p, i) => {
    sum += steps[i];
    return 0.5 * (sum / all) + 0.5 * ((p.t - pictures[0].t) / long);
  });

  const picked = Array.from({ length: most }, (_, k) => {
    const goal = k / (most - 1);

    return along.reduce((best, v, i) => (Math.abs(v - goal) < Math.abs(along[best] - goal) ? i : best), 0);
  });

  return [...new Set(picked)];
}

/**
 * The most flashes that a large enough part of the window has within one second, and when that starts. A flash is a
 * change by a tenth of white and back, with the darker side below four fifths of it. Large enough is a quarter of what
 * people see at once, which WCAG takes to be 341 x 256 px, and all of that has to turn brighter, or darker, together:
 * in words or edges that tremble, as much turns one way as the other. Runs in a page too, so it needs nothing from
 * around it.
 */
export function flashesIn(light: Uint8Array[], times: number[], grid: number[], viewport: Footage['viewport']) {
  const [across, down] = grid;

  const count = across * down;

  const [low, high, way] = [Uint8Array.from(light[0]), Uint8Array.from(light[0]), new Int8Array(count)];

  /** When each place last turned for the other direction. */
  const turned = new Float64Array(count).fill(-1e9);

  const w = Math.min(across, Math.round((341 * across) / viewport.width));

  const h = Math.min(down, Math.round((256 * down) / viewport.height));

  const parts: { x: number; y: number; way: number; turns: number[] }[] = [];

  for (let y = 0; y <= down - h; y += 6)
    for (let x = 0; x <= across - w; x += 6) parts.push({ x, y, way: 0, turns: [] });

  const wide = across + 1;

  const sums = new Int32Array(wide * (down + 1));

  for (const [i, now] of light.entries()) {
    const t = times[i];

    for (let c = 0; c < count; c++) {
      const v = now[c];

      if (v < low[c]) low[c] = v;
      if (v > high[c]) high[c] = v;

      const next = v - low[c] >= 25 && way[c] !== 1 ? 1 : high[c] - v >= 25 && way[c] !== -1 ? -1 : 0;

      if (!next) continue;
      turned[c] = (next === 1 ? low[c] : v) < 204 ? t : -1e9;
      way[c] = next;
      low[c] = v;
      high[c] = v;
    }

    // For each place, how many above and to the left of it just turned brighter, less those that turned darker.
    for (let y = 0; y < down; y++) {
      let row = 0;

      for (let x = 0; x < across; x++) {
        const c = y * across + x;

        if (t - turned[c] < 60) row += way[c];
        sums[(y + 1) * wide + x + 1] = sums[y * wide + x + 1] + row;
      }
    }
    for (const part of parts) {
      const [top, bottom] = [part.y * wide + part.x, (part.y + h) * wide + part.x];

      const more = sums[bottom + w] - sums[bottom] - sums[top + w] + sums[top];

      if (Math.abs(more) < (w * h) / 4 || Math.sign(more) === part.way) continue;
      part.way = Math.sign(more);
      part.turns.push(t);
    }
  }

  let worst = { count: 0, t: 0 };

  for (const { turns } of parts)
    for (const [i, t] of turns.entries()) {
      const flashes = Math.floor(turns.slice(i).filter((at) => at < t + 1000).length / 2);

      if (flashes > worst.count) worst = { count: flashes, t };
    }
  return worst;
}

/** One white or black picture in between, as when a page is replaced before the next one is there. */
function blink({ pictures }: Footage) {
  const level = pictures.map((p) => mean(p.light));

  for (const [i, { t }] of pictures.entries()) {
    const before = pictures.findLastIndex((p) => p.t < t - 10 && p.t > t - 400);

    const after = pictures.findIndex((p) => p.t > t + 10 && p.t < t + 300);

    if (before < 0 || after < 0) continue;

    const [a, b] = [level[i] - level[before], level[i] - level[after]];

    // What's there before and after looks alike, and this doesn't.
    if (a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > 60) return { t, to: a > 0 ? 'white' : 'black' };
  }
}

/** Whether a place on the screen looks different after what happened between these two times. */
function changes({ pictures, grid: [across, down], viewport }: Footage, from: number, to: number, box: number[]) {
  const before = pictures.findLast((p) => p.t < from) ?? pictures[0];

  const next = pictures.find((p) => p.t > to + LATE) ?? pictures[pictures.length - 1];

  const after = [...pictures.filter((p) => p.t > to + 20 && p.t <= to + LATE), next];

  const [x, y] = [across / viewport.width, down / viewport.height];

  const inside = before.light.flatMap((_, i) => {
    const [cx, cy] = [(i % across) + 0.5, Math.floor(i / across) + 0.5];

    const isIn = cx > box[0] * x && cx < (box[0] + box[2]) * x && cy > box[1] * y && cy < (box[1] + box[3]) * y;

    return isIn ? [i] : [];
  });

  if (!inside.length) return true;
  return after.some((p) => mean(inside.map((i) => Math.abs(before.light[i] - p.light[i]))) > 6);
}

interface Event {
  t: number;
  id: string;
  area: number;
  text: string;
}

/** Everything about one thing over time. */
interface Path {
  t: number;
  scroll: number;
  box: number[];
  seen: number;
  /** Whether an animation is running on it. */
  busy: boolean;
  /** Which frame it is. */
  at: number;
}

export function find(footage: Footage) {
  const { pictures, samples, names, viewport, most, flashes } = footage;

  const paths = new Map<string, Path[]>();

  for (const [at, { t, scroll, things }] of samples.entries())
    for (const [id, x, y, w, h, seen, busy = false] of things) {
      const list = paths.get(id) ?? [];

      list.push({ t, scroll, box: [x, y, w, h], seen, busy, at });
      paths.set(id, list);
    }

  const screen = viewport.width * viewport.height;

  const far = Math.max(48, 0.06 * Math.hypot(viewport.width, viewport.height));

  const [jumps, pops]: [Event[], Event[]] = [[], []];

  const fades: { id: string; from: number; to: number; into: boolean; box: number[] }[] = [];

  /** How far it went between two frames. What only went along with the page's scrolling, or stood still in it, didn't. */
  const wayOf = (a: Path, b: Path) => {
    const [dx, dy, dw, dh] = b.box.map((v, i) => Math.abs(v - a.box[i]));

    const along = Math.abs(b.box[1] + b.scroll - a.box[1] - a.scroll);

    return Math.max(dx, Math.min(dy, along), dw, dh);
  };

  for (const [id, path] of paths) {
    const steps = path.slice(1).map((b, i) => (b.at === path[i].at + 1 ? wayOf(path[i], b) : 0));

    /** How fast it is on one of its steps, in px for each ms. */
    const speed = (i: number) => (steps[i] ? steps[i] / Math.max(path[i + 1].t - path[i].t, 1) : 0);

    /** Whether what happened between two frames did that at once, also when they're far apart. */
    const atOnce = (from: Sample, to: Sample, i: number, ...there: Path[]) =>
      to.t - from.t < SLOW ||
      (to.t - from.t < BLIND &&
        from.page === to.page &&
        from.scroll === to.scroll &&
        !steps[i] &&
        there.every((p) => p.seen > 0.95 && !p.busy));

    for (const [i, step] of steps.entries()) {
      const [a, b] = [path[i], path[i + 1]];

      const area = Math.min(b.box[2] * b.box[3], screen);

      if (step < far || Math.min(a.seen, b.seen) < 0.3) continue;
      if (!atOnce(samples[a.at], samples[b.at], i - 1, a, b)) continue;
      // Something fast is as fast before or after it too, and goes further in a frame that takes longer.
      if (step < 4 * Math.max((b.t - a.t) * Math.max(speed(i - 1), speed(i + 1)), 1)) continue;
      if (area > 0.002 * screen && changes(footage, a.t, b.t, b.box))
        jumps.push({ t: b.t, id, area, text: `${names[id]} by ${Math.round(step)} px` });
    }

    // There, and gone on the next frame, or the other way around.
    const [first, last] = [path[0], path[path.length - 1]];

    const ends = [
      ...(first.at > 0 && atOnce(samples[first.at - 1], samples[first.at], 0, first)
        ? [{ ...first, from: samples[first.at - 1].t, to: first.t, how: 'appears' }]
        : []),
      ...(last.at < samples.length - 1 && atOnce(samples[last.at], samples[last.at + 1], steps.length - 1, last)
        ? [{ ...last, from: last.t, to: samples[last.at + 1].t, how: 'is gone' }]
        : [])
    ];

    for (const { t, from, to, box, seen, how } of ends) {
      const [x, y, w, h] = box;

      const [wide, tall] = [
        Math.min(x + w, viewport.width) - Math.max(x, 0),
        Math.min(y + h, viewport.height) - Math.max(y, 0)
      ];

      // What scrolls in or out of the window does that a bit at a time.
      if (seen > 0.6 && Math.min(wide, tall) > 24 && wide * tall > 0.03 * screen && changes(footage, from, to, box))
        pops.push({ t, id, area: wide * tall, text: `${names[id]} ${how}` });
    }

    for (const into of [true, false]) {
      const [low, high] = [
        path.findIndex((p, i) => p.seen < 0.15 && (path[i + 1]?.seen ?? 0) >= 0.15),
        path.findLastIndex((p, i) => p.seen < 0.15 && (path[i - 1]?.seen ?? 0) >= 0.15)
      ];

      const turn = path[into ? low : high];

      if (!turn) continue;

      const full = into
        ? path.find((p) => p.t > turn.t && p.seen > 0.8)
        : path.findLast((p) => p.t < turn.t && p.seen > 0.8);

      if (full && full.box[2] * full.box[3] > 0.02 * screen)
        fades.push({ id, from: Math.min(turn.t, full.t), to: Math.max(turn.t, full.t), into, box: full.box });
    }
  }

  /** Of things that do the same at the same time, only the largest. */
  const outer = (list: Event[]) =>
    list
      .sort((a, b) => b.area - a.area)
      .filter((e, i, all) => !all.slice(0, i).some((o) => Math.abs(o.t - e.t) < 120))
      .sort((a, b) => a.t - b.t)
      .slice(0, 5)
      .map((e) => `${Math.round(e.t)} ms: ${e.text}`);

  /** How much of both boxes they share. */
  const shared = (a: number[], b: number[]) => {
    const wide = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);

    const tall = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);

    const both = Math.max(0, wide) * Math.max(0, tall);

    return both / (a[2] * a[3] + b[2] * b[3] - both);
  };

  const swaps = fades
    .filter((f) => !f.into)
    .flatMap((out) => {
      const other = fades.find(
        (f) =>
          f.into && f.id !== out.id && f.from < out.to + 100 && f.to > out.from - 100 && shared(f.box, out.box) > 0.5
      );

      return other ? [`${Math.round(out.from)} ms: ${names[out.id]} fades into ${names[other.id]}`] : [];
    });

  const waits = samples
    .slice(1)
    .map((s, i) => ({ t: samples[i].t, ms: s.page === samples[i].page ? s.t - samples[i].t : 0 }));

  const slow = waits.filter((w) => w.ms > 50);

  return {
    moments: pick(pictures, most),
    /** Every picture is the same. */
    still: pictures.every((p) => p.light.every((v, i) => Math.abs(v - pictures[0].light[i]) < 4)),
    jumps: outer(jumps),
    pops: outer(pops),
    swaps: [...new Set(swaps)].slice(0, 5),
    flash: flashes.count > 3 ? { count: flashes.count, t: Math.round(flashes.t) } : undefined,
    blink: blink(footage),
    /** How many frames took longer than 50 ms, and the longest of them. */
    slow: slow.length ? { count: slow.length, ...slow.reduce((a, b) => (b.ms > a.ms ? b : a)) } : undefined
  };
}

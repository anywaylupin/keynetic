/**
 * How a frame breaks, and how it comes back. `life` goes from the whole frame (0) over the black universe (1) and back to
 * the frame (2), and everything is worked out from it, so scrolling can run through it in both directions. A clock only moves what's
 * alive while it stands still. Pure, so it's testable without a page.
 */
import { clamp, lerp, type Place, type Size, share, smooth } from './maths.ts';

/** When what happens, in `life`. */
export const TIMES = {
  /** It's paper from here on, and a spot in it starts to burn, which eats its way out until all of it tears. */
  paper: [0.165, 0.25],
  shake: [0.17, 0.39],
  burn: [0.2, 0.41],
  crack: [0.345, 0.375],
  blast: 0.39,
  /** The black behind it opens, and dust gathers into a galaxy, which a star is born from. */
  opens: [0.4, 0.62],
  born: [0.56, 1],
  bar: [0.86, 1],
  /** The star falls into itself, and what that sets off: everything flows in, the black too, and the pieces find back. */
  falls: [1.02, 1.2],
  leaves: [1, 1.1],
  towel: [1.46, 1.87],
  mends: [1.76, 1.915],
  heals: [1.875, 1.93],
  clears: [1.93, 1.99]
} as const;

/** How far along one of them is, slow at both ends. */
export const during = (life: number, [from, to]: readonly [number, number]) => smooth(share(life, from, to));

export interface Way {
  pace: number;
  ease: readonly [number, number, number, number];
  from: number;
}

/** Of a way through one half of `life`, how much at each end stands still. */
export const HOLD = 0.08;

/**
 * How long the way to the universe takes and the way back, in seconds, and how evenly. `from` is where it starts when the
 * frame is there already, right before it burns.
 */
export const WAYS: Record<'out' | 'back', Way> = {
  out: { pace: 6.8, ease: [0.17, 0.3, 0.65, 0.33], from: 1.46 },
  back: { pace: 5.6, ease: [0.2, 0.15, 0.75, 0.9], from: 0 }
};

/** Something that looks thrown, but always the same way. */
export function dice(seed: number) {
  let s = seed;

  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Where it breaks first, from the middle of the frame, in parts of its size. */
export const ORIGIN = { x: 0, y: 0 };

type Point = [x: number, y: number];

type Vector = [x: number, y: number, z: number];

export interface Shard {
  /** Its corners around its own middle, and that middle from the frame's, in px. */
  corners: Point[];
  home: Place;
  /** How far that is from where it breaks: 0 to 1. */
  far: number;
  /** Across, in px. */
  size: number;
  /** Where it floats around the star, and how near it is: 1 is right in front. */
  rest: Place;
  near: number;
  scale: number;
  /** What it turns around, how far it's turned while it floats, and how often it turns over on both its ways. */
  axis: Vector;
  angle: number;
  turns: Point;
  /** Which way its way back bends, and when that is. */
  bend: number;
  pulled: Point;
  /** How far the paper rolls up, in radians from end to end, and how much of it burns: 1 is all of it. */
  curl: number;
  burnt: number;
  luck: number;
}

/** What's left of a shape on this side of a line, which is where `side` is below 0. */
function cut(shape: Point[], side: (p: Point) => number) {
  const left: Point[] = [];

  for (const [i, a] of shape.entries()) {
    const b = shape[(i + 1) % shape.length];

    const [u, v] = [side(a), side(b)];

    if (u <= 0) left.push(a);
    if (u * v < 0) left.push([lerp(a[0], b[0], u / (u - v)), lerp(a[1], b[1], u / (u - v))]);
  }
  return left;
}

/**
 * Breaks a frame of this size into pieces that fill it exactly: smaller ones around the point where it starts. Then
 * finds each a place around the star, on a stage that goes from its top left corner to `stage`.
 */
export function shatter(
  { w, h }: Size,
  count: number,
  /** So many don't burn up. */
  stay: number,
  star: Place & { size: number },
  stage: Size,
  /** Where they leave room for the words. */
  free: Place & Size
): Shard[] {
  const roll = dice(11);

  const from: Point = [ORIGIN.x * w, ORIGIN.y * h];

  const seeds = Array.from({ length: count }, (): Point => {
    const [a, far] = [roll() * 2 * Math.PI, roll() ** 1.25];

    return [
      clamp(from[0] + Math.cos(a) * far * w * 0.62, -w * 0.49, w * 0.49),
      clamp(from[1] + Math.sin(a) * far * h * 0.7, -h * 0.49, h * 0.49)
    ];
  });

  const furthest = Math.hypot(w / 2 + Math.abs(from[0]), h / 2 + Math.abs(from[1]));

  const shards = seeds.flatMap((s): Shard[] => {
    let shape: Point[] = [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2]
    ];

    for (const o of seeds) {
      if (o === s) continue;

      const [nx, ny] = [o[0] - s[0], o[1] - s[1]];

      const middle = (o[0] ** 2 + o[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2;

      shape = cut(shape, ([x, y]) => x * nx + y * ny - middle);
    }
    if (shape.length < 3) return [];

    const home = {
      x: shape.reduce((sum, p) => sum + p[0], 0) / shape.length,
      y: shape.reduce((sum, p) => sum + p[1], 0) / shape.length
    };

    const corners = shape.map(([x, y]): Point => [x - home.x, y - home.y]);

    const size = 2 * Math.max(...corners.map(([x, y]) => Math.hypot(x, y)));

    const far = Math.hypot(home.x - from[0], home.y - from[1]) / furthest;

    const near = roll();

    const tilt = roll() * 2 * Math.PI;

    const start = 0.2 + 0.24 * roll();

    return [
      {
        corners,
        home,
        far,
        size,
        near,
        scale: lerp(0.4, 1.02, near ** 1.3) * (w < 600 ? 1.1 : 0.86),
        rest: { x: Math.atan2(home.y - from[1], home.x - from[0]) + (roll() - 0.5) * 0.7, y: roll() ** 0.75 },
        axis: [0.8 * Math.cos(tilt), 0.8 * Math.sin(tilt), 0.6 * (roll() < 0.5 ? -1 : 1)],
        angle: 0.35 + 0.6 * roll(),
        turns: [roll() < 0.6 ? 1 : 0, roll() < 0.5 ? -1 : 0],
        bend: (roll() < 0.5 ? -1 : 1) * (0.14 + 0.2 * roll()),
        // Whatever is nearest to the middle of the frame is back first.
        pulled: [start, 0.68 + 0.19 * far],
        curl: (roll() < 0.5 ? -1 : 1) * (0.7 + 1.1 * roll()),
        burnt: 1,
        luck: roll() * 40
      }
    ];
  });

  const inner = star.size * 0.3;

  // The large ones that are out of the fire's way stay.
  const kept = [...shards]
    .sort((a, b) => b.size * Math.min(1, b.far / 0.5) - a.size * Math.min(1, a.far / 0.5))
    .slice(0, stay);

  /** How far it is from the star to the edge of the stage. */
  const reach = (a: number) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];

    return Math.min(
      (c < 0 ? star.x : stage.w - star.x) / Math.max(Math.abs(c), 0.001),
      (s < 0 ? star.y : stage.h - star.y) / Math.max(Math.abs(s), 0.001)
    );
  };

  for (const s of shards) {
    const { x: a, y: t } = s.rest;

    const r = lerp(inner + 0.4 * s.size * s.scale, Math.max(reach(a), inner) * 1.02, t);

    s.rest = { x: star.x + Math.cos(a) * r, y: star.y + Math.sin(a) * r };
  }
  // Anywhere, near and large or far away and small, but not over the star, the words or each other.
  for (const [i, s] of kept.entries()) {
    s.near = roll();
    s.scale = lerp(0.34, 1.05, s.near ** 1.4);
    s.burnt = 0.4 + 0.12 * roll();

    const wide = 0.42 * s.size * s.scale;

    /** How much room there is around a place: below 0 it's taken. */
    const room = ({ x, y }: Place) =>
      Math.min(
        Math.hypot(x - star.x, y - star.y) - inner * 1.25,
        Math.hypot(Math.max(free.x - x, 0, x - free.x - free.w), Math.max(free.y - y, 0, y - free.y - free.h)),
        ...kept.slice(0, i).map((o) => Math.hypot(x - o.rest.x, y - o.rest.y) - 0.42 * o.size * o.scale)
      ) - wide;

    let best = s.rest;

    for (let tries = 0; tries < 80; tries++) {
      const to = { x: stage.w * roll(), y: 48 + (stage.h - 48) * roll() };

      if (!tries || room(to) > room(best)) best = to;
      // The first that fits, so that the gaps between them are uneven.
      if (room(best) > 6) break;
    }
    s.rest = best;
  }
  // What's near is drawn over what's far.
  return shards.sort((a, b) => a.near - b.near);
}

/** Turns a direction around an axis. */
function turned([x, y, z]: Vector, [a, b, c]: Vector, angle: number): Vector {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];

  const along = (a * x + b * y + c * z) * (1 - cos);

  return [
    x * cos + (b * z - c * y) * sin + a * along,
    y * cos + (c * x - a * z) * sin + b * along,
    z * cos + (a * y - b * x) * sin + c * along
  ];
}

/** Thrown: fastest at first, then it hardly moves any more. */
const thrown = (t: number) => (1 - Math.exp(-4.4 * t)) / (1 - Math.exp(-4.4));

/** Pulled: it hangs on for long, is there in no time, and sets down gently. */
export const pulled = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t ** 3 / (t ** 3 + 0.8 * (1 - t) ** 1.7));

/** How the whole frame trembles: hardly at first, then more and more. */
export function shakeAt(life: number, clock: number, width: number) {
  const much = life < TIMES.blast ? share(life, ...TIMES.shake) ** 1.7 * width * 0.0085 : 0;

  return {
    x: much * (Math.sin(clock * 67) + 0.6 * Math.sin(clock * 103 + 1)),
    y: much * (Math.sin(clock * 79 + 2) + 0.6 * Math.sin(clock * 113)),
    turn: (much / width) * 1.3 * Math.sin(clock * 59 + 1),
    // It draws itself together before it lets go.
    scale: life < 1 ? 1 - 0.035 * smooth(share(life, 0.35, TIMES.blast)) : 1
  };
}

/** How open the crack around a piece is. */
export const crackAt = (life: number, far: number) =>
  life < 1
    ? smooth(share(life, TIMES.crack[0] + 0.095 * far, TIMES.crack[0] + 0.095 * far + 0.05))
    : 1 - smooth(share(life, TIMES.heals[0] + 0.02 * (1 - far), TIMES.heals[1] - 0.02 * far));

/**
 * How far the fire has come from where it starts, in widths of the frame. Below 0 the paper only turns brown.
 * On its way back it closes again.
 */
export const holeAt = (life: number) =>
  life < 1 ? lerp(-0.36, 0.29, share(life, ...TIMES.burn) ** 0.8) : lerp(0.29, -0.36, during(life, TIMES.mends));

/** What's been done to a piece by hand: moved, turned, and how much it still shines from that. */
export interface Nudge {
  x: number;
  y: number;
  turn: Vector;
  shine: number;
}

/** Everything that's drawn from, at one moment. */
export interface Moment {
  life: number;
  /** In seconds. */
  clock: number;
  /** From the middle of the window, -1 to 1. */
  mouse: Place;
  /** How bright the light in the middle is. */
  pulse: number;
  /** `FIELDS` for each piece. */
  states: Float32Array;
}

/** Numbers a piece is drawn from. Also how many there are of each. */
export const FIELDS = 16;

/**
 * Where a piece is and how it looks, as `FIELDS` numbers from `at` on: its place in px, scale and how far it's rolled up;
 * where its own x axis points, and how loose it is; the same for y, and how much of it has burnt; then how much of its
 * rim is missing in px, how hot that is, how near it is and how much it shines.
 */
export function place(
  out: Float32Array,
  at: number,
  s: Shard,
  life: number,
  clock: number,
  /** The middle of the frame it comes from, and goes back to. */
  hub: Place,
  width: number,
  mouse: Place,
  nudge?: Nudge
) {
  const late = 0.03 * s.far;

  const flown = life < TIMES.blast + late ? 0 : thrown(share(life, TIMES.blast + late, 1));

  const back = pulled(share(life - 1, ...s.pulled));

  /** How far from home it is. */
  const away = flown * (1 - back);

  /** Nothing pulls at it. */
  const free = smooth(share(life, 0.78, 1)) * (1 - smooth(share(life, 1, 1.16)));

  const crack = crackAt(life, s.far);

  const shake = shakeAt(life, clock, width);

  // It goes on a little by itself before it's pulled back.
  const on = 0.09 * smooth(share(life - 1, 0, s.pulled[0] + 0.12));

  const from = { x: ORIGIN.x * width, y: ORIGIN.y * width * 0.6 };

  const spread = life < 1 ? 0.011 * crack * (1 - flown) : 0.008 * crack * back;

  const rattle = life < TIMES.blast + late ? crack * share(life, 0.27, TIMES.blast) * 1.5 : 0;

  const hx = s.home.x + (s.home.x - from.x) * spread + rattle * Math.sin(clock * 90 + s.luck * 9);

  const hy = s.home.y + (s.home.y - from.y) * spread + rattle * Math.cos(clock * 83 + s.luck * 7);

  const [c, n] = [Math.cos(shake.turn), Math.sin(shake.turn)];

  const home = {
    x: hub.x + shake.x + (hx * c - hy * n) * shake.scale,
    y: hub.y + shake.y + (hx * n + hy * c) * shake.scale
  };

  const [dx, dy] = [s.rest.x - hub.x, s.rest.y - hub.y];

  const arc = s.bend * Math.sin(Math.PI * back ** 0.8) * (life > 1 ? 1 : 0);

  const drift = 5 * free;

  const sway = lerp(8, 22, s.near) * away;

  const x =
    lerp(home.x, s.rest.x + dx * on, away) -
    dy * arc +
    drift * Math.sin(clock * 0.31 + s.luck) -
    mouse.x * sway +
    (nudge?.x ?? 0) * away;

  const y =
    lerp(home.y, s.rest.y + dy * on, away) +
    dx * arc +
    drift * Math.cos(clock * 0.27 + s.luck * 1.7) -
    mouse.y * sway +
    (nudge?.y ?? 0) * away;

  // Some come close to the eye as they fly past.
  const past = 0.5 * s.near ** 2 * Math.sin(Math.PI * flown) * (life < 1 ? 1 : 0) - 0.22 * Math.sin(Math.PI * back);

  const scale = lerp(shake.scale, s.scale, away) * (1 + past);

  const angle = (s.angle + 2 * Math.PI * s.turns[life < 1 ? 0 : 1]) * away;

  const wobble = [
    0.16 * free * Math.sin(clock * 0.43 + s.luck * 2) + (nudge?.turn[0] ?? 0) * away,
    0.16 * free * Math.sin(clock * 0.37 + s.luck * 3) + (nudge?.turn[1] ?? 0) * away,
    0.1 * free * Math.sin(clock * 0.29 + s.luck * 5) + (nudge?.turn[2] ?? 0) * away
  ] as Vector;

  const wobbled = Math.hypot(...wobble);

  const by = wobbled ? (wobble.map((v) => v / wobbled) as Vector) : s.axis;

  const [across, down] = (
    [
      [1, 0, 0],
      [0, 1, 0]
    ] as Vector[]
  ).map((v) => turned(turned(turned(v, s.axis, angle), by, wobbled), [0, 0, 1], shake.turn * (1 - away)));

  const loose = life < 1 ? smooth(share(flown, 0.01, 0.2)) : 1 - smooth(share(back, 0.7, 1));

  // Fire takes its time, longer than the way out does.
  const fire =
    life < 1 ? smooth(share(life, TIMES.blast + 0.01, 0.62 + 0.008 * s.luck)) : 1 - smooth(share(back, 0.04, 0.72));

  const heat =
    life < 1 ? lerp(crack, 0.1, smooth(share(flown, 0.1, 0.9))) : crack * lerp(0.1, 1, smooth(share(back, 0.5, 1)));

  out.set(
    [
      x,
      y,
      scale,
      s.curl * loose * (1 + 0.12 * free * Math.sin(clock * 0.5 + s.luck)),
      ...across,
      loose,
      ...down,
      s.burnt * fire,
      lerp(-0.7, 0.9, crack),
      heat,
      lerp(1, s.near, away),
      (nudge?.shine ?? 0) * away
    ],
    at
  );
}

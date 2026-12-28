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
  /** 0 for the lightest scrap to 1 for the heaviest sheet, and whether it flies right past the eye. */
  heft: number;
  past: boolean;
  /** What it turns around, how far it's turned while it floats, and how often it turns over on both its ways. */
  axis: Vector;
  angle: number;
  turns: Point;
  /** How much its way back winds around the middle, and when that is. */
  bend: number;
  pulled: Point;
  /** How far the paper rolls up, in radians from end to end, and how much of it burns: 1 is all of it. */
  curl: number;
  burnt: number;
  luck: number;
  /** The side with something to see on it, which the fire spares and which is turned to the eye. */
  shows?: 'front' | 'back';
}

/** What's worth keeping: places on the frame, from its middle, with this much around them, and how many backs. */
export interface Worth {
  front: (Place & { r: number })[];
  back: number;
}

/** How far it is from the middle of a piece to its nearest edge, in px. */
export const roomIn = ({ corners }: Shard) =>
  Math.min(
    ...corners.map(([x, y], i) => {
      const [u, v] = corners[(i + 1) % corners.length];

      return Math.abs(x * v - u * y) / Math.hypot(u - x, v - y);
    })
  );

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
  free: Place & Size,
  worth: Worth = { front: [], back: 0 }
): Shard[] {
  const roll = dice(11);

  const from: Point = [ORIGIN.x * w, ORIGIN.y * h];

  const thrownIn = Array.from({ length: count }, (): Point => {
    const [a, far] = [roll() * 2 * Math.PI, roll() ** 1.25];

    return [
      clamp(from[0] + Math.cos(a) * far * w * 0.62, -w * 0.49, w * 0.49),
      clamp(from[1] + Math.sin(a) * far * h * 0.7, -h * 0.49, h * 0.49)
    ];
  });

  // What's worth keeping is in the middle of a piece of its own.
  const seeds = [
    ...worth.front.map(({ x, y }): Point => [x, y]),
    ...thrownIn.filter(([x, y]) => worth.front.every((o) => Math.hypot(x - o.x, y - o.y) > 2 * o.r))
  ];

  const furthest = Math.hypot(w / 2 + Math.abs(from[0]), h / 2 + Math.abs(from[1]));

  const shards = seeds.flatMap((s, i): Shard[] => {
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

    const lag = 0.05 * roll();

    return [
      {
        corners,
        home,
        far,
        size,
        near,
        scale: lerp(0.4, 1.02, near ** 1.3) * (w < 600 ? 1.1 : 0.86),
        rest: { x: Math.atan2(home.y - from[1], home.x - from[0]) + (roll() - 0.5) * 0.7, y: roll() ** 0.75 },
        heft: 0,
        past: false,
        axis: [0.8 * Math.cos(tilt), 0.8 * Math.sin(tilt), 0.6 * (roll() < 0.5 ? -1 : 1)],
        angle: 0.35 + 0.6 * roll(),
        turns: [roll() < 0.6 ? 1 : 0, roll() < 0.5 ? -1 : 0],
        bend: 0.2 + 0.14 * (roll() + roll()),
        // Whatever is nearest to the middle of the frame is back first.
        pulled: [lag, 0.68 + 0.19 * far],
        curl: (roll() < 0.5 ? -1 : 1) * (0.7 + 1.1 * roll()),
        burnt: 1,
        luck: roll() * 40,
        shows: i < worth.front.length ? 'front' : undefined
      }
    ];
  });

  const inner = star.size * 0.3;

  /** No piece rests closer to the star's middle than this. A narrow window has less room to give. */
  const clear = Math.min(inner * 1.6, 0.36 * stage.w);

  // The large ones that are out of the fire's way stay.
  const large = shards
    .filter((s) => !s.shows)
    .sort((a, b) => b.size * Math.min(1, b.far / 0.5) - a.size * Math.min(1, a.far / 0.5));

  for (const s of large
    .filter(({ home: { x, y } }) => Math.hypot(x - from[0], 1.2 * (y - from[1])) > 0.38 * w)
    .sort((a, b) => roomIn(b) - roomIn(a))
    .slice(0, worth.back))
    s.shows = 'back';

  const kept = [...shards.filter((s) => s.shows), ...large.filter((s) => !s.shows)].slice(0, stay);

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
  /** How far a piece would have to turn off its course for this place: 0 to 2. */
  const detour = ({ home: { x, y } }: Shard, to: Place) => {
    const [a, b] = [x - from[0], y - from[1]];

    const [u, v] = [to.x - star.x, to.y - star.y];

    return 1 - (a * u + b * v) / (Math.hypot(a, b) * Math.hypot(u, v) || 1);
  };

  // Anywhere, near and large or far away and small, but not over the star, the words or each other.
  for (const [i, s] of kept.entries()) {
    s.near = roll();
    s.scale = lerp(0.34, 1.05, s.near ** 1.4);
    s.burnt = 0.4 + 0.12 * roll();
    if (s.shows) {
      // Near, not too rolled up, and with only its edges burnt, so that it can be read.
      s.near = 0.6 + 0.4 * s.near;
      s.scale = clamp(Math.min(210, 0.44 * stage.w) / s.size, 0.4, 1.25);
      s.burnt = 0.32;
      s.curl *= 0.45;
      s.angle = 0.18 + 0.25 * roll();
    }
    if (s.shows === 'back') {
      const lean = 0.25 * (roll() - 0.5);

      // Turned over like a page, or its writing would be upside down.
      s.axis = [Math.sin(lean), Math.cos(lean), 0];
      s.angle = Math.PI - s.angle;
    }

    const wide = 0.42 * s.size * s.scale;

    /** How much room there is around a place: below 0 it's taken, or it would have to fly past the star. */
    const room = ({ x, y }: Place) =>
      -300 * Math.max(0, detour(s, { x, y }) - 0.35) +
      Math.min(
        Math.hypot(x - star.x, y - star.y) - clear,
        Math.hypot(Math.max(free.x - x, 0, x - free.x - free.w), Math.max(free.y - y, 0, y - free.y - free.h)),
        ...kept.slice(0, i).map((o) => Math.hypot(x - o.rest.x, y - o.rest.y) - 0.42 * o.size * o.scale)
      ) -
      wide;

    /** All of what can be read is in the window. */
    const edge = s.shows ? wide : 0;

    let best = s.rest;

    for (let tries = 0; tries < 80; tries++) {
      const to = { x: lerp(edge, stage.w - edge, roll()), y: lerp(48 + edge, stage.h - edge, roll()) };

      if (!tries || room(to) > room(best)) best = to;
      // The first that fits, so that the gaps between them are uneven.
      if (room(best) > (s.shows ? 30 : 6)) break;
    }
    s.rest = best;
  }

  /** How often this way fits into the room there is on its side of the star. */
  const fits = (way: number, at: number, room: number) => (way > 0 ? room - at : at) / Math.abs(way);

  // Some don't get to burn up in the picture: they fly out of it, close to the eye.
  for (const s of shards
    .filter((one) => one.burnt === 1 && one.far > 0.3)
    .sort((a, b) => a.luck - b.luck)
    .slice(-(w < 600 ? 2 : 4))) {
    s.past = true;
    s.near = 1;

    const [dx, dy] = [s.home.x - from[0], s.home.y - from[1]];

    const out = Math.min(fits(dx, star.x, stage.w), fits(dy, star.y, stage.h)) + s.size / Math.hypot(dx, dy);

    s.rest = { x: star.x + dx * out, y: star.y + dy * out };
  }

  const sizes = shards.map((s) => s.size);

  for (const s of shards) {
    s.heft = share(s.size, Math.min(...sizes), Math.max(...sizes));
    if (s.heft < 0.35) s.turns[0] *= 2;
    // What's near and light gives way first.
    s.pulled[0] +=
      0.2 + 0.21 * (0.55 * share(Math.hypot(s.rest.x - star.x, s.rest.y - star.y), 0, reach(0)) + 0.45 * s.heft);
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

/** From here on its flight fades out. */
const TIRED = 0.4;

/**
 * How far along its flight a piece is, 0 to 1. `life` is still fast when the star is there, so this comes to rest by
 * itself: without it, everything would stop dead at that moment.
 */
export function flight(life: number, late: number) {
  const t = share(life, TIMES.blast + late, 1);

  const s = share(t, TIRED, 1);

  // Its speed goes from 1 to 0 like `smooth`.
  return (t - (1 - TIRED) * (s ** 3 - s ** 4 / 2)) / (1 - (1 - TIRED) / 2);
}

/**
 * Pushed, and then only braked by the air, the more so the faster it still is: it takes a moment to be at full speed, and
 * has half of its way behind it soon after. `force` is how fast it gets.
 */
const thrown = (t: number, force: number) => Math.log1p((force * t * t) / (t + 0.04)) / Math.log1p(force / 1.04);

/** How what's thrown cools down, rolls up and gets smaller, which takes longer than its way. */
const settled = (t: number) => (1 - Math.exp(-4.4 * t)) / (1 - Math.exp(-4.4));

/** Pulled: it holds on for long, then it falls, faster and faster until it's there. */
export const pulled = (t: number) => 0.1 * t ** 2 + 0.9 * t ** 4;

/** What's left of a hit: there, back a little too far, and still. 0 at both ends. */
const ringing = (t: number) => Math.sin(2.5 * Math.PI * t) * (1 - t) ** 2;

/** Right before it lets go, it holds its breath. */
const holds = (life: number) => 1 - smooth(share(life, 0.37, 0.381));

/** How the whole frame trembles: hardly at first, then more and more. In the end, what comes back hits it. */
export function shakeAt(life: number, clock: number, width: number) {
  const much = life < TIMES.blast ? share(life, ...TIMES.shake) ** 1.7 * width * 0.0085 * holds(life) : 0;

  const hit = ringing(share(life, 1.86, 1.932));

  return {
    x: much * (Math.sin(clock * 67) + 0.6 * Math.sin(clock * 103 + 1)),
    y: much * (Math.sin(clock * 79 + 2) + 0.6 * Math.sin(clock * 113)),
    turn: (much / width) * 1.3 * Math.sin(clock * 59 + 1) + 0.008 * hit,
    // It draws itself together before it lets go.
    scale:
      life < 1 ? 1 - 0.02 * smooth(share(life, 0.34, 0.37)) - 0.04 * smooth(share(life, 0.366, 0.386)) : 1 - 0.035 * hit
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
  // The blast goes outwards through the sheet.
  const late = 0.04 * Math.max(0, s.far - 0.4);

  const t = flight(life, late);

  const back = pulled(share(life - 1, ...s.pulled));

  /** How far from home it is, for everything but its place. */
  const away = settled(t) * (1 - back);

  /** The vacuum pulls at it, but it still holds on. */
  const tugged = share(life - 1, 0.05, s.pulled[0] + 0.1) ** 2 * (1 - back);

  /** Nothing pulls at it. The floating is there long before the flight is over, so one goes over into the other. */
  const free = smooth(share(life, 0.6, 1)) * (1 - smooth(share(life, 1, 1.16)));

  const crack = crackAt(life, s.far);

  const shake = shakeAt(life, clock, width);

  const from = { x: ORIGIN.x * width, y: ORIGIN.y * width * 0.6 };

  const spread = life < 1 ? 0.011 * crack * (1 - away) : 0.008 * crack * back;

  const rattle = life < TIMES.blast ? crack * share(life, 0.27, TIMES.blast) * 1.5 * holds(life) : 0;

  const hx = s.home.x + (s.home.x - from.x) * spread + rattle * Math.sin(clock * 90 + s.luck * 9);

  const hy = s.home.y + (s.home.y - from.y) * spread + rattle * Math.cos(clock * 83 + s.luck * 7);

  const [c, n] = [Math.cos(shake.turn), Math.sin(shake.turn)];

  const home = {
    x: hub.x + shake.x + (hx * c - hy * n) * shake.scale,
    y: hub.y + shake.y + (hx * n + hy * c) * shake.scale
  };

  const [ox, oy] = [s.rest.x - home.x, s.rest.y - home.y];

  const long = Math.hypot(ox, oy);

  /** Straight away from where it breaks. */
  const course = Math.atan2(s.home.y - from.y, s.home.x - from.x);

  /** Scraps are gone first, and a large sheet is heavier. */
  const force = lerp(220, 45, s.heft ** 0.6);

  /** Where its way has taken it from its home, in px. */
  const way = (l: number): Point => {
    if (l < 1) {
      const at_ = flight(l, late);

      const f = thrown(at_, force);

      // It's thrown straight, and the air bends its way to where it floats.
      const [a, b] = [f * (1 - f) * long, f * f];

      // It flutters while it slows down.
      const leaf =
        26 * (1 - 0.7 * s.heft) * Math.sin(17 * at_ + s.luck) * smooth(share(at_, 0.05, 0.24)) * (1 - at_) ** 3;

      return [
        Math.cos(course) * a + ox * b - (oy / (long || 1)) * leaf,
        Math.sin(course) * a + oy * b + (ox / (long || 1)) * leaf
      ];
    }

    const left = 1 - pulled(share(l - 1, ...s.pulled));

    // It goes on a little by itself, and then it's wound up around the middle.
    const reach = left * (1 + 0.13 * (1 - 0.6 * s.heft) * smooth(share(l - 1, 0, s.pulled[0] + 0.12)));

    const turn = -s.bend * Math.log((left + 0.1) / 1.1);

    // It's there with all its speed, so it goes a little too far.
    const bump = -Math.min(0.03 * long, 11) * ringing(share(l - 1, s.pulled[1], s.pulled[1] + 0.055));

    const by = reach + bump / (long || 1);

    const [cos, sin] = [Math.cos(turn) * by, Math.sin(turn) * by];

    return [ox * cos - oy * sin, ox * sin + oy * cos];
  };

  const [gx, gy] = way(life);

  // About as far as it gets from one picture to the next.
  const [wx, wy] = way(life - 0.0022);

  const [vx, vy] = [gx - wx, gy - wy];

  const speed = Math.hypot(vx, vy);

  const tremble = 2.4 * tugged;

  const drift = lerp(7, 14, s.near) * free;

  const sway = lerp(8, 22, s.near) * away;

  const x =
    home.x +
    gx +
    tremble * Math.sin(clock * 71 + s.luck * 9) +
    drift * Math.sin(clock * 0.31 + s.luck) -
    mouse.x * sway +
    (nudge?.x ?? 0) * away;

  const y =
    home.y +
    gy +
    tremble * Math.cos(clock * 83 + s.luck * 7) +
    drift * Math.cos(clock * 0.27 + s.luck * 1.7) -
    mouse.y * sway +
    (nudge?.y ?? 0) * away;

  const flown = thrown(t, force);

  // The blast throws them at the eye too, and some come very close as they fly past.
  const past =
    (life < 1
      ? 4 * (0.2 + 0.28 * s.near) * flown * (1 - flown) + (s.past ? 1.6 * Math.sin(Math.PI * settled(t)) : 0)
      : 0) -
    0.22 * Math.sin(Math.PI * back);

  // A very large one would end up behind the eye.
  const scale = Math.min(lerp(shake.scale, s.scale, away) * (1 + past), Math.max(1, 1000 / s.size));

  // It spins fast at first, and the air brakes that too.
  const spun = life < 1 ? (Math.log1p(11 * t) / Math.log1p(11)) * s.turns[0] : (1 - back) * s.turns[1];

  const angle = s.angle * away + 2 * Math.PI * spun;

  const wobble = [
    0.26 * free * Math.sin(clock * 0.43 + s.luck * 2) + (nudge?.turn[0] ?? 0) * away,
    0.26 * free * Math.sin(clock * 0.37 + s.luck * 3) + (nudge?.turn[1] ?? 0) * away,
    0.17 * free * Math.sin(clock * 0.29 + s.luck * 5) + (nudge?.turn[2] ?? 0) * away
  ] as Vector;

  const wobbled = Math.hypot(...wobble);

  const by = wobbled ? (wobble.map((v) => v / wobbled) as Vector) : s.axis;

  const sides = (
    [
      [1, 0, 0],
      [0, 1, 0]
    ] as Vector[]
  ).map((v) => turned(turned(turned(v, s.axis, angle), by, wobbled), [0, 0, 1], shake.turn * (1 - away)));

  const [a, b] = sides;

  /** Which way it faces, and how much of that is along its way home. */
  const face: Vector = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const [ux, uy] = [ox / (long || 1), oy / (long || 1)];

  const lean = clamp(face[0] * ux + face[1] * uy, -1, 1);

  const flat = Math.hypot(face[2], face[0] * uy - face[1] * ux) || 1;

  // The stream turns its edge to the middle.
  const edge = life > 1 ? smooth(share(life - 1, 0.08, s.pulled[0] + 0.08)) : 0;

  const hinge: Vector = [(-face[2] * uy) / flat, (face[2] * ux) / flat, (face[0] * uy - face[1] * ux) / flat];

  /** What's fast looks longer along its way. */
  const smear = speed ? Math.min(0.5, (0.55 * speed) / s.size) / speed ** 2 : 0;

  const [across, down] = sides.map((v): Vector => {
    const [p, q, r] = edge ? turned(v, hinge, -Math.asin(lean) * edge) : v;

    const along = (p * vx + q * vy) * smear;

    return [p + vx * along, q + vy * along, r];
  });

  const loose = life < 1 ? smooth(share(settled(t), 0.01, 0.2)) : 1 - smooth(share(back, 0.7, 1));

  // Fire takes its time, longer than the way out does.
  const fire =
    life < 1 ? smooth(share(life, TIMES.blast + 0.01, 0.62 + 0.008 * s.luck)) : 1 - smooth(share(back, 0.04, 0.72));

  const heat =
    life < 1
      ? lerp(crack, 0.1, smooth(share(settled(t), 0.1, 0.9)))
      : crack * lerp(0.1, 1, smooth(share(back, 0.5, 1)));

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

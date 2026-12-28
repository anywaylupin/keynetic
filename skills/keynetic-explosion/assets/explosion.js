/* The paper explosion, made with Keynetic. MIT, (c) 2026 Lupin, https://github.com/anywaylupin/keynetic
   Noise after Inigo Quilez, (c) 2013, and Dave Hoskins, (c) 2014, random numbers after PCG, (c) 2014 Melissa O'Neill,
   all MIT. */

// explosion/maths.ts
var clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
var share = (at, from, to) => clamp((at - from) / (to - from), 0, 1);
var smooth = (t) => t * t * (3 - 2 * t);
var lerp = (a, b, t) => a + (b - a) * t;

// explosion/burst.ts
var TIMES = {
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
};
var during = (life, [from, to]) => smooth(share(life, from, to));
var HOLD = 0.08;
var WAYS = {
  out: { pace: 6.8, ease: [0.17, 0.3, 0.65, 0.33], from: 1.46 },
  back: { pace: 5.6, ease: [0.2, 0.15, 0.75, 0.9], from: 0 }
};
function dice(seed) {
  let s = seed;
  return () => {
    s = s * 16807 % 2147483647;
    return s / 2147483647;
  };
}
var ORIGIN = { x: 0, y: 0 };
var roomIn = ({ corners }) => Math.min(
  ...corners.map(([x, y], i) => {
    const [u, v] = corners[(i + 1) % corners.length];
    return Math.abs(x * v - u * y) / Math.hypot(u - x, v - y);
  })
);
function cut(shape, side) {
  const left = [];
  for (const [i, a] of shape.entries()) {
    const b = shape[(i + 1) % shape.length];
    const [u, v] = [side(a), side(b)];
    if (u <= 0) left.push(a);
    if (u * v < 0) left.push([lerp(a[0], b[0], u / (u - v)), lerp(a[1], b[1], u / (u - v))]);
  }
  return left;
}
function shatter({ w, h }, count, stay, star, stage, free, worth = { front: [], back: 0 }) {
  const roll = dice(11);
  const from = [ORIGIN.x * w, ORIGIN.y * h];
  const thrownIn = Array.from({ length: count }, () => {
    const [a, far] = [roll() * 2 * Math.PI, roll() ** 1.25];
    return [
      clamp(from[0] + Math.cos(a) * far * w * 0.62, -w * 0.49, w * 0.49),
      clamp(from[1] + Math.sin(a) * far * h * 0.7, -h * 0.49, h * 0.49)
    ];
  });
  const seeds = [
    ...worth.front.map(({ x, y }) => [x, y]),
    ...thrownIn.filter(([x, y]) => worth.front.every((o) => Math.hypot(x - o.x, y - o.y) > 2 * o.r))
  ];
  const furthest = Math.hypot(w / 2 + Math.abs(from[0]), h / 2 + Math.abs(from[1]));
  const shards = seeds.flatMap((s, i) => {
    let shape = [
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
    const corners = shape.map(([x, y]) => [x - home.x, y - home.y]);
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
        shows: i < worth.front.length ? "front" : void 0
      }
    ];
  });
  const inner = star.size * 0.3;
  const clear = Math.min(inner * 1.6, 0.36 * stage.w);
  const large = shards.filter((s) => !s.shows).sort((a, b) => b.size * Math.min(1, b.far / 0.5) - a.size * Math.min(1, a.far / 0.5));
  for (const s of large.filter(({ home: { x, y } }) => Math.hypot(x - from[0], 1.2 * (y - from[1])) > 0.38 * w).sort((a, b) => roomIn(b) - roomIn(a)).slice(0, worth.back))
    s.shows = "back";
  const kept = [...shards.filter((s) => s.shows), ...large.filter((s) => !s.shows)].slice(0, stay);
  const reach = (a) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return Math.min(
      (c < 0 ? star.x : stage.w - star.x) / Math.max(Math.abs(c), 1e-3),
      (s < 0 ? star.y : stage.h - star.y) / Math.max(Math.abs(s), 1e-3)
    );
  };
  for (const s of shards) {
    const { x: a, y: t } = s.rest;
    const r = lerp(inner + 0.4 * s.size * s.scale, Math.max(reach(a), inner) * 1.02, t);
    s.rest = { x: star.x + Math.cos(a) * r, y: star.y + Math.sin(a) * r };
  }
  const detour = ({ home: { x, y } }, to) => {
    const [a, b] = [x - from[0], y - from[1]];
    const [u, v] = [to.x - star.x, to.y - star.y];
    return 1 - (a * u + b * v) / (Math.hypot(a, b) * Math.hypot(u, v) || 1);
  };
  for (const [i, s] of kept.entries()) {
    s.near = roll();
    s.scale = lerp(0.34, 1.05, s.near ** 1.4);
    s.burnt = 0.4 + 0.12 * roll();
    if (s.shows) {
      s.near = 0.6 + 0.4 * s.near;
      s.scale = clamp(Math.min(210, 0.44 * stage.w) / s.size, 0.4, 1.25);
      s.burnt = 0.32;
      s.curl *= 0.45;
      s.angle = 0.18 + 0.25 * roll();
    }
    if (s.shows === "back") {
      const lean = 0.25 * (roll() - 0.5);
      s.axis = [Math.sin(lean), Math.cos(lean), 0];
      s.angle = Math.PI - s.angle;
    }
    const wide = 0.42 * s.size * s.scale;
    const room = ({ x, y }) => -300 * Math.max(0, detour(s, { x, y }) - 0.35) + Math.min(
      Math.hypot(x - star.x, y - star.y) - clear,
      Math.hypot(Math.max(free.x - x, 0, x - free.x - free.w), Math.max(free.y - y, 0, y - free.y - free.h)),
      ...kept.slice(0, i).map((o) => Math.hypot(x - o.rest.x, y - o.rest.y) - 0.42 * o.size * o.scale)
    ) - wide;
    const edge = s.shows ? wide : 0;
    let best = s.rest;
    for (let tries = 0; tries < 80; tries++) {
      const to = { x: lerp(edge, stage.w - edge, roll()), y: lerp(48 + edge, stage.h - edge, roll()) };
      if (!tries || room(to) > room(best)) best = to;
      if (room(best) > (s.shows ? 30 : 6)) break;
    }
    s.rest = best;
  }
  const fits = (way, at, room) => (way > 0 ? room - at : at) / Math.abs(way);
  for (const s of shards.filter((one) => one.burnt === 1 && one.far > 0.3).sort((a, b) => a.luck - b.luck).slice(-(w < 600 ? 2 : 4))) {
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
    s.pulled[0] += 0.2 + 0.21 * (0.55 * share(Math.hypot(s.rest.x - star.x, s.rest.y - star.y), 0, reach(0)) + 0.45 * s.heft);
  }
  return shards.sort((a, b) => a.near - b.near);
}
function turned([x, y, z], [a, b, c], angle) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const along = (a * x + b * y + c * z) * (1 - cos);
  return [
    x * cos + (b * z - c * y) * sin + a * along,
    y * cos + (c * x - a * z) * sin + b * along,
    z * cos + (a * y - b * x) * sin + c * along
  ];
}
var TIRED = 0.4;
function flight(life, late) {
  const t = share(life, TIMES.blast + late, 1);
  const s = share(t, TIRED, 1);
  return (t - (1 - TIRED) * (s ** 3 - s ** 4 / 2)) / (1 - (1 - TIRED) / 2);
}
var thrown = (t, force) => Math.log1p(force * t * t / (t + 0.04)) / Math.log1p(force / 1.04);
var settled = (t) => (1 - Math.exp(-4.4 * t)) / (1 - Math.exp(-4.4));
var pulled = (t) => 0.1 * t ** 2 + 0.9 * t ** 4;
var ringing = (t) => Math.sin(2.5 * Math.PI * t) * (1 - t) ** 2;
var holds = (life) => 1 - smooth(share(life, 0.37, 0.381));
function shakeAt(life, clock, width) {
  const much = life < TIMES.blast ? share(life, ...TIMES.shake) ** 1.7 * width * 85e-4 * holds(life) : 0;
  const hit = ringing(share(life, 1.86, 1.932));
  return {
    x: much * (Math.sin(clock * 67) + 0.6 * Math.sin(clock * 103 + 1)),
    y: much * (Math.sin(clock * 79 + 2) + 0.6 * Math.sin(clock * 113)),
    turn: much / width * 1.3 * Math.sin(clock * 59 + 1) + 8e-3 * hit,
    // It draws itself together before it lets go.
    scale: life < 1 ? 1 - 0.02 * smooth(share(life, 0.34, 0.37)) - 0.04 * smooth(share(life, 0.366, 0.386)) : 1 - 0.035 * hit
  };
}
var crackAt = (life, far) => life < 1 ? smooth(share(life, TIMES.crack[0] + 0.095 * far, TIMES.crack[0] + 0.095 * far + 0.05)) : 1 - smooth(share(life, TIMES.heals[0] + 0.02 * (1 - far), TIMES.heals[1] - 0.02 * far));
var holeAt = (life) => life < 1 ? lerp(-0.36, 0.29, share(life, ...TIMES.burn) ** 0.8) : lerp(0.29, -0.36, during(life, TIMES.mends));
var FIELDS = 16;
function place(out, at, s, life, clock, hub, width, mouse, nudge) {
  const late = 0.04 * Math.max(0, s.far - 0.4);
  const t = flight(life, late);
  const back = pulled(share(life - 1, ...s.pulled));
  const away = settled(t) * (1 - back);
  const tugged = share(life - 1, 0.05, s.pulled[0] + 0.1) ** 2 * (1 - back);
  const free = smooth(share(life, 0.6, 1)) * (1 - smooth(share(life, 1, 1.16)));
  const crack = crackAt(life, s.far);
  const shake = shakeAt(life, clock, width);
  const from = { x: ORIGIN.x * width, y: ORIGIN.y * width * 0.6 };
  const spread = life < 1 ? 0.011 * crack * (1 - away) : 8e-3 * crack * back;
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
  const course = Math.atan2(s.home.y - from.y, s.home.x - from.x);
  const force = lerp(220, 45, s.heft ** 0.6);
  const way = (l) => {
    if (l < 1) {
      const at_ = flight(l, late);
      const f = thrown(at_, force);
      const [a2, b2] = [f * (1 - f) * long, f * f];
      const leaf = 26 * (1 - 0.7 * s.heft) * Math.sin(17 * at_ + s.luck) * smooth(share(at_, 0.05, 0.24)) * (1 - at_) ** 3;
      return [
        Math.cos(course) * a2 + ox * b2 - oy / (long || 1) * leaf,
        Math.sin(course) * a2 + oy * b2 + ox / (long || 1) * leaf
      ];
    }
    const left = 1 - pulled(share(l - 1, ...s.pulled));
    const reach = left * (1 + 0.13 * (1 - 0.6 * s.heft) * smooth(share(l - 1, 0, s.pulled[0] + 0.12)));
    const turn = -s.bend * Math.log((left + 0.1) / 1.1);
    const bump = -Math.min(0.03 * long, 11) * ringing(share(l - 1, s.pulled[1], s.pulled[1] + 0.055));
    const by2 = reach + bump / (long || 1);
    const [cos, sin] = [Math.cos(turn) * by2, Math.sin(turn) * by2];
    return [ox * cos - oy * sin, ox * sin + oy * cos];
  };
  const [gx, gy] = way(life);
  const [wx, wy] = way(life - 22e-4);
  const [vx, vy] = [gx - wx, gy - wy];
  const speed = Math.hypot(vx, vy);
  const tremble = 2.4 * tugged;
  const drift = lerp(7, 14, s.near) * free;
  const sway = lerp(8, 22, s.near) * away;
  const x = home.x + gx + tremble * Math.sin(clock * 71 + s.luck * 9) + drift * Math.sin(clock * 0.31 + s.luck) - mouse.x * sway + (nudge?.x ?? 0) * away;
  const y = home.y + gy + tremble * Math.cos(clock * 83 + s.luck * 7) + drift * Math.cos(clock * 0.27 + s.luck * 1.7) - mouse.y * sway + (nudge?.y ?? 0) * away;
  const flown = thrown(t, force);
  const past = (life < 1 ? 4 * (0.2 + 0.28 * s.near) * flown * (1 - flown) + (s.past ? 1.6 * Math.sin(Math.PI * settled(t)) : 0) : 0) - 0.22 * Math.sin(Math.PI * back);
  const scale = Math.min(lerp(shake.scale, s.scale, away) * (1 + past), Math.max(1, 1e3 / s.size));
  const spun = life < 1 ? Math.log1p(11 * t) / Math.log1p(11) * s.turns[0] : (1 - back) * s.turns[1];
  const angle = s.angle * away + 2 * Math.PI * spun;
  const wobble = [
    0.26 * free * Math.sin(clock * 0.43 + s.luck * 2) + (nudge?.turn[0] ?? 0) * away,
    0.26 * free * Math.sin(clock * 0.37 + s.luck * 3) + (nudge?.turn[1] ?? 0) * away,
    0.17 * free * Math.sin(clock * 0.29 + s.luck * 5) + (nudge?.turn[2] ?? 0) * away
  ];
  const wobbled = Math.hypot(...wobble);
  const by = wobbled ? wobble.map((v) => v / wobbled) : s.axis;
  const sides = [
    [1, 0, 0],
    [0, 1, 0]
  ].map((v) => turned(turned(turned(v, s.axis, angle), by, wobbled), [0, 0, 1], shake.turn * (1 - away)));
  const [a, b] = sides;
  const face = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const [ux, uy] = [ox / (long || 1), oy / (long || 1)];
  const lean = clamp(face[0] * ux + face[1] * uy, -1, 1);
  const flat = Math.hypot(face[2], face[0] * uy - face[1] * ux) || 1;
  const edge = life > 1 ? smooth(share(life - 1, 0.08, s.pulled[0] + 0.08)) : 0;
  const hinge = [-face[2] * uy / flat, face[2] * ux / flat, (face[0] * uy - face[1] * ux) / flat];
  const smear = speed ? Math.min(0.5, 0.55 * speed / s.size) / speed ** 2 : 0;
  const [across, down] = sides.map((v) => {
    const [p, q, r] = edge ? turned(v, hinge, -Math.asin(lean) * edge) : v;
    const along = (p * vx + q * vy) * smear;
    return [p + vx * along, q + vy * along, r];
  });
  const loose = life < 1 ? smooth(share(settled(t), 0.01, 0.2)) : 1 - smooth(share(back, 0.7, 1));
  const fire = life < 1 ? smooth(share(life, TIMES.blast + 0.01, 0.62 + 8e-3 * s.luck)) : 1 - smooth(share(back, 0.04, 0.72));
  const heat = life < 1 ? lerp(crack, 0.1, smooth(share(settled(t), 0.1, 0.9))) : crack * lerp(0.1, 1, smooth(share(back, 0.5, 1)));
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

// explosion/hand.ts
var calmly = () => ({ x: 0, y: 0, turn: [0, 0, 0], shine: 0, vx: 0, vy: 0, spin: [0, 0, 0], under: false });
function isOn({ corners }, states, at, p) {
  const [x, y, scale, , ax, ay, , , bx, by, , burnt] = states.subarray(at, at + 12);
  const turned2 = (ax * by - ay * bx) * scale;
  if (Math.abs(turned2) < 0.08 || burnt > 0.8) return false;
  const [dx, dy] = [p.x - x, p.y - y];
  const [u, v] = [(dx * by - dy * bx) / turned2, (dy * ax - dx * ay) / turned2];
  return corners.every(([cx, cy], i) => {
    const [ex, ey] = corners[(i + 1) % corners.length];
    return (ex - cx) * (v - cy) - (ey - cy) * (u - cx) >= 0;
  });
}
function hand(shards, states, { w, h }) {
  const pushes = shards.map(calmly);
  const mouse = { x: 0, y: 0 };
  return {
    mouse,
    pushes,
    /** `rest` is where the pointer counts as when there's none, and `dt` is in seconds. */
    move(pointer, rest, life, dt) {
      const eager = 1 - Math.exp(-dt * 4);
      mouse.x += ((pointer?.x ?? rest.x) / w * 2 - 1 - mouse.x) * eager;
      mouse.y += ((pointer?.y ?? rest.y) / h * 2 - 1 - mouse.y) * eager;
      for (const [i, p] of pushes.entries()) {
        const under = !!pointer && life > 0.8 && life < 1.3 && isOn(shards[i], states, i * FIELDS, pointer);
        if (under && !p.under && pointer) {
          const [dx, dy] = [states[i * FIELDS] - pointer.x, states[i * FIELDS + 1] - pointer.y];
          const [x, y] = [dx * 1.6 + pointer.dx * 5, dy * 1.6 + pointer.dy * 5];
          const soft = Math.min(1, 150 / (Math.hypot(x, y) || 1));
          p.vx += x * soft;
          p.vy += y * soft;
          p.spin = [
            p.spin[0] - y * soft * 0.016,
            p.spin[1] + x * soft * 0.016,
            p.spin[2] + (dx * y - dy * x) * soft * 2e-4
          ];
        }
        p.under = under;
        p.shine += (Number(under) - p.shine) * (1 - Math.exp(-dt * (under ? 9 : 2.5)));
        p.vx += (-14 * p.x - 3.4 * p.vx) * dt;
        p.vy += (-14 * p.y - 3.4 * p.vy) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        for (const k of [0, 1, 2]) {
          p.spin[k] += (-9 * p.turn[k] - 2.6 * p.spin[k]) * dt;
          p.turn[k] += p.spin[k] * dt;
        }
      }
    }
  };
}

// explosion/tone.ts
var IN = [
  [0.299, 0.587, 0.114],
  [0.5959, -0.2746, -0.3213],
  [0.2115, -0.5227, 0.3112]
];
var OUT = [
  [1, 0.956, 0.619],
  [1, -0.272, -0.647],
  [1, -1.106, 1.703]
];
var ORANGE = "#ff9a29";
var times = (rows, v) => rows.map((r) => r.reduce((sum, n, i) => sum + n * v[i], 0));
var rgb = (hex) => {
  const n = /^#[\da-f]{6}$/i.test(hex) ? Number.parseInt(hex.slice(1), 16) : Number.NaN;
  if (Number.isNaN(n)) throw new Error(`A colour has to be written as #rrggbb, not ${hex}.`);
  return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};
function turnTo(hex) {
  const [[, a, b], [, c, d]] = [times(IN, rgb(ORANGE)), times(IN, rgb(hex))];
  const long = a * a + b * b;
  const [along, across] = [(a * c + b * d) / long, (a * d - b * c) / long];
  const calm = Math.min(1, 1.25 / Math.max(Math.hypot(along, across), 1e-3));
  return [0, 1, 2].map((i) => {
    const [y, u, v] = IN.map((row) => row[i]);
    return times(OUT, [y, calm * (along * u - across * v), calm * (across * u + along * v)]);
  });
}
var tone = (hex) => hex ? `vec3 fire(vec3 c) { return max(mat3(${turnTo(hex).flat().map((n) => n.toFixed(4)).join()}) * c, 0.); }` : "#define fire(c) (c)";

// explosion/shaders.ts
var NOISE = `
/** All eight corners at once, which compiles and runs a lot faster than one by one. */
float n(vec3 x) {
  vec3 i = floor(x), f = fract(x), a = fract(i * .3183099 + .1) * 17., b = fract((i + 1.) * .3183099 + .1) * 17.;
  f = f * f * (3. - 2. * f);
  vec4 u = vec4(a.x, b.x, a.x, b.x), v = vec4(a.y, a.y, b.y, b.y);
  vec4 c = mix(fract(u * v * a.z * (u + v + a.z)), fract(u * v * b.z * (u + v + b.z)), f.z);
  vec2 d = mix(c.xy, c.zw, f.y);
  return mix(d.x, d.y, f.x);
}
float fb(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }`;
var FLAT = `
float h2(vec2 p) { vec3 v = fract(vec3(p.xyx) * .1031); v += dot(v, v.yzx + 33.33); return fract((v.x + v.y) * v.z); }
float n2(vec2 x) {
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}`;
var ROUND = `
float box(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }`;
var ROLL = `
uint s;
float roll() {
  s = s * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967296.;
}`;
var WARM = `
vec3 warm(float v) { return fire(v < .3 ? vec3(1., .95, .86) : v < .6 ? vec3(1., .81, .49) : v < .82 ? vec3(1., .62, .25) : vec3(.85, .47, .34)); }`;
var SQUARE = `
uniform vec2 size;
vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; }
vec4 on(vec2 at) { return vec4((at / size * 2. - 1.) * vec2(1., -1.), 0., 1.); }`;
var FULL = "void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }";
var HEAT = `
vec3 heat(float x) {
  vec3 k = mix(vec3(.13, .035, .015), vec3(.56, .17, .07), smoothstep(0., .22, x));
  k = mix(k, vec3(.85, .42, .22), smoothstep(.18, .4, x));
  k = mix(k, vec3(1., .6, .16), smoothstep(.36, .58, x));
  return fire(mix(k, vec3(1., .83, .45), smoothstep(.55, .8, x)));
}`;
var LIGHT = `${NOISE}${HEAT}
uniform vec2 mid;
uniform float step_, rad, amp, flow, run, reach, t;
out vec4 o;
void main() {
  vec2 at = gl_FragCoord.xy * step_ - mid;
  o = vec4(0.);
  if (amp > 0.) {
    vec2 p = at / rad;
    float r = length(p);
    vec2 d = p / max(r, .001);
    // Its brightest part stays in the middle.
    vec2 bend = (vec2(fb(vec3(p * .75, t)), fb(vec3(p * .75 + 5.2, t + 1.7))) - .5) * smoothstep(0., .8, r);
    float R = length(p * mat2(.93, -.36, .36, .93) * vec2(.66, 1.06) + bend * 1.5);
    float veil = fb(vec3(p * 1.5 + bend * 2.4, t + 2.));
    float thread = pow(1. - abs(2. * fb(vec3(d * 2.6 + bend * 1.3, t + R * .55)) - 1.), 4.);
    float rays = pow(fb(vec3(d * 5.5 + bend, t + R * .3)), 2.2) * 2.3;
    float out_ = smoothstep(.12, 1.1, r);
    float L = .95 * exp(-R * R * 4.6) + .42 * exp(-R * 1.5) * (.25 + 1.25 * veil)
      + .34 * rays * out_ * exp(-R * .95) + .26 * thread * out_ * exp(-R * .8);
    float x = (1. - exp(-L * 1.55)) * .93 * amp;
    float a = smoothstep(0., .42, x);
    float haze = .16 * exp(-R * .62) * amp;
    o = vec4(heat(x) * a + fire(vec3(1., .5, .19)) * haze * (1. - a), a + haze * .5 * (1. - a));
  }
  if (flow > 0.) {
    float r = length(at) / reach;
    float th = atan(at.y, at.x) + .85 * log(r + .07) + .22 * sin(r * 6. - run * .35);
    float smoke = fb(vec3(cos(th) * 3.1, sin(th) * 3.1, log(r + .04) * 1.5 + run));
    float lane = .3 + .7 * pow(.5 + .5 * cos(7. * th + 1.6 * sin(th * 2.)), 1.4);
    // Fine threads along the stream, and darker gaps between them.
    float thin = pow(1. - abs(2. * fb(vec3(vec3(cos(th), sin(th), 0.) * 11. + vec3(0., 0., log(r + .04) * 2.2 + run * 1.15) + smoke * 2.)) - 1.), 3.);
    smoke *= .8 + .42 * thin;
    float x = flow * (2.9 * pow(smoke, 2.1) * lane * exp(-r * 2.) + .55 * exp(-r * 24.));
    float a = smoothstep(0., .5, x) * .9;
    // Its brightest parts still have shades in them.
    x = x < .55 ? x : .55 + .5 * (1. - exp(-(x - .55) / .5));
    o = vec4(mix(heat(min(x, .86)), fire(vec3(1., .93, .74)), smoothstep(.74, 1.02, x)) * a, a) + o * (1. - a);
  }
}`;
var HAZE = `${NOISE}
uniform vec2 mid;
uniform float step_, reach;
out vec4 o;
void main() {
  vec2 p = (gl_FragCoord.xy * step_ - mid) / reach;
  vec2 bend = vec2(fb(vec3(p * 1.4, 1.)), fb(vec3(p * 1.4 + 4., 2.))) - .5;
  float a = fb(vec3(p * 2. + bend * 2.6, 3.)), b = fb(vec3(p * 4.1 - bend * 2., 8.));
  float cloud = smoothstep(.4, .86, a) * (.45 + .9 * b) * mix(1., .4, smoothstep(.3, 1.3, length(p)));
  o = vec4(fire(vec3(.52, .19, .085)) * cloud + fire(vec3(.55, .3, .13)) * pow(cloud, 2.6), a);
}`;
var CLOTH = `${FLAT}
uniform sampler2D light, haze;
uniform vec2 size, mid, star, mouse;
uniform float dpr, reach, open, pull, life, clock, glow, lit;
uniform vec3 night;
out vec4 o;
float specks(vec2 w, float g, float many, float big, float seed) {
  vec2 c = floor(w / g);
  float v = h2(c + seed);
  if (v > many) return 0.;
  vec2 at = (c + .2 + .6 * vec2(h2(c + seed + 7.), h2(c + seed + 13.))) * g;
  float z = big * (.6 + .9 * h2(c + seed + 21.));
  return smoothstep(z, z * .2, length(w - at)) * (.35 + .65 * h2(c + seed + 31.)) * (.72 + .28 * sin(clock * (.5 + 1.4 * h2(c + seed + 3.)) + v * 900.));
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * dpr - gl_FragCoord.y) / dpr, p = at - mid;
  float r = length(p) + .001, th = atan(p.y, p.x);
  float grip = smoothstep(0., .35, pull);
  float m = th + .2 * grip * sin(r / reach * 5. - life * 24. + sin(th * 2.));
  float taken = pull * reach * 1.5 * (1. + .16 * sin(m * 2. + 1.) + .1 * sin(m * 3. + 4.)), rho = r + taken;
  vec2 dir = vec2(cos(m), sin(m)), w = dir * rho;
  vec2 side = mix(size - mid, mid, step(dir, vec2(0.)));
  float edge = min(side.x / max(abs(dir.x), .001), side.y / max(abs(dir.y), .001)) * 1.05;
  float tight = clamp(taken / (r + .22 * reach), 0., 1.6);
  float a = m * 11. + 2.2 * sin(m * 3. + rho / reach * 1.3) + 1.2 * sin(rho / reach * 4.);
  float b = m * 23. + 3. * sin(m * 2. + 2.) + 1.5 * sin(rho / reach * 3. + 1.);
  edge += reach * .045 * tight * (sin(a) + .5 * sin(b));
  float d = edge - rho;
  vec4 dust = texture(haze, (star + w + mouse * 4.) / size);
  float wide = open * reach * (1. + .12 * sin(th * 3. + 1.) + .08 * sin(th * 7. + 2.) + 1.5 * (texture(haze, at / size).a - .48)) - r;
  float there = smoothstep(0., 1.6, d) * smoothstep(-.1 * reach, .08 * reach, wide);
  float ridge = .5 + .35 * sin(a) + .25 * sin(b), slope = cos(a) * .65 + cos(b) * .5, held = min(tight, 1.);
  vec3 k = night + dust.rgb * .3 * (1. - .7 * held);
  k += held * (max(0., slope) * ridge * vec3(.34, .25, .19) - max(0., -slope) * vec3(.07));
  k += vec3(.5, .33, .2) * exp(-max(d, 0.) / 2.2) * grip * .7;
  float seen = 1. - smoothstep(.5, 1.4, tight);
  if (seen > 0.) {
    vec2 far = w + mouse * 6., near = w + mouse * 11.;
    k += seen * (vec3(1., .78, .56) * .55 * specks(far, 19., .24, 1., 0.) + vec3(1., .88, .7) * .9 * specks(near, 83., .3, 1.7, 40.));
  }
  float from = length(at - star) / reach;
  k += fire(vec3(1., .5, .2)) * glow * (.2 * exp(-from * 4.2) + .05 * exp(-from * 1.6));
  // It's hot where it opens, and gets dark where it's pulled in.
  k += fire(vec3(1., .5, .18)) * .55 * exp(-abs(wide) / (.05 * reach)) * lit;
  k *= mix(1., smoothstep(-.02 * reach, .2 * reach, r), grip * .8);
  float shade = .42 * step(d, 0.) * exp(min(d, 0.) / (.07 * reach)) * grip * (1. - there);
  vec4 l = texture(light, at / size) * mix(.25 * lit, 1., there);
  o = vec4(max(k, 0.) * there, there + shade);
  o = l + o * (1. - l.a);
  o.rgb += (h2(gl_FragCoord.xy + fract(clock) * 61.) - .5) / 255. * o.a;
}`;
var DUST = {
  vertex: `${SQUARE}${ROLL}${WARM}
uniform vec2 from, star, hub, mouse;
uniform float life, clock, reach, blast;
uniform int air, seeds;
out vec2 k;
out vec4 tint;
out float long_;
const float TAU = 6.2831853;
float angle, far, luck, near;
int kind;
vec2 way(float l) {
  vec2 mid = mix(from, star, smoothstep(blast, .62, l));
  mid = mix(mid, hub, smoothstep(1.2, 1.6, l));
  if (kind == 2) {
    float t = clamp((l - .5 - .16 * luck) / .28, 0., 1.), e = t * t * (3. - 2. * t);
    float r = reach * mix(.3 + .5 * far, .02 + .16 * far, e), a = angle + 2.6 * e * e + .3 * e / (.25 + far);
    vec2 q = vec2(cos(a), sin(a) * (1. - .62 * e)) * r;
    return mid + vec2(q.x * .91 - q.y * .41, q.x * .41 + q.y * .91);
  }
  float r = reach * (.1 + 1.25 * far);
  float t = clamp((l - blast - .03 * luck) / (1. - blast), 0., 1.);
  // Pushed, braked by the air, and slowly at rest, like the pieces.
  float s = clamp((t - .4) / .6, 0., 1.);
  t = (t - .6 * (s * s * s - .5 * s * s * s * s)) / .7;
  if (kind == 0) r *= log(1. + 160. * t * t / (t + .04)) / 5.042;
  r *= 1. + .13 * smoothstep(1., 1.45, l);
  // Whatever is farther out holds on for longer. Then all of it streams along a few bent ways.
  float held = clamp((l - 1.07 - .34 * far - .08 * luck) / .46, 0., 1.), e = .1 * held * (2. - held) + .9 * pow(held, 3.1);
  r *= 1. - e;
  float lane = floor(angle / TAU * 7. + .5) / 7. * TAU, a = mix(angle, lane + (angle - lane) * .22, smoothstep(0., .8, held));
  a += (.55 * sin(r / reach * 3.4 + lane * 3.) - .5 * log(r / reach + .3) * .8) * smoothstep(0., .55, held);
  return mid + vec2(cos(a), sin(a)) * r;
}
void main() {
  s = uint(gl_InstanceID) * 1973u + 9277u;
  roll();
  angle = roll() * TAU; far = roll(); luck = roll(); near = roll();
  kind = gl_InstanceID < air ? 1 : gl_InstanceID < air + seeds ? 2 : 0;
  if (kind == 1) far = sqrt(far); else if (kind == 0) far = pow(far, .8);
  vec2 now = way(life), was = way(life - .011), moved = now - was;
  float speed = length(moved);
  vec2 along = speed > .01 ? moved / speed : vec2(1., 0.);
  float thick = kind == 1 ? .35 + .4 * near : .45 + 1.15 * near * near;
  long_ = min(speed * (kind == 1 ? 1.3 : .8), kind == 1 ? 90. : 46.) * .5;
  float a = kind == 1 ? clamp(speed / 16. - .12, 0., .42) * smoothstep(1.03, 1.2, life)
    : kind == 2 ? smoothstep(.5 + .16 * luck, .56 + .16 * luck, life) * (1. - smoothstep(.72 + .16 * luck, .8 + .16 * luck, life))
    : smoothstep(blast, blast + .03, life) * (.45 + .55 * near) * (.75 + .25 * sin(clock * (.4 + luck) + luck * 40.));
  a *= 1. - smoothstep(1.58, 1.75, life);
  now -= mouse * (4. + 13. * near) * step(float(kind), .5);
  now += vec2(sin(clock * .21 + luck * 30.), cos(clock * .17 + luck * 50.)) * 8. * step(float(kind), .5);
  k = corner() * vec2(long_ + thick + 1., thick + 1.);
  tint = vec4(kind == 1 ? vec3(.95, .85, .72) : kind == 0 && luck < .35 ? vec3(.5, .45, .4) : warm(roll()), a);
  // What's stretched has the same light on more of its way.
  tint.a *= mix(1., .55, clamp(long_ / 20., 0., 1.));
  long_ = max(long_, .001);
  gl_Position = on(now - along * long_ + along * k.x + vec2(-along.y, along.x) * k.y);
  k = vec2(k.x / long_, k.y / thick);
  tint.rgb *= tint.a;
}`,
  fragment: `
in vec2 k;
in vec4 tint;
in float long_;
out vec4 o;
void main() {
  float over = max(abs(k.x) - 1., 0.) * long_;
  o = tint * smoothstep(1.25, .35, length(vec2(over, abs(k.y)))) * mix(1., .5 + .5 * k.x, clamp(long_ / 8., 0., 1.));
}`
};
var GROUND = {
  vertex: `${SQUARE}
uniform vec2 hub, frame;
uniform vec4 shake;
out vec2 p;
void main() {
  p = corner() * (frame * .5 + 90.);
  float c = cos(shake.z), n = sin(shake.z);
  gl_Position = on(hub + shake.xy + vec2(p.x * c - p.y * n, p.x * n + p.y * c) * shake.w);
}`,
  fragment: `${ROUND}
uniform vec2 frame, origin;
uniform float hot, shade, round_;
in vec2 p;
out vec4 o;
void main() {
  float under = box(p - vec2(0., 26.), frame * .5 - 14., 12.), line = box(p, frame * .5 + 1., round_ + 1.);
  float dark = shade * (.24 * (1. - smoothstep(-34., 46., under)) + .08 * smoothstep(1., -.5, line));
  float far = length(p - origin) / (frame.x * .62);
  vec3 k = mix(mix(vec3(1., .84, .54), vec3(.96, .6, .25), smoothstep(0., .5, far)), vec3(.82, .43, .27), smoothstep(.5, 1., far));
  // It goes from its edges to the middle, or they'd show once the pieces are gone.
  float a = hot * smoothstep(.5, mix(-frame.y * .5, -.5, smoothstep(.75, 1., hot)), box(p, frame * .5 - 1., max(round_ - 1., 0.)));
  o = vec4(fire(k) * a, a + dark * (1. - a));
}`
};
var PIECE = `
uniform sampler2D shape, state;
uniform vec2 star, frame, origin;
uniform float bulge;
vec4 at, x, y, more;
vec4 head;
vec2 dir, roll_;
vec3 up;
void load(int i) {
  at = texelFetch(state, ivec2(0, i), 0); x = texelFetch(state, ivec2(1, i), 0); y = texelFetch(state, ivec2(2, i), 0);
  more = texelFetch(state, ivec2(3, i), 0); head = texelFetch(shape, ivec2(0, i), 0);
  vec2 d = at.xy - star;
  d = vec2(dot(d, x.xy), dot(d, y.xy));
  dir = d / max(length(d), .001);
  float a = float(i) * 2.4 + 1.;
  roll_ = vec2(cos(a), sin(a));
}
float reachOf(int i) {
  float far = 1.;
  for (int c = 0; c < int(head.w); c++) far = max(far, dot(texelFetch(shape, ivec2(13 + c, i), 0).xy, dir));
  return far;
}
/** How much is left of a burning piece: up to where, from its middle to its far side. */
float until() { return mix(3., -1.8, y.w); }
vec4 put(vec2 p) {
  // The sheet swells where the pressure is.
  vec2 v = p + head.xy - origin;
  p += v * bulge * (1. - x.w) * .16 * exp(-dot(v, v) / (.09 * frame.x * frame.x));
  float bend = at.w / head.z, along = dot(p, roll_), t = along * bend, z = 0.;
  if (abs(bend) > 1e-5) { p += roll_ * (sin(t) / bend - along); z = (1. - cos(t)) / bend; }
  up = cross(x.xyz, y.xyz);
  vec3 q = (p.x * x.xyz + p.y * y.xyz + z * up) * at.z;
  up = up * cos(t) - (roll_.x * x.xyz + roll_.y * y.xyz) * sin(t);
  float w = 1. - q.z / 900.;
  return on(at.xy + q.xy / w) * w;
}`;
var SQUARES = 10;
var PIECES = {
  vertex: `${SQUARE}${PIECE}
out vec2 p;
out vec3 normal;
flat out int id;
flat out vec4 lay;
flat out vec4 look;
flat out vec4 mood;
flat out vec3 burns;
flat out float spared;
void main() {
  id = gl_InstanceID;
  load(id);
  int c = gl_VertexID / 6, v = gl_VertexID % 6;
  vec2 k = vec2(c % ${SQUARES}, c / ${SQUARES}) + vec2(v == 1 || v == 3 || v == 4, v == 2 || v == 4 || v == 5);
  p = (k / ${SQUARES}. * 2. - 1.) * (head.z * .5 + 20.);
  lay = vec4(head.xyz, dir.x);
  look = vec4(x.w, y.w, more.xy);
  mood = vec4(more.zw, dir.y, 0.);
  burns = vec3(until(), reachOf(id), at.z);
  spared = texelFetch(shape, ivec2(13, id), 0).z;
  gl_Position = put(p);
  normal = up;
  vec2 to = star - at.xy;
  mood.w = atan(to.y, to.x);
}`,
  fragment: `${FLAT}${ROUND}
uniform sampler2D shape, page, back;
uniform vec2 frame, origin;
uniform float paper, hole, clock, bulge, round_;
in vec2 p;
in vec3 normal;
flat in int id;
flat in vec4 lay;
flat in vec4 look;
flat in vec4 mood;
flat in vec3 burns;
flat in float spared;
out vec4 o;
/** How far this is from where the fire starts, in widths of the frame, and as uneven as fire is. */
float way(vec2 q) {
  vec2 u = q / frame.x * 860.;
  return length((q - origin) * vec2(1., 1.2)) / frame.x + (n2(u * .011 + 3.) - .5) * .17 + (n2(u * .036 + 8.) - .5) * .07
    + (n2(u * .13) - .5) * .022 + (n2(u * .42) - .5) * .007;
}
/** Folds that were pressed flat again. */
float folds(vec2 q) {
  vec2 u = q / frame.x * 3.1;
  u += .34 * vec2(n2(u * 1.3), n2(u * 1.3 + 9.));
  return abs(fract(dot(u, vec2(.83, .55)) + .1) - .5) + .8 * abs(fract(dot(u, vec2(-.42, 1.13)) + .3) - .5)
    + .6 * abs(fract(dot(u, vec2(1.9, -.7)) + .7) - .5) + .4 * abs(fract(dot(u, vec2(1.3, 2.6)) + .2) - .5);
}
void main() {
  float size = lay.z, loose = look.x, heat = look.w, near = mood.x, shine = mood.y;
  vec2 dir = vec2(lay.w, mood.z), q = p + lay.xy, u = q / frame.x * 860.;
  // Paper doesn't tear straight. Both sides of a tear are bent in the same way, so they still fit.
  vec2 t = p + (vec2(n2(u * .04), n2(u * .04 + 31.)) - .5) * 17. + (vec2(n2(u * .19 + 9.), n2(u * .19 + 57.)) - .5) * 5.
    + (vec2(n2(u * .7 + 5.), n2(u * .7 + 77.)) - .5) * 1.8;
  float m = -1e5;
  for (int i = 0; i < 12; i++) {
    vec4 l = texelFetch(shape, ivec2(1 + i, id), 0);
    if (l.w < .5) break;
    // The page's own edges are straight.
    if (l.w < 1.5) m = max(m, dot(l.xy, t) - l.z);
  }
  float d = max(m + look.z, box(q, frame * .5, round_));
  float aa = max(fwidth(d), .001), a = smoothstep(aa * .5, -aa * .5, d);
  vec3 n = normalize(normal);
  bool behind = n.z < 0.;
  if (a <= 0.) { o = vec4(0.); return; }
  vec3 k = texture(page, q / frame + .5).rgb;
  float grain = n2(u * vec2(.9, .35) + 4.) * .5 + n2(u * 1.7) * .5 - .5, fibre = n2(u * .32 + 20.);
  if (behind) k = texture(back, q / frame + .5).rgb;
  if (paper > 0.) {
    float f = folds(q), fx = folds(q + vec2(1.5, 0.)) - f, fy = folds(q + vec2(0., 1.5)) - f;
    float lit = (fx * .75 + fy) * (behind ? -1. : 1.) * 3.2 * smoothstep(.25, .75, n2(u * .006 + 60.));
    // And soft waves.
    lit += (n2(u * vec2(.009, .013) + 80.) - .5) * .14;
    vec2 v = (q - origin) / frame.x;
    // Where it swells, the light from above is on its upper side.
    lit -= bulge * (1. - loose) * dot(v, vec2(.5, .86)) * 2.2 * exp(-dot(v, v) * 8.);
    vec3 g = k * vec3(1., .985, .95) * (1. + grain * .1 + clamp(lit, -.3, .3)) + vec3(.014, .01, .0) * lit;
    // Edges that lift a little from the canvas.
    float in_ = -box(q, frame * .5, round_);
    g *= 1. - .1 * exp(-in_ / 16.) * (.4 + n2(u * .012 + 40.));
    k = mix(k, g, paper);
  }
  // A tear shows what paper is made of.
  float open = max(loose, smoothstep(-.2, .5, look.z));
  k = mix(k, vec3(.97, .94, .88), open * smoothstep(1., 0., (-m - look.z) / (1. + 3.4 * fibre)) * .9);
  float over = 0.;
  if (loose > 0.) {
    // The star is a little in front of it all.
    vec3 l = normalize(vec3(cos(mood.w), sin(mood.w), .75));
    float to = dot(behind ? -n : n, l), light = .3 + .8 * max(to, 0.) + .34 * max(-to, 0.);
    vec3 g = k * light * mix(vec3(1.), vec3(1.04, .88, .7), .8) * mix(.5, 1.06, near);
    // It lets some light through.
    g += k * vec3(.36, .15, .04) * max(-to, 0.);
    k = mix(k, g * (1. + .55 * shine) + vec3(.1, .06, .03) * shine, loose);
  }
  // What the fire has done here: from what's gone, over glowing and black, to brown and yellow.
  // It goes around what's worth keeping.
  float spare = spared * .22 * exp(-dot(p, p) / (.06 * size * size));
  float left = way(q) + spare - hole, flames = left;
  if (loose > 0.) {
    float side = dot(p, dir) / burns.y, s = n2(p / size * 5. + float(id)) * .5 + n2(p / size * 12.) * .28 + n2(p / size * 31.) * .14;
    left = min(left, (burns.x - side - (s - .46) * 1.15) * .22 + spare);
    float rim = -d / size * .7 + max(0., n2(p / size * 3.4 + float(id) * 3.) - .4) * .34;
    left = min(left, mix(.4, rim + .012, loose));
  }
  float live = max(1. - loose, .3 + .7 * heat) * (.75 + .5 * n2(u * .09 + vec2(clock * 1.7, -clock * 1.1)));
  k *= mix(vec3(1.), vec3(.95, .77, .52), smoothstep(.2, .07, left));
  k = mix(k, vec3(.25, .12, .055) * (.8 + grain), smoothstep(.09, .036, left) * .92);
  k = mix(k, vec3(.05, .034, .028) * (1. + 1.4 * grain), smoothstep(.046, .014, left));
  k += fire(vec3(1., .4, .09)) * live * (.95 * exp(-max(left, 0.) / .0045) + .2 * exp(-max(left, 0.) / .02));
  // Small flames above whatever burns.
  if (loose < 1. && hole > -.1) {
    vec2 lick = vec2((n2(vec2(u.x * .05, u.y * .03 + clock * 2.6)) - .5) * 26., 17. + 15. * n2(vec2(u.x * .045, clock * 1.3))) * frame.x / 860.;
    float g = way(q + lick) + spare - hole;
    float tongue = smoothstep(.035, -.02, g) * smoothstep(-.1, -.02, g) * smoothstep(.3, .75, n2(vec2(u.x * .085, u.y * .045 + clock * 3.4)));
    over = tongue * smoothstep(-.1, .06, hole) * (1. - loose);
    // Thin paper glows with the light behind it.
    k += k * fire(vec3(1., .5, .16)) * .8 * exp(-max(flames, 0.) / .1) * smoothstep(-.1, .2, hole) * (1. - loose);
  }
  k += fire(mix(vec3(1., .42, .1), vec3(1., .82, .42), over)) * over * .6;
  float af = max(fwidth(left), .0004);
  a *= smoothstep(-af, af, left);
  // The light behind the tears falls on their edges.
  k = mix(k, fire(vec3(1., .72, .36)), heat * (1. - loose * .7) * .8 * exp(d / 2.4));
  o = vec4(min(k, 1.) * a, a);
}`
};
var GRAINS = {
  vertex: `${SQUARE}${ROLL}${WARM}${PIECE}
uniform float clock;
uniform int each;
out vec2 k;
out vec4 tint;
void main() {
  int i = gl_InstanceID / each;
  load(i);
  s = uint(gl_InstanceID) * 2657u + 71u;
  roll();
  int c = int(roll() * head.w), next = (c + 1) % int(head.w);
  float u = sqrt(roll()), v = roll();
  vec2 p = u * mix(texelFetch(shape, ivec2(13 + c, i), 0).xy, texelFetch(shape, ivec2(13 + next, i), 0).xy, v);
  float side = dot(p, dir) / reachOf(i), burnt = y.w;
  float t = fract(roll() + clock * (.018 + .03 * roll())), go = t * t * head.z * (.5 + .8 * roll());
  p += dir * go + vec2(-dir.y, dir.x) * (roll() - .5) * (go * .55 + 3.);
  float near = more.z, z = (.4 + .95 * pow(roll(), 3.)) * mix(.8, 1.35, near);
  float gone = side - until();
  float a = smoothstep(.1, .4, burnt) * (1. - smoothstep(.9, 1., burnt)) * smoothstep(-.3, .05, gone) * smoothstep(1.6, .2, gone);
  a *= smoothstep(0., .06, t) * pow(1. - t, 1.3) * (.35 + .65 * roll()) * mix(.5, 1., near);
  vec3 ash = mix(vec3(.46, .41, .37), vec3(.24, .21, .19), roll());
  tint = vec4(mix(warm(roll()), ash, smoothstep(.02, .3, t)), 1.) * a;
  k = corner() * 1.5;
  vec4 spot = put(p);
  gl_Position = spot + vec4(corner() * (z + .75) / size * 2. * spot.w, 0., 0.);
}`,
  fragment: `
in vec2 k;
in vec4 tint;
out vec4 o;
void main() { o = tint * smoothstep(1.5, .5, length(k)); }`
};
var SPARKS = {
  vertex: `${SQUARE}${ROLL}${WARM}
uniform vec2 at;
uniform float wide, much, clock;
out vec2 k;
out vec4 tint;
void main() {
  s = uint(gl_InstanceID) * 3571u + 17u;
  roll();
  float a = roll() * 6.2832, t = fract(roll() + clock * (.35 + .5 * roll())), sway = roll() * 6.;
  vec2 p = at + vec2(cos(a), sin(a) * .8) * wide * (.35 + .7 * sqrt(roll()));
  p += vec2(sin(t * 7. + sway) * 16. * t + (roll() - .5) * 90. * t, -t * (90. + 190. * roll()));
  float z = .7 + 1.5 * pow(roll(), 2.);
  k = corner() * 1.5;
  tint = vec4(mix(warm(roll()), vec3(.3, .24, .21), smoothstep(.45, .8, t)), 1.) * much * smoothstep(0., .08, t) * (1. - smoothstep(.6, 1., t));
  gl_Position = on(p + corner() * (z + .75));
}`,
  fragment: GRAINS.fragment
};
var HALO = {
  vertex: `${SQUARE}
uniform vec2 at;
uniform float half_;
out vec2 k;
void main() { k = corner(); gl_Position = on(at + k * half_); }`,
  fragment: `
uniform float much;
in vec2 k;
out vec4 o;
void main() {
  float r = length(k), f = pow(max(1. - r, 0.), 2.2);
  o = vec4(fire(mix(vec3(.85, .36, .16), vec3(1., .7, .38), f)) * f * much, 0.);
}`
};

// explosion/universe.ts
var SMALL = 4;
var SHAPE = 25;
var PAPER = [237, 230, 214];
function program(gl, [vertex, fragment], fire) {
  const made = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ]) {
    const shader = gl.createShader(type);
    if (!shader) continue;
    gl.shaderSource(shader, `#version 300 es
precision highp float;
precision highp int;
${tone(fire)}
${source}`);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  const found = /* @__PURE__ */ new Map();
  let checked = false;
  const asks = gl.getExtension("KHR_parallel_shader_compile");
  const ready = () => checked || !asks || gl.getProgramParameter(made, asks.COMPLETION_STATUS_KHR) !== false;
  const use = (values) => {
    if (!checked && !gl.getProgramParameter(made, gl.LINK_STATUS)) {
      const said = gl.getAttachedShaders(made)?.map((one) => gl.getShaderInfoLog(one));
      throw new Error(`The universe can't be drawn: ${[gl.getProgramInfoLog(made), said].join(" ")}`);
    }
    checked = true;
    gl.useProgram(made);
    for (const [name, value] of Object.entries(values)) {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(made, name));
      const at = found.get(name) ?? null;
      if (typeof value === "number") gl.uniform1f(at, value);
      else if (!Array.isArray(value)) gl.uniform1i(at, value.int);
      else if (value.length === 2) gl.uniform2fv(at, value);
      else if (value.length === 3) gl.uniform3fv(at, value);
      else gl.uniform4fv(at, value);
    }
  };
  return Object.assign(use, { ready });
}
var xy = ({ x, y }) => [x, y];
var pullAt = (life) => {
  const q = share(life, ...TIMES.towel);
  return 0.13 * smooth(share(q, 0, 0.5)) + 0.87 * q ** 3.4;
};
function universe(canvas, { own, fire } = {}) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true
  });
  if (!gl) return null;
  const fine = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");
  const programs = [
    [FULL, LIGHT],
    [FULL, HAZE],
    [FULL, CLOTH],
    ...[DUST, GROUND, PIECES, GRAINS, SPARKS, HALO].map((s) => [s.vertex, s.fragment])
  ].map((source) => program(gl, source, fire));
  const [light, haze, cloth, dust, ground, pieces, grains, sparks, halo] = programs;
  let units = 0;
  const texture = (smoothly, wrap = gl.CLAMP_TO_EDGE) => {
    const unit = units++;
    const made = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smoothly);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smoothly);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    let buffer;
    return {
      unit,
      /** For drawing into it. */
      target() {
        if (!buffer) {
          buffer = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
        }
        return buffer;
      },
      picture(image) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
    };
  };
  const [unlit, clouds] = [texture(gl.LINEAR), texture(gl.LINEAR, gl.MIRRORED_REPEAT)];
  const [page, shapes, turns] = [texture(gl.LINEAR), texture(gl.NEAREST), texture(gl.NEAREST)];
  const behind = texture(gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0 + behind.unit);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...PAPER, 255]));
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let set;
  let [reach, sharp, small] = [1, [1, 1], [1, 1]];
  let dimmed = false;
  const fill = (count = 1, vertices = 4) => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, vertices, count);
  const into = (picture, draw, [across, down]) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, picture.target());
    gl.viewport(0, 0, across, down);
    gl.disable(gl.BLEND);
    draw();
    fill(1, 3);
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const kit = { gl, program: (source) => program(gl, source), texture, into, fill, xy };
  const mine = own?.(kit) ?? { draw() {
  } };
  return {
    own: mine,
    /** Once it can be drawn without holding the page up. What's drawn in the middle has to ask for its own. */
    async ready() {
      while (!programs.every((one) => one.ready())) await new Promise(requestAnimationFrame);
    },
    arrange(next) {
      const { w, h, dpr, soft = 1, shards } = next;
      set = next;
      reach = Math.hypot(w, h) / 2;
      sharp = [Math.ceil(w / soft), Math.ceil(h / soft)];
      small = [Math.ceil(w / SMALL), Math.ceil(h / SMALL)];
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      for (const [{ unit }, [across, down]] of [
        [unlit, sharp],
        [clouds, small]
      ]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          fine ? gl.RGBA16F : gl.RGBA8,
          across,
          down,
          0,
          gl.RGBA,
          fine ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null
        );
      }
      into(clouds, () => haze({ step_: SMALL, mid: xy(next.star), reach }), small);
      dimmed = false;
      const edges = new Float32Array(shards.length * SHAPE * 4);
      for (const [i, { corners, home, size, shows }] of shards.entries()) {
        const row = i * SHAPE * 4;
        edges.set([home.x, home.y, size, corners.length], row);
        for (const [k, a] of corners.entries()) {
          const b = corners[(k + 1) % corners.length];
          const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const [nx, ny] = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
          const outer = [a, b].every(
            ([x]) => Math.abs(Math.abs(x + home.x) - next.frame.w / 2) < 0.01 && x * a[0] >= 0 && Math.abs(a[0] - b[0]) < 0.01
          ) || [a, b].every(
            ([, y]) => Math.abs(Math.abs(y + home.y) - next.frame.h / 2) < 0.01 && Math.abs(a[1] - b[1]) < 0.01
          );
          edges.set([nx, ny, nx * a[0] + ny * a[1], outer ? 2 : 1], row + 4 * (1 + k));
          edges.set([...a, shows ? 1 : 0], row + 4 * (13 + k));
        }
      }
      gl.activeTexture(gl.TEXTURE0 + shapes.unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SHAPE, shards.length, 0, gl.RGBA, gl.FLOAT, edges);
    },
    /** What's in the frame, and what's on its back, as large and seen through it. Without one it's plain paper. */
    page(image, back) {
      page.picture(image);
      if (back) behind.picture(back);
    },
    draw({ life, clock, mouse, pulse, states }) {
      if (!set) return;
      const { w, h, dpr, hub, shards, night, round = 12, shadow = 1 } = set;
      const size = [w, h];
      const phone = w < 720;
      const from = { x: hub.x + ORIGIN.x * set.frame.w, y: hub.y + ORIGIN.y * set.frame.h };
      const [there, back] = [during(life, [TIMES.blast, 0.62]), during(life, [1.2, 1.6])];
      const mid = {
        x: lerp(lerp(from.x, set.star.x, there), hub.x, back),
        y: lerp(lerp(from.y, set.star.y, there), hub.y, back)
      };
      const amp = during(life, [0.35, 0.42]) * (1 - during(life, [0.6, 0.94]));
      const flow = during(life, [1.1, 1.32]) * (1 - during(life, [1.68, 1.86]));
      if (amp || flow || !dimmed) {
        into(
          unlit,
          () => light({
            step_: set?.soft ?? 1,
            mid: xy(mid),
            rad: reach * (0.12 + 0.29 * (1 - (1 - share(life, 0.36, 0.66)) ** 3)),
            amp,
            flow,
            // Faster and faster.
            run: 26 * share(life, 1.1, 1.86) ** 2.2,
            reach,
            t: 7.6 + 1.6 * life
          }),
          sharp
        );
        dimmed = !amp && !flow;
      }
      mine.before?.(life);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const open = 1.9 * smooth(share(life, 0.33, 0.58)) + smooth(share(life, 0.55, 0.75));
      if (open && life < TIMES.towel[1]) {
        cloth({
          light: { int: unlit.unit },
          haze: { int: clouds.unit },
          size,
          dpr,
          mid: xy(mid),
          star: xy(set.star),
          mouse: xy(mouse),
          reach,
          open,
          pull: pullAt(life),
          life,
          clock,
          glow: during(life, [0.6, 0.95]) * (1 - during(life, [1.05, 1.25])) * (0.85 + 0.3 * pulse),
          lit: 1 - during(life, [0.45, 0.6]),
          night
        });
        fill(1, 3);
      }
      const shake = shakeAt(life, clock, set.frame.w);
      const whole = life < 1 ? 1 - share(life, TIMES.blast, 0.42) : during(life, [1.83, 1.875]);
      if (whole) {
        ground({
          size,
          hub: xy(hub),
          frame: [set.frame.w, set.frame.h],
          shake: [shake.x, shake.y, shake.turn, shake.scale],
          origin: [ORIGIN.x * set.frame.w, ORIGIN.y * set.frame.h],
          // It's only seen where the paper is gone.
          hot: whole * (life < 1 ? share(life, 0.2, 0.21) : 1 - share(life, 1.92, 1.93)),
          shade: whole * shadow,
          round_: round
        });
        fill();
      }
      if (life > TIMES.blast && life < 1.87) {
        const [air, seeds, thrown2] = phone ? [120, 90, 330] : [320, 240, 900];
        dust({
          size,
          from: xy(from),
          star: xy(set.star),
          hub: xy(hub),
          mouse: xy(mouse),
          life,
          clock,
          reach,
          blast: TIMES.blast,
          air: { int: air },
          seeds: { int: seeds }
        });
        fill(air + seeds + thrown2);
      }
      mine.draw(set, life);
      gl.activeTexture(gl.TEXTURE0 + turns.unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, FIELDS / 4, shards.length, 0, gl.RGBA, gl.FLOAT, states);
      const at = {
        size,
        star: xy(mid),
        shape: { int: shapes.unit },
        state: { int: turns.unit },
        frame: [set.frame.w, set.frame.h],
        origin: [ORIGIN.x * set.frame.w, ORIGIN.y * set.frame.h],
        bulge: life < 1 ? share(life, 0.27, TIMES.blast) ** 2 : 0,
        clock
      };
      const hole = holeAt(life);
      const paper = life < 1 ? during(life, TIMES.paper) : 1 - during(life, [1.86, 1.925]);
      pieces({ ...at, page: { int: page.unit }, back: { int: behind.unit }, paper, hole, round_: round });
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6 * SQUARES ** 2, shards.length);
      if (life > TIMES.blast && life < 1.87) {
        const each = phone ? 70 : 130;
        grains({ ...at, each: { int: each } });
        fill(each * shards.length);
      }
      const flying = life < 1 ? during(life, [0.26, 0.31]) * (1 - during(life, [0.42, 0.5])) : 0;
      if (flying) {
        sparks({ size, at: xy(from), wide: Math.max(0.02, hole + 0.04) * set.frame.w, much: flying, clock });
        fill(phone ? 50 : 110);
      }
      const much = 0.6 * during(life, [0.31, 0.4]) * (1 - during(life, [0.42, 0.56]));
      if (much) {
        halo({ size, at: xy(from), half_: reach * lerp(0.2, 0.42, crackAt(Math.min(life, 1), 0.5)), much });
        fill();
      }
    }
  };
}

// explosion/explode.ts
var THERE = [0.14, 1.995];
var CSS = `
[data-explosion] { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0;
  padding: 0; border: 0; background: none; color: #f3e9dc; overflow: hidden; overscroll-behavior: contain; outline: none; }
[data-explosion]::backdrop { background: none; }
[data-explosion] > canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
[data-explosion] > div { position: absolute; inset: 0; display: grid; place-content: center; padding: 1.5rem;
  box-sizing: border-box; overflow: auto; overscroll-behavior: contain; opacity: 0; }
[data-explosion] > div > button { position: absolute; top: 1rem; right: 1rem; width: 2.75rem; height: 2.75rem; padding: 0;
  border: 0; border-radius: 50%; background: rgb(255 255 255 / 10%); color: inherit; font: 1.5rem/1 system-ui; cursor: pointer; }
[data-explosion] > div > button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
:where([data-explosion] a) { color: inherit; }
[data-explosion][popover] { pointer-events: none; }
[data-explosion][popover] > div:not([inert]) > :not(button) { pointer-events: auto; }
[data-explosion][popover] > div > button { display: none; }`;
var styled = false;
function style() {
  if (styled) return;
  styled = true;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  document.adoptedStyleSheets.push(sheet);
}
async function load(from) {
  if (from instanceof HTMLCanvasElement) return from;
  if (from instanceof HTMLImageElement) {
    await from.decode();
    return createImageBitmap(from);
  }
  if (typeof from !== "string") throw new Error("It needs a picture of the element.");
  const answer = await fetch(from);
  if (!answer.ok) throw new Error(`There\u2019s no picture at ${from}.`);
  return createImageBitmap(await answer.blob());
}
function print(image, w, h) {
  const sheet = document.createElement("canvas");
  const sharp = Math.min(2, 4096 / Math.max(w, h));
  sheet.width = Math.round(w * sharp);
  sheet.height = Math.round(h * sharp);
  const by = Math.max(sheet.width / image.width, sheet.height / image.height);
  sheet.getContext("2d")?.drawImage(
    image,
    (sheet.width - image.width * by) / 2,
    (sheet.height - image.height * by) / 2,
    image.width * by,
    image.height * by
  );
  return sheet;
}
var run = ({ pace, ease, from }) => {
  const way = new Animation(
    new KeyframeEffect(null, null, { duration: 1e3 * pace, easing: `cubic-bezier(${ease})`, fill: "both" })
  );
  way.currentTime = 1e3 * from;
  way.play();
  return way;
};
var done = (way) => share(way.effect?.getComputedTiming().progress ?? 1, HOLD, 1 - HOLD);
function explode(element, { picture, phone, inside, night = "#0d0c0b", fire } = {}) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const black = rgb(night);
  const stage = document.createElement("dialog");
  const canvas = document.createElement("canvas");
  const middle = document.createElement("div");
  style();
  stage.dataset.explosion = "";
  middle.inert = true;
  const home = document.createComment("");
  const wasHidden = inside?.hidden;
  if (inside) {
    inside.replaceWith(home, stage);
    inside.hidden = false;
    middle.append(inside);
    stage.setAttribute("aria-label", inside.querySelector("h1, h2, h3")?.textContent?.trim() || "Details");
  } else document.body.append(stage);
  if (!inside?.querySelector("[data-close]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.close = "";
    button.setAttribute("aria-label", "Close");
    button.textContent = "\xD7";
    middle.append(button);
  }
  stage.append(canvas, middle);
  let life = 0;
  let way;
  let state = "whole";
  let drawn = null;
  let flat = false;
  let gone = false;
  let image;
  let shards = [];
  let states = new Float32Array();
  let touch;
  let pointer;
  const hub = { x: 0, y: 0 };
  const size = { w: 0, h: 0 };
  let [clock, was, slow, frame] = [3, 0, 0, 0];
  let dpr = Math.min(devicePixelRatio, 2);
  let soft = 1;
  const arrange = () => {
    if (!drawn || !image) return;
    const win = { w: innerWidth, h: innerHeight };
    const box = element.getBoundingClientRect();
    const { borderRadius, boxShadow } = getComputedStyle(element);
    const small = win.w < 720;
    size.w = Math.max(box.width, 1);
    size.h = Math.max(box.height, 1);
    const many = small ? 28 : clamp(Math.round(46 * Math.sqrt(size.w * size.h / 5e5)), 20, 46);
    const words = inside?.getBoundingClientRect();
    const star = { x: win.w / 2, y: win.h / 2, size: 0.7 * Math.min(win.w, win.h) };
    shards = shatter(size, many, small ? 8 : Math.round(many / 3), star, win, {
      x: (win.w - (words?.width ?? 0)) / 2,
      y: (win.h - (words?.height ?? 0)) / 2,
      w: words?.width ?? 0,
      h: words?.height ?? 0
    });
    states = new Float32Array(shards.length * FIELDS);
    touch = hand(shards, states, win);
    drawn.page(print(image, size.w, size.h));
    drawn.arrange({
      ...win,
      dpr,
      soft,
      star,
      hub,
      frame: size,
      round: Number.parseFloat(borderRadius) || 0,
      shadow: boxShadow === "none" ? 0 : 1,
      shards,
      // Deeper than what's around it.
      night: black
    });
  };
  const paint = (at) => {
    const box = element.getBoundingClientRect();
    hub.x = box.x + box.width / 2;
    hub.y = box.y + box.height / 2;
    if (!drawn || !touch) return;
    for (const [i, s] of shards.entries())
      place(states, i * FIELDS, s, at, clock, hub, size.w, touch.mouse, touch.pushes[i]);
    drawn.draw({ life: at, clock, mouse: touch.mouse, pulse: 0.5 + 0.5 * Math.cos(clock), states });
  };
  const giveUp = (e) => {
    if (e) console.warn("The explosion only fades:", e);
    flat = true;
  };
  let started;
  const prepare = () => {
    started ??= (async () => {
      if (calm.matches) return;
      image = await load(innerWidth < 720 && phone || picture || element);
      if (gone) return;
      drawn = universe(canvas, { fire });
      if (!drawn) return giveUp("there is no WebGL here, or only a slow one");
      arrange();
      paint(0.55);
    })().catch(giveUp);
    return started;
  };
  const fades = () => flat || calm.matches || !drawn;
  const show = () => {
    const seen = fades() ? during(life, [0.35, 0.65]) * (1 - during(life, [1.35, 1.65])) : during(life, [0.62, 0.95]) * (1 - during(life, [1.02, 1.14]));
    middle.style.opacity = `${seen}`;
    middle.inert = seen < 0.9;
    canvas.hidden = fades();
    stage.style.background = fades() ? `rgb(from ${night} r g b / ${seen})` : "";
    const [in_, out] = [share(life, THERE[0], 0.17), 1 - share(life, 1.94, THERE[1])];
    canvas.style.opacity = `${Math.min(in_, out)}`;
    element.style.visibility = !fades() && in_ === 1 && out === 1 ? "hidden" : "";
  };
  const draw = (time) => {
    frame = requestAnimationFrame(draw);
    const dt = was && time - was < 200 ? (time - was) / 1e3 : 0;
    was = time;
    clock += dt;
    if (way && state === "opening") life = done(way);
    if (way && state === "closing") life = 1 + done(way);
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 12 && (soft < 4 || slow > 24 && dpr > 0.8)) {
      if (soft < 4) soft = 4;
      else dpr *= 0.75;
      slow = 0;
      arrange();
    }
    show();
    if (fades()) return;
    touch?.move(pointer, { x: innerWidth / 2, y: innerHeight / 2 }, life, Math.min(dt, 0.05));
    if (pointer) pointer = { ...pointer, dx: 0, dy: 0 };
    try {
      paint(life);
    } catch (e) {
      giveUp(e);
    }
  };
  const start = (modal) => {
    if (modal) stage.showModal();
    else {
      stage.popover = "manual";
      stage.showPopover();
    }
    arrange();
    was = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    way = void 0;
    state = "whole";
    life = 0;
    show();
    element.style.visibility = "";
    if (stage.popover) stage.hidePopover();
    stage.removeAttribute("popover");
    stage.close();
  };
  const go = async (next) => {
    state = next;
    way = run(fades() ? { pace: 0.6, ease: [0, 0, 1, 1], from: 0 } : next === "opening" ? WAYS.out : WAYS.back);
    const mine = way;
    await mine.finished.catch(() => {
    });
    return way === mine;
  };
  const open = async () => {
    if (state !== "whole") return;
    state = "opening";
    await Promise.race([prepare(), new Promise((r) => setTimeout(r, 1500))]);
    if (gone || state !== "opening") return;
    start(true);
    if (!await go("opening")) return;
    state = "open";
    life = 1;
    show();
    middle.querySelector("[autofocus], a[href], button, input, select, textarea")?.focus();
  };
  const close = async () => {
    if (state === "opening" && way && way.playbackRate > 0) {
      way.updatePlaybackRate(-3);
      const back = way;
      const at = () => {
        if (way !== back) return;
        if (Number(back.currentTime) > 1e3 * (fades() ? 0 : WAYS.out.from)) return requestAnimationFrame(at);
        stop();
      };
      at();
      return;
    }
    if (state !== "open") return;
    if (await go("closing")) stop();
  };
  const seek = (to) => {
    if (state === "opening" || state === "closing" || stage.matches(":modal")) return;
    life = clamp(to, 0, 2);
    const on = life > THERE[0] && life < THERE[1];
    if (on) void prepare();
    if (on && state === "whole") {
      state = "open";
      start(false);
    } else if (!on && state === "open") stop();
  };
  const remove = () => {
    gone = true;
    stop();
    listening.abort();
    near.disconnect();
    if (inside) {
      inside.hidden = wasHidden ?? false;
      home.replaceWith(inside);
    }
    stage.remove();
    canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  };
  const listening = new AbortController();
  const { signal } = listening;
  const move = (e) => {
    const [dx, dy] = pointer ? [e.clientX - pointer.x, e.clientY - pointer.y] : [0, 0];
    pointer = { x: e.clientX, y: e.clientY, dx, dy };
  };
  addEventListener("pointermove", move, { passive: true, signal });
  addEventListener("resize", arrange, { signal });
  canvas.addEventListener("webglcontextlost", () => !gone && giveUp("the graphics card took it away"), { signal });
  stage.addEventListener(
    "cancel",
    (e) => {
      e.preventDefault();
      close();
    },
    { signal }
  );
  stage.addEventListener(
    "click",
    ({ target }) => {
      if (target === middle || target === canvas || target.closest("[data-close]")) void close();
    },
    { signal }
  );
  const near = new IntersectionObserver(
    (all) => {
      if (!all.some((one) => one.isIntersecting)) return;
      near.disconnect();
      (window.requestIdleCallback ?? setTimeout)(() => void prepare());
    },
    { rootMargin: "50%" }
  );
  near.observe(element);
  return { open, close, seek, remove };
}

// explosion/file.ts
var find = (selector) => selector ? document.querySelector(selector) : null;
for (const { dataset } of document.querySelectorAll("script[data-explode]")) {
  const element = find(dataset.explode);
  if (!element) {
    console.warn(`Nothing on this page is ${dataset.explode}, so nothing explodes.`);
    continue;
  }
  const boom = explode(element, { ...dataset, inside: find(dataset.inside) });
  const track = find(dataset.track);
  if (track) {
    const follow = () => {
      const { top, height } = track.getBoundingClientRect();
      const at = 2 * share(-top, 0, height - innerHeight);
      boom.seek(Math.floor(at) + share(at - Math.floor(at), HOLD, 1 - HOLD));
    };
    addEventListener("scroll", follow, { passive: true });
    addEventListener("resize", follow);
    follow();
    continue;
  }
  const trigger = find(dataset.trigger) ?? element;
  if (!trigger.matches("a[href], button, summary, [tabindex]") && !trigger.querySelector("a[href], button, input")) {
    trigger.tabIndex = 0;
    trigger.setAttribute("role", "button");
    trigger.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      void boom.open();
    });
  }
  trigger.addEventListener("click", (e) => {
    if (e.target.closest("a[href], button, input, select, textarea, summary") !== null && e.target !== trigger && !trigger.matches("a, button, summary"))
      return;
    e.preventDefault();
    void boom.open();
  });
}
export {
  explode
};

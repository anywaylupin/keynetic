import { describe, expect, it } from 'vitest';
import { FIELDS, holeAt, place, type Shard, shatter, TIMES } from './burst.ts';

const size = { w: 860, h: 526 };

const hub = { x: 720, y: 420 };

const words = { x: 40, y: 640, w: 360, h: 100 };

const shards = shatter(size, 46, 15, { x: 720, y: 380, size: 600 }, { w: 1440, h: 780 }, words);

const of = (shard: Shard, life: number, clock = 0) => {
  const states = new Float32Array(FIELDS);

  place(states, 0, shard, life, clock, hub, size.w, { x: 0, y: 0 });
  return [...states];
};

const at = (i: number, life: number, clock = 0) => of(shards[i], life, clock);

describe('the pieces', () => {
  it('fill the frame exactly', () => {
    const area = shards.reduce(
      (sum, { corners }) =>
        sum +
        corners.reduce((s, [x, y], i) => {
          const [u, v] = corners[(i + 1) % corners.length];

          return s + (x * v - u * y) / 2;
        }, 0),
      0
    );

    expect(area).toBeCloseTo(size.w * size.h, 0);
  });

  it.each([0.1, 1.95])('are in place at %s', (life) => {
    for (const [i, { home }] of shards.entries()) {
      const [x, y, scale] = at(i, life, 9);

      expect(x).toBeCloseTo(hub.x + home.x, 0);
      expect(y).toBeCloseTo(hub.y + home.y, 0);
      expect(scale).toBeCloseTo(1, 2);
    }
  });

  it('mostly burn up, and what stays is away from the star and the words', () => {
    const left = shards.filter((s) => s.burnt < 1);

    expect(left).toHaveLength(15);
    for (const { rest } of left) {
      expect(Math.hypot(rest.x - 720, rest.y - 380)).toBeGreaterThan(220);
      expect(rest.x < words.x + words.w && rest.y > words.y).toBe(false);
    }
    for (const i of shards.keys()) {
      expect(at(i, 1)[11]).toBeCloseTo(shards[i].burnt);
      expect(at(i, 1.9)[11]).toBeCloseTo(0);
    }
  });

  /** How far a piece is from its place in the frame. */
  const away = (i: number, life: number) => {
    const [x, y] = at(i, life);

    return Math.hypot(x - hub.x - shards[i].home.x, y - hub.y - shards[i].home.y);
  };

  it('are pushed, the light ones hardest, and slow down in the air', () => {
    const early = (heavy: boolean) => {
      const some = [...shards.keys()].filter((i) => shards[i].heft > 0.5 === heavy);

      return some.reduce((sum, i) => sum + away(i, TIMES.blast + 0.05) / away(i, 1), 0) / some.length;
    };

    expect(early(false)).toBeGreaterThan(0.3);
    expect(early(false)).toBeLessThan(0.6);
    expect(early(true)).toBeLessThan(0.8 * early(false));
    for (const i of shards.keys()) {
      expect(away(i, TIMES.blast + 0.12) / away(i, 1)).toBeGreaterThan(0.22);
      expect(away(i, 0.95) / away(i, 1)).toBeLessThan(1.01);
    }
  });

  it('come to rest before the star is there, and only float then', () => {
    for (const i of shards.keys()) {
      const step = (life: number) => away(i, life + 0.001) - away(i, life);

      expect(Math.abs(step(0.998)), `${i}`).toBeLessThan(0.02);
      expect(Math.abs(step(0.9))).toBeLessThan(Math.abs(step(0.7)) + 0.05);
    }
  });

  it('show what is worth keeping to the eye, inside the window', () => {
    const front = [
      { x: -340, y: -120, r: 60 },
      { x: 250, y: 90, r: 40 }
    ];

    const some = shatter(size, 46, 15, { x: 720, y: 380, size: 600 }, { w: 1440, h: 780 }, words, { front, back: 3 });

    const shown = some.filter((s) => s.shows);

    expect(some.filter((s) => s.burnt < 1)).toHaveLength(15);
    expect(shown.map((s) => s.shows).sort()).toEqual(['back', 'back', 'back', 'front', 'front']);
    // On the side it's thrown to, so that it doesn't fly past the star.
    for (const { home, rest } of some.filter((s) => s.burnt < 1))
      expect(home.x * (rest.x - 720) + home.y * (rest.y - 380)).toBeGreaterThan(0);
    for (const { x, y } of front)
      expect(
        shown.some(({ home }) => Math.hypot(home.x - x, home.y - y) < 60),
        `${x} ${y}`
      ).toBe(true);
    for (const s of shown) {
      for (let clock = 0; clock < 60; clock += 5) {
        const [x, y, , , ax, ay, , , bx, by] = of(s, 1, clock);

        // More than half of it is seen, from the side it's on, and not upside down.
        expect((ax * by - ay * bx) * (s.shows === 'back' ? -1 : 1)).toBeGreaterThan(0.5);
        expect(by).toBeGreaterThan(0.5);
        expect(x > 0 && y > 0 && x < 1440 && y < 780).toBe(true);
      }
    }
  });

  it('fall back faster and faster', () => {
    for (const [i, { pulled }] of shards.entries()) {
      const [start, end] = pulled.map((v) => 1 + v);

      const fell = [0.4, 0.6, 0.8, 1].map((t, k, all) => {
        const from = k ? all[k - 1] : 0.2;

        return away(i, start + (end - start) * from) - away(i, start + (end - start) * t);
      });

      for (const [k, way] of fell.entries()) if (k) expect(way, `${i} at ${k}`).toBeGreaterThan(fell[k - 1]);
    }
  });

  it('never jump, and some fly out of the picture', () => {
    let [far, larger] = [0, 0];

    for (const i of shards.keys()) {
      let [x, y, scale] = at(i, 0.1);

      for (let life = 0.1; life < 2; life += 0.0005) {
        const [u, v, next] = at(i, life);

        far = Math.max(far, Math.hypot(u - x, v - y));
        larger = Math.max(larger, Math.abs(next - scale));
        [x, y, scale] = [u, v, next];
      }
    }
    expect(far).toBeLessThan(45);
    expect(larger).toBeLessThan(0.15);

    const gone = shards.filter(({ rest: { x, y } }) => x < 0 || y < 0 || x > 1440 || y > 780);

    expect(gone).toHaveLength(4);
    for (const { burnt } of gone) expect(burnt).toBe(1);
  });

  it('have no hole before the fire and after it', () => {
    for (const life of [0.1, 0.2, 1.92, 2]) expect(holeAt(life)).toBeCloseTo(-0.36);
    expect(holeAt(1)).toBeCloseTo(0.29);
    expect(holeAt(1.001)).toBeCloseTo(0.29);
  });

  it('are always somewhere', () => {
    for (let life = 0; life <= 2; life += 0.01) {
      for (const i of shards.keys()) expect(at(i, life, 5).every(Number.isFinite), `${i} at ${life}`).toBe(true);
    }
  });
});

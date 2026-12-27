import { describe, expect, it } from 'vitest';
import { FIELDS, holeAt, place, shatter } from './burst.ts';

const size = { w: 860, h: 526 };

const hub = { x: 720, y: 420 };

const words = { x: 40, y: 640, w: 360, h: 100 };

const shards = shatter(size, 46, 15, { x: 720, y: 380, size: 600 }, { w: 1440, h: 780 }, words);

const at = (i: number, life: number, clock = 0) => {
  const states = new Float32Array(FIELDS);

  place(states, 0, shards[i], life, clock, hub, size.w, { x: 0, y: 0 });
  return [...states];
};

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

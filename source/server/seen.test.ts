import { describe, expect, it } from 'vitest';
import { find, flashesIn, pick, type Sample } from './seen.ts';

const viewport = { width: 1280, height: 720 };

const grid = [128, 72];

/** Two seconds of pictures, 60 in a second. */
const times = Array.from({ length: 120 }, (_, i) => (i * 1000) / 60);

const filmOf = (at: (x: number, y: number, t: number) => number) =>
  times.map((t) => Uint8Array.from({ length: 128 * 72 }, (_, i) => at(i % 128, Math.floor(i / 128), t)));

const on = (t: number, each: number) => Math.floor(t / each) % 2 === 1;

describe('what people would notice in a film', () => {
  it('counts flashes of a large area, and not of a small one or of light that swells', () => {
    const count = (at: Parameters<typeof filmOf>[0]) => flashesIn(filmOf(at), times, grid, viewport).count;

    expect(count((x, y, t) => (x < 40 && y < 30 && on(t, 100) ? 250 : 0))).toBe(5);
    expect(count((x, y, t) => (x < 8 && y < 8 && on(t, 100) ? 250 : 0))).toBe(0);
    expect(count((_x, _y, t) => t / 8)).toBe(0);
    // Too light on both sides.
    expect(count((_x, _y, t) => (on(t, 100) ? 250 : 210))).toBe(0);
  });

  it('doesn’t take words that tremble for a flash', () => {
    const stripes = filmOf((x, _y, t) => ((x + (on(t, 50) ? 1 : 0)) % 2 ? 250 : 20));

    expect(flashesIn(stripes, times, grid, viewport).count).toBe(0);
  });

  it('tells a jump from something fast, and from scrolling', () => {
    const at = (x: (i: number) => number, scroll: (i: number) => number = () => 0): Sample[] =>
      times.map((t, i) => ({ t, scroll: scroll(i), things: [['a', x(i), 300 - scroll(i), 300, 200, 1]] }));

    const jumpsIn = (samples: Sample[]) =>
      find({
        samples,
        pictures: times.map((t, i) => ({ t, light: Array(64 * 36).fill((20 * i) % 256) })),
        grid: [64, 36],
        names: { a: 'div#a' },
        viewport,
        most: 12,
        flashes: { count: 0, t: 0 }
      }).jumps;

    expect(jumpsIn(at((i) => (i < 60 ? 0 : 500)))).toEqual(['1000 ms: div#a by 500 px']);
    // 1000 px in half a second, with a soft start and end.
    expect(jumpsIn(at((i) => 500 - 500 * Math.cos(Math.PI * Math.min(1, i / 30))))).toEqual([]);
    expect(
      jumpsIn(
        at(
          () => 0,
          (i) => (i < 60 ? 0 : 250)
        )
      )
    ).toEqual([]);
  });

  it('picks more pictures from where more happens', () => {
    const pictures = times.map((t, i) => ({ t, light: [i < 90 ? 0 : (i - 90) * 8] }));

    const picked = pick(pictures, 12);

    expect(picked[0]).toBe(0);
    expect(picked.at(-1)).toBe(119);
    expect(picked.filter((i) => i >= 90).length).toBeGreaterThan(5);
  });
});

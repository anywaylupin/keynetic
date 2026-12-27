import { describe, expect, it } from 'vitest';
import { find, flashesIn, pick, type Sample } from './seen.ts';

const viewport = { width: 1280, height: 720 };

const grid = [128, 72];

/** Two seconds of pictures, 60 in a second. */
const times = Array.from({ length: 120 }, (_, i) => (i * 1000) / 60);

const filmOf = (at: (x: number, y: number, t: number) => number) =>
  times.map((t) => Uint8Array.from({ length: 128 * 72 }, (_, i) => at(i % 128, Math.floor(i / 128), t)));

/** What it finds with this in it, while the whole picture changes all the time, or when `light` says. */
const foundIn = (samples: Sample[], light = (t: number) => (1.2 * t) % 256) =>
  find({
    samples,
    pictures: times.map((t) => ({ t, light: Array(64 * 36).fill(light(t)) })),
    grid: [64, 36],
    names: { a: 'div#a' },
    viewport,
    most: 12,
    flashes: { count: 0, t: 0 }
  });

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

    const jumpsIn = (samples: Sample[]) => foundIn(samples).jumps;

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

  it('isn’t fooled by a computer that can’t keep up', () => {
    /** Without the frames in this part of it. */
    const late = (from: number, to: number, x: (t: number) => number, more: { until?: number; busy?: boolean } = {}) =>
      foundIn(
        times
          .filter((t) => t <= from || t >= to)
          .map((t) => ({
            t,
            scroll: 0,
            things: t < (more.until ?? 1e4) ? [['a', x(t), 300, 300, 200, 1, more.busy ?? false]] : []
          }))
      );

    const glide = (t: number) => 250 - 250 * Math.cos(Math.PI * Math.min(1, t / 500));

    // Something smooth goes further in a frame that takes longer.
    expect(late(220, 295, glide).jumps).toEqual([]);
    expect(late(100, 300, glide, { busy: true }).jumps).toEqual([]);
    expect(late(800, 1000, (t) => (t < 900 ? 0 : 500)).jumps).toEqual(['1000 ms: div#a by 500 px']);

    expect(late(800, 1000, () => 0, { until: 900 }).pops).toEqual(['800 ms: div#a is gone']);
    // It may have faded in that time, or gone out of the window.
    expect(late(800, 1000, () => 0, { until: 900, busy: true }).pops).toEqual([]);
    expect(late(300, 500, glide, { until: 400 }).pops).toEqual([]);
    // Nobody can tell after such a long time.
    expect(late(800, 1300, () => 0, { until: 900 }).pops).toEqual([]);
  });

  it('waits for pictures that come late, and leaves out what nobody can see', () => {
    const jump = times.map((t): Sample => ({ t, scroll: 0, things: [['a', t < 1000 ? 0 : 500, 300, 300, 200, 1]] }));

    expect(foundIn(jump, (t) => (t < 1070 ? 0 : 200)).jumps).toEqual(['1000 ms: div#a by 500 px']);
    expect(foundIn(jump, () => 0).jumps).toEqual([]);
  });

  it('picks more pictures from where more happens', () => {
    const pictures = times.map((t, i) => ({ t, light: [i < 90 ? 0 : (i - 90) * 8] }));

    const picked = pick(pictures, 12);

    expect(picked[0]).toBe(0);
    expect(picked.at(-1)).toBe(119);
    expect(picked.filter((i) => i >= 90).length).toBeGreaterThan(5);
  });
});

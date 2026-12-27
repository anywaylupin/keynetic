import { expect, it } from 'vitest';
import { keysOf } from '../engine/index.ts';
import { type Idea, moods, type Part } from './motion.ts';

const part = (id: string, name: Part['part'], more: Partial<Part> = {}): Part => ({
  id,
  part: name,
  box: [0, 0, 100, 100],
  taken: [],
  moves: false,
  ...more
});

const PAGE = [
  part('1', 'headline'),
  part('2', 'button'),
  part('3', 'card'),
  part('4', 'card'),
  part('5', 'menu'),
  part('6', 'picture'),
  part('7', 'drawing', { also: true })
];

const looks = ({ overrides }: Idea) => Object.entries(overrides).map(([id, { preset }]) => [id, preset]);

it('brings the parts in one after another, the cards last, and leaves the rest still', () => {
  for (const { overrides, end } of Object.values(moods(PAGE))) {
    const order = Object.entries(overrides).sort(([, a], [, b]) => a.delay - b.delay);

    expect(order.map(([id]) => id)).toEqual(['1', '6', '2', '3', '4']);
    expect(end).toBeLessThan(1500);
  }
});

it('keeps words and buttons readable from the first frame', () => {
  const words = (['kicker', 'headline', 'intro', 'button'] as const).map((name, i) => part(`${i}`, name));

  for (const { overrides } of Object.values(moods(words))) {
    expect(Object.keys(overrides)).toHaveLength(4);
    for (const spec of Object.values(overrides)) {
      const { translate, scale, ...rest } = keysOf(spec);

      expect(rest).toEqual({});
      for (const { value } of scale ?? []) expect(Number(value)).toBeGreaterThan(0.8);
    }
  }
});

it('keeps away from what an element already uses, and from what already moves', () => {
  const { quiet, lively } = moods([
    part('1', 'headline', { taken: ['translate', 'filter'] }),
    part('2', 'intro', { moves: true }),
    part('3', 'picture', { taken: ['clip-path', 'translate'] }),
    part('4', 'button', { taken: ['scale'] })
  ]);

  expect(looks(quiet)).toEqual([
    ['3', 'fadeIn'],
    ['4', 'lift']
  ]);
  expect(looks(lively)).toEqual([
    ['3', 'fadeIn'],
    ['4', 'lift']
  ]);
});

it('starts what is further down on scroll, a row from left to right, and leaves its headings still', () => {
  const { lively } = moods([
    part('1', 'headline'),
    part('2', 'heading', { lower: true }),
    part('3', 'card', { lower: true, nth: 0 }),
    part('4', 'card', { lower: true, nth: 1 }),
    part('5', 'card', { lower: true, nth: 0 })
  ]);

  expect(lively.overrides['1'].when).toBeUndefined();
  expect(lively.overrides['2']).toBeUndefined();
  expect(['3', '4', '5'].map((id) => lively.overrides[id])).toMatchObject([
    { when: 'scroll', delay: 0 },
    { when: 'scroll', delay: 70 },
    { when: 'scroll', delay: 0 }
  ]);
  expect(lively.end).toBe(600);
});

it('moves the cards of a row alike', () => {
  const { lively } = moods([
    part('1', 'card', { taken: ['scale'] }),
    part('2', 'card'),
    part('3', 'card', { box: [0, 900, 100, 100] })
  ]);

  expect(['1', '2', '3'].map((id) => lively.overrides[id].preset)).toEqual(['slideUp', 'slideUp', 'zoomIn']);
});

it('lets one thing go on, after everything is in, without hiding its entrance', () => {
  const { quiet, playful } = moods(PAGE);

  const loops = Object.values(playful.overrides).flatMap((s) => s.and ?? []);

  expect(loops).toMatchObject([{ preset: 'float', repeat: 'forever', fill: 'none' }]);
  expect(loops[0].delay).toBeGreaterThan(playful.end);
  expect(Object.values(quiet.overrides).some((s) => s.and)).toBe(false);
  expect(moods([]).playful).toMatchObject({ end: 0, overrides: {} });
});
